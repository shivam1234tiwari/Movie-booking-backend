import mongoose from "mongoose";
import Booking from "../models/Booking.model.js";
import Show from "../models/Show.model.js";
import Seat from "../models/seat.model.js";

// 1. Create Booking

export const createBooking = async (req, res) => {
  let session;

  try {
    const { showId, seatIds } = req.body;

    // Validate show ID
    if (!mongoose.isValidObjectId(showId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid show ID",
      });
    }

    // Validate seat IDs
    if (!Array.isArray(seatIds) || seatIds.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Please select at least one seat",
      });
    }

    if (new Set(seatIds).size !== seatIds.length) {
      return res.status(400).json({
        success: false,
        message: "Duplicate seats are not allowed",
      });
    }

    if (!seatIds.every((id) => mongoose.isValidObjectId(id))) {
      return res.status(400).json({
        success: false,
        message: "Invalid seat ID",
      });
    }

    session = await mongoose.startSession();

    let booking;

    await session.withTransaction(async () => {
      // Find show
      const show = await Show.findById(showId).session(session);

      if (!show || show.status !== "SCHEDULED") {
        const error = new Error("Show is not available");
        error.statusCode = 404;
        throw error;
      }

      // Check ShowSeat records exist
      const totalRecords = await ShowSeat.countDocuments({
        show: showId,
        seat: { $in: seatIds },
      }).session(session);

      if (totalRecords !== seatIds.length) {
        const error = new Error(
          "Some seats are not initialized for this show"
        );
        error.statusCode = 400;
        throw error;
      }

      // Reserve only AVAILABLE seats
      const reservation = await ShowSeat.updateMany(
        {
          show: showId,
          seat: { $in: seatIds },
          status: "AVAILABLE",
          booking: null,
        },
        {
          $set: {
            status: "BOOKED",
          },
        },
        { session }
      );

      // If even one seat is unavailable, rollback
      if (reservation.modifiedCount !== seatIds.length) {
        const error = new Error(
          "One or more seats are already booked"
        );
        error.statusCode = 409;
        throw error;
      }

      // Calculate total amount
      const totalAmount = show.price * seatIds.length;

      // Create booking
      booking = new Booking({
        user: req.user.id,
        show: showId,
        seats: seatIds,
        totalAmount,
        bookingStatus: "CONFIRMED",
      });

      await booking.save({ session });

      // Link reserved seats to booking
      const linkedSeats = await ShowSeat.updateMany(
        {
          show: showId,
          seat: { $in: seatIds },
          status: "BOOKED",
          booking: null,
        },
        {
          $set: {
            booking: booking._id,
          },
        },
        { session }
      );

      if (linkedSeats.modifiedCount !== seatIds.length) {
        throw new Error("Unable to link reserved seats");
      }
    });

    return res.status(201).json({
      success: true,
      message: "Booking created successfully",
      booking,
    });

  } catch (error) {
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message,
    });
  } finally {
    if (session) {
      await session.endSession();
    }
  }
};


// 2. Get All Bookings
export const getAllBookings = async (req, res) => {
  try {
    const bookings = await Booking.find()
      .populate("user", "name email")
      .populate("show")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: bookings.length,
      bookings,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// 3. Get Booking By ID
export const getBookingById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid booking ID.",
      });
    }

    const booking = await Booking.findById(id)
      .populate("user", "name email")
      .populate("show");

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: "Booking not found.",
      });
    }

    // Normal users can access only their own booking
    if (
      req.user.role !== "Admin" &&
      booking.user._id.toString() !== req.user.id.toString()
    ) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to view this booking.",
      });
    }

    return res.status(200).json({
      success: true,
      booking,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// 4. Cancel Booking

export const cancelBooking = async (req, res) => {
  let session;

  try {
    const { bookingId } = req.params;

    if (!mongoose.isValidObjectId(bookingId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid booking ID",
      });
    }

    session = await mongoose.startSession();

    let cancelledBooking;

    await session.withTransaction(async () => {
      // Find user's booking
      const booking = await Booking.findOne({
        _id: bookingId,
        user: req.user.id,
      }).session(session);

      if (!booking) {
        const error = new Error("Booking not found");
        error.statusCode = 404;
        throw error;
      }

      if (booking.bookingStatus === "CANCELLED") {
        const error = new Error("Booking is already cancelled");
        error.statusCode = 400;
        throw error;
      }

      if (booking.bookingStatus !== "CONFIRMED") {
        const error = new Error("Booking cannot be cancelled");
        error.statusCode = 400;
        throw error;
      }

      // Release seats
      const releasedSeats = await ShowSeat.updateMany(
        {
          show: booking.show,
          seat: { $in: booking.seats },
          booking: booking._id,
          status: "BOOKED",
        },
        {
          $set: {
            status: "AVAILABLE",
            booking: null,
          },
        },
        { session }
      );

      if (releasedSeats.modifiedCount !== booking.seats.length) {
        throw new Error("Unable to release all booked seats");
      }

      // Cancel booking
      booking.bookingStatus = "CANCELLED";

      await booking.save({ session });

      cancelledBooking = booking;
    });

    return res.status(200).json({
      success: true,
      message: "Booking cancelled and seats released successfully",
      booking: cancelledBooking,
    });

  } catch (error) {
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message,
    });
  } finally {
    if (session) {
      await session.endSession();
    }
  }
};



// Get Logged-in User Booking History
export const getMyBookings = async (req, res) => {
  try {
    const bookings = await Booking.find({
      user: req.user.id,
    })
      .populate("show")
      .populate("seats")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: bookings.length,
      bookings,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

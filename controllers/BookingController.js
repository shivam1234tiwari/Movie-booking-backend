
import mongoose from "mongoose";
import Booking from "../models/Booking.model.js";
import Show from "../models/Show.model.js";
import Seat from "../models/seat.model.js";

// 1. Create Booking
export const createBooking = async (req, res) => {
  try {
    const { showId, seats } = req.body;

    // User ID from authentication middleware
    const userId = req.user.id;

    if (!showId || !seats || !Array.isArray(seats) || seats.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Show ID and seats are required.",
      });
    }

    if (!mongoose.isValidObjectId(showId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid show ID.",
      });
    }

    if (new Set(seats).size !== seats.length) {
      return res.status(400).json({
        success: false,
        message: "Duplicate seats are not allowed.",
      });
    }

    // Find show
    const show = await Show.findById(showId);

    if (!show) {
      return res.status(404).json({
        success: false,
        message: "Show not found.",
      });
    }

    if (show.status !== "SCHEDULED") {
      return res.status(400).json({
        success: false,
        message: "This show is not available for booking.",
      });
    }

    // Verify seats belong to show's screen
    const seatDocuments = await Seat.find({
      screen: show.screen,
      seatNumber: { $in: seats },
      status: "ACTIVE",
    });

    if (seatDocuments.length !== seats.length) {
      return res.status(400).json({
        success: false,
        message: "One or more seats are invalid or inactive.",
      });
    }

    // Check already booked seats for this show
    const existingBookings = await Booking.find({
      show: showId,
      seats: { $in: seats },
      bookingStatus: { $in: ["CONFIRMED", "PENDING"] },
    });

    if (existingBookings.length > 0) {
      const bookedSeats = [
        ...new Set(existingBookings.flatMap((booking) => booking.seats)),
      ].filter((seat) => seats.includes(seat));

      return res.status(409).json({
        success: false,
        message: "Some seats are already booked.",
        bookedSeats,
      });
    }

    // Calculate amount on server
    const totalAmount = seats.length * show.price;

    const booking = await Booking.create({
      user: userId,
      show: showId,
      seats,
      totalAmount,
      bookingStatus: "CONFIRMED",
      paymentStatus: "PENDING",
    });

    return res.status(201).json({
      success: true,
      message: "Booking created successfully.",
      booking,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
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
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid booking ID.",
      });
    }

    const booking = await Booking.findById(id);

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: "Booking not found.",
      });
    }

    // Only owner or Admin can cancel
    if (
      req.user.role !== "Admin" &&
      booking.user.toString() !== req.user.id.toString()
    ) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to cancel this booking.",
      });
    }

    if (booking.bookingStatus === "CANCELLED") {
      return res.status(400).json({
        success: false,
        message: "Booking is already cancelled.",
      });
    }

    if (booking.paymentStatus === "PAID") {
      return res.status(400).json({
        success: false,
        message: "Paid booking requires a refund process before cancellation.",
      });
    }

    booking.bookingStatus = "CANCELLED";
    await booking.save();

    return res.status(200).json({
      success: true,
      message: "Booking cancelled successfully.",
      booking,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

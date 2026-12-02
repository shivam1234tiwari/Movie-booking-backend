
import Seat from "../models/seat.model.js";
import Screen from "../models/Screen.model.js";

// 1. Create Seat
export const createSeat = async (req, res) => {
  try {
    const { screen, seatNumber, row, seatType } = req.body;

    if (!screen || !seatNumber || !row) {
      return res.status(400).json({
        success: false,
        message: "Screen, seat number and row are required",
      });
    }

    const screenExists = await Screen.findById(screen);

    if (!screenExists) {
      return res.status(404).json({
        success: false,
        message: "Screen not found",
      });
    }

    const seat = await Seat.create({
      screen,
      seatNumber,
      row,
      seatType,
    });

    return res.status(201).json({
      success: true,
      message: "Seat created successfully",
      data: seat,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Seat already exists in this screen",
      });
    }

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// 2. Get All Seats
export const getSeats = async (req, res) => {
  try {
    const { screen } = req.query;

    const filter = screen ? { screen } : {};

    const seats = await Seat.find(filter)
      .populate("screen", "name totalSeats")
      .sort({ row: 1, seatNumber: 1 });

    return res.status(200).json({
      success: true,
      count: seats.length,
      data: seats,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// 3. Get Seat By ID
export const getSeatById = async (req, res) => {
  try {
    const seat = await Seat.findById(req.params.id)
      .populate("screen", "name totalSeats");

    if (!seat) {
      return res.status(404).json({
        success: false,
        message: "Seat not found",
      });
    }

    return res.status(200).json({
      success: true,
      data: seat,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// 4. Update Seat
export const updateSeat = async (req, res) => {
  try {
    const allowedFields = ["seatNumber", "row", "seatType", "status"];

    const updates = {};

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }

    const seat = await Seat.findByIdAndUpdate(
      req.params.id,
      updates,
      {
        new: true,
        runValidators: true,
      }
    );

    if (!seat) {
      return res.status(404).json({
        success: false,
        message: "Seat not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Seat updated successfully",
      data: seat,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Seat number already exists in this screen",
      });
    }

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// 5. Delete Seat
export const deleteSeat = async (req, res) => {
  try {
    const seat = await Seat.findByIdAndDelete(req.params.id);

    if (!seat) {
      return res.status(404).json({
        success: false,
        message: "Seat not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Seat deleted successfully",
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

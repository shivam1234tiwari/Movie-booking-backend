
import mongoose from "mongoose";
import Show from "../models/Show.model.js";
import Seat from "../models/seat.model.js";
import ShowSeat from "../models/showSeat.model.js";

// Initialize seats for a show
export const initializeShowSeats = async (req, res) => {
  try {
    const { showId } = req.params;

    if (!mongoose.isValidObjectId(showId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid show ID",
      });
    }

    const show = await Show.findById(showId);

    if (!show) {
      return res.status(404).json({
        success: false,
        message: "Show not found",
      });
    }

    // Get active seats belonging to show's screen
    const seats = await Seat.find({
      screen: show.screen,
      status: "ACTIVE",
    });

    if (seats.length === 0) {
      return res.status(404).json({
        success: false,
        message: "No active seats found for this screen",
      });
    }

    // Create show-seat records without duplicating existing records
    const operations = seats.map((seat) => ({
      updateOne: {
        filter: {
          show: show._id,
          seat: seat._id,
        },
        update: {
          $setOnInsert: {
            show: show._id,
            seat: seat._id,
            status: "AVAILABLE",
            booking: null,
          },
        },
        upsert: true,
      },
    }));

    await ShowSeat.bulkWrite(operations);

    return res.status(200).json({
      success: true,
      message: "Show seats initialized successfully",
      totalSeats: seats.length,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

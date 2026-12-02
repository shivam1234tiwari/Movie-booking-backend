
import mongoose from "mongoose";

const seatSchema = new mongoose.Schema(
  {
    screen: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "screen",
      required: true,
    },

    seatNumber: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
    },

    row: {
      type: String,
      required: true,
      uppercase: true,
    },

    seatType: {
      type: String,
      enum: ["REGULAR", "PREMIUM", "RECLINER"],
      default: "REGULAR",
    },

    status: {
      type: String,
      enum: ["ACTIVE", "INACTIVE"],
      default: "ACTIVE",
    },
  },
  {
    timestamps: true,
  }
);

// Prevent duplicate seats in the same screen
seatSchema.index(
  { screen: 1, seatNumber: 1 },
  { unique: true }
);

const Seat = mongoose.model("seat", seatSchema);

export default Seat;

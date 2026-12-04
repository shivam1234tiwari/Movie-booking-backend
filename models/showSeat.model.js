import mongoose from "mongoose";

const showSeatSchema = new mongoose.Schema(
  {
    show: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "show",
      required: true,
    },

    seat: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "seat",
      required: true,
    },

    booking: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "booking",
      default: null,
    },

    status: {
      type: String,
      enum: ["AVAILABLE", "BOOKED"],
      default: "AVAILABLE",
    },
  },
  {
    timestamps: true,
  }
);

showSeatSchema.index(
  { show: 1, seat: 1 },
  { unique: true }
);

const ShowSeat = mongoose.model("showSeat", showSeatSchema);

export default ShowSeat;
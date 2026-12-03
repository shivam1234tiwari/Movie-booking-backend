
import mongoose from "mongoose";

const bookingSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "user",
      required: true,
    },

    show: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "show",
      required: true,
    },

    seats: {
      type: [String],
      required: true,
      validate: {
        validator: function (seats) {
          return seats.length > 0 &&
            new Set(seats).size === seats.length;
        },
        message: "Select at least one unique seat.",
      },
    },

    totalAmount: {
      type: Number,
      required: true,
      min: 0,
    },

    bookingStatus: {
      type: String,
      enum: ["CONFIRMED", "CANCELLED", "PENDING"],
      default: "CONFIRMED",
    },

    paymentStatus: {
      type: String,
      enum: ["PENDING", "PAID", "FAILED", "REFUNDED"],
      default: "PENDING",
    },
  },
  {
    timestamps: true,
  }
);

const Booking = mongoose.model("booking", bookingSchema);

export default Booking;

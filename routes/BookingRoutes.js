
import express from "express";

import {
  createBooking,
  getAllBookings,
  getBookingById,
  cancelBooking,
  getMyBookings
} from "../controllers/BookingController.js";

import { authMiddleware } from "../middleware/authMiddleware.js";

const router = express.Router();

// Create Booking
router.post("/", authMiddleware, createBooking);

// Get All Bookings (Admin access should be enforced)
router.get("/", authMiddleware, getAllBookings);

// Get Booking By ID
router.get("/:id", authMiddleware, getBookingById);

// Cancel Booking
router.patch("/:id/cancel", authMiddleware, cancelBooking);

router.get("/my-bookings", authMiddleware, getMyBookings);
export default router;

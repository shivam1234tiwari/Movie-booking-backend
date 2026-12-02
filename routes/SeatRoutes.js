
import express from "express";

import {
  createSeat,
  getSeats,
  getSeatById,
  updateSeat,
  deleteSeat,
} from "../controllers/seatController.js";

const router = express.Router();

router.post("/", createSeat);
router.get("/", getSeats);
router.get("/:id", getSeatById);
router.put("/:id", updateSeat);
router.delete("/:id", deleteSeat);

export default router;

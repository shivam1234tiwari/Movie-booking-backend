import express from "express";
import { initializeShowSeats } from "../controllers/showSeatController.js";
import { authMiddleware } from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/:showId/initialize", authMiddleware, initializeShowSeats);

export default router;
import express from "express"
import dotenv from 'dotenv'
import ConnectDB from "./config/db.js";
import MovieRoute from './routes/movieRoutes.js'
import UserRoute from './routes/userRoutes.js'
import theatreRoute from "./routes/theatreRoute.js";
import screenRoute from "./routes/screenRoute.js";
import showRoute from "./routes/showRoute.js";
import seatRoutes from "./routes/SeatRoutes.js";
import bookingRoutes from "./routes/BookingRoutes.js";
import showSeatRoutes from "./routes/showSeatroutes.js";



dotenv.config();

// MongoDB connect call
ConnectDB();

const app = express();
const port = process.env.PORT || 8080;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use('/api/v1',MovieRoute);
app.use('/api/v1',UserRoute);
app.use("/api/theatre", theatreRoute);
app.use("/api/screen", screenRoute);
app.use("/api/show", showRoute);
app.use("/api/seats", seatRoutes);
app.use("/api/bookings", bookingRoutes);
app.use("/api/show-seats", showSeatRoutes);

app.get('/', (req, res) => {
    return res.status(200).json({
        message: "Hello it is movie",
        success: true
    });
});

app.listen(port, () => {
    console.log(`Server is running on port ${port}`);
});
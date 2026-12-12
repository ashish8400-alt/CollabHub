
import morgan from "morgan";
import "dotenv/config";

import express from "express";
import { createServer } from "http";
import { Server } from "socket.io";
import jwt from "jsonwebtoken";
import cors from "cors";

import connectDB from "./config/db.js";

// Middleware
import authMiddleware from "./middleware/auth.middleware.js";
import adminMiddleware from "./middleware/admin.middleware.js";
import errorHandler from "./middleware/error.middleware.js";

// Models
import Message from "./models/Message.js";
import Notification from "./models/Notification.js";
import Project from "./models/Project.js";

// Routes
import authRoutes from "./routes/auth.routes.js";
import projectRoutes from "./routes/project.routes.js";
import memberRoutes from "./routes/member.routes.js";
import taskRoutes from "./routes/task.routes.js";
import messageRoutes from "./routes/message.routes.js";
import notificationRoutes from "./routes/notification.routes.js";
import commentRoutes from "./routes/comment.routes.js";
import profileRoutes from "./routes/profile.routes.js";
import dashboardRoutes from "./routes/dashboard.routes.js";
import adminRoutes from "./routes/admin.routes.js";

import startDeadlineJob from "./jobs/deadline.job.js";

// Database Connection
connectDB();

const app = express();
const server = createServer(app);

// =====================================
// CORS CONFIGURATION
// =====================================

const allowedOrigins = [
    "http://localhost:5173",

    // Replace with your actual deployed frontend URL
    "https://YOUR-FRONTEND.onrender.com"
];

app.use(cors({
    origin: (origin, callback) => {

        // Allow requests without origin (Postman, server-to-server)
        if (!origin) {
            return callback(null, true);
        }

        if (allowedOrigins.includes(origin)) {
            return callback(null, true);
        }

        return callback(new Error("Not allowed by CORS"));
    },

    credentials: true
}));

// =====================================
// CORE MIDDLEWARE
// =====================================

app.use(morgan("dev"));
app.use(express.json());

// =====================================
// ADMIN TEST ROUTE
// =====================================

app.get(
    "/api/admin/test",
    authMiddleware,
    adminMiddleware,
    (req, res) => {

        res.status(200).json({
            message: "Welcome Admin!",
            user: req.user
        });

    }
);

// =====================================
// SOCKET.IO CONFIGURATION
// =====================================

const io = new Server(server, {

    cors: {
        origin: allowedOrigins,
        methods: ["GET", "POST"],
        credentials: true
    }

});

app.set("io", io);

// =====================================
// DEADLINE JOB
// =====================================

startDeadlineJob(io);

// =====================================
// SOCKET JWT AUTHENTICATION
// =====================================

io.use((socket, next) => {

    const token = socket.handshake.auth.token;

    if (!token) {
        return next(new Error("Authentication error"));
    }

    try {

        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        socket.user = decoded;

        next();

    } catch (error) {

        next(new Error("Invalid token"));

    }

});

// =====================================
// SOCKET CONNECTION
// =====================================

io.on("connection", (socket) => {

    console.log("User connected:", socket.id);

    // JWT se user ID
    const userId = socket.user.id;

    // Automatically join user room
    socket.join(userId);

    console.log("User joined room:", userId);

    // =================================
    // REAL-TIME MESSAGE
    // =================================

    socket.on("message", async (data) => {

        try {

            console.log("Message received:", data);

            // Validate receiver and message
            if (
                !data.receiverId ||
                typeof data.message !== "string" ||
                !data.message.trim()
            ) {
                socket.emit(
                    "messageError",
                    "Invalid message data"
                );

                return;
            }

            // Check common project
            const project = await Project.findOne({

                $or: [

                    {
                        owner: userId,
                        members: data.receiverId
                    },

                    {
                        owner: data.receiverId,
                        members: userId
                    },

                    {
                        members: {
                            $all: [userId, data.receiverId]
                        }
                    }

                ]

            });

            // No common project
            if (!project) {

                socket.emit(
                    "messageError",
                    "You cannot message this user"
                );

                return;
            }

            // Save message in MongoDB
            const newMessage = await Message.create({

                sender: userId,

                receiver: data.receiverId,

                message: data.message.trim()

            });

            // Save notification in MongoDB
            const newNotification = await Notification.create({

                recipient: data.receiverId,

                sender: userId,

                type: "MESSAGE",

                message: "You received a new message"

            });

            // Send real-time message
            io.to(data.receiverId).emit(
                "message",
                newMessage
            );

            // Send real-time notification
            io.to(data.receiverId).emit(
                "notification",
                newNotification
            );

        } catch (error) {

            console.log("Message error:", error.message);

            socket.emit(
                "messageError",
                "Message could not be sent"
            );

        }

    });

    // Disconnect
    socket.on("disconnect", () => {

        console.log("User disconnected:", socket.id);

    });

});

// =====================================
// API ROUTES
// =====================================

app.use("/api/auth", authRoutes);

app.use("/api/projects", projectRoutes);

app.use("/api/members", memberRoutes);

app.use("/api/tasks", taskRoutes);

app.use("/api/messages", messageRoutes);

app.use("/api/notifications", notificationRoutes);

app.use("/api/comments", commentRoutes);

app.use("/api/profile", profileRoutes);

app.use("/api/dashboard", dashboardRoutes);

app.use("/api/admin", adminRoutes);

// =====================================
// ROOT ROUTE
// =====================================

app.get("/", (req, res) => {

    res.send("CollabHub API is running");

});

// =====================================
// ERROR HANDLING
// =====================================

app.use(errorHandler);

// =====================================
// SERVER
// =====================================

const PORT = process.env.PORT || 5000;

server.listen(PORT, () => {

    console.log(`Server is running on port ${PORT}`);

});

import dotenv from 'dotenv'
import express from "express"
import connectDb from './config/connectdb.js'
import cookieParser from 'cookie-parser'
import authRouter from './route/authRoutes.js'
import cors from 'cors'
import userRouter from './route/userRoutes.js'
import courseRouter from './route/courseRoutes.js'
import paymentRouter from './route/paymentRoutes.js'
import reviewRouter from './route/reviewRoutes.js'
import path from "path"
import { fileURLToPath } from "url"
import mongoose from "mongoose"

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

dotenv.config()
const port = process.env.PORT
const app = express()
app.use(express.json())
app.use(cookieParser())

app.use(cors({
    origin: function (origin, callback) {
        // Allow requests with no origin (like mobile apps or curl requests)
        if (!origin) return callback(null, true);

        const isAllowed = [
   "https://onlinelearning-ntwm.onrender.com"
        ].includes(origin) || origin.endsWith(".onrender.com");

        if (isAllowed) {
            callback(null, true);
        } else {
            callback(new Error('Not allowed by CORS'));
        }
    },
    credentials: true
}))

// Guard: reject all /api requests when MongoDB is not connected
app.use("/api", (req, res, next) => {
    const state = mongoose.connection.readyState
    // 0 = disconnected, 1 = connected, 2 = connecting, 3 = disconnecting
    if (state !== 1) {
        return res.status(503).json({
            message: "Database is currently unavailable. Please try again shortly."
        })
    }
    next()
})

app.use("/api/auth", authRouter)
app.use("/api/user", userRouter)
app.use("/api/course", courseRouter)
app.use("/api/order", paymentRouter)
app.use("/api/review", reviewRouter)

// Serve static files from the React app
const distPath = path.resolve(__dirname, "..", "frontend", "dist")
app.use(express.static(distPath))

// Catch-all: serve the React app's index.html for any remaining requests
app.use((req, res) => {
    // Only serve index.html if it's not an API call
    if (!req.path.startsWith('/api')) {
        const indexPath = path.resolve(distPath, "index.html")
        res.sendFile(indexPath, (err) => {
            if (err) {
                console.error("Error sending index.html from path:", indexPath, err)
                res.status(500).send("Error loading the application. Please try again later.")
            }
        })
    } else {
        res.status(404).json({ message: "API endpoint not found" })
    }
})

const startServer = async () => {
    try {
        await connectDb()
        app.listen(port || 8000, () => {
            console.log(`Server started on port ${port || 8000}`)
        })
    } catch (error) {
        console.error('Failed to connect to MongoDB. Server will not start:', error.message)
        process.exit(1)
    }
}

startServer()

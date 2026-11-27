import mongoose from "mongoose"

const connectDb = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URL)
    console.log("DB Connected")

    mongoose.connection.on("disconnected", () => {
      console.error("MongoDB disconnected")
    })

    mongoose.connection.on("error", (err) => {
      console.error("MongoDB runtime error:", err.message)
    })
  } catch (error) {
    console.error("MongoDB connection failed:", error.message)
    // Re-throw so startServer() knows the connection failed and can abort
    throw error
  }
}

export default connectDb

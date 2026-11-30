import mongoose from "mongoose"
const connectDb = async () => {
  try {
    const uri = process.env.MONGODB_URL || ''
    console.log('MongoURI:', uri ? uri.replace(/:[^@/]+@/, ':****@') : 'NOT SET')
    await mongoose.connect(uri)
    console.log("DB Connected")
  } catch (error) {
    console.log(error)
  }
}
export default connectDb
import User from "../model/UserModel.js"
import validator from "validator"
import bcrypt from "bcryptjs"
import genToken from "../config/token.js"
import sendMail from "../config/sendMail.js"
import mongoose from "mongoose"

// Helper: distinguish a DB-level error from an application-level error
const isDbError = (err) =>
    err instanceof mongoose.Error ||
    (err.name && err.name.startsWith("Mongoose")) ||
    err.name === "MongoError" ||
    err.name === "MongoServerError"

export const signUp = async (req, res) => {
    try {
        const { name, email, password, role } = req.body
        if (!name || !email || !password || !role) {
            return res.status(400).json({ message: "Fill all the fields" })
        }
        let existUser = await User.findOne({ email })
        if (existUser) {
            return res.status(400).json({ message: "User is already exist" })
        }
        if (!validator.isEmail(email)) {
            return res.status(400).json({ message: "Enter Valid email" })
        }
        if (password.length < 8) {
            return res.status(400).json({ message: "Enter Strong Password" })
        }
        let hashPassword = await bcrypt.hash(password, 10)
        const user = await User.create({
            name,
            email,
            password: hashPassword,
            role
        })
        let token = await genToken(user._id)
        res.cookie("token", token, {
            httpOnly: true,
            secure: true,
            sameSite: "none",
            maxAge: 7 * 24 * 60 * 60 * 1000
        })
        return res.status(201).json(user)
    } catch (error) {
        console.error("SignUp error:", error)
        if (isDbError(error)) {
            return res.status(503).json({ message: "Database is currently unavailable. Please try again shortly." })
        }
        return res.status(500).json({ message: "An error occurred during sign-up. Please try again." })
    }
}

export const login = async (req, res) => {
    try {
        const { email, password } = req.body
        if (!email || !password) {
            return res.status(400).json({ message: "Fill all the fields" })
        }
        let user = await User.findOne({ email })
        if (!user) {
            return res.status(404).json({ message: "User not found" })
        }
        let isMatch = await bcrypt.compare(password, user.password)
        if (!isMatch) {
            return res.status(400).json({ message: "Incorrect Password" })
        }
        let token = await genToken(user._id)
        res.cookie("token", token, {
            httpOnly: true,
            secure: true,
            sameSite: "none",
            maxAge: 7 * 24 * 60 * 60 * 1000
        })
        return res.status(200).json(user)
    } catch (error) {
        console.error("Login error:", error)
        if (isDbError(error)) {
            return res.status(503).json({ message: "Database is currently unavailable. Please try again shortly." })
        }
        return res.status(500).json({ message: "An error occurred during login. Please try again." })
    }
}

export const logOut = async (req, res) => {
    try {
        await res.clearCookie("token")
        return res.status(200).json({ message: "LogOut Successfully" })
    } catch (error) {
        console.error("LogOut error:", error)
        return res.status(500).json({ message: "An error occurred during logout. Please try again." })
    }
}

export const sendOtp = async (req, res) => {
    try {
        const { email } = req.body
        const user = await User.findOne({ email })
        if (!user) {
            return res.status(404).json({ message: "User not found" })
        }
        const otp = Math.floor(1000 + Math.random() * 9000).toString()
        user.resetOtp = otp;
        user.otpExpires = Date.now() + 5 * 60 * 1000;
        user.isOtpVerified = false
        await user.save()
        await sendMail(email, otp)
        return res.status(200).json({ message: "Otp Send Successfully" })
    } catch (error) {
        console.error("Send OTP error:", error)
        if (isDbError(error)) {
            return res.status(503).json({ message: "Database is currently unavailable. Please try again shortly." })
        }
        return res.status(500).json({ message: "An error occurred while sending OTP. Please try again." })
    }
}

export const verifyOTP = async (req, res) => {
    try {
        const { email, otp } = req.body
        const user = await User.findOne({ email })
        if (!user || user.resetOtp != otp || user.otpExpires < Date.now()) {
            return res.status(404).json({ message: "Invalid OTP" })
        }
        user.isOtpVerified = true;
        user.resetOtp = undefined;
        user.otpExpires = undefined
        await user.save()
        return res.status(200).json({ message: "OTP Verified Successfully" })
    } catch (error) {
        console.error("Verify OTP error:", error)
        if (isDbError(error)) {
            return res.status(503).json({ message: "Database is currently unavailable. Please try again shortly." })
        }
        return res.status(500).json({ message: "An error occurred while verifying OTP. Please try again." })
    }
}

export const resetPassword = async (req, res) => {
    try {
        const { email, password } = req.body
        const user = await User.findOne({ email })
        if (!user || !user.isOtpVerified) {
            return res.status(404).json({ message: "OTP verification is required" })
        }
        const hashPassword = await bcrypt.hash(password, 10)
        user.password = hashPassword;
        user.isOtpVerified = false

        await user.save()
        return res.status(200).json({ message: "Reset Password Successfully" })
    } catch (error) {
        console.error("Reset Password error:", error)
        if (isDbError(error)) {
            return res.status(503).json({ message: "Database is currently unavailable. Please try again shortly." })
        }
        return res.status(500).json({ message: "An error occurred while resetting password. Please try again." })
    }
}

export const googleAuth = async (req, res) => {
    try {
        const { name, email, role } = req.body
        let user = await User.findOne({ email })
        if (!user) {
            user = await User.create({
                name,
                email,
                role,
                googleAuth: true
            })
        } else {
            // Update existing user if they are logging in with Google
            user.googleAuth = true;
            if (role) user.role = role;
            await user.save();
        }
        let token = await genToken(user._id)
        res.cookie("token", token, {
            httpOnly: true,
            secure: true,
            sameSite: "none",
            maxAge: 7 * 24 * 60 * 60 * 1000
        })
        return res.status(200).json(user)
    } catch (error) {
        console.error("GoogleAuth error:", error)
        if (isDbError(error)) {
            return res.status(503).json({ message: "Database is currently unavailable. Please try again shortly." })
        }
        return res.status(500).json({ message: "An error occurred during Google authentication. Please try again." })
    }
}

import { UserProps } from "../types";
import User from "../models/user.model";
import bcrypt from "bcryptjs";
import { generateToken } from "../utils/token";
import { RequestHandler } from "express";

export const registerUser: RequestHandler = async (req, res) => {

  try {

    console.log(" registerUser Request Body:", req.body);
    const { email, password, name, avatar } = req.body;

    // Check if user already exists
    const userExists = await User.findOne({ email });
    if (userExists) {
      return res
        .status(400)
        .json({ success: false, msg: "User already exists" });
    }

    const user = new User({
      email,
      password,
      name,
      avatar: avatar || "",
    });

    // Hash password
    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(password, salt);

    await user.save();

    const token = generateToken(user);

    return res.status(201).json({
      success: true,
      token,
    });
  } catch (error) {
    console.error("registerUser error:", error);
    return res.status(500).json({
      success: false,
      msg: "Server Error",
    });
  }
};

export const loginUser: RequestHandler = async (req, res) => {
  try {
    const { email, password } = req.body;

    // find user by email
    const user = await User.findOne({ email });
    if (!user) {
      return res
        .status(400)
        .json({ success: false, msg: "Invalid Credentials" });
    }

    // compare passwords

    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch)
      return res
        .status(400)
        .json({ success: false, msg: "Invalid Credentials" });

    // gen token
    const token = generateToken(user);

    return res.status(201).json({
      success: true,
      token,
    });
  } catch (error) {
    console.error("loginUser error:", error);
    return res.status(500).json({
      success: false,
      msg: "Server Error",
    });
  }
};

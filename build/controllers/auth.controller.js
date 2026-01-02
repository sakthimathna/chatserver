"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.loginUser = exports.registerUser = void 0;
const user_model_1 = __importDefault(require("../models/user.model"));
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const token_1 = require("../utils/token");
const registerUser = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        console.log(" registerUser Request Body:", req.body);
        const { email, password, name, avatar } = req.body;
        // Check if user already exists
        const userExists = yield user_model_1.default.findOne({ email });
        if (userExists) {
            return res
                .status(400)
                .json({ success: false, msg: "User already exists" });
        }
        const user = new user_model_1.default({
            email,
            password,
            name,
            avatar: avatar || "",
        });
        // Hash password
        const salt = yield bcryptjs_1.default.genSalt(10);
        user.password = yield bcryptjs_1.default.hash(password, salt);
        yield user.save();
        const token = (0, token_1.generateToken)(user);
        return res.status(201).json({
            success: true,
            token,
        });
    }
    catch (error) {
        console.error("registerUser error:", error);
        return res.status(500).json({
            success: false,
            msg: "Server Error",
        });
    }
});
exports.registerUser = registerUser;
const loginUser = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { email, password } = req.body;
        // find user by email
        const user = yield user_model_1.default.findOne({ email });
        if (!user) {
            return res
                .status(400)
                .json({ success: false, msg: "Invalid Credentials" });
        }
        // compare passwords
        const isMatch = yield bcryptjs_1.default.compare(password, user.password);
        if (!isMatch)
            return res
                .status(400)
                .json({ success: false, msg: "Invalid Credentials" });
        // gen token
        const token = (0, token_1.generateToken)(user);
        return res.status(201).json({
            success: true,
            token,
        });
    }
    catch (error) {
        console.error("loginUser error:", error);
        return res.status(500).json({
            success: false,
            msg: "Server Error",
        });
    }
});
exports.loginUser = loginUser;

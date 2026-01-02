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
exports.registerUserEvents = registerUserEvents;
const user_model_1 = __importDefault(require("../models/user.model"));
const token_1 = require("../utils/token");
function registerUserEvents(io, socket) {
    socket.on("testSocket", (data) => {
        socket.emit("testSocket", { msg: "its Working !!!!" });
    });
    socket.on("updateProfile", (data) => __awaiter(this, void 0, void 0, function* () {
        console.log(` updated profile Event:`, data);
        const userId = socket.data.userId;
        if (!userId) {
            console.log("updateProfile: User ID not found in socket data");
            return socket.emit("updateProfile", {
                success: false,
                msg: "Unauthorized",
            });
        }
        try {
            const UpdatedUser = yield user_model_1.default.findByIdAndUpdate(userId, { name: data.name, avatar: data.avatar }, { new: true } //  will return the updated document
            ).select("-password"); // exclude password field
            if (!UpdatedUser) {
                return socket.emit("updateProfile", {
                    success: false,
                    msg: "User not found",
                });
            }
            // gen token with update values
            const newToken = (0, token_1.generateToken)(UpdatedUser);
            socket.emit("updateProfile", {
                success: true,
                data: { token: newToken },
                msg: "Profile updated successfully",
            });
        }
        catch (error) {
            console.log("updateProfile error:", error);
            return socket.emit("updateProfile", {
                success: false,
                msg: "Error updating profile",
            });
        }
    }));
    socket.on("getContacts", () => __awaiter(this, void 0, void 0, function* () {
        try {
            console.log(` getContacts Fetching Event:`);
            const currentUserId = socket.data.userId;
            if (!currentUserId) {
                socket.emit("getContacts", {
                    success: false,
                    msg: "Unauthorized",
                });
                return;
            }
            const users = yield user_model_1.default.find({ _id: { $ne: currentUserId } }, { password: 0, createdAt: 0, updatedAt: 0, __v: 0 }).lean();
            const contacts = users.map((user) => ({
                id: user._id,
                name: user.name,
                email: user.email,
                avatar: user.avatar || "",
            }));
            socket.emit("getContacts", {
                success: true,
                data: contacts,
                msg: "Contacts fetched successfully",
            });
        }
        catch (error) {
            console.log("getContacts error:", error);
            return socket.emit("getContacts", {
                success: false,
                msg: "Failed to fetching contacts",
            });
        }
    }));
}

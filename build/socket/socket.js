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
exports.initializeSocket = void 0;
const dotenv_1 = __importDefault(require("dotenv"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
dotenv_1.default.config();
// import { Server as HttpServer } from "http";
const socket_io_1 = require("socket.io");
const userEvents_1 = require("./userEvents");
const chatEvent_1 = require("./chatEvent");
const Conversation_model_1 = __importDefault(require("../models/Conversation.model"));
const initializeSocket = (server) => {
    const io = new socket_io_1.Server(server, {
        cors: {
            origin: "*", // allow all rigins
            methods: ["GET", "POST"],
        },
    }); // socket io server instance
    io.use((socket, next) => {
        const token = socket.handshake.auth.token;
        if (!token) {
            return next(new Error("Authentication error: Token not provided"));
        }
        jsonwebtoken_1.default.verify(token, process.env.JWT_SECRET, (err, decoded) => {
            if (err) {
                return next(new Error("Authentication error: Invalid token"));
            }
            let userData = decoded.user;
            socket.data.user = userData; // Attach user data to socket
            socket.data.userId = userData.id; // Attach user ID to socket
            next();
        });
    });
    // when socket connects ,register events
    io.on("connection", (socket) => __awaiter(void 0, void 0, void 0, function* () {
        const userId = socket.data.userId;
        console.log("User connected with ID:", userId, "User name:", socket.data.user.name);
        // rigister events
        (0, userEvents_1.registerUserEvents)(io, socket);
        (0, chatEvent_1.registerChatEvents)(io, socket);
        // join all the conversations rooms
        try {
            const conversations = yield Conversation_model_1.default.find({
                participants: userId,
            }).select("_id");
            conversations.forEach((conversation) => {
                socket.join(conversation._id.toString());
            });
        }
        catch (err) {
            console.log("Error joining conversation rooms:", err);
        }
        socket.on("disconnect", () => {
            console.log("User disconnected with ID:", userId);
        });
    }));
    return io;
};
exports.initializeSocket = initializeSocket;

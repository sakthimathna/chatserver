import dotenv from "dotenv";
import jwt from "jsonwebtoken";
dotenv.config();

// import { Server as HttpServer } from "http";
import { Server as SocketIOServer, Socket } from "socket.io";
import { registerUserEvents } from "./userEvents";
import { registerChatEvents } from "./chatEvent";
import ConversationModel from "../models/Conversation.model";

export const initializeSocket = (server: any) => {
  const io = new SocketIOServer(server, {
    cors: {
      origin: "*", // allow all rigins
      methods: ["GET", "POST"],
    },
  }); // socket io server instance

  io.use((socket: Socket, next) => {
    const token = socket.handshake.auth.token;

    if (!token) {
      return next(new Error("Authentication error: Token not provided"));
    }

    jwt.verify(
      token,
      process.env.JWT_SECRET as string,
      (err: any, decoded: any) => {
        if (err) {
          return next(new Error("Authentication error: Invalid token"));
        }

        let userData = decoded.user;
        socket.data.user = userData; // Attach user data to socket
        socket.data.userId = userData.id; // Attach user ID to socket
        next();
      }
    );
  });

  // when socket connects ,register events

  io.on("connection", async (socket: Socket) => {
    const userId = socket.data.userId;
    console.log(
      "User connected with ID:",
      userId,
      "User name:",
      socket.data.user.name
    );

    // rigister events
    registerUserEvents(io, socket);
    registerChatEvents(io, socket);

    // join all the conversations rooms

    try {
      const conversations = await ConversationModel.find({
        participants: userId,
      }).select("_id");

      conversations.forEach((conversation) => {
        socket.join(conversation._id.toString());
      });
    } catch (err) {
      console.log("Error joining conversation rooms:", err);
    }

    socket.on("disconnect", () => {
      console.log("User disconnected with ID:", userId);
    });
  });

  return io;
};

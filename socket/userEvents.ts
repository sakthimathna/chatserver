import { Socket, Server as SocketIOServer } from "socket.io";
import User from "../models/user.model";
import { generateToken } from "../utils/token";
import ConversationModel from "../models/Conversation.model";
import { Types } from "mongoose";

export function registerUserEvents(io: SocketIOServer, socket: Socket) {
  socket.on("testSocket", (data) => {
    socket.emit("testSocket", { msg: "its Working !!!!" });
  });

  socket.on(
    "updateProfile",
    async (data: { name?: string; avatar?: string }) => {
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
        const UpdatedUser = await User.findByIdAndUpdate(
          userId,
          { name: data.name, avatar: data.avatar },
          { new: true } //  will return the updated document
        ).select("-password"); // exclude password field

        if (!UpdatedUser) {
          return socket.emit("updateProfile", {
            success: false,
            msg: "User not found",
          });
        }

        // gen token with update values
        const newToken = generateToken(UpdatedUser);

        socket.emit("updateProfile", {
          success: true,
          data: { token: newToken },
          msg: "Profile updated successfully",
        });
      } catch (error) {
        console.log("updateProfile error:", error);
        return socket.emit("updateProfile", {
          success: false,
          msg: "Error updating profile",
        });
      }
    }
  );

  socket.on("getContacts", async () => {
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

      const users = await User.find(
        { _id: { $ne: currentUserId } },
        { password: 0, createdAt: 0, updatedAt: 0, __v: 0 }
      ).lean();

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


    } catch (error) {
      console.log("getContacts error:", error);
      return socket.emit("getContacts", {
        success: false,
        msg: "Failed to fetching contacts",
      });
    }
  });
  







}

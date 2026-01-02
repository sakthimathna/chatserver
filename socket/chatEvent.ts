import { Socket, Server as SocketIOServer } from "socket.io";

import ConversationModel from "../models/Conversation.model";
import Message from "../models/Message.model";

export function registerChatEvents(io: SocketIOServer, socket: Socket) {
  // Chat event handlers will be implemented here in the future

  socket.on("getConversations", async (data) => {
    console.log(`getConversation Event:`, data);

    try {
      const userId = socket.data.userId;

      if (!userId) {
        socket.emit("getConversations", {
          success: false,
          msg: "Unauthorized",
        });
        return;
      }

      // find all conversations  that include the user as a participant

      const conversations = await ConversationModel.find({
        participants: userId,
      })
        .sort({ updatedAt: -1 })
        .populate({
          path: "lastMessage",
          select: "content senderId attachments createdAt",
        })
        .populate({
          path: "participants",
          select: "name email avatar",
        })
        .lean();

      socket.emit("getConversations", {
        success: true,
        data: conversations,
        msg: "Conversations fetched successfully",
      });

      if (!userId) {
        console.log("getConversations: User ID not found in socket data");
        return socket.emit("getConversations", {
          success: false,
          msg: "Unauthorized",
        });
      }
    } catch (error) {
      console.log("getConversation error:", error);
      return socket.emit("getConversations", {
        success: false,
        msg: "Error fetching conversation",
      });
    }
  });

  socket.on("newConversation", async (data) => {
    console.log(`newConversation Event:`, data);

    try {
      if (data.type == "direct") {
        const existingConversation = await ConversationModel.findOne({
          type: "direct",
          participants: { $all: data.participants, $size: 2 },
        })
          .populate({
            path: "participants",
            select: "name email avatar",
          })
          .lean();

        if (existingConversation) {
          return socket.emit("newConversation", {
            success: true,
            data: { ...existingConversation, isNew: false },
            msg: "Conversation already exists",
          });
        }
      }

      // create new conversation
      const conversation = new ConversationModel({
        type: data.type,
        name: data.name || "",
        participants: data.participants,
        createdBy: socket.data.userId,
        avatar: data.avatar || "",
      });
      // get  all connected sockets

      await conversation.save();

      const connectedSockets = Array.from(io.sockets.sockets.values()).filter(
        (s) => data.participants.includes(s.data.userId)
      );

      // join this conversation by all online participants
      connectedSockets.forEach((participantSocket) => {
        participantSocket.join(conversation._id.toString());
      });

      // send conversation data back (populated )
      const populateConversation = await ConversationModel.findById(
        conversation._id
      )
        .populate({
          path: "participants",
          select: "name email avatar",
        })
        .lean();

      if (!populateConversation) {
        throw new Error("Failed to populate conversation");
      }

      io.to(conversation._id.toString()).emit("newConversation", {
        success: true,
        data: { ...populateConversation, isNew: true },
        msg: "New conversation created",
      });
    } catch (error) {
      console.log("newConversation error:", error);
      return socket.emit("newConversation", {
        success: false,
        msg: "Error creating conversation",
      });
    }
  });


   socket.on("newMessage", async (data) => {
     console.log(`newMessage Event:`, data);

     try {

      const message = await Message.create({
        conversationId: data.conversationId,
        senderId: data.sender.id ,
        content: data.content,
        attachement: data.attachement,
      });
       const populatedMessage = await message.populate(
         "senderId",
         "name avatar"
       );

      io.to(data.conversationId).emit("newMessage", {
        success: true,
        data: {
          id: message._id,
          content: data.content,
          sender: {
            id: data.sender.id,
            name: data.sender.name,
            avatar: data.sender.avatar,
          },
          attachement: data.attachement,
          conversationId: data.conversationId,
          createdAt: populatedMessage.createdAt,
        },
        msg: "New message sent",
      });

      // update last message in conversation
      await ConversationModel.findByIdAndUpdate(data.conversationId, {
        lastMessage: message._id,
      });




      
     } catch (error) {
       console.log("newMessage error:", error);
       return socket.emit("newMessage", {
         success: false,
         msg: "Error send the message",
       });
     }
   });


    socket.on("getMessages", async (data:{conversationId: string})=> {
      console.log(`getMessages Event:`, data);

      try {
         const messages = await Message.find({
          conversationId: data.conversationId,
        })
          .sort({ createdAt: -1 })
        .populate<{senderId: {_id: string; name: string; avatar: string}}>({
          path: "senderId",
          select: "name avatar",
        }).lean();
        
        const messagesWithSender = messages.map((message) => ({
          ...message,
          id: message._id,
          sender: {
            id: message.senderId._id,
            name: message.senderId.name,
            avatar: message.senderId.avatar,
          },
        }));

        socket.emit("getMessages", {
          success: true,
          data: messagesWithSender,
          msg: "Messages fetched successfully",
        });
        
        
      } catch (error) {
        console.log("getMessages error:", error);
        return socket.emit("getMessages", {
          success: false,
          msg: "Error getting messages",
        });
      }
    });
}


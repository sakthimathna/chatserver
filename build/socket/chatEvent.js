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
exports.registerChatEvents = registerChatEvents;
const Conversation_model_1 = __importDefault(require("../models/Conversation.model"));
const Message_model_1 = __importDefault(require("../models/Message.model"));
function registerChatEvents(io, socket) {
    // Chat event handlers will be implemented here in the future
    socket.on("getConversations", (data) => __awaiter(this, void 0, void 0, function* () {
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
            const conversations = yield Conversation_model_1.default.find({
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
        }
        catch (error) {
            console.log("getConversation error:", error);
            return socket.emit("getConversations", {
                success: false,
                msg: "Error fetching conversation",
            });
        }
    }));
    socket.on("newConversation", (data) => __awaiter(this, void 0, void 0, function* () {
        console.log(`newConversation Event:`, data);
        try {
            if (data.type == "direct") {
                const existingConversation = yield Conversation_model_1.default.findOne({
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
                        data: Object.assign(Object.assign({}, existingConversation), { isNew: false }),
                        msg: "Conversation already exists",
                    });
                }
            }
            // create new conversation
            const conversation = new Conversation_model_1.default({
                type: data.type,
                name: data.name || "",
                participants: data.participants,
                createdBy: socket.data.userId,
                avatar: data.avatar || "",
            });
            // get  all connected sockets
            yield conversation.save();
            const connectedSockets = Array.from(io.sockets.sockets.values()).filter((s) => data.participants.includes(s.data.userId));
            // join this conversation by all online participants
            connectedSockets.forEach((participantSocket) => {
                participantSocket.join(conversation._id.toString());
            });
            // send conversation data back (populated )
            const populateConversation = yield Conversation_model_1.default.findById(conversation._id)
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
                data: Object.assign(Object.assign({}, populateConversation), { isNew: true }),
                msg: "New conversation created",
            });
        }
        catch (error) {
            console.log("newConversation error:", error);
            return socket.emit("newConversation", {
                success: false,
                msg: "Error creating conversation",
            });
        }
    }));
    socket.on("newMessage", (data) => __awaiter(this, void 0, void 0, function* () {
        console.log(`newMessage Event:`, data);
        try {
            const message = yield Message_model_1.default.create({
                conversationId: data.conversationId,
                senderId: data.sender.id,
                content: data.content,
                attachement: data.attachement,
            });
            const populatedMessage = yield message.populate("senderId", "name avatar");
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
            yield Conversation_model_1.default.findByIdAndUpdate(data.conversationId, {
                lastMessage: message._id,
            });
        }
        catch (error) {
            console.log("newMessage error:", error);
            return socket.emit("newMessage", {
                success: false,
                msg: "Error send the message",
            });
        }
    }));
    socket.on("getMessages", (data) => __awaiter(this, void 0, void 0, function* () {
        console.log(`getMessages Event:`, data);
        try {
            const messages = yield Message_model_1.default.find({
                conversationId: data.conversationId,
            })
                .sort({ createdAt: -1 })
                .populate({
                path: "senderId",
                select: "name avatar",
            }).lean();
            const messagesWithSender = messages.map((message) => (Object.assign(Object.assign({}, message), { id: message._id, sender: {
                    id: message.senderId._id,
                    name: message.senderId.name,
                    avatar: message.senderId.avatar,
                } })));
            socket.emit("getMessages", {
                success: true,
                data: messagesWithSender,
                msg: "Messages fetched successfully",
            });
        }
        catch (error) {
            console.log("getMessages error:", error);
            return socket.emit("getMessages", {
                success: false,
                msg: "Error getting messages",
            });
        }
    }));
}

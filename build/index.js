"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const http_1 = __importDefault(require("http"));
const cors_1 = __importDefault(require("cors"));
const dotenv_1 = __importDefault(require("dotenv"));
const db_1 = __importDefault(require("./config/db"));
const auth_routes_1 = __importDefault(require("./routes/auth.routes"));
const socket_1 = require("./socket/socket");
dotenv_1.default.config();
const app = (0, express_1.default)();
// Middlewares
app.use(express_1.default.json());
app.use((0, cors_1.default)());
app.use("/auth", auth_routes_1.default);
// Test route
app.get("/", (req, res) => {
    res.send("Server is running ");
});
// Port
const PORT = process.env.PORT || 3000;
// Create HTTP server
const server = http_1.default.createServer(app);
// listen to socket events 
(0, socket_1.initializeSocket)(server);
(0, db_1.default)().then(() => {
    console.log(`Database Connected`);
    // Start server
    server.listen(PORT, () => {
        console.log(`Server is running on port ${PORT}`);
    });
}).catch((error) => {
    console.log("Failed to start due to database connection error: ", error);
});
//  server.listen(PORT, () => {
//    console.log(`Server is running on port ${PORT}`);
//  });

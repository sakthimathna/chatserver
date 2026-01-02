import express from "express";
import http from "http";
import cors from "cors";
import dotenv from "dotenv";
import connectDB from "./config/db";
import { error } from "console";
import authRoutes from './routes/auth.routes'
import { initializeSocket } from "./socket/socket";

dotenv.config();

const app = express();

// Middlewares
app.use(express.json());
app.use(cors());

app.use("/auth",authRoutes)

// Test route
app.get("/", (req, res) => {
  res.send("Server is running ");
});

// Port
const PORT = process.env.PORT || 3000;

// Create HTTP server
const server = http.createServer(app);

// listen to socket events 

initializeSocket(server)



connectDB().then(()=>{
 console.log(`Database Connected`);
  // Start server
  server.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
  });
}).catch((error)=>{
   console.log("Failed to start due to database connection error: " ,error)
})


//  server.listen(PORT, () => {
//    console.log(`Server is running on port ${PORT}`);
//  });
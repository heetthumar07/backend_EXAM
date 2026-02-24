const express = require("express");
const dotenv = require("dotenv");
const db = require("./db/db");

dotenv.config();

const app = express();

// Parse JSON body
app.use(express.json());

// Attach db to every request
app.use(function (req, res, next) {
  req.db = db;
  next();
});

// Routes
const authRoutes = require("./routes/authRoutes");
const userRoutes = require("./routes/userRoutes");
const ticketRoutes = require("./routes/ticketRoutes");
const commentRoutes = require("./routes/commentRoutes");

app.use("/auth", authRoutes);
app.use("/users", userRoutes);
app.use("/tickets", ticketRoutes);
app.use("/", commentRoutes);

// Simple health check
app.get("/", function (req, res) {
  res.json({ message: "Support Ticket Management API" });
});

// 404 fallback
app.use(function (req, res) {
  res.status(404).json({ error: "Not found" });
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, function () {
  console.log("Server is running on port " + PORT);
});
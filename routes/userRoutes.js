const express = require("express");
const router = express.Router();
const userController = require("../controllers/userController");
const { authenticateToken, authorize } = require("../middleware/authMiddleware");
// MANAGER only
router.post("/", authenticateToken, authorize("MANAGER"), userController.createUser);
router.get("/", authenticateToken, authorize("MANAGER"), userController.getUsers);
module.exports = router;
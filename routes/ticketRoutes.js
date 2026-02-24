const express = require("express");
const router = express.Router();

const ticketController = require("../controllers/ticketController");
const { authenticateToken, authorize } = require("../middleware/authMiddleware");

// POST /tickets → USER, MANAGER
router.post(
  "/",
  authenticateToken,
  authorize("USER", "MANAGER"),
  ticketController.createTicket
);

// GET /tickets → MANAGER: all, SUPPORT: assigned only, USER: own only
router.get(
  "/",
  authenticateToken,
  authorize("MANAGER", "SUPPORT", "USER"),
  ticketController.getTickets
);

// PATCH /tickets/:id/assign → MANAGER, SUPPORT
router.patch(
  "/:id/assign",
  authenticateToken,
  authorize("MANAGER", "SUPPORT"),
  ticketController.assignTicket
);

// PATCH /tickets/:id/status → MANAGER, SUPPORT
router.patch(
  "/:id/status",
  authenticateToken,
  authorize("MANAGER", "SUPPORT"),
  ticketController.updateTicketStatus
);

// DELETE /tickets/:id → MANAGER only
router.delete(
  "/:id",
  authenticateToken,
  authorize("MANAGER"),
  ticketController.deleteTicket
);

module.exports = router;
const express = require("express");
const router = express.Router();

const commentController = require("../controllers/commentController");
const { authenticateToken, authorize } = require("../middleware/authMiddleware");

// POST /tickets/:id/comments
// MANAGER, SUPPORT (if assigned), USER (if owner)
router.post(
  "/tickets/:id/comments",
  authenticateToken,
  authorize("MANAGER", "SUPPORT", "USER"),
  commentController.addComment
);

// GET /tickets/:id/comments → same roles
router.get(
  "/tickets/:id/comments",
  authenticateToken,
  authorize("MANAGER", "SUPPORT", "USER"),
  commentController.getComments
);

// PATCH /comments/:id → MANAGER or comment author
router.patch(
  "/comments/:id",
  authenticateToken,
  authorize("MANAGER", "SUPPORT", "USER"),
  commentController.updateComment
);

// DELETE /comments/:id → MANAGER or comment author
router.delete(
  "/comments/:id",
  authenticateToken,
  authorize("MANAGER", "SUPPORT", "USER"),
  commentController.deleteComment
);

module.exports = router;
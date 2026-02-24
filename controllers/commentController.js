function canAccessTicketForComments(user, ticket) {
    if (user.role === "MANAGER") {
      return true;
    }
  
    if (user.role === "SUPPORT") {
      return ticket.assigned_to === user.id;
    }
  
    if (user.role === "USER") {
      return ticket.created_by === user.id;
    }
  
    return false;
  }
  
  function addComment(req, res) {
    const db = req.db;
    const ticketId = req.params.id;
    const commentText = req.body.comment;
  
    if (!commentText || commentText.trim().length === 0) {
      return res.status(400).json({ error: "Comment is required" });
    }
  
    const findTicketSql = "SELECT id, created_by, assigned_to FROM tickets WHERE id = ? LIMIT 1";
  
    db.query(findTicketSql, [ticketId], function (ticketErr, ticketResults) {
      if (ticketErr) {
        console.error("Find ticket for comment error:", ticketErr);
        return res.status(500).json({ error: "Database error" });
      }
  
      if (ticketResults.length === 0) {
        return res.status(404).json({ error: "Ticket not found" });
      }
  
      const ticket = ticketResults[0];
  
      if (!canAccessTicketForComments(req.user, ticket)) {
        return res.status(403).json({ error: "Access denied" });
      }
  
      const insertSql = "INSERT INTO ticket_comments (ticket_id, user_id, comment, created_at, updated_at) VALUES (?, ?, ?, NOW(), NOW())";
  
      db.query(insertSql, [ticketId, req.user.id, commentText], function (insertErr) {
        if (insertErr) {
          console.error("Insert comment error:", insertErr);
          return res.status(500).json({ error: "Database error" });
        }
  
        return res.status(201).json({ message: "Comment added successfully" });
      });
    });
  }
  
  function getComments(req, res) {
    const db = req.db;
    const ticketId = req.params.id;
  
    const findTicketSql = "SELECT id, created_by, assigned_to FROM tickets WHERE id = ? LIMIT 1";
  
    db.query(findTicketSql, [ticketId], function (ticketErr, ticketResults) {
      if (ticketErr) {
        console.error("Find ticket for comments error:", ticketErr);
        return res.status(500).json({ error: "Database error" });
      }
  
      if (ticketResults.length === 0) {
        return res.status(404).json({ error: "Ticket not found" });
      }
  
      const ticket = ticketResults[0];
  
      if (!canAccessTicketForComments(req.user, ticket)) {
        return res.status(403).json({ error: "Access denied" });
      }
  
      const sql =
        "SELECT c.id, c.comment, c.created_at, c.updated_at, u.name AS author_name, u.role AS author_role " +
        "FROM ticket_comments c " +
        "JOIN users u ON c.user_id = u.id " +
        "WHERE c.ticket_id = ? " +
        "ORDER BY c.created_at ASC";
  
      db.query(sql, [ticketId], function (err, results) {
        if (err) {
          console.error("Get comments error:", err);
          return res.status(500).json({ error: "Database error" });
        }
  
        return res.json({
          message: "Comments fetched successfully",
          comments: results
        });
      });
    });
  }
  
  function updateComment(req, res) {
    const db = req.db;
    const commentId = req.params.id;
    const commentText = req.body.comment;
  
    if (!commentText || commentText.trim().length === 0) {
      return res.status(400).json({ error: "Comment is required" });
    }
  
    const findSql = "SELECT id, user_id FROM ticket_comments WHERE id = ? LIMIT 1";
  
    db.query(findSql, [commentId], function (findErr, results) {
      if (findErr) {
        console.error("Find comment error:", findErr);
        return res.status(500).json({ error: "Database error" });
      }
  
      if (results.length === 0) {
        return res.status(404).json({ error: "Comment not found" });
      }
  
      const comment = results[0];
  
      if (req.user.role !== "MANAGER" && comment.user_id !== req.user.id) {
        return res.status(403).json({ error: "Access denied" });
      }
  
      const updateSql = "UPDATE ticket_comments SET comment = ?, updated_at = NOW() WHERE id = ?";
  
      db.query(updateSql, [commentText, commentId], function (updateErr) {
        if (updateErr) {
          console.error("Update comment error:", updateErr);
          return res.status(500).json({ error: "Database error" });
        }
  
        return res.json({ message: "Comment updated successfully" });
      });
    });
  }
  
  function deleteComment(req, res) {
    const db = req.db;
    const commentId = req.params.id;
  
    const findSql = "SELECT id, user_id FROM ticket_comments WHERE id = ? LIMIT 1";
  
    db.query(findSql, [commentId], function (findErr, results) {
      if (findErr) {
        console.error("Find comment for delete error:", findErr);
        return res.status(500).json({ error: "Database error" });
      }
  
      if (results.length === 0) {
        return res.status(404).json({ error: "Comment not found" });
      }
  
      const comment = results[0];
  
      if (req.user.role !== "MANAGER" && comment.user_id !== req.user.id) {
        return res.status(403).json({ error: "Access denied" });
      }
  
      const deleteSql = "DELETE FROM ticket_comments WHERE id = ?";
  
      db.query(deleteSql, [commentId], function (deleteErr, result) {
        if (deleteErr) {
          console.error("Delete comment error:", deleteErr);
          return res.status(500).json({ error: "Database error" });
        }
  
        if (result.affectedRows === 0) {
          return res.status(404).json({ error: "Comment not found" });
        }
  
        return res.status(204).send();
      });
    });
  }
  
  module.exports = {
    addComment,
    getComments,
    updateComment,
    deleteComment
  };
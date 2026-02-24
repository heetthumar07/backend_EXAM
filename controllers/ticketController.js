const STATUS_ORDER = {
    OPEN: 0,
    IN_PROGRESS: 1,
    RESOLVED: 2,
    CLOSED: 3
  };
  
  const VALID_STATUSES = ["OPEN", "IN_PROGRESS", "RESOLVED", "CLOSED"];
  const VALID_PRIORITIES = ["LOW", "MEDIUM", "HIGH"];
  
  function createTicket(req, res) {
    const db = req.db;
    const title = req.body.title;
    const description = req.body.description;
    const priority = req.body.priority;
  
    if (!title || !description || !priority) {
      return res.status(400).json({ error: "title, description and priority are required" });
    }
  
    if (title.length < 5) {
      return res.status(400).json({ error: "Title should be at least 5 characters" });
    }
  
    if (description.length < 10) {
      return res.status(400).json({ error: "Description should be at least 10 characters" });
    }
  
    if (!VALID_PRIORITIES.includes(priority)) {
      return res.status(400).json({ error: "Invalid priority" });
    }
  
    const status = "OPEN";
    const createdBy = req.user.id;
  
    const sql = "INSERT INTO tickets (title, description, status, priority, created_by, assigned_to, created_at, updated_at) VALUES (?, ?, ?, ?, ?, NULL, NOW(), NOW())";
  
    db.query(sql, [title, description, status, priority, createdBy], function (err, result) {
      if (err) {
        console.error("Create ticket error:", err);
        return res.status(500).json({ error: "Database error" });
      }
  
      return res.status(201).json({ message: "Ticket created successfully" });
    });
  }
  
  function getTickets(req, res) {
    const db = req.db;
    const user = req.user;
  
    let sql;
    let params = [];
  
    if (user.role === "MANAGER") {
      sql = "SELECT * FROM tickets ORDER BY created_at DESC";
    } else if (user.role === "SUPPORT") {
      sql = "SELECT * FROM tickets WHERE assigned_to = ? ORDER BY created_at DESC";
      params = [user.id];
    } else if (user.role === "USER") {
      sql = "SELECT * FROM tickets WHERE created_by = ? ORDER BY created_at DESC";
      params = [user.id];
    } else {
      return res.status(403).json({ error: "Access denied" });
    }
  
    db.query(sql, params, function (err, results) {
      if (err) {
        console.error("Get tickets error:", err);
        return res.status(500).json({ error: "Database error" });
      }
  
      return res.json({
        message: "Tickets fetched successfully",
        tickets: results
      });
    });
  }
  
  function assignTicket(req, res) {
    const db = req.db;
    const ticketId = req.params.id;
    const assigneeId = req.body.assigneeId;
  
    if (!assigneeId) {
      return res.status(400).json({ error: "assigneeId is required" });
    }
  
    const findUserSql = "SELECT id, role FROM users WHERE id = ? LIMIT 1";
  
    db.query(findUserSql, [assigneeId], function (userErr, userResults) {
      if (userErr) {
        console.error("Find assignee error:", userErr);
        return res.status(500).json({ error: "Database error" });
      }
  
      if (userResults.length === 0) {
        return res.status(404).json({ error: "Assignee not found" });
      }
  
      const assignee = userResults[0];
  
      if (assignee.role === "USER") {
        return res.status(400).json({ error: "Cannot assign ticket to USER role" });
      }
  
      if (assignee.role !== "MANAGER" && assignee.role !== "SUPPORT") {
        return res.status(400).json({ error: "Assignee must be SUPPORT or MANAGER" });
      }
  
      const updateSql = "UPDATE tickets SET assigned_to = ?, updated_at = NOW() WHERE id = ?";
  
      db.query(updateSql, [assignee.id, ticketId], function (updateErr, result) {
        if (updateErr) {
          console.error("Assign ticket error:", updateErr);
          return res.status(500).json({ error: "Database error" });
        }
  
        if (result.affectedRows === 0) {
          return res.status(404).json({ error: "Ticket not found" });
        }
  
        return res.json({ message: "Ticket assigned successfully" });
      });
    });
  }
  
  function updateTicketStatus(req, res) {
    const db = req.db;
    const ticketId = req.params.id;
    const newStatus = req.body.status;
  
    if (!newStatus) {
      return res.status(400).json({ error: "status is required" });
    }
  
    if (!VALID_STATUSES.includes(newStatus)) {
      return res.status(400).json({ error: "Invalid status" });
    }
  
    const findTicketSql = "SELECT id, status, assigned_to FROM tickets WHERE id = ? LIMIT 1";
  
    db.query(findTicketSql, [ticketId], function (findErr, ticketResults) {
      if (findErr) {
        console.error("Find ticket error:", findErr);
        return res.status(500).json({ error: "Database error" });
      }
  
      if (ticketResults.length === 0) {
        return res.status(404).json({ error: "Ticket not found" });
      }
  
      const ticket = ticketResults[0];
  
      if (req.user.role === "SUPPORT" && ticket.assigned_to !== req.user.id) {
        return res.status(403).json({ error: "Access denied" });
      }
  
      const currentStatus = ticket.status;
  
      const currentOrder = STATUS_ORDER[currentStatus];
      const newOrder = STATUS_ORDER[newStatus];
  
      if (currentOrder === undefined || newOrder === undefined) {
        return res.status(400).json({ error: "Invalid status value" });
      }
  
      if (newOrder <= currentOrder) {
        return res.status(400).json({ error: "Only forward status changes are allowed" });
      }
  
      const updateSql = "UPDATE tickets SET status = ?, updated_at = NOW() WHERE id = ?";
  
      db.query(updateSql, [newStatus, ticketId], function (updateErr, updateResult) {
        if (updateErr) {
          console.error("Update status error:", updateErr);
          return res.status(500).json({ error: "Database error" });
        }
  
        if (updateResult.affectedRows === 0) {
          return res.status(404).json({ error: "Ticket not found" });
        }
  
        const logSql = "INSERT INTO ticket_status_logs (ticket_id, from_status, to_status, changed_by, changed_at) VALUES (?, ?, ?, ?, NOW())";
  
        db.query(logSql, [ticketId, currentStatus, newStatus, req.user.id], function (logErr) {
          if (logErr) {
            console.error("Status log error:", logErr);
            // Do not fail the whole request just because of log error
          }
  
          return res.json({ message: "Ticket status updated successfully" });
        });
      });
    });
  }
  
  function deleteTicket(req, res) {
    const db = req.db;
    const ticketId = req.params.id;
  
    const deleteSql = "DELETE FROM tickets WHERE id = ?";
  
    db.query(deleteSql, [ticketId], function (err, result) {
      if (err) {
        console.error("Delete ticket error:", err);
        return res.status(500).json({ error: "Database error" });
      }
  
      if (result.affectedRows === 0) {
        return res.status(404).json({ error: "Ticket not found" });
      }
  
      return res.status(204).send();
    });
  }
  
  module.exports = {
    createTicket,
    getTickets,
    assignTicket,
    updateTicketStatus,
    deleteTicket
  };
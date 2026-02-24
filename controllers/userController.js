const bcrypt = require("bcrypt");

const ROLES = ["MANAGER", "SUPPORT", "USER"];

function createUser(req, res) {
  const db = req.db;
  const name = req.body.name;
  const email = req.body.email;
  const password = req.body.password;
  const role = req.body.role;

  if (!name || !email || !password || !role) {
    return res.status(400).json({ error: "name, email, password and role are required" });
  }

  if (!ROLES.includes(role)) {
    return res.status(400).json({ error: "Invalid role" });
  }

  if (password.length < 6) {
    return res.status(400).json({ error: "Password should be at least 6 characters" });
  }

  const checkSql = "SELECT id FROM users WHERE email = ? LIMIT 1";

  db.query(checkSql, [email], function (checkErr, checkResults) {
    if (checkErr) {
      console.error("Check user error:", checkErr);
      return res.status(500).json({ error: "Database error" });
    }

    if (checkResults.length > 0) {
      return res.status(400).json({ error: "Email already exists" });
    }

    bcrypt.hash(password, 10, function (hashErr, hash) {
      if (hashErr) {
        console.error("Hash error:", hashErr);
        return res.status(500).json({ error: "Error hashing password" });
      }

      const insertSql = "INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)";

      db.query(insertSql, [name, email, hash, role], function (insertErr, result) {
        if (insertErr) {
          console.error("Insert user error:", insertErr);
          return res.status(500).json({ error: "Database error" });
        }

        return res.status(201).json({ message: "User created successfully" });
      });
    });
  });
}

function getUsers(req, res) {
  const db = req.db;

  const sql = "SELECT id, name, email, role, created_at FROM users ORDER BY id ASC";

  db.query(sql, [], function (err, results) {
    if (err) {
      console.error("Get users error:", err);
      return res.status(500).json({ error: "Database error" });
    }

    return res.json({
      message: "Users fetched successfully",
      users: results
    });
  });
}

module.exports = {
  createUser,
  getUsers
};
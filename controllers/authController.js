const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");

const ROLES = ["MANAGER", "SUPPORT", "USER"];

function login(req, res) {
  const db = req.db;
  const email = req.body.email;
  const password = req.body.password;

  if (!email || !password) {
    return res.status(400).json({ error: "Email and password are required" });
  }

  const sql = "SELECT id, name, email, password, role FROM users WHERE email = ? LIMIT 1";

  db.query(sql, [email], function (err, results) {
    if (err) {
      console.error("Login query error:", err);
      return res.status(500).json({ error: "Database error" });
    }

    if (results.length === 0) {
      return res.status(401).json({ error: "Invalid email or password" });
    }

    const user = results[0];

    bcrypt.compare(password, user.password, function (bcryptErr, isMatch) {
      if (bcryptErr) {
        console.error("Bcrypt compare error:", bcryptErr);
        return res.status(500).json({ error: "Error checking password" });
      }

      if (!isMatch) {
        return res.status(401).json({ error: "Invalid email or password" });
      }

      if (!ROLES.includes(user.role)) {
        return res.status(500).json({ error: "User has invalid role" });
      }

      const payload = {
        id: user.id,
        role: user.role,
        name: user.name,
        email: user.email
      };

      const token = jwt.sign(
        payload,
        process.env.JWT_SECRET || "your_jwt_secret_here",
        { expiresIn: "1h" }
      );

      return res.json({
        message: "Login successful",
        token: token
      });
    });
  });
}

module.exports = {
  login
};
const mysql = require("mysql2");
const bcrypt = require("bcrypt");
require("dotenv").config();

const db = mysql.createConnection({
  host: process.env.DB_HOST || "localhost",
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "root",
  database: process.env.DB_NAME || "ticket_exam_db"
});

const name = "Admin Manager";
const email = "manager@example.com";
const plainPassword = "manager123";
const role = "MANAGER";

bcrypt.hash(plainPassword, 10, function (err, hash) {
  if (err) {
    console.error("Hash error:", err);
    process.exit(1);
  }

  const sql = "INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)";

  db.query(sql, [name, email, hash, role], function (dbErr, result) {
    if (dbErr) {
      console.error("Insert manager error:", dbErr);
    } else {
      console.log("Manager created with email:", email, "password:", plainPassword);
    }
    db.end();
    process.exit(0);
  });
});
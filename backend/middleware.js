const pool = require("./db");

async function requireAuth(req, res, next) {
  const schoolId = Number(req.header("x-school-id") || 1);
  const userId = Number(req.header("x-user-id") || 1);
  const role = req.header("x-user-role") || "admin";

  if (!schoolId) return res.status(401).json({ message: "Missing school context" });
  req.user = { id: userId, schoolId, role };
  next();
}

async function audit(req, action, detail = "") {
  await pool.query(
    "INSERT INTO audit_logs (school_id, user_id, action, detail, ip) VALUES (?, ?, ?, ?, ?)",
    [req.user.schoolId, req.user.id || null, action, String(detail).slice(0, 500), req.ip]
  );
}

module.exports = { requireAuth, audit };

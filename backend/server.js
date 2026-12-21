const express = require("express");
const cors = require("cors");
const pool = require("./db");
const { requireAuth, audit } = require("./middleware");

const app = express();
app.use(cors());
app.use(express.json());
app.use("/api", requireAuth);

app.get("/api/academic", async (req, res) => {
  const sid = req.user.schoolId;
  const [years] = await pool.query(
    "SELECT * FROM academic_years WHERE school_id = ? ORDER BY id DESC",
    [sid]
  );
  const [terms] = await pool.query(
    `SELECT t.*, y.name AS year_name
     FROM terms t JOIN academic_years y ON y.id = t.year_id
     WHERE t.school_id = ? ORDER BY y.id DESC, t.id`,
    [sid]
  );
  res.json({ years, terms });
});

app.post("/api/academic/years", async (req, res) => {
  const { name, start_date = null, end_date = null } = req.body;
  if (!String(name || "").trim()) return res.status(400).json({ message: "Year name is required" });

  const [result] = await pool.query(
    "INSERT INTO academic_years (school_id, name, start_date, end_date) VALUES (?, ?, ?, ?)",
    [req.user.schoolId, name.trim(), start_date || null, end_date || null]
  );
  await audit(req, "year.create", name.trim());
  res.status(201).json({ id: result.insertId, name: name.trim() });
});

app.get("/api/classes", async (req, res) => {
  const sid = req.user.schoolId;
  const [classes] = await pool.query(
    `SELECT c.id, c.name, c.teacher_id, u.full_name AS teacher_name,
            (SELECT COUNT(*) FROM students s WHERE s.class_id = c.id AND s.status = 'active') AS n_students
     FROM classes c
     LEFT JOIN users u ON u.id = c.teacher_id
     WHERE c.school_id = ? ORDER BY c.name`,
    [sid]
  );
  const [subjects] = await pool.query("SELECT * FROM subjects WHERE school_id = ? ORDER BY name", [sid]);
  const [classSubjects] = await pool.query(
    `SELECT cs.id, cs.class_id, cs.subject_id, cs.teacher_id, s.name AS subject_name, u.full_name AS teacher_name
     FROM class_subjects cs
     JOIN subjects s ON s.id = cs.subject_id
     LEFT JOIN users u ON u.id = cs.teacher_id
     WHERE cs.school_id = ?`,
    [sid]
  );
  res.json({ classes, subjects, classSubjects });
});

app.post("/api/classes/:classId/subjects", async (req, res) => {
  const classId = Number(req.params.classId);
  const { subject_id, teacher_id = null } = req.body;
  const [result] = await pool.query(
    "INSERT INTO class_subjects (school_id, class_id, subject_id, teacher_id) VALUES (?, ?, ?, ?)",
    [req.user.schoolId, classId, Number(subject_id), teacher_id ? Number(teacher_id) : null]
  );
  await audit(req, "class_subject.add", `class #${classId} subject #${subject_id}`);
  res.status(201).json({ id: result.insertId });
});

app.post("/api/attendance", async (req, res) => {
  const { class_id, date, records = [] } = req.body;
  const sid = req.user.schoolId;
  if (!class_id || !date) return res.status(400).json({ message: "class_id and date are required" });

  const allowed = new Set(["present", "absent", "late"]);
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    for (const r of records) {
      const status = allowed.has(r.status) ? r.status : "present";
      await conn.query(
        `INSERT INTO attendance (school_id, student_id, class_id, att_date, status)
         VALUES (?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE status = VALUES(status), class_id = VALUES(class_id)`,
        [sid, Number(r.student_id), Number(class_id), date, status]
      );
    }
    await conn.commit();
    await audit(req, "attendance.save", `class #${class_id} ${date}`);
    res.json({ ok: true, count: records.length });
  } catch (err) {
    await conn.rollback();
    res.status(500).json({ message: err.message });
  } finally {
    conn.release();
  }
});

app.get("/api/balances", async (req, res) => {
  const sid = req.user.schoolId;
  const termId = Number(req.query.term_id);
  const classId = Number(req.query.class_id || 0);
  if (!termId) return res.status(400).json({ message: "term_id is required" });

  const classClause = classId ? " AND s.class_id = ?" : "";
  const [rows] = await pool.query(
    `SELECT
       s.id, s.admission_no, s.full_name, c.name AS class_name,
       COALESCE((
         SELECT SUM(f.amount) FROM fees f
         WHERE f.school_id = s.school_id AND f.term_id = ?
           AND (f.class_id IS NULL OR f.class_id = s.class_id)
       ), 0) AS billed,
       COALESCE((
         SELECT SUM(p.amount) FROM payments p
         WHERE p.school_id = s.school_id AND p.term_id = ? AND p.student_id = s.id
       ), 0) AS paid
     FROM students s
     LEFT JOIN classes c ON c.id = s.class_id
     WHERE s.school_id = ? AND s.status = 'active'${classClause}
     ORDER BY s.full_name`,
    [termId, termId, sid, ...(classId ? [classId] : [])]
  );

  res.json(
    rows.map((r) => {
      const billed = Number(r.billed);
      const paid = Number(r.paid);
      const balance = Number((billed - paid).toFixed(2));
      return { ...r, billed, paid, balance };
    })
  );
});

app.get("/api/exams", async (req, res) => {
  const sid = req.user.schoolId;
  const termId = Number(req.query.term_id || 0);
  const sql = `
    SELECT e.*, c.name AS class_name, s.name AS subject_name
    FROM exams e
    JOIN classes c ON c.id = e.class_id
    JOIN subjects s ON s.id = e.subject_id
    WHERE e.school_id = ? ${termId ? "AND e.term_id = ?" : ""}
    ORDER BY e.id DESC`;
  const [rows] = await pool.query(sql, termId ? [sid, termId] : [sid]);
  res.json(rows);
});

app.post("/api/exams", async (req, res) => {
  const { term_id, class_id, subject_id, name, type = "class", max_score = 100 } = req.body;
  if (!name || Number(max_score) <= 0) {
    return res.status(400).json({ message: "Valid name and max_score are required" });
  }
  const examType = type === "exam" ? "exam" : "class";
  const [result] = await pool.query(
    `INSERT INTO exams (school_id, term_id, class_id, subject_id, name, type, max_score)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [req.user.schoolId, Number(term_id), Number(class_id), Number(subject_id), String(name).trim(), examType, Number(max_score)]
  );
  await audit(req, "exam.create", `${String(name).trim()} (${examType})`);
  res.status(201).json({ id: result.insertId });
});

app.get("/api/audit", async (req, res) => {
  const q = String(req.query.q || "").trim();
  const params = [req.user.schoolId];
  let filter = "";
  if (q) {
    filter = " AND (a.action LIKE ? OR a.detail LIKE ? OR u.full_name LIKE ?)";
    params.push(`%${q}%`, `%${q}%`, `%${q}%`);
  }
  const [rows] = await pool.query(
    `SELECT a.*, u.full_name
     FROM audit_logs a LEFT JOIN users u ON u.id = a.user_id
     WHERE a.school_id = ?${filter}
     ORDER BY a.id DESC LIMIT 500`,
    params
  );
  res.json(rows);
});

const port = Number(process.env.PORT || 4000);
app.listen(port, () => console.log(`Scholaris API listening on http://localhost:${port}`));

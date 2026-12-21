import React, { useMemo, useState } from "react";

const INITIAL_DATA = {
  school: { name: "Scholaris Demo School", currency: "GHS" },
  years: [{ id: 1, name: "2026/2027", is_current: true }],
  terms: [{ id: 1, year_id: 1, name: "Term 1", is_current: true }],
  classes: [
    { id: 1, name: "Basic 4", teacher_name: "Kofi Mensah" },
    { id: 2, name: "Basic 5", teacher_name: "Ama Boateng" }
  ],
  subjects: [
    { id: 1, name: "Mathematics", code: "MATH" },
    { id: 2, name: "English Language", code: "ENG" },
    { id: 3, name: "Integrated Science", code: "SCI" }
  ],
  teachers: [
    { id: 101, name: "Kofi Mensah" },
    { id: 102, name: "Ama Boateng" }
  ],
  classSubjects: [
    { id: 1, class_id: 1, subject_id: 1, teacher_id: 101 }
  ],
  students: [
    { id: 1, admission_no: "ADM001", full_name: "Kwame Mensah", class_id: 1, status: "active" },
    { id: 2, admission_no: "ADM002", full_name: "Akua Owusu", class_id: 1, status: "active" },
    { id: 3, admission_no: "ADM003", full_name: "Yaw Boateng", class_id: 2, status: "active" }
  ],
  fees: [{ id: 1, term_id: 1, class_id: null, name: "Tuition", amount: 600 }],
  payments: [
    { id: 1, student_id: 1, term_id: 1, amount: 600 },
    { id: 2, student_id: 2, term_id: 1, amount: 350 },
    { id: 3, student_id: 3, term_id: 1, amount: 600 }
  ],
  exams: [
    { id: 1, term_id: 1, class_id: 1, subject: "Mathematics", name: "Quiz 1", type: "class", max_score: 20 }
  ],
  auditLogs: [
    { id: 1, created_at: "2026-12-15 09:00:00", user: "Admin", action: "system.init", detail: "Seeded demo data" }
  ]
};

export default function App() {
  const [page, setPage] = useState("dashboard");
  const [db, setDb] = useState(INITIAL_DATA);
  const [selectedClassId, setSelectedClassId] = useState(1);
  const [attClassId, setAttClassId] = useState(1);
  const [attDate, setAttDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [attendance, setAttendance] = useState({});
  const [balanceFilter, setBalanceFilter] = useState("");
  const [auditQuery, setAuditQuery] = useState("");

  const activeTerm = db.terms.find((t) => t.is_current) || db.terms[0] || null;
  const fmtMoney = (n) => `${db.school.currency} ${Number(n || 0).toFixed(2)}`;

  const pushAudit = (action, detail = "") =>
    setDb((prev) => ({
      ...prev,
      auditLogs: [
        {
          id: Date.now(),
          created_at: new Date().toISOString().replace("T", " ").slice(0, 19),
          user: "Admin",
          action,
          detail
        },
        ...prev.auditLogs
      ]
    }));

  const balances = useMemo(() => {
    if (!activeTerm) return [];
    const termFees = db.fees.filter((f) => f.term_id === activeTerm.id);
    return db.students
      .filter((s) => s.status === "active")
      .map((s) => {
        const billed = termFees
          .filter((f) => f.class_id === null || f.class_id === s.class_id)
          .reduce((acc, f) => acc + Number(f.amount), 0);
        const paid = db.payments
          .filter((p) => p.term_id === activeTerm.id && p.student_id === s.id)
          .reduce((acc, p) => acc + Number(p.amount), 0);
        const balance = billed - paid;
        const status = balance > 0.004 ? "owing" : balance < -0.004 ? "overpaid" : "paid";
        const cls = db.classes.find((c) => c.id === s.class_id);
        return { ...s, class_name: cls ? cls.name : "—", billed, paid, balance, status };
      })
      .filter((r) => !balanceFilter || r.status === balanceFilter);
  }, [db, activeTerm, balanceFilter]);

  function handleAddYear(e) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const name = String(fd.get("name") || "").trim();
    if (!name) return;
    setDb((prev) => ({
      ...prev,
      years: [{ id: Date.now(), name, is_current: false }, ...prev.years]
    }));
    pushAudit("year.create", name);
    e.currentTarget.reset();
  }

  function handleAssignSubject(e) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const subject_id = Number(fd.get("subject_id"));
    const teacher_id = Number(fd.get("teacher_id")) || null;
    if (db.classSubjects.some((cs) => cs.class_id === selectedClassId && cs.subject_id === subject_id)) return;

    setDb((prev) => ({
      ...prev,
      classSubjects: [...prev.classSubjects, { id: Date.now(), class_id: selectedClassId, subject_id, teacher_id }]
    }));
    pushAudit("class_subject.add", `class #${selectedClassId} subject #${subject_id}`);
    e.currentTarget.reset();
  }

  function handleAddExam(e) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const name = String(fd.get("name") || "").trim();
    setDb((prev) => ({
      ...prev,
      exams: [
        ...prev.exams,
        {
          id: Date.now(),
          term_id: activeTerm ? activeTerm.id : 1,
          class_id: Number(fd.get("class_id")),
          subject: String(fd.get("subject") || "").trim(),
          name,
          type: String(fd.get("type") || "class"),
          max_score: Number(fd.get("max_score") || 100)
        }
      ]
    }));
    pushAudit("exam.create", name);
    e.currentTarget.reset();
  }

  function handleDownloadBackup() {
    pushAudit("backup.download", "react snapshot");
    const sql = [
      `-- Scholaris backup (${new Date().toISOString()})`,
      ...db.classes.map((c) => `INSERT INTO classes (id, name) VALUES (${c.id}, '${c.name.replace(/'/g, "''")}');`)
    ].join("\n");
    const blob = new Blob([sql + "\n"], { type: "application/sql;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `scholaris-backup-${Date.now()}.sql`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const tabs = ["dashboard", "academic", "classes", "attendance", "balances", "exams", "audit", "backup"];

  return (
    <div style={{ fontFamily: "system-ui, sans-serif", maxWidth: 1080, margin: "0 auto", padding: "1rem" }}>
      <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "1rem", flexWrap: "wrap", marginBottom: "1rem" }}>
        <strong>Scholaris</strong>
        <nav style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
          {tabs.map((tab) => (
            <button
              key={tab}
              onClick={() => setPage(tab)}
              style={{
                padding: "0.4rem 0.75rem",
                borderRadius: 6,
                border: "1px solid #cbd5e1",
                background: page === tab ? "#1d4ed8" : "#fff",
                color: page === tab ? "#fff" : "#0f172a",
                cursor: "pointer"
              }}
            >
              {tab[0].toUpperCase() + tab.slice(1)}
            </button>
          ))}
        </nav>
        <span>{activeTerm ? `${db.school.name} · ${activeTerm.name}` : db.school.name}</span>
      </header>

      {page === "dashboard" && (
        <section style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "0.75rem" }}>
          <div style={{ border: "1px solid #e2e8f0", borderRadius: 8, padding: "1rem" }}>
            <div>Students</div>
            <h2>{db.students.filter((s) => s.status === "active").length}</h2>
          </div>
          <div style={{ border: "1px solid #e2e8f0", borderRadius: 8, padding: "1rem" }}>
            <div>Classes</div>
            <h2>{db.classes.length}</h2>
          </div>
          <div style={{ border: "1px solid #e2e8f0", borderRadius: 8, padding: "1rem" }}>
            <div>Collected</div>
            <h2>{fmtMoney(db.payments.reduce((a, b) => a + b.amount, 0))}</h2>
          </div>
        </section>
      )}

      {page === "academic" && (
        <section style={{ border: "1px solid #e2e8f0", borderRadius: 8, padding: "1rem" }}>
          <h2>Academic Years</h2>
          <form onSubmit={handleAddYear} style={{ display: "flex", gap: "0.5rem", marginBottom: "1rem" }}>
            <input name="name" placeholder="2027/2028" required />
            <button type="submit">Add year</button>
          </form>
          <ul>
            {db.years.map((y) => (
              <li key={y.id}>
                {y.name} {y.is_current && <strong>(Current)</strong>}
              </li>
            ))}
          </ul>
        </section>
      )}

      {page === "classes" && (
        <section style={{ border: "1px solid #e2e8f0", borderRadius: 8, padding: "1rem" }}>
          <h2>Classes &amp; Subjects</h2>
          <select value={selectedClassId} onChange={(e) => setSelectedClassId(Number(e.target.value))} style={{ marginBottom: "0.75rem" }}>
            {db.classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <form onSubmit={handleAssignSubject} style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", marginBottom: "1rem" }}>
            <select name="subject_id">
              {db.subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
            <select name="teacher_id">
              <option value="">— no teacher —</option>
              {db.teachers.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
            <button type="submit">Assign subject</button>
          </form>
          <ul>
            {db.classSubjects.filter((cs) => cs.class_id === selectedClassId).map((cs) => {
              const sub = db.subjects.find((s) => s.id === cs.subject_id);
              const tch = db.teachers.find((t) => t.id === cs.teacher_id);
              return (
                <li key={cs.id}>
                  {sub ? sub.name : ""} — {tch ? tch.name : "Unassigned"}
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {page === "attendance" && (
        <section style={{ border: "1px solid #e2e8f0", borderRadius: 8, padding: "1rem" }}>
          <h2>Attendance</h2>
          <div style={{ display: "flex", gap: "0.75rem", marginBottom: "1rem" }}>
            <select value={attClassId} onChange={(e) => setAttClassId(Number(e.target.value))}>
              {db.classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <input type="date" value={attDate} onChange={(e) => setAttDate(e.target.value)} />
          </div>
          <table width="100%" cellPadding="6">
            <thead>
              <tr><th align="left">Student</th><th align="left">Status</th></tr>
            </thead>
            <tbody>
              {db.students.filter((s) => s.class_id === attClassId && s.status === "active").map((s) => {
                const key = `${attClassId}_${attDate}_${s.id}`;
                const val = attendance[key] || "present";
                return (
                  <tr key={s.id}>
                    <td>{s.full_name}</td>
                    <td>
                      <select
                        value={val}
                        onChange={(e) => setAttendance((prev) => ({ ...prev, [key]: e.target.value }))}
                      >
                        <option value="present">Present</option>
                        <option value="late">Late</option>
                        <option value="absent">Absent</option>
                      </select>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>
      )}

      {page === "balances" && (
        <section style={{ border: "1px solid #e2e8f0", borderRadius: 8, padding: "1rem" }}>
          <h2>Fee Balances</h2>
          <select value={balanceFilter} onChange={(e) => setBalanceFilter(e.target.value)} style={{ marginBottom: "0.75rem" }}>
            <option value="">Everyone</option>
            <option value="owing">Owes</option>
            <option value="paid">Fully paid</option>
            <option value="overpaid">Overpaid</option>
          </select>
          <table width="100%" cellPadding="6">
            <thead>
              <tr>
                <th align="left">Adm. No</th>
                <th align="left">Student</th>
                <th align="left">Class</th>
                <th align="right">Billed</th>
                <th align="right">Paid</th>
                <th align="right">Balance</th>
              </tr>
            </thead>
            <tbody>
              {balances.map((r) => (
                <tr key={r.id}>
                  <td>{r.admission_no}</td>
                  <td>{r.full_name}</td>
                  <td>{r.class_name}</td>
                  <td align="right">{fmtMoney(r.billed)}</td>
                  <td align="right">{fmtMoney(r.paid)}</td>
                  <td align="right">{fmtMoney(r.balance)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {page === "exams" && (
        <section style={{ border: "1px solid #e2e8f0", borderRadius: 8, padding: "1rem" }}>
          <h2>Class Scores &amp; Exams</h2>
          <form onSubmit={handleAddExam} style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", marginBottom: "1rem" }}>
            <select name="class_id">
              {db.classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <input name="subject" placeholder="Subject" required />
            <input name="name" placeholder="Assessment name" required />
            <select name="type">
              <option value="class">Class score</option>
              <option value="exam">Exam</option>
            </select>
            <input type="number" name="max_score" defaultValue="100" min="1" step="0.01" required />
            <button type="submit">Create</button>
          </form>
          <ul>
            {db.exams.map((ex) => {
              const cls = db.classes.find((c) => c.id === ex.class_id);
              return (
                <li key={ex.id}>
                  {cls ? cls.name : ""} — {ex.subject}: {ex.name} ({ex.type}, max {ex.max_score})
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {page === "audit" && (
        <section style={{ border: "1px solid #e2e8f0", borderRadius: 8, padding: "1rem" }}>
          <h2>Audit Log</h2>
          <input
            value={auditQuery}
            onChange={(e) => setAuditQuery(e.target.value)}
            placeholder="Filter logs..."
            style={{ marginBottom: "0.75rem" }}
          />
          <ul>
            {db.auditLogs
              .filter((r) => !auditQuery || `${r.user} ${r.action} ${r.detail}`.toLowerCase().includes(auditQuery.toLowerCase()))
              .map((r) => (
                <li key={r.id}>
                  [{r.created_at}] <strong>{r.action}</strong> — {r.detail} ({r.user})
                </li>
              ))}
          </ul>
        </section>
      )}

      {page === "backup" && (
        <section style={{ border: "1px solid #e2e8f0", borderRadius: 8, padding: "1rem" }}>
          <h2>Backup</h2>
          <button onClick={handleDownloadBackup}>Download SQL backup</button>
        </section>
      )}
    </div>
  );
}

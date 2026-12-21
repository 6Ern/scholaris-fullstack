const PAGES = ["dashboard", "academic", "classes", "attendance", "balances", "exams", "audit", "backup"];

const state = {
  page: "dashboard",
  school: { name: "Scholaris Demo School", currency: "GHS" },
  years: [
    { id: 1, name: "2026/2027", start_date: "2026-09-01", end_date: "2027-07-31", is_current: true }
  ],
  terms: [
    { id: 1, year_id: 1, name: "Term 1", start_date: "2026-09-08", end_date: "2026-12-18", is_current: true }
  ],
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
    { id: 1, class_id: 1, subject_id: 1, teacher_id: 101 },
    { id: 2, class_id: 1, subject_id: 2, teacher_id: 102 }
  ],
  students: [
    { id: 1, admission_no: "ADM001", full_name: "Kwame Mensah", class_id: 1, status: "active" },
    { id: 2, admission_no: "ADM002", full_name: "Akua Owusu", class_id: 1, status: "active" },
    { id: 3, admission_no: "ADM003", full_name: "Yaw Boateng", class_id: 2, status: "active" }
  ],
  attendance: {},
  fees: [
    { id: 1, term_id: 1, class_id: null, name: "Tuition", amount: 600 }
  ],
  payments: [
    { id: 1, student_id: 1, term_id: 1, amount: 600, method: "mobile_money", paid_at: "2026-10-02" },
    { id: 2, student_id: 2, term_id: 1, amount: 350, method: "cash", paid_at: "2026-10-05" },
    { id: 3, student_id: 3, term_id: 1, amount: 600, method: "bank", paid_at: "2026-10-06" }
  ],
  exams: [
    { id: 1, term_id: 1, class_id: 1, subject: "Mathematics", name: "Quiz 1", type: "class", max_score: 20 },
    { id: 2, term_id: 1, class_id: 2, subject: "English Language", name: "End of Term Exam", type: "exam", max_score: 100 }
  ],
  auditLogs: [
    { id: 1, created_at: "2026-12-15 09:00:00", user: "Admin", action: "system.init", detail: "Seeded demo data" }
  ],
  selectedClassId: 1,
  attClassId: 1,
  attDate: new Date().toISOString().slice(0, 10),
  balanceFilter: "",
  auditQuery: ""
};

const money = (n) => `${state.school.currency} ${Number(n || 0).toFixed(2)}`;
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));

function logAudit(action, detail = "") {
  state.auditLogs.unshift({
    id: Date.now(),
    created_at: new Date().toISOString().replace("T", " ").slice(0, 19),
    user: "Admin",
    action,
    detail
  });
}

function currentTerm() {
  return state.terms.find((t) => t.is_current) || state.terms[0] || null;
}

function getBalances(termId) {
  const termFees = state.fees.filter((f) => f.term_id === termId);
  return state.students
    .filter((s) => s.status === "active")
    .map((s) => {
      const billed = termFees
        .filter((f) => f.class_id === null || f.class_id === s.class_id)
        .reduce((sum, f) => sum + Number(f.amount), 0);
      const paid = state.payments
        .filter((p) => p.term_id === termId && p.student_id === s.id)
        .reduce((sum, p) => sum + Number(p.amount), 0);
      const balance = billed - paid;
      const cls = state.classes.find((c) => c.id === s.class_id);
      const status = balance > 0.004 ? "owing" : balance < -0.004 ? "overpaid" : "paid";
      return { ...s, class_name: cls ? cls.name : "—", billed, paid, balance, status };
    });
}

function renderNav() {
  const term = currentTerm();
  document.getElementById("term-pill").textContent = term ? `${state.school.name} · ${term.name}` : state.school.name;
  document.getElementById("nav").innerHTML = PAGES.map(
    (p) => `<button class="${state.page === p ? "active" : ""}" onclick="navigate('${p}')">${p[0].toUpperCase() + p.slice(1)}</button>`
  ).join("");
}

function navigate(page) {
  state.page = page;
  render();
}

function renderDashboard() {
  const term = currentTerm();
  const collected = term
    ? state.payments.filter((p) => p.term_id === term.id).reduce((a, b) => a + b.amount, 0)
    : 0;
  return `
    <h1>Dashboard</h1>
    <div class="stats">
      <div class="card"><div class="muted">Active Students</div><h2>${state.students.filter((s) => s.status === "active").length}</h2></div>
      <div class="card"><div class="muted">Classes</div><h2>${state.classes.length}</h2></div>
      <div class="card"><div class="muted">Assessments</div><h2>${state.exams.length}</h2></div>
      <div class="card"><div class="muted">Fees Collected</div><h2>${money(collected)}</h2></div>
    </div>
  `;
}

function renderAcademic() {
  return `
    <h1>Academic Years &amp; Terms</h1>
    <div class="grid2">
      <div class="card">
        <h2>Add Academic Year</h2>
        <form onsubmit="addYear(event)">
          <div class="grid3">
            <div><label>Name</label><input name="name" placeholder="2027/2028" required /></div>
            <div><label>Starts</label><input type="date" name="start_date" /></div>
            <div><label>Ends</label><input type="date" name="end_date" /></div>
          </div>
          <button class="btn sm" style="margin-top:.6rem">Add year</button>
        </form>
        <table>
          <thead><tr><th>Year</th><th>Status</th><th></th></tr></thead>
          <tbody>
            ${state.years.map((y) => `
              <tr>
                <td>${esc(y.name)}</td>
                <td>${y.is_current ? '<span class="ok">Current</span>' : `<button class="btn ghost sm" onclick="setCurrentYear(${y.id})">Make current</button>`}</td>
                <td class="row-actions"><button class="btn danger sm" onclick="deleteYear(${y.id})">Delete</button></td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>

      <div class="card">
        <h2>Add Term</h2>
        <form onsubmit="addTerm(event)">
          <div class="grid2">
            <div><label>Academic Year</label><select name="year_id">${state.years.map((y) => `<option value="${y.id}">${esc(y.name)}</option>`).join("")}</select></div>
            <div><label>Term Name</label><input name="name" placeholder="Term 2" required /></div>
          </div>
          <button class="btn sm" style="margin-top:.6rem">Add term</button>
        </form>
        <table>
          <thead><tr><th>Term</th><th>Status</th></tr></thead>
          <tbody>
            ${state.terms.map((t) => {
              const yr = state.years.find((y) => y.id === t.year_id);
              return `<tr>
                <td>${esc(yr ? yr.name : "")} — ${esc(t.name)}</td>
                <td>${t.is_current ? '<span class="ok">Current</span>' : `<button class="btn ghost sm" onclick="setCurrentTerm(${t.id})">Make current</button>`}</td>
              </tr>`;
            }).join("")}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

function renderClasses() {
  const cls = state.classes.find((c) => c.id === Number(state.selectedClassId)) || state.classes[0];
  const assigned = cls ? state.classSubjects.filter((cs) => cs.class_id === cls.id) : [];

  return `
    <h1>Classes &amp; Subjects</h1>
    <div class="card">
      <h2>Add Class</h2>
      <form onsubmit="addClass(event)" class="grid3">
        <div><label>Class Name</label><input name="name" placeholder="Basic 6" required /></div>
        <div><label>Form Teacher</label><input name="teacher_name" placeholder="Optional" /></div>
        <div style="display:flex;align-items:flex-end"><button class="btn sm">Add class</button></div>
      </form>
    </div>
    <div class="card">
      <table>
        <thead><tr><th>Class</th><th>Form Teacher</th><th>Students</th><th></th></tr></thead>
        <tbody>
          ${state.classes.map((c) => {
            const count = state.students.filter((s) => s.class_id === c.id && s.status === "active").length;
            return `<tr>
              <td>${esc(c.name)}</td>
              <td>${esc(c.teacher_name || "—")}</td>
              <td>${count}</td>
              <td class="row-actions">
                <button class="btn ghost sm" onclick="state.selectedClassId=${c.id};render()">Subjects</button>
                <button class="btn danger sm" onclick="deleteClass(${c.id})">Delete</button>
              </td>
            </tr>`;
          }).join("")}
        </tbody>
      </table>
    </div>
    ${cls ? `
    <div class="card">
      <h2>Subjects in ${esc(cls.name)}</h2>
      <form onsubmit="assignSubjectToClass(event)" class="grid3">
        <div>
          <label>Subject</label>
          <select name="subject_id">
            ${state.subjects.map((s) => `<option value="${s.id}">${esc(s.name)}</option>`).join("")}
          </select>
        </div>
        <div>
          <label>Teacher</label>
          <select name="teacher_id">
            <option value="">— none —</option>
            ${state.teachers.map((t) => `<option value="${t.id}">${esc(t.name)}</option>`).join("")}
          </select>
        </div>
        <div style="display:flex;align-items:flex-end"><button class="btn sm">Assign</button></div>
      </form>
      <table>
        <thead><tr><th>Subject</th><th>Teacher</th><th></th></tr></thead>
        <tbody>
          ${assigned.map((cs) => {
            const sub = state.subjects.find((s) => s.id === cs.subject_id);
            const tch = state.teachers.find((t) => t.id === cs.teacher_id);
            return `<tr>
              <td>${esc(sub ? sub.name : "")}</td>
              <td>${esc(tch ? tch.name : "—")}</td>
              <td class="row-actions"><button class="btn danger sm" onclick="removeClassSubject(${cs.id})">Remove</button></td>
            </tr>`;
          }).join("") || `<tr><td colspan="3" class="muted">No subjects assigned yet.</td></tr>`}
        </tbody>
      </table>
    </div>` : ""}
  `;
}

function renderAttendance() {
  const classStudents = state.students.filter((s) => s.class_id === Number(state.attClassId) && s.status === "active");
  return `
    <h1>Attendance</h1>
    <div class="card grid2">
      <div>
        <label>Class</label>
        <select onchange="state.attClassId=Number(this.value);render()">
          ${state.classes.map((c) => `<option value="${c.id}" ${c.id === Number(state.attClassId) ? "selected" : ""}>${esc(c.name)}</option>`).join("")}
        </select>
      </div>
      <div>
        <label>Date</label>
        <input type="date" value="${esc(state.attDate)}" onchange="state.attDate=this.value;render()" />
      </div>
    </div>
    <form class="card" onsubmit="saveAttendance(event)">
      <table>
        <thead><tr><th>Adm. No</th><th>Student</th><th>Present</th><th>Late</th><th>Absent</th></tr></thead>
        <tbody>
          ${classStudents.map((s) => {
            const key = `${state.attClassId}_${state.attDate}_${s.id}`;
            const cur = state.attendance[key] || "present";
            return `<tr>
              <td>${esc(s.admission_no)}</td>
              <td>${esc(s.full_name)}</td>
              ${["present", "late", "absent"].map((st) => `<td><input type="radio" name="st_${s.id}" value="${st}" ${cur === st ? "checked" : ""} /></td>`).join("")}
            </tr>`;
          }).join("")}
        </tbody>
      </table>
      <button class="btn sm" style="margin-top:.75rem">Save attendance</button>
    </form>
  `;
}

function renderBalances() {
  const term = currentTerm();
  const rows = term ? getBalances(term.id).filter((r) => !state.balanceFilter || r.status === state.balanceFilter) : [];
  return `
    <h1>Fee Balances</h1>
    <div class="card">
      <label style="max-width:240px">Filter by Status</label>
      <select style="max-width:240px" onchange="state.balanceFilter=this.value;render()">
        <option value="" ${!state.balanceFilter ? "selected" : ""}>Everyone</option>
        <option value="owing" ${state.balanceFilter === "owing" ? "selected" : ""}>Owes</option>
        <option value="paid" ${state.balanceFilter === "paid" ? "selected" : ""}>Fully paid</option>
        <option value="overpaid" ${state.balanceFilter === "overpaid" ? "selected" : ""}>Overpaid</option>
      </select>
      <table>
        <thead><tr><th>Adm. No</th><th>Student</th><th>Class</th><th class="num">Billed</th><th class="num">Paid</th><th class="num">Balance</th><th>Status</th></tr></thead>
        <tbody>
          ${rows.map((r) => `
            <tr>
              <td>${esc(r.admission_no)}</td>
              <td>${esc(r.full_name)}</td>
              <td>${esc(r.class_name)}</td>
              <td class="num">${money(r.billed)}</td>
              <td class="num">${money(r.paid)}</td>
              <td class="num ${r.balance > 0 ? "bad" : "ok"}">${money(r.balance)}</td>
              <td>${r.status}</td>
            </tr>
          `).join("")}
        </tbody>
      </table>
    </div>
  `;
}

function renderExams() {
  return `
    <h1>Class Scores &amp; Exams</h1>
    <form class="card grid3" onsubmit="addExam(event)">
      <div><label>Class</label><select name="class_id">${state.classes.map((c) => `<option value="${c.id}">${esc(c.name)}</option>`).join("")}</select></div>
      <div><label>Subject</label><input name="subject" placeholder="Mathematics" required /></div>
      <div><label>Assessment Name</label><input name="name" placeholder="Quiz 2" required /></div>
      <div><label>Type</label><select name="type"><option value="class">Class score</option><option value="exam">Exam</option></select></div>
      <div><label>Max Score</label><input type="number" name="max_score" value="20" min="1" step="0.01" required /></div>
      <div style="display:flex;align-items:flex-end"><button class="btn sm">Create</button></div>
    </form>
    <div class="card">
      <table>
        <thead><tr><th>Class</th><th>Subject</th><th>Name</th><th>Type</th><th class="num">Max</th><th></th></tr></thead>
        <tbody>
          ${state.exams.map((e) => {
            const cls = state.classes.find((c) => c.id === e.class_id);
            return `<tr>
              <td>${esc(cls ? cls.name : "")}</td>
              <td>${esc(e.subject)}</td>
              <td>${esc(e.name)}</td>
              <td>${e.type === "exam" ? "Exam" : "Class score"}</td>
              <td class="num">${e.max_score}</td>
              <td class="row-actions"><button class="btn danger sm" onclick="deleteExam(${e.id})">Delete</button></td>
            </tr>`;
          }).join("")}
        </tbody>
      </table>
    </div>
  `;
}

function renderAudit() {
  const q = state.auditQuery.trim().toLowerCase();
  const rows = state.auditLogs.filter(
    (r) => !q || `${r.user} ${r.action} ${r.detail}`.toLowerCase().includes(q)
  );
  return `
    <h1>Audit Log</h1>
    <div class="card">
      <label style="max-width:280px">Filter</label>
      <input style="max-width:280px" value="${esc(state.auditQuery)}" oninput="state.auditQuery=this.value;render()" placeholder="user, action or detail" />
      <table>
        <thead><tr><th>When</th><th>User</th><th>Action</th><th>Detail</th></tr></thead>
        <tbody>
          ${rows.map((r) => `
            <tr>
              <td>${esc(r.created_at)}</td>
              <td>${esc(r.user)}</td>
              <td><strong>${esc(r.action)}</strong></td>
              <td>${esc(r.detail)}</td>
            </tr>
          `).join("") || `<tr><td colspan="4" class="muted">No activity recorded yet.</td></tr>`}
        </tbody>
      </table>
    </div>
  `;
}

function downloadBackupSql() {
  logAudit("backup.download", "client snapshot");
  const lines = [
    `-- Scholaris snapshot (${new Date().toISOString()})`,
    "SET NAMES utf8mb4;",
    ...state.classes.map((c) => `INSERT INTO classes (id, name) VALUES (${c.id}, '${c.name.replace(/'/g, "''")}');`),
    ...state.classSubjects.map((cs) => `INSERT INTO class_subjects (id, class_id, subject_id, teacher_id) VALUES (${cs.id}, ${cs.class_id}, ${cs.subject_id}, ${cs.teacher_id ?? "NULL"});`)
  ];
  const blob = new Blob([lines.join("
") + "
"], { type: "application/sql;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `scholaris-backup-${Date.now()}.sql`;
  a.click();
  URL.revokeObjectURL(url);
  render();
}

function renderBackup() {
  const last = state.auditLogs.find((r) => r.action === "backup.download");
  return `
    <h1>Backup</h1>
    <div class="card">
      <h2>Download a backup of your school's data</h2>
      <p class="muted">Last backup: ${last ? esc(last.created_at) : "never"}</p>
      <button class="btn" onclick="downloadBackupSql()">Download backup now</button>
    </div>
  `;
}

function addYear(ev) {
  ev.preventDefault();
  const fd = new FormData(ev.target);
  const name = fd.get("name").trim();
  state.years.unshift({ id: Date.now(), name, start_date: fd.get("start_date"), end_date: fd.get("end_date"), is_current: false });
  logAudit("year.create", name);
  render();
}
function setCurrentYear(id) { state.years.forEach((y) => (y.is_current = y.id === id)); logAudit("year.current", `#${id}`); render(); }
function deleteYear(id) { state.years = state.years.filter((y) => y.id !== id); logAudit("year.delete", `#${id}`); render(); }

function addTerm(ev) {
  ev.preventDefault();
  const fd = new FormData(ev.target);
  const name = fd.get("name").trim();
  state.terms.push({ id: Date.now(), year_id: Number(fd.get("year_id")), name, is_current: false });
  logAudit("term.create", name);
  render();
}
function setCurrentTerm(id) { state.terms.forEach((t) => (t.is_current = t.id === id)); logAudit("term.current", `#${id}`); render(); }

function addClass(ev) {
  ev.preventDefault();
  const fd = new FormData(ev.target);
  const name = fd.get("name").trim();
  state.classes.push({ id: Date.now(), name, teacher_name: fd.get("teacher_name").trim() });
  logAudit("class.create", name);
  render();
}
function deleteClass(id) { state.classes = state.classes.filter((c) => c.id !== id); logAudit("class.delete", `#${id}`); render(); }

function assignSubjectToClass(ev) {
  ev.preventDefault();
  const fd = new FormData(ev.target);
  const class_id = Number(state.selectedClassId);
  const subject_id = Number(fd.get("subject_id"));
  const teacher_id = Number(fd.get("teacher_id")) || null;
  if (state.classSubjects.some((cs) => cs.class_id === class_id && cs.subject_id === subject_id)) {
    return alert("That subject is already assigned to this class.");
  }
  state.classSubjects.push({ id: Date.now(), class_id, subject_id, teacher_id });
  logAudit("class_subject.add", `class #${class_id} subject #${subject_id}`);
  render();
}
function removeClassSubject(id) {
  state.classSubjects = state.classSubjects.filter((cs) => cs.id !== id);
  logAudit("class_subject.remove", `#${id}`);
  render();
}

function saveAttendance(ev) {
  ev.preventDefault();
  const fd = new FormData(ev.target);
  state.students
    .filter((s) => s.class_id === Number(state.attClassId) && s.status === "active")
    .forEach((s) => {
      state.attendance[`${state.attClassId}_${state.attDate}_${s.id}`] = fd.get(`st_${s.id}`) || "present";
    });
  logAudit("attendance.save", `class #${state.attClassId} ${state.attDate}`);
  alert("Attendance saved.");
  render();
}

function addExam(ev) {
  ev.preventDefault();
  const fd = new FormData(ev.target);
  const term = currentTerm();
  const name = fd.get("name").trim();
  state.exams.push({
    id: Date.now(),
    term_id: term ? term.id : 1,
    class_id: Number(fd.get("class_id")),
    subject: fd.get("subject").trim(),
    name,
    type: fd.get("type"),
    max_score: Number(fd.get("max_score"))
  });
  logAudit("exam.create", name);
  render();
}
function deleteExam(id) { state.exams = state.exams.filter((e) => e.id !== id); logAudit("exam.delete", `#${id}`); render(); }

function render() {
  renderNav();
  const views = {
    dashboard: renderDashboard,
    academic: renderAcademic,
    classes: renderClasses,
    attendance: renderAttendance,
    balances: renderBalances,
    exams: renderExams,
    audit: renderAudit,
    backup: renderBackup
  };
  document.getElementById("app").innerHTML = (views[state.page] || renderDashboard)();
}

render();

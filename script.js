/* =========================================================
   Student Management — static front-end logic
   Storage:
     • localStorage   -> registered users + student records (persist)
     • sessionStorage -> who is currently signed in (clears on tab close)
   No backend, no SQL server.
   ========================================================= */

const USERS_KEY    = "sms_users";
const STUDENTS_KEY = "sms_students";
const SESSION_KEY  = "sms_session";

// Built-in account that always works, plus seed data for the report.
const DEFAULT_USERS = [
  { username: "admin", password: "admin@123", name: "Administrator", email: "" },
];

/* ---------- tiny storage helpers (with safe fallback) ---------- */
const store = {
  get(key, fallback) {
    try { const v = localStorage.getItem(key); return v == null ? fallback : JSON.parse(v); }
    catch (e) { return fallback; }
  },
  set(key, val) { try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) {} },
};
const sess = {
  get(key) { try { return sessionStorage.getItem(key); } catch (e) { return null; } },
  set(key, val) { try { sessionStorage.setItem(key, val); } catch (e) {} },
  del(key) { try { sessionStorage.removeItem(key); } catch (e) {} },
};

/* ---------- seed users on first ever run ---------- */
if (store.get(USERS_KEY, null) === null) store.set(USERS_KEY, DEFAULT_USERS);

// The username of whoever is signed in right now.
let currentUser = null;

const loadUsers = () => store.get(USERS_KEY, DEFAULT_USERS);
const saveUsers = (u) => store.set(USERS_KEY, u);
const findUser  = (name) => loadUsers().find(u => u.username.toLowerCase() === name.toLowerCase());

// Each user has their OWN private student list -> data is not shared.
const studentsKeyFor = (username) => STUDENTS_KEY + "_" + String(username).toLowerCase();
const genId = () => "s_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

function loadStudents(username) {
  const key = studentsKeyFor(username);
  // New users start with NO data. Records appear only after they add them.
  let list = store.get(key, []);
  // Make sure every record has a unique id (needed for edit/delete).
  let changed = false;
  list.forEach(s => { if (!s.id) { s.id = genId(); changed = true; } });
  if (changed) store.set(key, list);
  return list;
}
function saveStudents(username, list) { store.set(studentsKeyFor(username), list); }

/* ---------- element shortcuts ---------- */
const $ = (id) => document.getElementById(id);
const loginScreen    = $("login-screen");
const registerScreen = $("register-screen");
const app            = $("app");


/* ================= LOGIN ================= */
$("login-form").addEventListener("submit", function (e) {
  e.preventDefault();
  const username = $("login-username").value.trim();
  const password = $("login-password").value;
  const err = $("login-error");

  const user = findUser(username);
  if (user && user.password === password) {
    err.hidden = true;
    sess.set(SESSION_KEY, user.username);
    enterApp(user);
  } else {
    err.textContent = "Wrong username or password.";
    err.hidden = false;
  }
});


/* ================= REGISTER ================= */
$("register-form").addEventListener("submit", function (e) {
  e.preventDefault();
  const name     = $("reg-name").value.trim();
  const email    = $("reg-email").value.trim();
  const username = $("reg-username").value.trim();
  const password = $("reg-password").value;
  const confirm  = $("reg-confirm").value;
  const err = $("register-error");

  // validation
  if (!username || !password) {
    return showErr(err, "Username and password are required.");
  }
  if (password !== confirm) {
    return showErr(err, "Passwords do not match.");
  }
  if (findUser(username)) {
    return showErr(err, "That username is already taken. Try another.");
  }

  // save the new user to localStorage
  const users = loadUsers();
  users.push({ username, password, name, email });
  saveUsers(users);

  // back to login with a success note and the username pre-filled
  err.hidden = true;
  $("register-form").reset();
  showLogin();
  $("login-username").value = username;
  $("login-password").value = "";
  $("login-password").focus();
  const ok = $("login-success");
  ok.textContent = "Account created. Please sign in.";
  ok.hidden = false;
});

function showErr(el, msg) { el.textContent = msg; el.hidden = false; }


/* ================= SCREEN SWITCHING (auth) ================= */
$("go-register").addEventListener("click", (e) => { e.preventDefault(); showRegister(); });
$("go-login").addEventListener("click",   (e) => { e.preventDefault(); showLogin(); });

function showLogin() {
  app.hidden = true;
  registerScreen.hidden = true;
  loginScreen.hidden = false;
  $("login-error").hidden = true;
}
function showRegister() {
  app.hidden = true;
  loginScreen.hidden = true;
  registerScreen.hidden = false;
  $("register-error").hidden = true;
  $("login-success").hidden = true;
}
function enterApp(user) {
  currentUser = user.username;
  loginScreen.hidden = true;
  registerScreen.hidden = true;
  app.hidden = false;
  $("login-success").hidden = true;
  $("who").textContent = user.name || user.username;
  showScreen("home");
}


/* ================= LOGOUT ================= */
$("logout").addEventListener("click", function (e) {
  e.preventDefault();
  sess.del(SESSION_KEY);
  currentUser = null;
  $("login-form").reset();
  showLogin();
});


/* ================= IN-APP NAVIGATION ================= */
document.addEventListener("click", function (e) {
  const link = e.target.closest("[data-screen]");
  if (!link) return;
  e.preventDefault();
  showScreen(link.getAttribute("data-screen"));
});

function showScreen(name) {
  document.querySelectorAll(".screen").forEach(s => (s.hidden = true));
  const target = $(name);
  if (target) target.hidden = false;

  document.querySelectorAll(".topnav a[data-screen]").forEach(a => {
    a.classList.toggle("active", a.getAttribute("data-screen") === name);
  });

  if (name === "report") renderReport();
  if (name === "add" && !suppressAddReset) resetAddForm();
  window.scrollTo(0, 0);
}
// When openEditForm switches to the add screen, we don't want showScreen to
// wipe the values we're about to fill in. This flag suppresses that one reset.
let suppressAddReset = false;


/* ================= REPORT ================= */
function renderReport() {
  const body = $("report-body");
  const list = loadStudents(currentUser);
  if (!list.length) {
    body.innerHTML = `<tr><td colspan="7" class="empty-row">No students yet. Use “Add Student” to create one.</td></tr>`;
    return;
  }
  body.innerHTML = list.map(s => `
    <tr>
      <td class="mono">${esc(s.roll)}</td>
      <td class="strong">${esc(s.name)}</td>
      <td>${esc(s.email) || "—"}</td>
      <td>${esc(s.course) || "—"}</td>
      <td>${esc(s.year) || "—"}</td>
      <td>${esc(s.phone) || "—"}</td>
      <td class="actions-col">
        <button type="button" class="btn btn-small" data-edit="${esc(s.id)}">Edit</button>
        <button type="button" class="btn btn-small btn-danger" data-del="${esc(s.id)}">Delete</button>
      </td>
    </tr>
  `).join("");
}

// Edit / Delete clicks (event delegation on the table body).
$("report-body").addEventListener("click", function (e) {
  const editBtn = e.target.closest("[data-edit]");
  const delBtn  = e.target.closest("[data-del]");
  if (editBtn) openEditForm(editBtn.getAttribute("data-edit"));
  if (delBtn)  deleteStudent(delBtn.getAttribute("data-del"));
});

function deleteStudent(id) {
  const list = loadStudents(currentUser);
  const target = list.find(s => s.id === id);
  if (!target) return;
  if (!confirm(`Delete ${target.name}? This cannot be undone.`)) return;
  saveStudents(currentUser, list.filter(s => s.id !== id));
  renderReport();
}


/* ================= ADD / EDIT STUDENT ================= */
let editingId = null;   // null = adding new, otherwise = editing this id
const studentForm = $("student-form");
const fieldOf = (n) => studentForm.querySelector(`[name="${n}"]`);

// Put the form back into a clean "Add" state.
function resetAddForm() {
  editingId = null;
  studentForm.reset();
  $("add-title").textContent = "Add Student";
  $("add-eyebrow").textContent = "New record";
  $("student-submit").textContent = "Save";
  $("save-msg").hidden = true;
}

// Load a student into the form and switch to "Edit" state.
function openEditForm(id) {
  const student = loadStudents(currentUser).find(s => s.id === id);
  if (!student) return;
  suppressAddReset = true;
  showScreen("add");
  suppressAddReset = false;

  editingId = id;
  fieldOf("roll").value   = student.roll  || "";
  fieldOf("name").value   = student.name  || "";
  fieldOf("email").value  = student.email || "";
  fieldOf("phone").value  = student.phone || "";
  fieldOf("course").value = student.course || "";
  fieldOf("year").value   = student.year  || "";
  $("add-title").textContent = "Edit Student";
  $("add-eyebrow").textContent = "Update record";
  $("student-submit").textContent = "Update";
  $("save-msg").hidden = true;
}

studentForm.addEventListener("submit", function (e) {
  e.preventDefault();
  const get = (n) => (fieldOf(n).value || "").trim();
  const name = get("name");
  if (!name) return; // name required

  const list = loadStudents(currentUser);

  if (editingId) {
    // ---- update existing record ----
    const s = list.find(x => x.id === editingId);
    if (s) {
      s.roll = get("roll"); s.name = name; s.email = get("email");
      s.phone = get("phone"); s.course = get("course"); s.year = get("year");
    }
    saveStudents(currentUser, list);
  } else {
    // ---- add new record ----
    list.push({
      id: genId(),
      roll:   get("roll") || String(1000 + list.length + 1),
      name,
      email:  get("email"),
      course: get("course"),
      year:   get("year"),
      phone:  get("phone"),
    });
    saveStudents(currentUser, list);   // saved under THIS user only
  }

  // Show the report with the change applied.
  showScreen("report");
});


/* ================= EXPORT TO EXCEL ================= */
// Shape the current user's students into clean rows with friendly headers.
function buildExportRows(username) {
  return loadStudents(username).map(s => ({
    "Roll No": s.roll,
    "Name":    s.name,
    "Email":   s.email,
    "Course":  s.course,
    "Year":    s.year,
    "Phone":   s.phone,
  }));
}

function toCSV(rows) {
  if (!rows.length) return "";
  const headers = Object.keys(rows[0]);
  const escapeCell = (v) => {
    const str = String(v == null ? "" : v);
    return /[",\n]/.test(str) ? '"' + str.replace(/"/g, '""') + '"' : str;
  };
  const lines = [headers.join(",")];
  rows.forEach(r => lines.push(headers.map(h => escapeCell(r[h])).join(",")));
  return lines.join("\r\n");
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function exportToExcel() {
  const rows = buildExportRows(currentUser);
  if (!rows.length) {
    alert("There are no students to export yet.");
    return;
  }
  const fileBase = "student_report_" + String(currentUser).toLowerCase();

  // Preferred: a real .xlsx via the bundled SheetJS library.
  if (typeof XLSX !== "undefined") {
    const ws = XLSX.utils.json_to_sheet(rows);
    ws["!cols"] = [{ wch: 10 }, { wch: 22 }, { wch: 28 }, { wch: 16 }, { wch: 8 }, { wch: 14 }];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Students");
    XLSX.writeFile(wb, fileBase + ".xlsx");
    return;
  }

  // Fallback: CSV (opens in Excel) if the library didn't load.
  const blob = new Blob([toCSV(rows)], { type: "text/csv;charset=utf-8;" });
  downloadBlob(blob, fileBase + ".csv");
}

const exportBtn = $("export-excel");
if (exportBtn) exportBtn.addEventListener("click", exportToExcel);


/* ================= helper ================= */
function esc(str) {
  return String(str || "")
    .replace(/&/g, "&amp;").replace(/</g, "&lt;")
    .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}


/* ================= on page load: restore session ================= */
(function init() {
  const current = sess.get(SESSION_KEY);
  const user = current ? findUser(current) : null;
  if (user) enterApp(user);   // already signed in this session
  else showLogin();           // otherwise show login
})();

# Student Management — Static Project

Front-end-only student management app. Pure **HTML, CSS, JavaScript** — no
Python, no SQL server. Data lives in the browser:
- **localStorage** → registered users + each user's own student records
- **sessionStorage** → who is currently signed in

## How to run
Double-click **`index.html`** to open it in your browser.

## Accounts
- **Register** a new account from the login page → "Create an account".
- Built-in account: **admin / admin@123**.

## Features
- **Login / Register** — registered users can sign in; admin always works.
- **Empty start** — a new user's report is empty. Rows appear only after the
  user adds them.
- **Add Student** — form with Save; the record is stored for the signed-in user.
- **Report** — table of that user's students with **Edit** and **Delete** on
  each row.
  - **Edit** loads the record back into the form (button becomes "Update").
  - **Delete** removes the record after a confirmation.
- **Export to Excel** — downloads the report as a real **.xlsx**
  (`student_report_<username>.xlsx`) containing only the data columns
  (Roll No, Name, Email, Course, Year, Phone). Falls back to CSV if the
  Excel library is missing.

## Per-user data
Each account has its **own private student list**. If user **ABC** adds a
student, only ABC sees it — other users and admin do **not**.

## Where data lives
| Data             | Storage         | Shared between users?            |
|------------------|-----------------|----------------------------------|
| Registered users | localStorage    | account list shared; logins per-account |
| Student records  | localStorage    | **No — private** (`sms_students_<user>`) |
| Current sign-in  | sessionStorage  | No                               |

## Reset everything
Open the browser console (F12) and run:
```
localStorage.clear(); sessionStorage.clear(); location.reload();
```

## Files
| File                | Purpose                              |
|---------------------|--------------------------------------|
| `index.html`        | All screens                          |
| `style.css`         | Styling                              |
| `script.js`         | Auth, per-user data, edit/delete, export |
| `xlsx.full.min.js`  | SheetJS — offline Excel export       |

## Notes
Static/demo app. Passwords are stored in plain text in the browser — fine for
learning, not for real security. Keep `xlsx.full.min.js` next to `index.html`
so Excel export works offline.

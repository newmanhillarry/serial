# SerialTracker - Integrated Enterprise Audit System (React + Flask + SQLite)

Welcome to your fully integrated **React 18 (Vite) Frontend** and **Python Flask + SQLAlchemy (SQLite) Backend** full-stack application.

This repository is structured to run as a single-server setup. The Python Flask server serves both the **JSON REST API endpoints** and the **compiled React static frontend assets** directly!

---

## 🛑 Why you got: `'vite' is not recognized as an internal or external command`

This error occurs because the **Node.js dependencies (such as Vite and React)** are not yet installed on your PC. When downloading project files, the heavy `node_modules` folder is excluded to keep the download size small. You must install them once before building.

Follow the simple setup steps below to get your application running.

---

## 🚀 Quick Start Guide (Run Locally on your PC)

### 📋 Prerequisites
Make sure you have the following installed on your computer:
1. **Node.js** (v18 or higher) — Download from [nodejs.org](https://nodejs.org/)
2. **Python** (v3.8 or higher) — Download from [python.org](https://www.python.org/)

---

### 🛠️ Step-by-Step Installation

Open your terminal (Command Prompt, PowerShell, or Git Bash) in your extracted project directory:
```cmd
cd C:\Users\wisro\Desktop\backupProject\complete
```

#### 1. Install Node.js Frontend Dependencies
This installs Vite, React, Tailwind CSS, Lucide icons, and SheetJS:
```bash
npm install
```

#### 2. Compile the React Frontend
This compiles your frontend source files into the production-ready `dist/` folder:
```bash
npm run build
```

#### 3. Install Python Backend Dependencies
Install the required Python libraries for the Flask API and SQLite database connectivity:
```bash
pip install -r requirements.txt
```

---

### 🏃‍♂️ Running the Single-Server Application

With the frontend compiled and the dependencies installed, simply boot your Python server:

```bash
python app.py
```

🎉 **Success!** Your integrated full-stack server is now active. 
- Open your browser and navigate to: **http://localhost:5000**
- Flask will automatically serve the React frontend, host the REST API, and initialize/read from the local SQLite database (`instance/app.db` or `app.db`).

---

## 🔐 Default Login Credentials

Upon starting, the database automatically seeds with default administrative credentials:

* **👑 SuperAdmin Account:**
  * **Username:** `admin`
  * **Password:** `admin123`
  * **Role:** `SUPERADMIN`
  * *Permissions:* Full control, delete records, view/export audits, user management, unlocking locked accounts.

* **👤 Admin Account:**
  * **Username:** `manager`
  * **Password:** `manager123`
  * **Role:** `ADMIN`
  * *Permissions:* Create/edit records, view stats, export files. Cannot delete records or manage users.

---

## 🌟 Key Integrated Features
1. **Durable SQLite Persistence:** No transient local storage. All records, logins, locked accounts, and changes are committed directly to a SQL database.
2. **Double Audit trail:** Full audit logging for create, edit, and delete operations.
3. **Smart Lockout Protection:** 3 consecutive failed logins temporarily locks an account for 3 minutes.
4. **2-Minute Inactivity Screen Lock:** Automatically locks the session requiring the active user's password to unlock.
5. **Excel Export:** Generate native Excel spreadsheets (`.xlsx`) of financial records and audit histories locally.

import express from "express";
import { createServer as createViteServer } from "vite";
import Database from "better-sqlite3";
import path from "path";
import { fileURLToPath } from "url";
import cors from "cors";
import cookieParser from "cookie-parser";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import * as dotenv from "dotenv";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const db = new Database("database.sqlite");
const JWT_SECRET = process.env.JWT_SECRET || "super-secret-key";

// Initialize Database
db.exec(`
  CREATE TABLE IF NOT EXISTS admins (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE,
    password TEXT,
    name TEXT,
    role TEXT -- 'BK', 'Kesiswaan', 'Kaprog'
  );

  CREATE TABLE IF NOT EXISTS students (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nisn TEXT UNIQUE,
    name TEXT,
    class TEXT,
    major TEXT,
    parent_wa TEXT,
    total_points INTEGER DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS categories (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT,
    points INTEGER
  );

  CREATE TABLE IF NOT EXISTS violations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    student_id INTEGER,
    category_id INTEGER,
    admin_id INTEGER,
    description TEXT,
    points INTEGER,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (student_id) REFERENCES students(id),
    FOREIGN KEY (category_id) REFERENCES categories(id),
    FOREIGN KEY (admin_id) REFERENCES admins(id)
  );

  CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT
  );
`);

// Seed initial admins if not exists
const seedAdmins = () => {
  const count = db.prepare("SELECT COUNT(*) as count FROM admins").get() as { count: number };
  if (count.count === 0) {
    const admins = [
      { username: "bk", password: "bk1234", name: "BK", role: "BK" },
      { username: "veri", password: "v3r1bl0k", name: "Veri", role: "Kesiswaan" },
      { username: "rayi", password: "sundara", name: "Rayi", role: "Kaprog TKJ" },
      { username: "almundzir", password: "aprillia", name: "Almundzir", role: "Kaprog TO" },
      { username: "susri", password: "maryamu", name: "Susri", role: "Kaprog MPLB & AKL" },
    ];

    const insert = db.prepare("INSERT INTO admins (username, password, name, role) VALUES (?, ?, ?, ?)");
    for (const admin of admins) {
      const hashedPassword = bcrypt.hashSync(admin.password, 10);
      insert.run(admin.username, hashedPassword, admin.name, admin.role);
    }
  }
};
seedAdmins();

// Seed default settings
const seedSettings = () => {
  const insert = db.prepare("INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)");
  insert.run("wa_template", "Halo Bapak/Ibu, kami dari SMK ALHADI Bandung menginformasikan bahwa siswa atas nama {{nama}} ({{nisn}}) telah melakukan pelanggaran: {{pelanggaran}} dengan poin {{poin}}. Total poin saat ini: {{total_poin}}.");
};
seedSettings();

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(cors());
  app.use(express.json());
  app.use(cookieParser());

  // Auth Middleware
  const authenticate = (req: any, res: any, next: any) => {
    const token = req.cookies.token;
    if (!token) return res.status(401).json({ message: "Unauthorized" });
    try {
      const decoded = jwt.verify(token, JWT_SECRET);
      req.user = decoded;
      next();
    } catch (err) {
      res.status(401).json({ message: "Invalid token" });
    }
  };

  // Auth Routes
  app.post("/api/login", (req, res) => {
    const { username, password } = req.body;
    const user = db.prepare("SELECT * FROM admins WHERE username = ?").get(username) as any;
    if (!user || !bcrypt.compareSync(password, user.password)) {
      return res.status(401).json({ message: "Invalid username or password" });
    }
    const token = jwt.sign({ id: user.id, username: user.username, role: user.role, name: user.name }, JWT_SECRET, { expiresIn: "1d" });
    res.cookie("token", token, { httpOnly: true, secure: true, sameSite: "none" });
    res.json({ id: user.id, username: user.username, role: user.role, name: user.name });
  });

  app.post("/api/logout", (req, res) => {
    res.clearCookie("token");
    res.json({ message: "Logged out" });
  });

  app.get("/api/me", authenticate, (req: any, res) => {
    res.json(req.user);
  });

  // Students CRUD
  app.get("/api/students", authenticate, (req, res) => {
    const students = db.prepare("SELECT * FROM students ORDER BY name ASC").all();
    res.json(students);
  });

  app.post("/api/students", authenticate, (req, res) => {
    const { nisn, name, class: className, major, parent_wa } = req.body;
    try {
      db.prepare("INSERT INTO students (nisn, name, class, major, parent_wa) VALUES (?, ?, ?, ?, ?)").run(nisn, name, className, major, parent_wa);
      res.json({ message: "Student added" });
    } catch (err) {
      res.status(400).json({ message: "NISN already exists" });
    }
  });

  app.put("/api/students/:id", authenticate, (req, res) => {
    const { nisn, name, class: className, major, parent_wa } = req.body;
    db.prepare("UPDATE students SET nisn = ?, name = ?, class = ?, major = ?, parent_wa = ? WHERE id = ?").run(nisn, name, className, major, parent_wa, req.params.id);
    res.json({ message: "Student updated" });
  });

  app.delete("/api/students/:id", authenticate, (req, res) => {
    db.prepare("DELETE FROM students WHERE id = ?").run(req.params.id);
    res.json({ message: "Student deleted" });
  });

  // Categories CRUD
  app.get("/api/categories", authenticate, (req, res) => {
    const categories = db.prepare("SELECT * FROM categories ORDER BY name ASC").all();
    res.json(categories);
  });

  app.post("/api/categories", authenticate, (req, res) => {
    const { name, points } = req.body;
    db.prepare("INSERT INTO categories (name, points) VALUES (?, ?)").run(name, points);
    res.json({ message: "Category added" });
  });

  app.put("/api/categories/:id", authenticate, (req, res) => {
    const { name, points } = req.body;
    db.prepare("UPDATE categories SET name = ?, points = ? WHERE id = ?").run(name, points, req.params.id);
    res.json({ message: "Category updated" });
  });

  app.delete("/api/categories/:id", authenticate, (req, res) => {
    db.prepare("DELETE FROM categories WHERE id = ?").run(req.params.id);
    res.json({ message: "Category deleted" });
  });

  // Violations
  app.get("/api/violations", authenticate, (req, res) => {
    const violations = db.prepare(`
      SELECT v.*, s.name as student_name, s.nisn as student_nisn, c.name as category_name, a.name as admin_name
      FROM violations v
      JOIN students s ON v.student_id = s.id
      JOIN categories c ON v.category_id = c.id
      JOIN admins a ON v.admin_id = a.id
      ORDER BY v.created_at DESC
    `).all();
    res.json(violations);
  });

  app.post("/api/violations", authenticate, (req: any, res) => {
    const { student_id, category_id, description } = req.body;
    const category = db.prepare("SELECT points, name FROM categories WHERE id = ?").get(category_id) as any;
    const student = db.prepare("SELECT name, nisn, parent_wa, total_points FROM students WHERE id = ?").get(student_id) as any;

    if (!category || !student) return res.status(400).json({ message: "Invalid student or category" });

    const newTotalPoints = student.total_points + category.points;

    const transaction = db.transaction(() => {
      db.prepare("INSERT INTO violations (student_id, category_id, admin_id, description, points) VALUES (?, ?, ?, ?, ?)")
        .run(student_id, category_id, req.user.id, description, category.points);
      db.prepare("UPDATE students SET total_points = ? WHERE id = ?").run(newTotalPoints, student_id);
    });
    transaction();

    // Mock WhatsApp Notification
    const template = db.prepare("SELECT value FROM settings WHERE key = ?").get("wa_template") as any;
    let message = template.value
      .replace("{{nama}}", student.name)
      .replace("{{nisn}}", student.nisn)
      .replace("{{pelanggaran}}", category.name)
      .replace("{{poin}}", category.points)
      .replace("{{total_poin}}", newTotalPoints);

    console.log(`Sending WA to ${student.parent_wa}: ${message}`);
    // In real app, call WA Gateway API here

    res.json({ message: "Violation recorded and notification sent", total_points: newTotalPoints });
  });

  // Dashboard Stats
  app.get("/api/stats", authenticate, (req, res) => {
    const totalStudents = db.prepare("SELECT COUNT(*) as count FROM students").get() as any;
    const totalViolations = db.prepare("SELECT COUNT(*) as count FROM violations").get() as any;
    const topViolators = db.prepare("SELECT name, class, total_points FROM students ORDER BY total_points DESC LIMIT 5").all();
    
    // Weekly stats
    const weeklyStats = db.prepare(`
      SELECT strftime('%Y-%W', created_at) as week, COUNT(*) as count
      FROM violations
      WHERE created_at > date('now', '-7 days')
      GROUP BY week
    `).all();

    res.json({
      totalStudents: totalStudents.count,
      totalViolations: totalViolations.count,
      topViolators,
      weeklyStats
    });
  });

  // Settings
  app.get("/api/settings", authenticate, (req, res) => {
    const settings = db.prepare("SELECT * FROM settings").all();
    res.json(settings);
  });

  app.post("/api/settings", authenticate, (req, res) => {
    const { key, value } = req.body;
    db.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)").run(key, value);
    res.json({ message: "Setting updated" });
  });

  // Reset points (Kenaikan Kelas)
  app.post("/api/students/reset-points", authenticate, (req, res) => {
    db.prepare("UPDATE students SET total_points = 0").run();
    res.json({ message: "All student points reset successfully" });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, "dist")));
    app.get("*", (req, res) => {
      res.sendFile(path.join(__dirname, "dist", "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();

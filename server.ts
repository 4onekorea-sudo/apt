import express from "express";
import { createServer as createViteServer } from "vite";
import Database from "better-sqlite3";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const db = new Database("complaints.db");

// Initialize database
db.exec(`
  CREATE TABLE IF NOT EXISTS complaints (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    category TEXT NOT NULL,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    resident_name TEXT NOT NULL,
    unit_number TEXT NOT NULL,
    contact TEXT NOT NULL,
    status TEXT DEFAULT '접수완료',
    admin_response TEXT,
    priority TEXT DEFAULT '보통',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API Routes
  app.get("/api/complaints", (req, res) => {
    try {
      const complaints = db.prepare("SELECT * FROM complaints ORDER BY created_at DESC").all();
      res.json(complaints);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch complaints" });
    }
  });

  app.post("/api/complaints", (req, res) => {
    const { category, title, description, resident_name, unit_number, contact, priority } = req.body;
    try {
      const info = db.prepare(`
        INSERT INTO complaints (category, title, description, resident_name, unit_number, contact, priority)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `).run(category, title, description, resident_name, unit_number, contact, priority || '보통');
      res.status(201).json({ id: info.lastInsertRowid });
    } catch (error) {
      res.status(500).json({ error: "Failed to create complaint" });
    }
  });

  app.patch("/api/complaints/:id", (req, res) => {
    const { id } = req.params;
    const { status, admin_response, priority } = req.body;
    try {
      const updates = [];
      const params = [];
      if (status) { updates.push("status = ?"); params.push(status); }
      if (admin_response !== undefined) { updates.push("admin_response = ?"); params.push(admin_response); }
      if (priority) { updates.push("priority = ?"); params.push(priority); }
      
      updates.push("updated_at = CURRENT_TIMESTAMP");
      params.push(id);

      db.prepare(`UPDATE complaints SET ${updates.join(", ")} WHERE id = ?`).run(...params);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "Failed to update complaint" });
    }
  });

  app.delete("/api/complaints/:id", (req, res) => {
    const { id } = req.params;
    try {
      db.prepare("DELETE FROM complaints WHERE id = ?").run(id);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "Failed to delete complaint" });
    }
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

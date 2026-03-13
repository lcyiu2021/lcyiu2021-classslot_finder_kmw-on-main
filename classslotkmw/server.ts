import express from "express";
import { createServer as createViteServer } from "vite";
import Database from "better-sqlite3";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json({ limit: '50mb' }));

// Initialize SQLite database
const db = new Database('appdata.db');

db.exec(`
  CREATE TABLE IF NOT EXISTS app_data (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    data TEXT NOT NULL
  )
`);

// API Routes
app.get("/api/data", (req, res) => {
  try {
    const row = db.prepare("SELECT data FROM app_data WHERE id = 1").get() as { data: string } | undefined;
    if (row) {
      res.json(JSON.parse(row.data));
    } else {
      res.status(404).json({ error: "No data found" });
    }
  } catch (error) {
    res.status(500).json({ error: "Failed to get data" });
  }
});

app.post("/api/data", (req, res) => {
  const { password, data } = req.body;
  
  // Check password
  let adminPassword = process.env.ADMIN_PASSWORD || 'admin123';
  if (adminPassword.startsWith('"') && adminPassword.endsWith('"')) {
    adminPassword = adminPassword.slice(1, -1);
  } else if (adminPassword.startsWith("'") && adminPassword.endsWith("'")) {
    adminPassword = adminPassword.slice(1, -1);
  }

  if (!password || password.trim() !== adminPassword.trim()) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  try {
    const stmt = db.prepare(`
      INSERT INTO app_data (id, data) VALUES (1, ?)
      ON CONFLICT(id) DO UPDATE SET data = excluded.data
    `);
    stmt.run(JSON.stringify(data));
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: "Failed to save data" });
  }
});

app.post("/api/verify-admin", (req, res) => {
  const { password } = req.body;
  let adminPassword = process.env.ADMIN_PASSWORD || 'admin123';
  if (adminPassword.startsWith('"') && adminPassword.endsWith('"')) {
    adminPassword = adminPassword.slice(1, -1);
  } else if (adminPassword.startsWith("'") && adminPassword.endsWith("'")) {
    adminPassword = adminPassword.slice(1, -1);
  }
  
  if (password && password.trim() === adminPassword.trim()) {
    res.json({ success: true });
  } else {
    res.status(401).json({ error: "Unauthorized" });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static("dist"));
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();

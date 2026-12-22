
const express = require("express");
const cors = require("cors");
const path = require("path");
const Database = require("better-sqlite3");

const app = express();
const PORT = process.env.PORT || 3000;

// Database connection
const db = new Database(path.join(__dirname, "eventhub.db"));

db.exec(`
    CREATE TABLE IF NOT EXISTS events (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        date TEXT NOT NULL,
        location TEXT NOT NULL,
        description TEXT NOT NULL,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
`);

console.log("SQLite Database Connected Successfully!");

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

// GET: Fetch all events
app.get("/api/events", (req, res) => {
    try {
        const events = db.prepare(`
            SELECT id, name, date, location, description,
                   created_at AS createdAt
            FROM events
            ORDER BY date ASC, id DESC
        `).all();

        res.json(events);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Error fetching events" });
    }
});

// POST: Create event
app.post("/api/events", (req, res) => {
    try {
        const { name, date, location, description } = req.body;

        if (!name?.trim() || !date || !location?.trim() || !description?.trim()) {
            return res.status(400).json({
                message: "Please fill in all fields"
            });
        }

        const result = db.prepare(`
            INSERT INTO events (name, date, location, description)
            VALUES (?, ?, ?, ?)
        `).run(name.trim(), date, location.trim(), description.trim());

        res.status(201).json({
            message: "Event created successfully!",
            id: result.lastInsertRowid
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Error creating event" });
    }
});

// PUT: Update event
app.put("/api/events/:id", (req, res) => {
    try {
        const id = Number(req.params.id);
        const { name, date, location, description } = req.body;

        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({ message: "Invalid event ID" });
        }

        if (!name?.trim() || !date || !location?.trim() || !description?.trim()) {
            return res.status(400).json({
                message: "Please fill in all fields"
            });
        }

        const result = db.prepare(`
            UPDATE events
            SET name = ?, date = ?, location = ?, description = ?
            WHERE id = ?
        `).run(name.trim(), date, location.trim(), description.trim(), id);

        if (!result.changes) {
            return res.status(404).json({ message: "Event not found" });
        }

        res.json({ message: "Event updated successfully!" });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Error updating event" });
    }
});

// DELETE: Remove event
app.delete("/api/events/:id", (req, res) => {
    try {
        const id = Number(req.params.id);

        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({ message: "Invalid event ID" });
        }

        const result = db.prepare(
            "DELETE FROM events WHERE id = ?"
        ).run(id);

        if (!result.changes) {
            return res.status(404).json({ message: "Event not found" });
        }

        res.json({ message: "Event deleted successfully!" });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Error deleting event" });
    }
});

// Start server
app.listen(PORT, () => {
    console.log(`EventHub running at http://localhost:${PORT}`);
});

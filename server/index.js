// Express API for the Fantasy League app.
//
// Every query uses a PREPARED STATEMENT: pool.execute(sql, [values]).
// The "?" placeholders are filled in by MySQL, never by gluing strings
// together, so user input cannot change the SQL (no SQL injection).
// The report (Requirement 2) calls the STORED PROCEDURE PlayerReport.
// Transactions and isolation levels are in transactions.js.

const express = require("express");
const cors = require("cors");
const pool = require("./db");
const { addDrop, playerReport } = require("./transactions");

const app = express();
app.use(cors());
app.use(express.json());

/* ------------------------------------------------------------------ *
 * Cleaning user input before it is sent as a parameter                *
 * ------------------------------------------------------------------ */

// Empty string from a form box means "no value" -> NULL
const orNull = (v) => (v === undefined || v === null || v === "" ? null : v);

// A number, or NULL if the box was empty. Anything else is rejected.
function numOrNull(v) {
  if (orNull(v) === null) return null;
  const n = Number(v);
  if (!Number.isFinite(n)) throw new Error(`"${v}" is not a number`);
  return n;
}

// An id (player_id, team_id, ...) must be a positive whole number.
function toId(v) {
  const n = Number(v);
  if (!Number.isInteger(n) || n < 1) throw new Error(`"${v}" is not a valid id`);
  return n;
}

/* ------------------------------------------------------------------ *
 * Dropdown data (built from the database, never hard-coded)           *
 * ------------------------------------------------------------------ */

app.get("/api/positions", async (req, res, next) => {
  try {
    const [rows] = await pool.execute(
      "SELECT position_code, position_name FROM Position ORDER BY position_name"
    );
    res.json(rows);
  } catch (err) { next(err); }
});

app.get("/api/pro-teams", async (req, res, next) => {
  try {
    const [rows] = await pool.execute(
      `SELECT pro_team_id, city, nickname, abbreviation
       FROM ProTeam
       ORDER BY city`
    );
    res.json(rows);
  } catch (err) { next(err); }
});

app.get("/api/fantasy-teams", async (req, res, next) => {
  try {
    const [rows] = await pool.execute(
      `SELECT team_id, team_name, owner_name
       FROM FantasyTeam
       ORDER BY team_name`
    );
    res.json(rows);
  } catch (err) { next(err); }
});

/* ------------------------------------------------------------------ *
 * Requirement 1: add, edit, delete players                            *
 * ------------------------------------------------------------------ */

// List all players (with names from the related tables)
app.get("/api/players", async (req, res, next) => {
  try {
    const [rows] = await pool.execute(
      `SELECT p.player_id, p.first_name, p.last_name, p.position_code,
              p.pro_team_id, pt.abbreviation AS pro_team,
              p.fantasy_team_id, ft.team_name AS fantasy_team,
              p.draft_rank, p.games_played, p.total_points
       FROM Player AS p
       JOIN ProTeam AS pt ON pt.pro_team_id = p.pro_team_id
       LEFT OUTER JOIN FantasyTeam AS ft ON ft.team_id = p.fantasy_team_id
       ORDER BY p.draft_rank`
    );
    res.json(rows);
  } catch (err) { next(err); }
});


// Turn the form body into the values for the ? placeholders
function playerValues(body) {
  return [
    body.first_name.trim(),
    body.last_name.trim(),
    body.position_code,
    toId(body.pro_team_id),
    body.fantasy_team_id ? toId(body.fantasy_team_id) : null, // "" = free agent
    toId(body.draft_rank),
    numOrNull(body.games_played), // blank = stats not known yet
    numOrNull(body.total_points),
  ];
}

// INSERT
app.post("/api/players", async (req, res, next) => {
  try {
    const [result] = await pool.execute(
      `INSERT INTO Player (first_name, last_name, position_code, pro_team_id,
                          fantasy_team_id, draft_rank, games_played, total_points)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      playerValues(req.body)
    );
    res.status(201).json({ player_id: result.insertId });
  } catch (err) { next(err); }
});

// UPDATE
app.put("/api/players/:id", async (req, res, next) => {
  try {
    const [result] = await pool.execute(
      `UPDATE Player
       SET first_name = ?, last_name = ?, position_code = ?, pro_team_id = ?,
           fantasy_team_id = ?, draft_rank = ?, games_played = ?, total_points = ?
       WHERE player_id = ?`,
      [...playerValues(req.body), toId(req.params.id)]
    );
    if (result.affectedRows === 0) return res.status(404).json({ error: "Player not found" });
    res.json({ updated: result.affectedRows });
  } catch (err) { next(err); }
});

// DELETE
app.delete("/api/players/:id", async (req, res, next) => {
  try {
    const [result] = await pool.execute(
      "DELETE FROM Player WHERE player_id = ?",
      [toId(req.params.id)]
    );
    if (result.affectedRows === 0) return res.status(404).json({ error: "Player not found" });
    res.json({ deleted: result.affectedRows });
  } catch (err) { next(err); }
});

/* ------------------------------------------------------------------ *
 * Requirement 2: filtered report (stored procedure)                   *
 * ------------------------------------------------------------------ */

app.get("/api/report", async (req, res, next) => {
  try {
    const q = req.query;
    const resultSets = await playerReport([
      // Empty box = no filter = NULL for the procedure
      numOrNull(q.team_id), // 0 = free agents only
      orNull(q.position_code),
      numOrNull(q.pro_team_id),
      numOrNull(q.min_points),
      numOrNull(q.max_points),
      numOrNull(q.min_rank),
      numOrNull(q.max_rank),
    ]);
    // resultSets[0] = players, resultSets[1] = statistics (one row)
    res.json({ players: resultSets[0], stats: resultSets[1][0] });
  } catch (err) { next(err); }
});

/* ------------------------------------------------------------------ *
 * Stage 3: add/drop page (the transaction is in transactions.js)      *
 * ------------------------------------------------------------------ */

// Players nobody owns (fills the "Add" dropdown)
app.get("/api/free-agents", async (req, res, next) => {
  try {
    const [rows] = await pool.execute(
      `SELECT player_id, first_name, last_name, position_code, draft_rank
       FROM Player
       WHERE fantasy_team_id IS NULL
       ORDER BY draft_rank`
    );
    res.json(rows);
  } catch (err) { next(err); }
});

// One team's roster (fills the "Drop" dropdown and the roster table)
app.get("/api/fantasy-teams/:id/players", async (req, res, next) => {
  try {
    const [rows] = await pool.execute(
      `SELECT player_id, first_name, last_name, position_code, draft_rank, total_points
       FROM Player
       WHERE fantasy_team_id = ?
       ORDER BY draft_rank`,
      [toId(req.params.id)]
    );
    res.json(rows);
  } catch (err) { next(err); }
});

app.post("/api/add-drop", async (req, res, next) => {
  try {
    const { team_id, add_player_id, drop_player_id } = req.body;
    const result = await addDrop(
      toId(team_id),
      toId(add_player_id),
      drop_player_id ? toId(drop_player_id) : null // "" = drop nobody
    );
    res.json(result);
  } catch (err) { next(err); }
});

/* ------------------------------------------------------------------ */

app.use((err, req, res, next) => {
  console.error(err);
  res.status(400).json({ error: err.sqlMessage || err.message });
});

const PORT = Number(process.env.PORT || 5050);
app.listen(PORT, () => console.log(`API running on http://localhost:${PORT}`));

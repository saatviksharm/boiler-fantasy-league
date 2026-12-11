// Transactions and isolation levels (TransactionsConcurrency slides).
//
// A transaction must run on ONE connection from start to end, so each function
// takes its own connection from the pool instead of calling pool.execute().

const pool = require("./db");

const ROSTER_LIMIT = 10; // a fantasy team can have at most 10 players

/* ------------------------------------------------------------------ *
 * Add/drop: sign a free agent, optionally dropping a player first.    *
 * Isolation level: SERIALIZABLE                                       *
 * ------------------------------------------------------------------ */

async function addDrop(teamId, addId, dropId) {
  const conn = await pool.getConnection();
  try {
    await conn.query("SET TRANSACTION ISOLATION LEVEL SERIALIZABLE");
    await conn.query("START TRANSACTION");
    const result = await addDropSteps(conn, teamId, addId, dropId);
    await conn.query("COMMIT");
    return result;
  } catch (err) {
    await conn.query("ROLLBACK"); // undo everything, including the drop
    if (err.code === "ER_LOCK_DEADLOCK") {
      throw new Error("Someone else was changing this team at the same time. Please try again.");
    }
    throw err;
  } finally {
    conn.release();
  }
}

// The reads and writes of the transaction. The caller has started it, and the
// caller commits or rolls back. (concurrency_demo.js runs these same steps.)
async function addDropSteps(conn, teamId, addId, dropId) {
  // 1. Drop a player (if one was chosen)
  if (dropId !== null) {
    const [dropped] = await conn.execute(
      "UPDATE Player SET fantasy_team_id = NULL WHERE player_id = ? AND fantasy_team_id = ?",
      [dropId, teamId]
    );
    if (dropped.affectedRows === 0) throw new Error("The player to drop is not on that team anymore.");
  }

  // 2. Is the player still a free agent? Someone may have signed this player
  //    after the page was loaded. If so, the rollback also undoes step 1.
  const [[player]] = await conn.execute(
    "SELECT fantasy_team_id FROM Player WHERE player_id = ?",
    [addId]
  );
  if (!player) throw new Error("That player does not exist.");
  if (player.fantasy_team_id !== null) throw new Error("That player was already signed by a team.");

  // 3. Is there room? SERIALIZABLE locks this whole index range, so nobody
  //    else can add a player to this team until we commit (no phantoms).
  const [[roster]] = await conn.execute(
    "SELECT COUNT(*) AS size FROM Player WHERE fantasy_team_id = ?",
    [teamId]
  );
  if (roster.size >= ROSTER_LIMIT) {
    throw new Error(`Roster is full (${ROSTER_LIMIT} players). Drop someone first.`);
  }

  // 4. Sign the player
  await conn.execute(
    "UPDATE Player SET fantasy_team_id = ? WHERE player_id = ?",
    [teamId, addId]
  );
  return { roster_size: roster.size + 1 };
}

/* ------------------------------------------------------------------ *
 * Player report. Isolation level: REPEATABLE READ                     *
 * The procedure reads the same players twice (the list, then the      *
 * statistics). Both reads must see the same data, or the averages     *
 * would not match the list.                                           *
 * ------------------------------------------------------------------ */

async function playerReport(filters) {
  const conn = await pool.getConnection();
  try {
    await conn.query("SET TRANSACTION ISOLATION LEVEL REPEATABLE READ");
    await conn.query("START TRANSACTION");
    const [resultSets] = await conn.execute("CALL PlayerReport(?, ?, ?, ?, ?, ?, ?)", filters);
    await conn.query("COMMIT");
    return resultSets;
  } catch (err) {
    await conn.query("ROLLBACK");
    throw err;
  } finally {
    conn.release();
  }
}

module.exports = { addDrop, addDropSteps, playerReport, ROSTER_LIMIT };

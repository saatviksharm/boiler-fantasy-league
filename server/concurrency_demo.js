// Shows why add/drop uses SERIALIZABLE.   Run: npm run demo:concurrency
//
// A team has 9 of 10 players. Two users each sign a DIFFERENT free agent for
// it at the same moment. Both run the app's real addDropSteps() code.
// It works on a temporary copy of the Player table, so the app's data is safe.

const mysql = require("mysql2/promise");
const { addDropSteps, ROSTER_LIMIT } = require("./transactions");
const pool = require("./db"); // only to read the app's settings

const DEMO_DB = "fantasy_league_demo";
const { host, port, user, password, database } = pool.pool.config.connectionConfig;
const TEAM = 1;
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Copy Player, then leave team 1 with 9 players and make 2 free agents
async function setUp(admin) {
  await admin.query(`DROP DATABASE IF EXISTS ${DEMO_DB}`);
  await admin.query(`CREATE DATABASE ${DEMO_DB}`);
  await admin.query(`CREATE TABLE ${DEMO_DB}.Player LIKE ${database}.Player`);
  await admin.query(`INSERT INTO ${DEMO_DB}.Player SELECT * FROM ${database}.Player`);
  await admin.query(`USE ${DEMO_DB}`);
  await admin.query("UPDATE Player SET fantasy_team_id = 2 WHERE fantasy_team_id = 1 OR fantasy_team_id IS NULL");
  await admin.query("UPDATE Player SET fantasy_team_id = 1 ORDER BY draft_rank LIMIT 9");
  await admin.query("UPDATE Player SET fantasy_team_id = NULL ORDER BY draft_rank DESC LIMIT 2");
  const [agents] = await admin.query("SELECT player_id, last_name FROM Player WHERE fantasy_team_id IS NULL");
  return agents;
}

async function signPlayer(name, level, agent, log) {
  const conn = await mysql.createConnection({ host, port, user, password, database: DEMO_DB });
  try {
    await conn.query(`SET TRANSACTION ISOLATION LEVEL ${level}`); // a constant below, not user input
    await conn.query("START TRANSACTION");
    await addDropSteps(conn, TEAM, agent.player_id, null);
    await pause(500); // the other user is still in the middle of their transaction
    await conn.query("COMMIT");
    log(`  ${name} signs ${agent.last_name}: COMMIT`);
  } catch (err) {
    await conn.query("ROLLBACK");
    log(`  ${name} signs ${agent.last_name}: ROLLBACK (${err.message})`);
  } finally {
    await conn.end();
  }
}

async function main() {
  const admin = await mysql.createConnection({ host, port, user, password });
  try {
    for (const level of ["READ COMMITTED", "REPEATABLE READ", "SERIALIZABLE"]) {
      const agents = await setUp(admin);
      console.log(`\n${level}: the team has 9 of ${ROSTER_LIMIT} players, two users sign at once`);
      await Promise.all([
        signPlayer("User A", level, agents[0], console.log),
        signPlayer("User B", level, agents[1], console.log),
      ]);
      const [[row]] = await admin.query("SELECT COUNT(*) AS size FROM Player WHERE fantasy_team_id = 1");
      console.log(`  Final roster: ${row.size} players ${row.size > ROSTER_LIMIT ? "<-- WRONG, over the limit" : "(correct)"}`);
    }
  } finally {
    await admin.query(`DROP DATABASE IF EXISTS ${DEMO_DB}`);
    await admin.end();
    await pool.end();
  }
}

main().catch((err) => { console.error(err.message); process.exitCode = 1; });

# Boiler Fantasy League – CS 348 Project Stage 2

React front end (the Stage 1 app) + Node/Express API + MySQL.

```
cs-app-hello/
  db/schema.sql        tables, primary keys, foreign keys
  db/seed.sql          sample data (1 league, 10 fantasy teams, 32 NFL teams, 5 positions, top 100 drafted players)
  db/procedures.sql    stored procedure PlayerReport (Requirement 2)
  server/              Express API (prepared statements)
  src/                 React pages: PlayersPage.js (Req 1), ReportPage.js (Req 2)
  docs/DB_DESIGN.md    database design write-up
```

## 1. Set up MySQL (one time)

If MySQL is not installed on your Mac:

```bash
brew install mysql
brew services start mysql
```

Create the database, load the sample data and the stored procedure
(use `-p` if your root user has a password):

```bash
cd ~/cs-app-hello
mysql -u root -p < db/schema.sql
mysql -u root -p < db/seed.sql
mysql -u root -p fantasy_league < db/procedures.sql
```

Run the same three commands any time you want to reset to the original data.

## 2. Start the API

```bash
cd ~/cs-app-hello/server
cp .env.example .env      # then put your MySQL password in DB_PASSWORD
npm install
npm start                 # -> API running on http://localhost:5050
```

## 3. Start the React app (second terminal)

```bash
cd ~/cs-app-hello
echo "DANGEROUSLY_DISABLE_HOST_CHECK=true" > .env   # one time: fixes the
                          # "allowedHosts[0] should be a non-empty string" error
npm start                 # opens http://localhost:3000
```

`package.json` has `"proxy": "http://localhost:5050"`, so the React app's
`/api/...` calls reach the Express server.

---

## Demo script (aim for about 8–10 minutes)

The detailed version, with what to say, is in docs/VIDEO_SCRIPT.md.

**0. Intro (30 s).** "This is a fantasy football league app. React front end,
Express back end, MySQL database."

**1. Database design (1–2 min, rubric 10%).** Open `db/schema.sql`. Walk through
the five tables, point out each PRIMARY KEY and FOREIGN KEY. Mention free agents
are `fantasy_team_id = NULL` with `ON DELETE SET NULL`, and that the tables are
in BCNF (every FD comes from the key). You can show `docs/DB_DESIGN.md`.

**2. Requirement 1: insert, update, delete (2–3 min, rubric 25%).**
- Manage players tab. Add a player, e.g. a kicker you'd pick up: position K,
  any pro team, fantasy team "Boiler Up Ballers", draft rank 186, 9 games,
  80 points. Show it at the bottom of the table.
- Click Edit on a player whose stats show "-" (e.g. A.J. Brown), type in
  his real games and points, Save. Or move a player to another fantasy team
  (a trade).
- Click Delete on a player, confirm. Show it's gone.
- Show the code: `src/PlayersPage.js` (`save`, `remove`) and the
  `POST`, `PUT`, `DELETE` routes in `server/index.js`. Point out the `?`
  placeholders: those are prepared statements, which stop SQL injection.

**3. Requirement 2: filtered report, before and after (3–4 min, rubric 25%).**
- Player report tab. Pick Fantasy team = "Boiler Up Ballers", click Run report.
  Read out the number of players and average points. **This is the "before".**
- Optional: also try Position = Running Back and Draft rank 1 to 24
  ("first-round-ish running backs").
- Go to Manage players. Change something that affects the report, e.g. edit a
  Boiler Up Ballers player's points, or add/delete one on that team.
- Back to Player report, run the same filters again. **This is the "after"**:
  the count and averages changed.
- Show the code: `db/procedures.sql` (`PlayerReport`, NULL means "no filter"),
  the `/api/report` route that calls it with `CALL PlayerReport(?, ?, ...)`,
  and `src/ReportPage.js`.

**4. Dropdowns built from the database (1 min, rubric 5%).**
- Show `loadLookups()` in `src/api.js` and the three routes `/api/positions`,
  `/api/pro-teams`, `/api/fantasy-teams` in `server/index.js` with their SELECT
  queries. Then show the `.map(...)` in the JSX that turns those rows into
  `<option>`s.
- Proof it's live: in a MySQL terminal run
  `INSERT INTO Position VALUES ('DEF', 'Defense');`, refresh the page, and
  "Defense" appears in the Position dropdowns with no code change.

**Bonus point to mention:** players with no stats show "-" because those
columns are NULL, and the averages skip NULLs (Views_Nulls_Updates slides).
Adding a second player with an existing draft rank fails with "Duplicate
entry", because draft_rank is UNIQUE.

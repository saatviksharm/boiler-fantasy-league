# Stage 2 Video Script (about 10 minutes)

Each section says what to **SHOW** on screen, what to **DO**, and what to **SAY**.
Don't read it word for word. Say it in your own words, just hit the points.

## Before you hit record

1. Reset the data so the numbers match this script:
   ```
   cd ~/cs-app-hello
   mysql -u root < db/schema.sql
   mysql -u root < db/seed.sql
   mysql -u root fantasy_league < db/procedures.sql
   ```
2. Terminal 1: `cd ~/cs-app-hello/server && npm start`
3. Terminal 2: `cd ~/cs-app-hello && npm start`
4. Open VS Code on the `cs-app-hello` folder, with these files open in tabs:
   `db/schema.sql`, `src/PlayersPage.js`, `server/index.js`,
   `db/procedures.sql`, `src/ReportPage.js`, `src/api.js`
5. Start recording: **Cmd+Shift+5**, then Options, Microphone on, then Record Entire Screen.

**Tip:** every **GO TO** line below gives a file and line number. In VS Code, click that file's tab, press **Ctrl+G**, type the line number, and press Enter to jump straight there.

---

## 1. Intro (30 sec)

**SHOW:** the app in the browser, Manage players tab.

**SAY:**
> "This is my CS 348 project, a fantasy football league app. The front end is
> React, the back end is Node and Express, and the database is MySQL. It has
> the top 100 players from ESPN's 2026 draft rankings, all 32 NFL teams, and
> 10 fantasy teams that drafted them."

---

## 2. Database design (1–2 min) — rubric: 10%

**GO TO: `db/schema.sql`, line 9** (first table). Scroll slowly down to line 61.

**SAY:**
> "I have five tables: League, FantasyTeam, ProTeam, Position, and Player.
> Player is the main table."

**GO TO: `db/schema.sql`, lines 13, 22, 32, 39, 56** (the `PRIMARY KEY` lines):
> "Every table has a primary key, like player_id for Player and team_id for FantasyTeam."

**GO TO: `db/schema.sql`, lines 57–59** (Player's `FOREIGN KEY` lines) and **line 23** (FantasyTeam's):
> "Player has three foreign keys: position_code references Position,
> pro_team_id references ProTeam, and fantasy_team_id references FantasyTeam.
> FantasyTeam also has a foreign key to League. Because of these, MySQL
> enforces referential integrity: I can't give a player a team or position
> that doesn't exist."

**GO TO: `db/schema.sql`, line 60** (`ON DELETE SET NULL`) and **line 53** (`draft_rank ... UNIQUE`):
> "fantasy_team_id can be NULL, which means the player is a free agent. If a
> fantasy team gets deleted, its players become free agents instead of being
> deleted. draft_rank is UNIQUE, so two players can't have the same draft spot."

> "Team names and position names are stored once in their own tables instead
> of being repeated in every player row, so the design is normalized. Every
> table is in BCNF, because every functional dependency comes from a key."

---

## 3. Requirement 1: insert, update, delete (3 min) — rubric: 25%

### 3a. Insert

**SHOW:** browser, Manage players tab.

**DO:** fill in the form:
- First name: `Brandon`, Last name: `Aubrey`
- Position: `K - Kicker`
- Pro team: `Dallas Cowboys (DAL)`
- Fantasy team: `Boiler Up Ballers (Saatvik)`
- Draft rank: `186` (his real ESPN rank), Games played: `9`, Total points: `95`
- Click **Add player**. Scroll down: he's at the bottom of the table.

**SAY:**
> "I'm adding a kicker to my team. When I click Add, he's saved in the Player
> table and shows up here."

### 3b. Update

**DO:** click **Edit** on **A.J. Brown** (rank 20, his stats show "-").
Type Games played `9`, Total points `130`. Click **Save changes**.

**SAY:**
> "A.J. Brown didn't have stats loaded, so his games and points were NULL.
> I'll edit him and fill them in. Now the table shows his new stats."

### 3c. Delete

**DO:** click **Delete** on any player (for example **Kyle Monangai**, rank 100). Click OK.

**SAY:**
> "And I'll delete Kyle Monangai. He's gone from the list."

### 3d. The code

**GO TO: `src/PlayersPage.js`, line 56** (`async function save`). Point at **line 60** (POST) and **line 63** (PUT), then **line 73** (`remove`) and **line 76** (DELETE).

**SAY:**
> "When I click Add or Save, this save function sends the form data to my
> server: a POST request to add, or a PUT request to edit. Delete sends a
> DELETE request from the remove function."

**GO TO: `server/index.js`, line 91** (`app.post`, the INSERT is on line 94),
then **line 104** (`app.put`, UPDATE on line 107),
then **line 119** (`app.delete`, DELETE on line 122).

**SAY:**
> "On the server, each request runs one SQL statement: INSERT, UPDATE, or
> DELETE. These are prepared statements. The question marks are placeholders,
> and MySQL fills in the values separately. That means user input can never
> change the SQL itself, which prevents SQL injection."

---

## 4. Requirement 2: report, before and after (3–4 min) — rubric: 25%

### 4a. Before

**SHOW:** browser, Player report tab.

**DO:** Fantasy team: `Boiler Up Ballers`. Click **Run report**.

**SAY:**
> "This is the report page. I'll filter to my fantasy team, Boiler Up Ballers.
> It shows the players on my team plus statistics: number of players, average
> points, average points per game, highest and lowest points, average draft
> rank, and how many have stats loaded."

Read the numbers out loud, for example:
> "Right now I have 10 players and my average is ___ points."

Optional extra filter: Clear, then Position `Running Back`, Draft rank `1` to `24`, Run report.
> "I can also combine filters, like running backs drafted in the top 24."
(Then set the filter back to just Boiler Up Ballers.)

### 4b. Change something, then after

**DO:** go to **Manage players**. Click **Edit** on **Tee Higgins**.
Change Fantasy team to **Free agent (no team)**. Click **Save changes**.

**SAY:**
> "Now I'll change the data: I'm dropping Tee Higgins from my team, so he
> becomes a free agent."

**DO:** go back to **Player report**. Same filter (Boiler Up Ballers). Click **Run report**.

**SAY:**
> "Running the same report again: Higgins is gone, I have one fewer player, and
> the average points and the other stats changed. The report is computed from
> the database every time, so it always reflects the latest data."

(Read the new numbers off the screen.)

### 4c. The code

**GO TO: `db/procedures.sql`, line 15** (`CREATE PROCEDURE PlayerReport`). The 7 IN parameters are lines 16–22. The `WHERE ... IS NULL OR` filters are lines 38–46.

**SAY:**
> "The report is a stored procedure called PlayerReport. It takes seven IN
> parameters: fantasy team, position, pro team, the points range and the
> draft rank range. Each filter is optional: if the user leaves it blank, the
> app passes NULL and that condition is skipped, because of the
> 'IS NULL OR' check."

**GO TO: `db/procedures.sql`, line 49** (the second SELECT, the statistics, lines 51–57):
> "It returns two results. The first is the matching players. The second is
> the statistics, using COUNT, AVG, MAX and MIN. AVG skips NULLs, so players
> without stats don't pull the average down."

**GO TO: `server/index.js`, line 134** (`app.get("/api/report"`). The CALL is on **line 138**.

**SAY:**
> "The server calls the stored procedure with CALL PlayerReport, again as a
> prepared statement with question marks. So the project uses two of the
> required techniques: prepared statements and stored procedures."

**GO TO: `src/ReportPage.js`, line 30** (`async function run`). The request is on **line 34**.
> "The report page sends the filters to the server and displays the two
> results: the stats boxes and the table."

---

## 5. Dropdowns built from the database (1 min) — rubric: 5%

**GO TO: `src/api.js`, line 14** (`loadLookups`). The three requests are lines 16–18.

**SAY:**
> "None of the dropdowns are hard-coded. When a page loads, loadLookups asks
> the server for positions, pro teams, and fantasy teams."

**GO TO: `server/index.js`, line 20** (`/api/positions`, its SELECT is on line 23), then **line 29** (`/api/pro-teams`) and **line 40** (`/api/fantasy-teams`).
> "Each one runs a SELECT query, like SELECT position_code, position_name
> FROM Position."

**GO TO: `src/PlayersPage.js`, line 100** (`lookups.positions.map(...)`).
> "Then React turns each row into an option in the dropdown."

**Proof (optional but strong):** in a terminal run:
```
mysql -u root fantasy_league -e "INSERT INTO Position VALUES ('DEF', 'Defense');"
```
Refresh the browser and open the Position dropdown.
> "I just added a Defense position directly in the database, and after a
> refresh it's in the dropdown without changing any code."

---

## 6. Wrap-up (15 sec)

> "That covers the database design, insert, update and delete for players,
> the filtered report with before and after, and dropdowns built from the
> database. Thanks."

Stop recording: click the stop button in the menu bar.

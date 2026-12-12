# Stage 3: SQL injection, indexes, transactions, AI usage

Slide numbers are the printed numbers on the CS 348 slides.

**New since Stage 2:** an Add / drop page (`src/AddDropPage.js`), transactions
(`server/transactions.js`), indexes (`db/indexes.sql`) and stricter input checks
in `server/index.js`.

## 1. SQL injection protection

SQL injection happens when user input is glued into the SQL text, so the input
can change the query (SQLInCode slide 29). The app prevents it in three ways:

1. **Prepared statements.** Every query with user input uses `execute(sql, [values])`
   with `?` placeholders. The SQL text is fixed and the values are sent as
   parameters, so they are always treated as data.
2. **Stored procedure.** The report runs `PlayerReport`, called with
   `CALL PlayerReport(?, ?, ?, ?, ?, ?, ?)`. The procedure has no dynamic SQL.
3. **Input checks.** `toId()` and `numOrNull()` in `server/index.js` reject ids and
   numbers that are not really numbers, before they reach the database.

Statements sent without placeholders (`SET TRANSACTION`, `START TRANSACTION`,
`COMMIT`, `ROLLBACK`) are fixed text with no user input. `concurrency_demo.js`
builds some SQL from constants and the app's own settings, and the web app never runs it.

## 2. Indexes

All are B+ tree indexes, because the report needs range queries and sorting as
well as exact matches (Indexes slide 55). "Rows" is MySQL's estimate from
`EXPLAIN` on the sample data, before and after running `db/indexes.sql`.

| Index                                                  | Query it supports                                                | Where it is used                                                                              | Before            | After                     |
| ------------------------------------------------------ | ---------------------------------------------------------------- | --------------------------------------------------------------------------------------------- | ----------------- | ------------------------- |
| `idx_player_team_rank` (fantasy_team_id, draft_rank)   | `WHERE fantasy_team_id = ? ORDER BY draft_rank`                  | Report by fantasy team; Add/Drop roster and free agent lists; roster count in the transaction | 10 rows + sort    | 10 rows, no sort          |
| `idx_player_position_rank` (position_code, draft_rank) | `WHERE position_code = ? AND draft_rank BETWEEN ? AND ?`         | Report by position and draft rank range                                                       | 38 rows + sort    | 12 rows, no sort          |
| `idx_player_proteam_rank` (pro_team_id, draft_rank)    | `WHERE pro_team_id = ? ORDER BY draft_rank`                      | Report by pro team                                                                            | 4 rows + sort     | 4 rows, no sort           |
| `idx_player_points` (total_points)                     | `WHERE total_points >= ? AND total_points <= ?`                  | Report by points range                                                                        | all 100 rows      | 5 rows (points >= 200)    |
| `idx_fantasyteam_name` (team_name, owner_name)         | `SELECT team_id, team_name, owner_name ... ORDER BY team_name`   | Fantasy team dropdown on all three pages                                                      | table scan + sort | index only                |
| `idx_proteam_city` (city, nickname, abbreviation)      | `SELECT pro_team_id, city, ... ORDER BY city`                    | Pro team dropdown                                                                             | table scan + sort | index only                |
| `idx_position_name` (position_name)                    | `SELECT position_code, position_name ... ORDER BY position_name` | Position dropdown                                                                             | table scan + sort | index only                |
| `draft_rank` (from UNIQUE)                             | `WHERE draft_rank BETWEEN ? AND ?`                               | Report by draft rank only                                                                     | already there     | 10 rows for ranks 1 to 10 |

**Column order.** The equality column comes first and the range column second, so
the matching entries are next to each other in the index (slide 79).

**Foreign keys.** MySQL already made a one-column index on each foreign key. The
first three indexes start with the foreign key column, so MySQL used them instead
and dropped its own. The table did not get extra indexes for the same job.

**Dropdowns.** Each index holds every column the query needs (InnoDB secondary
indexes also store the primary key), so MySQL never reads the table itself.

**Cost.** Every index takes space and slows down insert, update and delete (slide 89).
That is why there is no index on names or games_played: no query filters on them.
With 100 players the time saved is tiny. It matters as the table grows (slide 92).

Check it: `mysql -u root -t fantasy_league < db/explain.sql`

## 3. Transactions and isolation levels

Many team owners can use the app at once, so their changes can overlap.

### Add/drop: SERIALIZABLE

`addDrop()` in `server/transactions.js` does this as one transaction:

1. Drop a player (optional UPDATE)
2. Check that the new player is still a free agent (SELECT)
3. Count the roster, which can have at most 10 players (SELECT)
4. Sign the player (UPDATE)
5. COMMIT, or ROLLBACK if any check fails

**Why a transaction.** It must be all or nothing (slides 8 and 11). If the new player
was already taken, the rollback also undoes the drop, so the owner does not lose
a player for nothing.

**Why SERIALIZABLE.** This is the course registration problem on slide 15: two users
both see 9 of 10 players, both sign someone, and the team ends up with 11. The
new player is a row that did not match the count before, which is a phantom.
REPEATABLE READ allows phantoms because it locks only individual rows.
SERIALIZABLE locks the index range, so they are not permitted (slides 42 to 44).

`npm run demo:concurrency` (in `server/`) runs the race at three levels:

| Level           | Final roster         |
| --------------- | -------------------- |
| READ COMMITTED  | 11 players (wrong)   |
| REPEATABLE READ | 11 players (wrong)   |
| SERIALIZABLE    | 10 players (correct) |

**Cost.** SERIALIZABLE means less concurrency (slide 56). Two users changing the same
team can also deadlock: both hold a shared lock on the range and both want to write.
MySQL rolls one back and the app asks that user to try again. This is acceptable
because add/drop is short and rare, and a wrong roster is worse than a retry.

**When it starts.** The transaction starts when the user clicks Submit, not when the page
opens, so nothing is locked while they think (slides 58 to 60). The page can
therefore be out of date, which is why step 2 checks again.

### Player report: REPEATABLE READ

`PlayerReport` reads the players twice: once for the list, once for the statistics.
At READ COMMITTED another user could change a player in between, and the averages
would not match the list (slides 49 and 50). REPEATABLE READ guarantees both reads see
the same values. On the slides this level can still allow phantoms. In MySQL, plain
SELECTs in one REPEATABLE READ transaction read one snapshot, so new rows do not
appear either, and the report does not block people who are editing.

### Everything else

Single INSERT, UPDATE, DELETE and SELECT statements are each their own transaction
at MySQL's default level, REPEATABLE READ (slide 41).

### Known limitation

The Manage players page is like a commissioner's page. It can put a player on
any team and does not check the 10-player limit.

## 4. AI Usage

**Tool used:** Claude (Anthropic), including Claude Code running on my Mac.

**What AI did**

- Claude helped create this script and help with navigation during the presentation, which lines to display and which lines to go to
- Claude also helped generate the non SQL code for my project like React.

**What I did, and how I verified or changed the AI output**

- I ran `db/explain.sql` on my Mac. MySQL used an index for all 7 queries. For example, it
  estimated 12 rows for running backs ranked 1 to 24, and 5 rows for players with 200 or more points.
- I ran the concurrency demo on my Mac. The roster ended with 11 players at READ COMMITTED and
  REPEATABLE READ, and 10 at SERIALIZABLE, where one user was rolled back because of a deadlock.
- I added a player with the last name `'); DROP TABLE Player; --`. It was saved as plain text and the
  Player table was not affected.
- I tested Add/Drop in two browser tabs. Both tried to sign the same free agent. The second one was
  rejected, and the player it was dropping stayed on the team.

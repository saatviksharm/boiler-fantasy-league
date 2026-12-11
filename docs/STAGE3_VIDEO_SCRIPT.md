# Stage 3 video script (about 8 to 9 minutes, must be 5 to 10)

Say it in your own words. Line numbers: click the file in Cursor, press **Ctrl+G**,
type the number.

## Do these checks first (about 20 minutes)

The project policy says you must verify the AI's work and explain all the code.
Do these, then replace the TODO lines in `docs/STAGE3.md` section 4 with what you saw.

1. Run `db/explain.sql` (command below). Find the `key` column for each query.
2. Run the concurrency demo twice. Read `server/transactions.js` line by line.
3. Type the injection text from part 1 into the form yourself.
4. Skim these official pages:
   - https://dev.mysql.com/doc/refman/8.4/en/innodb-transaction-isolation-levels.html
   - https://dev.mysql.com/doc/refman/8.4/en/innodb-deadlocks-handling.html
   - https://sidorares.github.io/node-mysql2/docs/documentation/prepared-statements
5. Make one small change of your own and test it.

## Set up

Reset the data. **This erases changes you made in the app** and reloads the sample data:

```bash
cd ~/cs-app-hello && mysql -u root < db/schema.sql && mysql -u root < db/seed.sql && mysql -u root < db/indexes.sql && mysql -u root < db/procedures.sql
```

Terminal 1:

```bash
cd ~/cs-app-hello/server && npm start
```

Terminal 2:

```bash
cd ~/cs-app-hello && npm start
```

Open a third terminal, wide, for the demo commands. Open http://localhost:3000 in
**two browser tabs**. In Cursor open `server/index.js`, `server/transactions.js`,
`db/indexes.sql`, `db/procedures.sql`, `docs/STAGE3.md`.
Record with **Cmd+Shift+5**, with the microphone on under Options.

---

## 0. Intro (30 sec)

**SHOW:** the app, then click the three tabs at the top.

> "This is my fantasy football league app: React, Express and MySQL. Since Stage 2 I
> added an Add / drop page, indexes, and transactions."

## 1. SQL injection (1 min 45 sec), 7%

**SHOW:** `server/index.js` line 112 (`app.post`). Point at the `?` marks on line 117.

> "SQL injection is when user input is glued into the SQL and changes the query. I
> prevent it with prepared statements. The SQL text is fixed, the question marks are
> placeholders, and the values are sent separately, so input is always data."

**SHOW:** `server/transactions.js` line 85.

> "The report uses a stored procedure, also called with placeholders."

**SHOW:** `server/index.js` lines 26 to 38.

> "I also check input. An id has to be a positive whole number or it's rejected."

**DO:** Manage players tab. First name `Bobby`, Last name `'); DROP TABLE Player; --`,
Position `K`, Pro team Dallas Cowboys, Fantasy team Free agent, Draft rank `300`.
Click **Add player**. Scroll to the bottom.

> "Here's an attack. It was saved as a strange last name, and the Player table is still here."

**DO:** click **Delete** on that player.

## 2. Indexes (2 min 30 sec), 6%

**SHOW:** `db/indexes.sql`, lines 11, 14, 17.

> "These three support the player report. This one is for filtering by fantasy team, and it
> also gives the roster and free agent lists on the Add / drop page. This one is for
> position, and this one for pro team. Each has draft rank as the second column, because
> the report sorts by draft rank and can filter on a range of it. Equality column first,
> range column second, so the matching entries are next to each other."

**SHOW:** line 20.

> "This one is for the total points range filter. B+ trees work for ranges, hash indexes don't."

**SHOW:** lines 25 to 27.

> "These support the dropdowns: fantasy teams, pro teams and positions. They load every time a
> page opens. The index has every column the query needs, already sorted."

**SHOW:** `db/procedures.sql` lines 28 to 36.

> "These are the report conditions that use the indexes."

**DO:** in the third terminal:

```bash
cd ~/cs-app-hello && mysql -u root -t fantasy_league < db/explain.sql
```

Point at the `key` and `rows` columns for query 2, query 4 and query 5.

> "EXPLAIN shows which index MySQL picks. Running backs ranked 1 to 24 reads about 12 rows
> instead of 38. Players with 200 or more points reads 5 rows instead of all 100. The
> dropdown says Using index, so it never reads the table."

> "Indexes aren't free. They take space and slow down inserts, updates and deletes, so I
> didn't index columns that no query filters on."

## 3. Transactions and isolation levels (3 min), 6%

**SHOW:** `server/transactions.js` line 15, then 18 to 24, then the steps at 37, 46, 55, 65.

> "Signing a player is one transaction: drop a player, check the new player is still free,
> check the team has room, then sign. It commits at the end, or rolls back if anything fails."

**DO:** Manage players. Add `Brandon` `Aubrey`, position `K`, Dallas Cowboys, Free agent,
draft rank `186`, stats blank.

**DO:** browser tab 1, refresh, **Add / drop**. Team Boiler Up Ballers, Add Brandon Aubrey,
Drop Kyle Monangai. **Don't click Submit.**

**DO:** browser tab 2, refresh, **Add / drop**. Team Gridiron Gurus, Add Brandon Aubrey,
Drop J.K. Dobbins. Click **Submit**.

**DO:** back to tab 1. Click **Submit**. It says "That player was already signed by a team."

> "Two owners wanted the same player and the other one got him first. My page was out of date,
> so the transaction checked again and rolled back. Kyle Monangai is still on my
> team, because the rollback undid the drop too. That's atomicity."

**SHOW:** `server/transactions.js` lines 55 to 63.

> "I use SERIALIZABLE here. A team can have 10 players. If two users both see 9 and both
> sign someone, the team gets 11. That new row is a phantom. REPEATABLE READ only locks
> individual rows, so it allows this. SERIALIZABLE locks the whole range."

**DO:** in the same third terminal (you are already in `cs-app-hello` from part 2):

```bash
cd server && npm run demo:concurrency
```

> "This runs that race with my real code. READ COMMITTED and REPEATABLE READ end with 11
> players, which is wrong. SERIALIZABLE ends with 10. One user is rolled back, here because of
> a deadlock or a full roster, and the app asks them to try again. The cost is less concurrency,
> which is fine because add/drop is short and rare."

**SHOW:** `server/transactions.js` line 83.

> "The report uses REPEATABLE READ. It reads the players twice, for the list and for the
> averages, and both reads have to match. It only reads, so it doesn't need SERIALIZABLE."

## 4. AI usage (1 min), 6%

**SHOW:** `docs/STAGE3.md`, section 4.

> "I used Claude, including Claude Code. It wrote most of the code and the documentation,
> including the indexes, the transaction code and an outline for this video."

Then say, from your own finished list, **only things you really did**: what you decided,
what you ran, what you saw, which documentation you read, and what you changed.

## 5. Wrap up (15 sec)

> "One known limitation: the Manage players page doesn't check the 10-player limit, only
> Add / drop does. The code is on GitHub. Thanks."

Stop recording, check the sound, and check the length is between 5 and 10 minutes.

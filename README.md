# Boiler Fantasy League

CS 348 course project by Saatvik Sharma. React front end, Express API, MySQL database.

- **Manage players:** add, edit and delete players
- **Player report:** filter players and see statistics (stored procedure)
- **Add / drop:** sign a free agent and drop a player in one transaction

## Run it

Needs Node.js and MySQL. The first line deletes and recreates the `fantasy_league` database.

```bash
mysql -u root < db/schema.sql
mysql -u root < db/seed.sql
mysql -u root < db/indexes.sql
mysql -u root < db/procedures.sql

cd server && cp .env.example .env && npm install && npm start   # API on port 5050
```

In a second terminal:

```bash
npm install
echo "DANGEROUSLY_DISABLE_HOST_CHECK=true" > .env
npm start   # http://localhost:3000
```

## Documentation

- [Database design](docs/DB_DESIGN.md)
- [SQL injection, indexes, transactions](docs/STAGE3.md)
- [AI Usage](docs/STAGE3.md#4-ai-usage)

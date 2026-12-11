DROP DATABASE IF EXISTS fantasy_league;
CREATE DATABASE fantasy_league;
USE fantasy_league;

CREATE TABLE League (
    league_id    INTEGER      NOT NULL AUTO_INCREMENT,
    league_name  VARCHAR(50)  NOT NULL,
    season_year  INTEGER      NOT NULL,
    PRIMARY KEY (league_id)
);

CREATE TABLE FantasyTeam (
    team_id      INTEGER      NOT NULL AUTO_INCREMENT,
    team_name    VARCHAR(50)  NOT NULL,
    owner_name   VARCHAR(50)  NOT NULL,
    league_id    INTEGER      NOT NULL,
    PRIMARY KEY (team_id),
    FOREIGN KEY (league_id) REFERENCES League (league_id)
);

CREATE TABLE ProTeam (
    pro_team_id  INTEGER      NOT NULL AUTO_INCREMENT,
    city         VARCHAR(30)  NOT NULL,
    nickname     VARCHAR(30)  NOT NULL,
    abbreviation VARCHAR(3)   NOT NULL UNIQUE,
    PRIMARY KEY (pro_team_id)
);

CREATE TABLE Position (
    position_code  VARCHAR(3)   NOT NULL,
    position_name  VARCHAR(30)  NOT NULL,
    PRIMARY KEY (position_code)
);


CREATE TABLE Player (
    player_id        INTEGER       NOT NULL AUTO_INCREMENT,
    first_name       VARCHAR(30)   NOT NULL,
    last_name        VARCHAR(30)   NOT NULL,
    position_code    VARCHAR(3)    NOT NULL,
    pro_team_id      INTEGER       NOT NULL,
    fantasy_team_id  INTEGER,
    draft_rank       INTEGER       NOT NULL UNIQUE CHECK (draft_rank >= 1),
    games_played     INTEGER       CHECK (games_played BETWEEN 0 AND 17),
    total_points     DECIMAL(6,1),
    PRIMARY KEY (player_id),
    FOREIGN KEY (position_code)   REFERENCES Position (position_code),
    FOREIGN KEY (pro_team_id)     REFERENCES ProTeam (pro_team_id),
    FOREIGN KEY (fantasy_team_id) REFERENCES FantasyTeam (team_id)
        ON DELETE SET NULL
);

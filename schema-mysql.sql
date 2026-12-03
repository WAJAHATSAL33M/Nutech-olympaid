-- Use a fresh database: old PHP schemas and encrypted records require migration.
SET NAMES utf8mb4;
-- NUTECH Olympiad 2026 V7 | MySQL/MariaDB (Vercel).
-- Run in the target MySQL database.
-- No DROP, DELETE or TRUNCATE. Existing records and settings are preserved.

CREATE TABLE IF NOT EXISTS sports (
 name VARCHAR(200) NOT NULL PRIMARY KEY,
 players INTEGER NOT NULL,
 fee INTEGER NULL,
 capacity INTEGER NOT NULL DEFAULT 100,
 is_open INTEGER NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;
CREATE TABLE IF NOT EXISTS staff (
 username VARCHAR(200) NOT NULL PRIMARY KEY,
 role VARCHAR(200) NOT NULL,
 password_hash VARCHAR(200) NOT NULL,
 active INTEGER NOT NULL DEFAULT 1,
 auth_version INTEGER NOT NULL DEFAULT 1
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;
CREATE TABLE IF NOT EXISTS registrations (
 id VARCHAR(200) NOT NULL PRIMARY KEY,
 track_hash VARCHAR(200) NOT NULL UNIQUE,
 sport VARCHAR(200) NOT NULL,
 fee INTEGER NOT NULL,
 team_hash VARCHAR(200) NOT NULL UNIQUE,
 transaction_hash VARCHAR(200) NOT NULL UNIQUE,
 payload LONGTEXT NOT NULL,
 receipt LONGTEXT NOT NULL,
 payment VARCHAR(200) NOT NULL DEFAULT 'Pending',
 created TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
,
 KEY idx_reg_sport (sport)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;
CREATE TABLE IF NOT EXISTS players (
 id VARCHAR(200) NOT NULL PRIMARY KEY,
 reg_id VARCHAR(200) NOT NULL,
 cnic_hash VARCHAR(200) NOT NULL,
 payload LONGTEXT NOT NULL,
 photo LONGTEXT NOT NULL,
 verified INTEGER NOT NULL DEFAULT 0,
 serial VARCHAR(200) NULL UNIQUE,
 CONSTRAINT fk_player_reg FOREIGN KEY (reg_id) REFERENCES registrations(id)
,
 KEY idx_player_cnic (cnic_hash),
 KEY idx_player_reg (reg_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;
CREATE TABLE IF NOT EXISTS issues (
 id VARCHAR(200) NOT NULL PRIMARY KEY,
 reg_id VARCHAR(200) NOT NULL,
 player_id VARCHAR(200) NOT NULL,
 payload LONGTEXT NOT NULL,
 status VARCHAR(200) NOT NULL DEFAULT 'Open',
 CONSTRAINT fk_issue_reg FOREIGN KEY (reg_id) REFERENCES registrations(id),
 CONSTRAINT fk_issue_player FOREIGN KEY (player_id) REFERENCES players(id)
,
 KEY idx_issue_player (player_id,status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;
CREATE TABLE IF NOT EXISTS replacements (
 id VARCHAR(200) NOT NULL PRIMARY KEY,
 reg_id VARCHAR(200) NOT NULL,
 player_id VARCHAR(200) NOT NULL,
 payload LONGTEXT NOT NULL,
 photo LONGTEXT NOT NULL,
 status VARCHAR(200) NOT NULL DEFAULT 'Pending',
 CONSTRAINT fk_replacement_reg FOREIGN KEY (reg_id) REFERENCES registrations(id),
 CONSTRAINT fk_replacement_player FOREIGN KEY (player_id) REFERENCES players(id)
,
 KEY idx_rep_player (player_id,status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;
CREATE TABLE IF NOT EXISTS settings (
 name VARCHAR(200) NOT NULL PRIMARY KEY,
 value LONGTEXT NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;
CREATE TABLE IF NOT EXISTS logs (
 id BIGINT AUTO_INCREMENT PRIMARY KEY,
 staff VARCHAR(200) NOT NULL,
 action VARCHAR(200) NOT NULL,
 record VARCHAR(200) NOT NULL,
 created TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;
CREATE TABLE IF NOT EXISTS rate_limits (
 bucket VARCHAR(200) NOT NULL PRIMARY KEY,
 attempts INTEGER NOT NULL DEFAULT 0,
 expires BIGINT NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;
CREATE TABLE IF NOT EXISTS ambassadors (
 code VARCHAR(200) NOT NULL PRIMARY KEY,
 name VARCHAR(200) NOT NULL,
 university VARCHAR(200) NOT NULL,
 status VARCHAR(200) NOT NULL DEFAULT 'Pending',
 created TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;
CREATE TABLE IF NOT EXISTS live_revision (
 id INTEGER NOT NULL PRIMARY KEY,
 revision INTEGER NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;
CREATE TABLE IF NOT EXISTS ambassador_contacts (
 code VARCHAR(200) NOT NULL PRIMARY KEY,
 cnic_hash VARCHAR(200) NOT NULL UNIQUE,
 payload LONGTEXT NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

INSERT INTO live_revision(id,revision) VALUES (1,0) ON DUPLICATE KEY UPDATE id=id;
INSERT INTO sports(name,players,fee,capacity,is_open) VALUES
 ('Cricket',12,4000,100,1),
 ('Futsal',10,4000,100,1),
 ('Volleyball',8,1500,100,1),
 ('Basketball',8,4000,100,1),
 ('Tug of War',8,1000,100,1),
 ('Arm Wrestling',1,1000,100,1),
 ('Robot War',1,3000,100,1),
 ('Deadlift',1,800,100,1),
 ('Badminton Singles',1,1000,100,1),
 ('Badminton Doubles',2,1500,100,1),
 ('Table Tennis Singles',1,1200,100,1),
 ('Table Tennis Doubles',2,2000,100,1),
 ('Snooker Singles',1,800,100,1),
 ('Snooker Doubles',2,1500,100,1),
 ('Ludo',2,400,100,1),
 ('PUBG',4,3200,100,1),
 ('Free Fire',4,3200,100,1),
 ('Tekken 8',2,1600,100,1),
 ('Valorant',4,3200,100,1),
 ('FIFA (2v2)',2,1600,100,1),
 ('Abstract Painting',1,1000,100,1),
 ('Whimsical Art',1,1000,100,1),
 ('Nature Art',1,1200,100,1),
 ('Self-Awareness Painting',1,1300,100,1),
 ('Black and White Painting',1,1000,100,1),
 ('Heritage Painting',1,1300,100,1),
 ('Live / Moment Painting',1,1200,100,1) ON DUPLICATE KEY UPDATE name=name;
-- Compatibility: retain the generic art entry, closed until configured.
INSERT INTO sports(name,players,fee,capacity,is_open) VALUES ('Art Competition',1,NULL,100,0) ON DUPLICATE KEY UPDATE name=name;
INSERT INTO settings(name,value) VALUES
 ('paymentInstructions','Contact the organizers for official payment instructions.'),
 ('paymentMethod','Easypaisa'),
 ('paymentTitle',''),
 ('paymentNumber',''),
 ('paymentAccount',''),
 ('concertFee','2500') ON DUPLICATE KEY UPDATE name=name;
-- No default administrator is created. Use the Vercel application setup procedure.
UPDATE live_revision SET revision=revision+1 WHERE id=1;

CREATE TABLE IF NOT EXISTS universities (
 name VARCHAR(200) NOT NULL PRIMARY KEY,
 active INTEGER NOT NULL DEFAULT 1,
 created TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;
INSERT INTO universities(name,active) VALUES ('National University of Technology (NUTECH)',1) ON DUPLICATE KEY UPDATE name=name;
UPDATE live_revision SET revision=revision+1 WHERE id=1;


CREATE TABLE IF NOT EXISTS sessions (
 token_hash VARCHAR(200) PRIMARY KEY,
 username VARCHAR(200) NOT NULL,
 auth_version INTEGER NOT NULL,
 expires BIGINT NOT NULL,
 CONSTRAINT fk_session_staff FOREIGN KEY (username) REFERENCES staff(username),
 KEY idx_sessions_expires (expires)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

CREATE TABLE IF NOT EXISTS evidence_uploads (
 token_hash VARCHAR(200) PRIMARY KEY,
 object_key VARCHAR(200) NOT NULL UNIQUE,
 purpose VARCHAR(200) NOT NULL CHECK (purpose IN ('player','receipt','replacement')),
 expires BIGINT NOT NULL
,
 KEY idx_upload_expiry (expires)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

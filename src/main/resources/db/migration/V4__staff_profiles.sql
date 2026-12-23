ALTER TABLE users
    ADD COLUMN full_name VARCHAR(100) NOT NULL DEFAULT '',
    ADD COLUMN email VARCHAR(160) UNIQUE,
    ADD COLUMN session_version BIGINT NOT NULL DEFAULT 0;

UPDATE users SET full_name=CASE username
    WHEN 'admin' THEN 'Administrator'
    WHEN 'staf' THEN 'Staf Gudang'
    ELSE username END;

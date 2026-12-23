-- Revoke access without changing historical movements or order ownership.
UPDATE users SET enabled = FALSE, session_version = session_version + 1
WHERE role <> 'ADMIN' AND enabled = TRUE;

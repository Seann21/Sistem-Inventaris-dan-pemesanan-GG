-- Fictional names for the original demo accounts only. Preserve edited profiles.
UPDATE users SET full_name='Ardi Pratama'
WHERE username='admin' AND role='ADMIN' AND BINARY full_name='Administrator';
UPDATE users SET full_name='Rina Wulandari'
WHERE username='staf' AND role='STAF' AND BINARY full_name='Staf Gudang';

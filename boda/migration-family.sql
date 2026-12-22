-- Add names for reserved seats and unify the first imported household.
CREATE TABLE IF NOT EXISTS guest_slots (guest_id TEXT PRIMARY KEY REFERENCES guests(id) ON DELETE CASCADE, label TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS guests_group ON guests(group_name);
INSERT OR IGNORE INTO guest_slots(guest_id,label) SELECT id,name FROM guests WHERE name LIKE 'Pendiente ·%';
UPDATE guests SET group_name='Grupo 1' WHERE group_name='Grupo 01';

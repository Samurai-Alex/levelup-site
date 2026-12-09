// c was created by hand once; the row is inserted only if missing, so the live total is never reset.
export const SCHEMA = [
  'CREATE TABLE IF NOT EXISTS c (id INTEGER PRIMARY KEY, n INTEGER NOT NULL DEFAULT 0)',
  'INSERT INTO c (id, n) SELECT 1, 0 WHERE NOT EXISTS (SELECT 1 FROM c WHERE id = 1)',
  'CREATE TABLE IF NOT EXISTS ev (day TEXT NOT NULL, k TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (day, k))',
  'CREATE TABLE IF NOT EXISTS rv (id INTEGER PRIMARY KEY AUTOINCREMENT, at TEXT NOT NULL, lang TEXT NOT NULL, name TEXT NOT NULL, stars INTEGER NOT NULL, text TEXT NOT NULL, ok INTEGER NOT NULL DEFAULT 0)',
  'CREATE TABLE IF NOT EXISTS act (day TEXT NOT NULL, id TEXT NOT NULL, v TEXT NOT NULL, PRIMARY KEY (day, id))',
  'CREATE TABLE IF NOT EXISTS st (id TEXT NOT NULL, e TEXT NOT NULL, day TEXT NOT NULL, PRIMARY KEY (id, e))',
  'CREATE TABLE IF NOT EXISTS seen (day TEXT NOT NULL, h TEXT NOT NULL, k TEXT NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (day, h, k))',
];
// SQLite has no ADD COLUMN IF NOT EXISTS: each is run once more on every setup and "duplicate column" is expected.
export const COLUMNS = ['ALTER TABLE rv ADD COLUMN tok TEXT'];
export const DUPLICATE = /duplicate column name/i;

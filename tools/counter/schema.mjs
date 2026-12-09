// Схема D1 levelup-counter: усі таблиці, з якими працює worker.js. setup.mjs виконує це перед кожним розгортанням,
// тест schema.test.mjs — на справжньому SQLite, щоб нова база не падала на першому ж запиті.
// Таблицю c (загальна кількість скачувань) колись створили вручну; тепер вона тут разом із рядком id = 1:
// без нього UPDATE у /dl нічого не рахує. Рядок додається лише якщо його немає — наявне число не скидається.
export const SCHEMA = [
  'CREATE TABLE IF NOT EXISTS c (id INTEGER PRIMARY KEY, n INTEGER NOT NULL DEFAULT 0)',
  'INSERT INTO c (id, n) SELECT 1, 0 WHERE NOT EXISTS (SELECT 1 FROM c WHERE id = 1)',
  'CREATE TABLE IF NOT EXISTS ev (day TEXT NOT NULL, k TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (day, k))',
  'CREATE TABLE IF NOT EXISTS rv (id INTEGER PRIMARY KEY AUTOINCREMENT, at TEXT NOT NULL, lang TEXT NOT NULL, name TEXT NOT NULL, stars INTEGER NOT NULL, text TEXT NOT NULL, ok INTEGER NOT NULL DEFAULT 0)',
  'CREATE TABLE IF NOT EXISTS act (day TEXT NOT NULL, id TEXT NOT NULL, v TEXT NOT NULL, PRIMARY KEY (day, id))',
  'CREATE TABLE IF NOT EXISTS st (id TEXT NOT NULL, e TEXT NOT NULL, day TEXT NOT NULL, PRIMARY KEY (id, e))',
];

CREATE TABLE waiting (
  -- becomes the booking code when a place opens
  code TEXT PRIMARY KEY,
  item TEXT NOT NULL,
  day TEXT NOT NULL,
  time TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('waiting', 'placed', 'left')),
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  lang TEXT NOT NULL CHECK (lang IN ('en', 'ar')),
  created TEXT NOT NULL,
  -- one line place per phone and time while waiting; empty once placed or left, so nobody can be in line twice
  hold TEXT UNIQUE
);
CREATE INDEX waiting_time ON waiting (item, day, time);

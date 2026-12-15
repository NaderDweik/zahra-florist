CREATE TABLE outbox (
  booking TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('placed', 'tomorrow', 'soon')),
  day TEXT NOT NULL,
  time TEXT NOT NULL,
  phone TEXT NOT NULL,
  lang TEXT NOT NULL CHECK (lang IN ('en', 'ar')),
  body TEXT NOT NULL,
  created TEXT NOT NULL,
  sent TEXT NOT NULL DEFAULT '',
  -- one message of each kind per booking and start; a moved booking gets new ones
  PRIMARY KEY (booking, kind, day, time)
);

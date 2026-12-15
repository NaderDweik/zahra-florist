CREATE TABLE bookings (
  code TEXT PRIMARY KEY,
  item TEXT NOT NULL,
  day TEXT NOT NULL,
  time TEXT NOT NULL,
  seat INTEGER,
  status TEXT NOT NULL CHECK (status IN ('booked', 'arrived', 'done', 'noshow', 'cancelled')),
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  lang TEXT NOT NULL CHECK (lang IN ('en', 'ar')),
  fils INTEGER NOT NULL CHECK (fils >= 0),
  note TEXT NOT NULL DEFAULT '',
  created TEXT NOT NULL,
  -- one person per place; a cancelled booking has no seat, and empty seats never clash
  UNIQUE (item, day, time, seat)
);
CREATE INDEX bookings_day ON bookings (day);
CREATE INDEX bookings_phone ON bookings (phone);

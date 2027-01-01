CREATE TABLE attempts (
  bucket TEXT NOT NULL,
  n INTEGER NOT NULL,
  at TEXT NOT NULL,
  PRIMARY KEY (bucket, n)
);

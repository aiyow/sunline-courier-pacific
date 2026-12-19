CREATE TABLE rooms(code TEXT PRIMARY KEY, started INTEGER NOT NULL DEFAULT 0, goal INTEGER NOT NULL DEFAULT 0, created INTEGER NOT NULL);
--> statement-breakpoint
CREATE TABLE members(code TEXT NOT NULL, token TEXT NOT NULL, seat INTEGER NOT NULL, nickname TEXT NOT NULL, state TEXT, seen INTEGER NOT NULL, points INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(code,token), UNIQUE(code,seat), FOREIGN KEY(code) REFERENCES rooms(code) ON DELETE CASCADE);
--> statement-breakpoint
CREATE INDEX room_age ON rooms(created);

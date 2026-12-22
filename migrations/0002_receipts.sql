-- Only the Worker has a binding. Public handlers read the reports table alone.
CREATE TABLE reports (
 id TEXT PRIMARY KEY,
 created INTEGER NOT NULL,
 snapshot TEXT NOT NULL CHECK(json_valid(snapshot))
) STRICT;

CREATE TABLE private_leads (
 id TEXT PRIMARY KEY,
 report_id TEXT NOT NULL REFERENCES reports(id),
 email TEXT NOT NULL,
 company TEXT NOT NULL,
 role TEXT NOT NULL,
 spend TEXT NOT NULL,
 intent TEXT NOT NULL CHECK(intent IN ('save','call','alert')),
 created INTEGER NOT NULL,
 delivery TEXT NOT NULL CHECK(delivery IN ('pending','sending','accepted','retry','failed')),
 first_attempt INTEGER,
 last_attempt INTEGER,
 attempts INTEGER NOT NULL DEFAULT 0,
 provider_id TEXT,
 UNIQUE(report_id,email)
) STRICT;

CREATE TABLE request_limits (
 bucket TEXT NOT NULL,
 client TEXT NOT NULL,
 window INTEGER NOT NULL,
 uses INTEGER NOT NULL,
 PRIMARY KEY(bucket,client,window)
) STRICT;
CREATE INDEX expires ON request_limits(window);

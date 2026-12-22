-- Only anonymous counters and spend holds live here. No prompts or IPs.
CREATE TABLE intake_holds (
 id TEXT PRIMARY KEY,
 client TEXT NOT NULL,
 created INTEGER NOT NULL,
 through_day INTEGER NOT NULL,
 neurons INTEGER NOT NULL CHECK(neurons > 0),
 settled INTEGER NOT NULL DEFAULT 0 CHECK(settled IN (0,1))
) STRICT;
CREATE INDEX intake_by_client ON intake_holds(client,created);
CREATE INDEX intake_by_day ON intake_holds(through_day);

import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dateCoverage, distinctQuotes, istDate } from "./evidence.mjs";

const git = (...args) => execFileSync("git", args, { encoding: "utf8" }).trim();
const tracked = new Set(git("ls-files").split("\n"));
const files =
  "README ARCHITECTURE BUILD_LOG RETRO TESTS PRICING_SOURCES MODEL_TIERS PROMPTS GTM UNIT_ECONOMICS CUSTOMER_CONVERSATIONS LANDING_COPY METRICS".split(
    " ",
  );
const issues = new Set();
function check(ok, reason) {
  if (!ok) issues.add(reason);
}
const words = (text) =>
  text
    .replace(/\]\([^)]+\)/g, "]")
    .split(/\s+/)
    .filter((w) => /[\p{L}\d]/u.test(w)).length;
function count(label, text, min, max) {
  const n = words(text);
  console.log(label, n, "words");
  check(n >= min && n <= max, label + " needs " + min + "–" + max + " words");
}

const docs = {};
const urls = new Set();
const images = new Set();
for (const name of files) {
  const file = name + ".md";
  check(tracked.has(file) && existsSync(file), "Missing tracked " + file);
  const body = (docs[name] = existsSync(file)
    ? readFileSync(file, "utf8").replaceAll("\r", "")
    : "");
  check(name === "BUILD_LOG" || /^# \S/.test(body), file + " needs a title");
  check(
    !/\b(?:TODO|FIXME|TBD|lorem ipsum)\b|\[insert |<placeholder>|demo video pending|still needs a verified sender|delivery remains unverified|unreported|no interview evidence/i.test(
      body,
    ),
    file + " has unresolved evidence or placeholders",
  );
  for (const [, image, label, target] of body.matchAll(
    /(!?)\[([^\]]*)\]\(([^)]+)\)/g,
  )) {
    if (/^https?:/.test(target)) {
      check(URL.canParse(target), file + " has malformed URL " + target);
      urls.add(target);
    } else {
      const path = target.split("#")[0];
      if (path)
        check(
          tracked.has(path) && existsSync(path),
          file + " has missing local link " + path,
        );
      if (
        image &&
        name === "README" &&
        path &&
        label.trim() &&
        existsSync(path) &&
        readFileSync(path).length > 0
      )
        images.add(path);
    }
  }
}
console.log(
  files.length,
  "required documents,",
  images.size,
  "screenshots,",
  urls.size,
  "external link targets (syntax only)",
);
check(
  tracked.has(".github/workflows/ci.yml") &&
    existsSync(".github/workflows/ci.yml"),
  "Missing CI workflow",
);
check(
  images.size >= 3,
  "README needs three distinct local screenshots with alt text",
);
check(/^## Decisions$/m.test(docs.README), "Missing Decisions heading");
check(
  /\[[^\]]*(?:demo|video|walkthrough)[^\]]*\]\(https:\/\//i.test(docs.README),
  "Missing public demo link in README",
);
check(
  docs.README.includes(
    "https://token-receipt-jerome.jeromeprince777.workers.dev",
  ),
  "Missing deployed URL",
);
for (const name of ["GTM", "UNIT_ECONOMICS", "METRICS"])
  count(name, docs[name], ...(name === "METRICS" ? [200, 500] : [300, 700]));
function sections(name, n, min, max) {
  const entries = docs[name].split(/^## /m).slice(1);
  check(
    entries.length === n,
    name + " needs " + n + " level-two sections for review",
  );
  for (const [i, entry] of entries.entries()) {
    const body = entry.slice(entry.indexOf("\n") + 1);
    count(name + " " + (i + 1), body, min, max);
    if (name === "CUSTOMER_CONVERSATIONS")
      check(
        distinctQuotes(body) >= 3,
        "Check three distinct verbatim quotes for interview " + (i + 1),
      );
  }
}
sections("RETRO", 5, 150, 400);
sections("CUSTOMER_CONVERSATIONS", 3, 150, 300);
check(
  !/conversation with a payer is still needed/i.test(
    docs.CUSTOMER_CONVERSATIONS,
  ),
  "Confirm three API payers. A walkthrough with a user of an employer-paid account is recorded separately.",
);
for (const [label, max] of [
  ["Headline", 10],
  ["Subheadline", 25],
]) {
  const value =
    docs.LANDING_COPY.split("\n")
      .find((line) => line.startsWith("**" + label + "**"))
      ?.split("**")[2] || "";
  count(label, value, 1, max);
}
check(
  (docs.LANDING_COPY.match(/^### .+\?$/gm) || []).length === 5,
  "Check the five FAQs",
);
const windowDays = Array.from({ length: 6 }, (_, i) => "2026-12-" + (22 + i));
const today = istDate(Date.now());
const committed = git("log", "main", "--format=%at")
  .split("\n")
  .map((time) => istDate(Number(time) * 1000));
const {
  observed: dates,
  remaining,
  possible,
} = dateCoverage(windowDays, committed, today);
console.log("Commit dates on main in IST", [...dates].sort().join(", "));
console.log(
  "Available dates without a commit in IST",
  remaining.join(", ") || "none",
);
check(
  possible >= 5,
  "At most " +
    possible +
    " dates are reachable with new work. Check for existing unmerged history.",
);
check(dates.size >= 5, "Need five real commit dates in the six-day window");
const entries = docs.BUILD_LOG.trim().split(/^## /m).slice(1);
const recorded = new Set();
for (const entry of entries) {
  const [heading, ...lines] = entry.trim().split("\n");
  const parsed = heading.match(/^Day ([1-6]) — (\d{4}-\d\d-\d\d)$/);
  if (!parsed || windowDays[parsed[1] - 1] !== parsed[2]) {
    issues.add("Invalid day heading " + heading);
    continue;
  }
  const date = parsed[2];
  check(date <= today, "Future log entry " + date);
  check(!recorded.has(date), "Duplicate log date " + date);
  recorded.add(date);
  for (const [index, label] of [
    "Hours worked",
    "Shipped today",
    "Learned",
    "Stuck on",
    "Tomorrow",
  ].entries()) {
    check(
      lines[index]?.startsWith("**" + label + ":** ") &&
        lines[index].length > label.length + 6,
      heading + " missing " + label,
    );
  }
  check(
    dates.has(date) || /^\*\*Hours worked:\*\* 0 hours?\b/i.test(lines[0]),
    "Check log against main for " + date,
  );
}
for (const date of dates)
  check(recorded.has(date), "Missing log for commit date " + date);
for (const date of windowDays) {
  if (date < today)
    check(recorded.has(date), "Missing daily entry for " + date);
}
check(
  recorded.size === 6,
  "Log has " + recorded.size + " of six dates. Record only actual days.",
);
console.log(
  "Manually verify participant eligibility, duration, permissions, quotes, live links, inbox delivery, CI and video playback.",
);
for (const item of issues) console.error("OPEN", item);
if (issues.size) process.exitCode = 1;

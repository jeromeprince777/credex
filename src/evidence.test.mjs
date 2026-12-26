import { expect, it } from "vitest";
import { dateCoverage, distinctQuotes, istDate } from "../scripts/evidence.mjs";

it("counts distinct quotations without accepting blank or repeated text", () => {
  expect(distinctQuotes('“Alpha beta” " alpha  BETA " "  " “gamma”')).toBe(2);
  expect(distinctQuotes('“A” "B" “C”')).toBe(3);
});

it("changes the assignment day at midnight in India", () => {
  const midnight = Date.UTC(2026, 11, 25, 18, 30);
  expect(istDate(midnight - 1)).toBe("2026-12-25");
  expect(istDate(midnight)).toBe("2026-12-26");
});

it("counts a work date once and excludes future or out-of-window commits", () => {
  const days = [22, 23, 24, 25, 26, 27].map((day) => "2026-12-" + day);
  const result = dateCoverage(
    days,
    [days[0], days[0], days[4], days[5], "2026-12-21"],
    days[4],
  );
  expect([...result.observed]).toEqual([days[0], days[4]]);
  expect(result.remaining).toEqual([days[5]]);
  expect(result.possible).toBe(3);
  expect(dateCoverage(days, [], "2026-12-28").possible).toBe(0);
});

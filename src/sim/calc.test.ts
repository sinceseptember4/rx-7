import { expect, it } from "vitest";
import { plans } from "./catalog";
import { calculate, initial } from "./calc";
it.each(Object.keys(plans))("%s default and invalid", (id) => {
  const d = initial(id);
  expect(calculate(id, d).total).toBeGreaterThan(0);
  d.v[Object.keys(d.v)[0]] = NaN;
  expect(() => calculate(id, d)).toThrow();
});
it("annual costs and payback", () => {
  const r = calculate("server", initial("server"));
  expect(r.total).toBeCloseTo(111101);
  expect(r.hint).toContain("51か月");
  expect(r.line.at(-1)?.[1]).toBe(120000);
  const d = initial("server");
  d.v.rise = 10;
  d.v.years = 2;
  expect(calculate("server", d).total).toBeCloseTo(50000 + 12220.2 * 2.1);
});
it("infrastructure includes all components once", () => {
  const r = calculate("infrastructure", initial("infrastructure"));
  expect(r.total).toBeCloseTo(
    50000 + 160000 + 20200 + (94 * 24 * 365 * 5 * 31) / 1000,
  );
});
it("RAID levels and mixed disk sizes", () => {
  const d = initial("nas");
  d.g.disks[0].tb = 12;
  for (const [i, t] of [32, 8, 24, 16, 16].entries()) {
    d.v.raid = i;
    const r = calculate("nas", d);
    expect(r.bars[0][1]).toBe(t);
    expect(r.bars[2][1]).toBe(4);
  }
  d.g.disks.pop();
  expect(() => calculate("nas", d)).toThrow();
});
it.each([
  ["transfer", 1000],
  ["labor", 4800000],
  ["web", 3350],
  ["revenue", 8700],
  ["storage", 144000],
  ["vps", 138000],
  ["ai", 2025],
])("%s exact result", (id, value) => {
  expect(calculate(String(id), initial(String(id))).total).toBeCloseTo(
    Number(value),
  );
});

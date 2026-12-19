import { it, expect } from "vitest";
import { convert } from "./convert";
it("9 tools", async () => {
  expect(await convert("json", "[9007199254740993]")).toContain(
    "9007199254740993",
  );
  expect(await convert("sql", "select a from t")).toContain("\n");
  expect(await convert("diff", "a", "b")).toContain("+ b");
  expect(await convert("csv-json", "a,b\n01,c")).toContain('"01"');
  expect(
    await convert("base64", await convert("base64", "日本語"), "", 1),
  ).toBe("日本語");
  expect(await convert("uuid", "1")).toHaveLength(36);
  expect(await convert("ip-cidr", "0.0.0.0/0")).toContain("4294967296");
  expect(await convert("unix-time", "0")).toContain("09:00");
  expect(await convert("url-encode", "a/b")).toBe("a%2Fb");
});
it.each([
  ["json", "{"],
  ["uuid", "101"],
  ["ip-cidr", "1.2.3.4/33"],
  ["csv-json", "a,a"],
  ["url-encode", "%"],
  ["base64", "%"],
  ["diff", ""],
  ["sql", ""],
  ["unix-time", "x"],
])("invalid %s", async (id, a) => {
  await expect(
    convert(id, a, "", id === "url-encode" || id === "base64" ? 1 : 0),
  ).rejects.toThrow();
});

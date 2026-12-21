import { execFileSync } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { existsSync, readFileSync, rmSync, mkdirSync, writeFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("service worker build", () => {
  it("fills in the version and precache list and produces valid JavaScript", () => {
    const out = mkdtempSync(join(tmpdir(), "sw-"));
    mkdirSync(join(out, "kana"), { recursive: true });
    mkdirSync(join(out, "data"), { recursive: true });
    writeFileSync(join(out, "index.html"), "<html></html>");
    writeFileSync(join(out, "kana/index.html"), "<html></html>");
    writeFileSync(join(out, "data/vocab-n5.json"), "[]");
    execFileSync("node", ["scripts/build-sw.mjs"], { env: { ...process.env, SW_OUT_DIR: out } });
    const sw = readFileSync(join(out, "sw.js"), "utf8");
    expect(sw).not.toContain("__VERSION__");
    expect(sw).not.toContain("__PRECACHE__");
    const list = JSON.parse(/const PRECACHE = (\[.*?\]);/.exec(sw)![1]);
    expect(list).toEqual(expect.arrayContaining(["./", "kana/", "data/vocab-n5.json"]));
    expect(list).not.toContain("sw.js");
    execFileSync("node", ["--check", join(out, "sw.js")]);
    rmSync(out, { recursive: true, force: true });
    expect(existsSync(out)).toBe(false);
  });
});

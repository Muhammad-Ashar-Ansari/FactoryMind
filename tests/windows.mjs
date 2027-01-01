import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { test } from "node:test";

test("TypeScript module names stay distinct on Windows", () => {
  const seen = new Map();
  for (const file of readdirSync(new URL("../src/", import.meta.url), {
    recursive: true,
  })) {
    if (!/\.tsx?$/.test(file) || file.endsWith(".d.ts")) continue;
    const key = file.replace(/\.tsx?$/, "").toLowerCase();
    assert.ok(!seen.has(key), `Ambiguous module names: ${seen.get(key)} and ${file}`);
    seen.set(key, file);
  }
});

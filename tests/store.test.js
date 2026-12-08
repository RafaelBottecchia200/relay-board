import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { openStore } from "../server/store.js";
test("concurrent moves preserve the winning version and its event across restart", () => {
  const folder = mkdtempSync(join(tmpdir(), "relay-"));
  const path = join(folder, "test.sqlite");
  let store = openStore(path);
  try {
    const move = { type: "move", id: 1, version: 1, stage: "Investigating" };
    store.apply("Alex", move);
    assert.throws(
      () => store.apply("Sam", { ...move, stage: "Resolved" }),
      /changed/,
    );
    store.close();
    store = openStore(path);
    assert.equal(store.snapshot().cards[0].stage, "Investigating");
    assert.equal(store.snapshot().events.length, 2);
  } finally {
    store.close();
    rmSync(folder, { recursive: true });
  }
});
test("invalid cards leave the board and history untouched", () => {
  const store = openStore(":memory:");
  try {
    const before = store.snapshot();
    assert.throws(() =>
      store.apply("Alex", {
        type: "add",
        kind: "Evidence",
        title: " ",
        detail: "",
      }),
    );
    assert.deepEqual(store.snapshot(), before);
  } finally {
    store.close();
  }
});

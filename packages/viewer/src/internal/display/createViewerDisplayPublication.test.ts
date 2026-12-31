
import assert from "node:assert/strict";
import { test } from "vitest";
import { createViewerDisplayPublication } from "./createViewerDisplayPublication";

/** Record the publication order through the supplied pixel ports. */
function publication() {
  const events: Array<"copy" | "release" | [string, number]> = [];
  let accepted = true;
  const owner = createViewerDisplayPublication({
    copy: (): boolean => {
      events.push("copy");
      return accepted;
    },
    start: (session, generation): void => {
      events.push([session, generation]);
    },
    release: (): void => {
      events.push("release");
    },
  });
  return {
    owner,
    events,
    refuse: (): void => {
      accepted = false;
    },
    admit: (): void => {
      accepted = true;
    },
  };
}

void test("rejects a copy when disposal occurs inside a publication callback", () => {
  for (const phase of ["prepare", "commit", "changed"]) {
    let released = 0;
    let started = 0;
    let stop = phase !== "changed";
    const owner = createViewerDisplayPublication({
      copy: (): boolean => {
        if (stop) owner.dispose();
        return true;
      },
      start: (): void => { started++; },
      release: (): void => { released++; },
    });
    if (!stop) assert.equal(owner.commit("start", 1), true);
    stop = true;
    const accepted = phase === "prepare" ? owner.prepare()
      : phase === "commit" ? owner.commit("commit", 2) : owner.changed();
    assert.deepEqual([accepted, released, started], [false, 1, phase === "changed" ? 1 : 0]);
  }
});

void test("admits the latest saved pixels despite a later staging refusal", () => {
  const staged = publication();
  assert.equal(staged.owner.active(), true);
  assert.equal(staged.owner.changed(), false);
  assert.equal(staged.owner.prepare(), true);
  assert.equal(staged.owner.prepare(), true);
  staged.refuse();
  assert.equal(staged.owner.prepare(), false);
  assert.deepEqual(staged.events, ["copy", "copy", "copy"]);
  assert.equal(staged.owner.commit("review", 4), true);
  assert.deepEqual(staged.events, ["copy", "copy", "copy", ["review", 4]]);
  assert.equal(staged.owner.prepare(), false);
  assert.equal(staged.owner.changed(), false);
  staged.admit();
  assert.equal(staged.owner.changed(), true);
  assert.deepEqual(staged.events.slice(4), ["copy", "copy", ["review", 4]]);
});

void test("copies direct generations before starting and releases a rejected candidate once", () => {
  const direct = publication();
  direct.refuse();
  assert.equal(direct.owner.prepare(), false);
  assert.equal(direct.owner.commit("old", 6), false);
  assert.deepEqual(direct.events, ["copy", "copy"]);
  direct.admit();
  assert.equal(direct.owner.commit("live", 7), true);
  assert.equal(direct.owner.commit("live", 8), true);
  assert.deepEqual(direct.events.slice(2), ["copy", ["live", 7], "copy", ["live", 8]]);

  const retired = publication();
  assert.equal(retired.owner.prepare(), true);
  retired.owner.dispose();
  retired.owner.dispose();
  assert.equal(retired.owner.active(), false);
  assert.equal(retired.owner.prepare(), false);
  assert.equal(retired.owner.commit("discarded", 9), false);
  assert.equal(retired.owner.changed(), false);
  assert.deepEqual(retired.events, ["copy", "release"]);
  assert.equal(direct.owner.changed(), true);
  assert.deepEqual(direct.events.slice(-2), ["copy", ["live", 8]]);
});

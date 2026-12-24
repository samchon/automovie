import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieMark } from "@automovie/interface";
import { Object3D } from "three";

import { chooseInspectionMarks } from "./chooseInspectionMarks";

test("filters by kind and path while retaining the original mark order per anchor", () => {
  const arm = new Object3D();
  const world = mark("world", null);
  const first = mark("first", "arm");
  const second = mark("second", "arm");
  const chosen = chooseInspectionMarks({
    asks: (kind) => kind === "contact",
    selects: (path) => path !== "unselected",
    hidden: () => false,
    anchors: new Map([["arm", arm]]),
    marks: [
      first,
      mark("ignored", "missing", "axis"),
      world,
      mark("unselected", "missing"),
      second,
    ],
  });
  assert.deepEqual(chosen.marks, [first, world, second]);
  assert.deepEqual(chosen.sets.get(arm), [first, second]);
  assert.strictEqual(chosen.sets.get(arm)?.[1], second);
  assert.strictEqual(chosen.sets.get(null)?.[0], world);
});

test("suppresses the selected marks for a hidden anchor or ancestor", () => {
  const parent = new Object3D();
  const child = new Object3D();
  const invisible = new Object3D();
  parent.add(child);
  parent.visible = false;
  invisible.visible = false;
  const chosen = chooseInspectionMarks({
    asks: () => true,
    selects: () => true,
    hidden: (path) => path === "request-hidden",
    anchors: new Map([
      ["child", child],
      ["invisible", invisible],
      ["request-hidden", new Object3D()],
    ]),
    marks: [
      mark("ancestor", "child"),
      mark("self", "invisible"),
      mark("request", "request-hidden"),
    ],
  });
  assert.deepEqual(chosen.marks, []);
  assert.equal(chosen.sets.size, 0);
});

test("lists a mark whose anchor is unavailable and draws the others", () => {
  const lost = mark("contact/hand", "missing/hand");
  const world = mark("contact/floor", null);
  const chosen = chooseInspectionMarks({
    asks: () => true,
    selects: () => true,
    hidden: () => false,
    anchors: new Map(),
    marks: [lost, world],
  });
  assert.deepEqual(chosen.unplaced, [lost]);
  assert.deepEqual(chosen.marks, [world]);
});

function mark(path: string, anchor: string | null, kind = "contact"): IAutoMovieMark {
  return {
    path,
    anchor,
    kind,
    label: kind,
    color: 0,
    shape: { type: "points", points: [0, 0, 0] },
    flagged: false,
  };
}

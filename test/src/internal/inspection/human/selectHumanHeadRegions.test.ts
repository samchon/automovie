import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanInspectionView } from "./IHumanInspectionView.ts";
import { selectHumanHeadRegions } from "./selectHumanHeadRegions.ts";

type Point = IHumanInspectionView["landmarks"][string];
type Direction = IHumanInspectionView["direction"];

function point(source: string, x: number, y: number, visible = true): Point {
  return { x, y, source, visible };
}

function view(direction: Direction, region: string, points: readonly Point[]): IHumanInspectionView {
  return {
    subject: "caio.shape", view: direction, direction, region, pose: "neutral", pass: "clay",
    width: 100, height: 80, metresPerPixel: 0.00025, projectionKey: "fixed", sha256: "a".repeat(64),
    landmarks: Object.fromEntries(points.map((p, i) => [String(i), p])),
  };
}

function row(name: string, x: number, y: number, index = 0): Point[] {
  return [point(`boundary/point/${name}/${index}/81`, x, y), point(`${name}/${index + 1}/93`, x + 5, y + 2)];
}

test("an occluded far lid cannot borrow a nearer crease or an unverified raster corner", () => {
  const points = [
    ...row("lid.front", 67.7, 43.3), ...row("lid.crease", 65.1, 39.1),
    ...row("lid.front.right", 22, 40), point("lid.crease.right/0/3", 20, 38),
    point("lid.crease.right/1/4", 27, 38, false), point("lid.crease.right/1/4", 100, 20),
    point("lid.crease.right/1/5", NaN, 20), point("lid.crease.right/0/6", 26, 38),
    point("sketch/point/lid.crease.right/1/3", 26, 38),
    point("landmark/supraorbitale", 68, 30), point("landmark/subpupil", 67, 51),
    point("landmark/cheekbone", 75, 55),
  ];
  const front = selectHumanHeadRegions(view("front", "eyes", points));
  assert.deepEqual(front.filter((r) => r.name === "eyelid"), [
    { name: "eyelid", side: "left", box: [65, 39, 8, 7], missing: [] },
    { name: "eyelid", side: "right", box: null, missing: ["lid.crease.right"] },
  ]);
  assert.deepEqual(front.find((r) => r.name === "brow and cheek")!.box, [67, 30, 9, 26]);
  for (const direction of ["left", "right", "leftOblique", "rightOblique"] as const) {
    const regions = selectHumanHeadRegions(view(direction, "eyes", points));
    assert.ok(regions.length > 0);
    assert.ok(regions.every((r) => r.side === (direction.startsWith("left") ? "left" : "right")));
  }
  assert.deepEqual(selectHumanHeadRegions(view("back", "eyes", points)), []);
  const face = selectHumanHeadRegions(view("front", "face", points));
  assert.deepEqual(face.filter((r) => r.name === "eyelid"), front.filter((r) => r.name === "eyelid"));
  assert.ok(face.some((r) => r.name === "bridge" && r.box === null && r.missing.includes("nasion")));
});

test("a frontal bridge uses both alar rims while the basal camera sees two distinct nostril interiors", () => {
  const points = [
    point("landmark/nasion", 48, 10), point("landmark/pronasale", 48, 39),
    ...row("alar", 56, 42), ...row("alar.right", 36, 41),
    ...row("nostril", 56, 47), ...row("nostril.right", 36, 47),
  ];
  const front = selectHumanHeadRegions(view("front", "nose", points));
  assert.deepEqual(front.find((r) => r.name === "bridge")!.box, [36, 10, 26, 35]);
  assert.ok(!front.some((r) => r.name === "nostril"));
  const below = selectHumanHeadRegions(view("belowFront", "nose", points));
  assert.deepEqual(below.filter((r) => r.name === "nostril").map((r) => r.box), [[56, 47, 6, 3], [36, 47, 6, 3]]);
  const missing = selectHumanHeadRegions(view("belowFront", "nose", points.slice(0, -2)));
  assert.deepEqual(missing.find((r) => r.name === "nostril" && r.side === "right"),
    { name: "nostril", side: "right", box: null, missing: ["nostril.right"] });
});

test("a closed fissure preserves the two lip sheets from each corner to the shared centre", () => {
  const points = [point("labraleSuperius", 50, 43), point("labraleInferius", 50, 54)];
  for (const path of ["lip.upper", "lip.lower"])
    for (const i of [0, 10, 20]) points.push(point(`${path}/${i}/${100 + i}`, 70 - 2 * i, 49));
  const front = selectHumanHeadRegions(view("front", "mouth", points));
  assert.deepEqual(front.map(({ box }) => box), [[50, 43, 21, 12], [30, 43, 21, 12]]);
  const lost = selectHumanHeadRegions(view("front", "mouth", points.slice(0, -1)));
  assert.deepEqual(lost[0], front[0]);
  assert.deepEqual(lost[1]!.missing, ["lip.lower"]);
  assert.equal(lost[1]!.box, null);
});

test("posterior ear roots use visible outer samples and the profile additionally requires the concha", () => {
  const ear = [point("sketch/point/ear.right/17/4", 91, 66), point("sketch/point/ear.right/17/8", 99.8, 79.1)];
  const back = selectHumanHeadRegions(view("back", "ear", ear));
  assert.deepEqual(back.map((r) => r.box), [null, [91, 66, 9, 14]]);
  assert.deepEqual(selectHumanHeadRegions(view("right", "ear", ear))[0]!.missing, ["concha.right"]);
  const profile = selectHumanHeadRegions(view("right", "ear", [...ear, ...row("concha.right", 86, 68)]));
  assert.deepEqual(profile[0]!.box, [86, 66, 14, 14]);
});

test("the posterior throat and jaw cannot stand in for the visible mandibular margins", () => {
  const points = [
    ...row("jaw", 30, 20, 3), ...row("throat", 31, 38, 3),
    ...row("jaw", 16, 28, 40), ...row("throat", 13, 49, 40),
  ];
  assert.deepEqual(selectHumanHeadRegions(view("front", "jaw", points)).map((r) => r.box),
    [null, [13, 28, 9, 24]]);
  assert.deepEqual(selectHumanHeadRegions(view("back", "neck", points)).map((r) => r.box),
    [[30, 20, 7, 21], null]);
  assert.deepEqual(selectHumanHeadRegions(view("front", "wrist", points)), []);
});

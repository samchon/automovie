import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieMark } from "@automovie/interface";
import {
  Group,
  type BufferAttribute,
  type BufferGeometry,
  type InterleavedBufferAttribute,
  type Points,
} from "three";

import { isLineSegments2 } from "../three-kinds/isLineSegments2";
import { isPoints } from "../three-kinds/isPoints";
import { readDrawFaults } from "../draw-faults/readDrawFaults";
import { buildInspectionMarks } from "./buildInspectionMarks";

const STYLE = { stroke: 4, xray: false };

function painted(path: string, shape: IAutoMovieMark.IShape, color = 0xff0000) {
  const mark: IAutoMovieMark = {
    path,
    kind: "glyph",
    label: "Glyph",
    anchor: null,
    flagged: false,
    shape,
    color: 0xffffff,
  };
  return { mark, color };
}

function rows(attribute: BufferAttribute | InterleavedBufferAttribute) {
  return Array.from({ length: attribute.count }, (_, i) => [
    attribute.getX(i),
    attribute.getY(i),
    attribute.getZ(i),
  ]);
}

function segments(geometry: BufferGeometry) {
  const starts = rows(geometry.getAttribute("instanceStart"));
  const ends = rows(geometry.getAttribute("instanceEnd"));
  return starts.map((from, i) => [from, ends[i]]);
}

test("joins open paths, closes rings and keeps independent segment pairs in order", () => {
  const overlay = buildInspectionMarks(
    [
      {
        anchor: null,
        marks: [
          painted("open", { type: "polyline", points: [0, 0, 0, 2, 0, 0, 2, 1, 0], closed: false }),
          painted("ring", { type: "polyline", points: [0, 0, 2, 1, 0, 2, 0, 1, 2], closed: true }, 0x00ff00),
          painted("pairs", { type: "segments", points: [-2, 0, 0, -1, 0, 0, 4, 0, 0, 6, 0, 0] }, 0x0000ff),
        ],
      },
    ],
    STYLE,
  );
  const [line] = overlay.object.children;
  assert.equal(overlay.object.children.length, 1);
  assert.ok(line && isLineSegments2(line));
  assert.deepEqual(segments(line.geometry), [
    [[0, 0, 0], [2, 0, 0]],
    [[2, 0, 0], [2, 1, 0]],
    [[0, 0, 2], [1, 0, 2]],
    [[1, 0, 2], [0, 1, 2]],
    [[0, 1, 2], [0, 0, 2]],
    [[-2, 0, 0], [-1, 0, 0]],
    [[4, 0, 0], [6, 0, 0]],
  ]);
  const palette = [
    [1, 0, 0], [1, 0, 0], [0, 1, 0], [0, 1, 0],
    [0, 1, 0], [0, 0, 1], [0, 0, 1],
  ];
  assert.deepEqual(rows(line.geometry.getAttribute("instanceColorStart")), palette);
  assert.deepEqual(rows(line.geometry.getAttribute("instanceColorEnd")), palette);
  overlay.dispose();
});

test("places horizontal and vertical arrowheads and collapses a zero vector at its origin", () => {
  const arrows = painted("vectors", {
    type: "arrows",
    origins: [1, 2, 3, 6, 7, 8, -2, -3, -4],
    vectors: [2, 0, 0, 0, 4, 0, 0, 0, 0],
  }, 0x0000ff);
  const before = structuredClone(arrows.mark.shape);
  const overlay = buildInspectionMarks([{ anchor: null, marks: [arrows] }], STYLE);
  const line = overlay.object.children.find(isLineSegments2);
  assert.ok(line);
  assert.deepEqual(segments(line.geometry), [
    [[1, 2, 3], [3, 2, 3]],
    [[3, 2, 3], [2.5, 2, 3.25]],
    [[3, 2, 3], [2.5, 2, 2.75]],
    [[3, 2, 3], [2.5, 1.75, 3]],
    [[3, 2, 3], [2.5, 2.25, 3]],
    [[6, 7, 8], [6, 11, 8]],
    [[6, 11, 8], [6, 10, 7.5]],
    [[6, 11, 8], [6, 10, 8.5]],
    [[6, 11, 8], [5.5, 10, 8]],
    [[6, 11, 8], [6.5, 10, 8]],
    ...Array.from({ length: 5 }, () => [[-2, -3, -4], [-2, -3, -4]]),
  ]);
  assert.deepEqual(rows(line.geometry.getAttribute("instanceColorStart")),
    Array.from({ length: 15 }, () => [0, 0, 1]),
  );
  assert.deepEqual(arrows.mark.shape, before);
  overlay.dispose();
});

test("updates each anchor's own positions and bounds while keeping its palette and drawables", () => {
  const parent = new Group();
  const first = new Group();
  const second = new Group();
  const linePoints = [0, 0, 0, 2, 0, 0];
  const dotPoints = [1, 0, 0, -1, 0, 0];
  const overlay = buildInspectionMarks([
    {
      anchor: first,
      marks: [
        painted("line", { type: "segments", points: linePoints }),
        painted("dots", { type: "points", points: dotPoints }, 0x00ff00),
        painted("extra", { type: "points", points: [0, 0, 0] }, 0x0000ff),
      ],
    },
    {
      anchor: second,
      marks: [painted("stable", { type: "points", points: [7, 1, 0] }, 0xffffff)],
    },
  ], STYLE);
  parent.add(overlay.object);
  const [line, dots, stable] = overlay.object.children;
  assert.ok(line && isLineSegments2(line));
  assert.ok(dots && isPoints(dots));
  assert.ok(stable && isPoints(stable));
  const lineAttribute = line.geometry.getAttribute("instanceStart");
  const dotAttribute = dots.geometry.getAttribute("position");
  assert.ok("data" in lineAttribute && "version" in dotAttribute);
  const versions = [lineAttribute.data.version, dotAttribute.version];
  assert.deepEqual(rows(dotAttribute), [[1, 0, 0], [-1, 0, 0], [0, 0, 0]]);
  assert.deepEqual(dots.geometry.boundingBox?.min.toArray(), [-1, 0, 0]);
  linePoints[3] = 5;
  dotPoints[3] = -4;
  overlay.update();
  assert.equal(overlay.object.children[0], line);
  assert.equal(overlay.object.children[1], dots);
  assert.equal(overlay.object.children[2], stable);
  assert.equal(dots.geometry.getAttribute("position"), dotAttribute);
  assert.deepEqual(
    [lineAttribute.data.version, dotAttribute.version],
    versions.map((version) => version + 1),
  );
  assert.deepEqual(segments(line.geometry), [[[0, 0, 0], [5, 0, 0]]]);
  assert.deepEqual(line.geometry.boundingBox?.max.toArray(), [5, 0, 0]);
  assert.deepEqual(rows(dotAttribute), [[1, 0, 0], [-4, 0, 0], [0, 0, 0]]);
  assert.deepEqual(dots.geometry.boundingBox?.min.toArray(), [-4, 0, 0]);
  assert.deepEqual(rows(dots.geometry.getAttribute("color")), [[0, 1, 0], [0, 1, 0], [0, 0, 1]]);
  assert.deepEqual(rows(stable.geometry.getAttribute("position")), [[7, 1, 0]]);
  overlay.resize(320, 180);
  assert.deepEqual(line.material.resolution.toArray(), [320, 180]);

  const disposed: string[] = [];
  for (const object of [line, dots, stable]) {
    object.geometry.addEventListener("dispose", () => disposed.push("geometry"));
    for (const material of [object.material].flat())
      material.addEventListener("dispose", () => disposed.push("material"));
  }
  overlay.dispose();
  assert.equal(parent.children.length, 0);
  assert.deepEqual(disposed, ["geometry", "material", "geometry", "material", "geometry", "material"]);
});

test("draws the other marks beside malformed ones and names those by path and kind", () => {
  const invalid = [
    ["one-place", { type: "polyline", points: [0, 0, 0], closed: false }, /two or more/],
    ["odd-ends", { type: "segments", points: [0, 0, 0, 1, 0, 0, 2, 0, 0] }, /positive even/],
    ["empty-pairs", { type: "segments", points: [] }, /positive even/],
    ["unequal-arrows", { type: "arrows", origins: [0, 0, 0, 1, 1, 1], vectors: [1, 0, 0] }, /number of origins and vectors/],
    ["empty-arrows", { type: "arrows", origins: [], vectors: [] }, /no arrow/],
    ["partial-vector", { type: "arrows", origins: [0, 0, 0], vectors: [2] }, /vector components, not xyz triples/],
    ["partial-point", { type: "points", points: [1, 2] }, /point components, not xyz triples/],
    ["empty-points", { type: "points", points: [] }, /no point/],
  ] satisfies [string, IAutoMovieMark.IShape, RegExp][];

  const good: IAutoMovieMark.IShape = { type: "points", points: [1, 2, 3] };
  for (const [key, shape, message] of invalid) {
    const overlay = buildInspectionMarks([{ anchor: null, marks: [painted("glyph/" + key, shape), painted("glyph/good", good)] }], STYLE);
    overlay.update();
    const [fault, ...others] = readDrawFaults(overlay.object);
    assert.ok(fault!.message.startsWith('Mark "glyph/' + key + '" of kind glyph ') && message.test(fault!.message));
    assert.deepEqual(others, []);
    assert.equal(overlay.object.children.length, 1);
    const [dots] = overlay.object.children as Points[];
    assert.deepEqual(rows(dots!.geometry.getAttribute("position")), [[1, 2, 3]]);
    overlay.dispose();
  }
});

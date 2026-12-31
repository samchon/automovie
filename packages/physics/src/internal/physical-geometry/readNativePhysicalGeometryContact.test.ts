import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieGeometryPhysics } from "@automovie/geometry";
import type {
  IAutoMovieContactReceipt,
  IAutoMoviePhysicalShapeSphere,
  IAutoMoviePreparePhysicalGeometry,
} from "@automovie/interface";

import { AutoMoviePhysicsInspection } from "../../physics/collision/AutoMoviePhysicsInspection";
import { AutoMoviePhysicsPhysicalGeometry } from "../../physics/collision/AutoMoviePhysicsPhysicalGeometry";
import { measureScene } from "../inspection/measureScene";
import { readNativePhysicalGeometryContact } from "./readNativePhysicalGeometryContact";

const SPHERE: IAutoMoviePhysicalShapeSphere = {
  kind: "sphere",
  id: "ball",
  radius: 0.5,
  material: "solid",
  transform: {
    position: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  },
};

function collider(
  body: string,
  x: number,
): IAutoMoviePreparePhysicalGeometry.ICollider {
  return {
    body,
    link: "root",
    shape: SPHERE,
    pose: {
      position: { x, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    },
  };
}

describe("readNativePhysicalGeometryContact", () => {
  for (const x of [0, 2 ** 54]) test.each([
    [2, 2.5, 0, -0.5],
    [0, 2, 0, null],
    [2 ** -57, 0.875, 0, -0.125],
    [-(2 ** -54), 2, 1, null],
    [0, 2, 1, 1],
  ] as const)(`mixed sphere and box at ${x} with offsets %d and %d and prediction %d`, async (u, v, prediction, expected) => {
    const queries = await AutoMoviePhysicsPhysicalGeometry.prepare();
    const shape = (offset: number) => ({ ...SPHERE.transform, position: { x: offset, y: 0, z: 0 } });
    const a = { ...collider("sphere", x), shape: { ...SPHERE, transform: shape(u) } };
    const b = { ...collider("box", x), shape: {
      kind: "box" as const, id: "cube", material: "solid", transform: shape(v),
      halfExtents: { x: 0.5, y: 0.5, z: 0.5 },
    } };
    for (const [first, second] of [[a, b], [b, a]] as const) {
      const receipt = queries.contact(first, second, 0, prediction);
      assert.equal(receipt?.separation ?? null, expected);
      if (expected !== null) {
        assert.ok(receipt);
        assert.equal(receipt.a.body, first.body);
        assert.equal(receipt.b.body, second.body);
        assert.equal(receipt.normal.x, first === a ? 1 : -1);
        assert.ok(receipt.normal.y === 0 && receipt.normal.z === 0);
        assert.equal(receipt.compression, Math.max(0, -expected));
        // Equal radial extents cancel in the midpoint. Adding the
        // shared translation to each support first loses this offset.
        assert.equal(receipt.point.x, x + (u + v) / 2);
        assert.ok(receipt.point.y === 0 && receipt.point.z === 0);
      }
      for (const tolerance of prediction ? [prediction] : [0, 0.125]) {
        const result = AutoMoviePhysicsInspection.scene({
          seconds: 0, tolerance, maxComparisons: 4, refinement: "region",
          parts: [first, second].map((part, i) => ({
            id: String(i), geometry: { kind: "shape", basis: "displayed", collider: part },
          })),
          allowances: [{ first: "0", second: "1", startSeconds: 0, endSeconds: 1, maxPenetration: 0.125 }],
        });
        assert.deepEqual(result.unavailablePairs, []);
        assert.equal(result.budgetExhausted, false);
        assert.deepEqual(result.findings.map((f) => [f.separation, f.status]),
          expected === null ? [] : [[expected, prediction ? "candidate" : "confirmed"]]);
        if (receipt) {
          assert.equal(result.compared.shapes, 1);
          assert.deepEqual(result.findings[0]!.point, receipt.point);
        }
      }
    }
  });
  const cap = (id: string, x: number, local: number) => ({
    ...collider(id, x),
    shape: { ...SPHERE, kind: "capsule" as const, halfLength: 1,
      transform: { ...SPHERE.transform, position: { x: local, y: 0, z: 0 } } },
  });
  test.each(["sphere", "capsule"] as const)("direct and swept %s against a translated capsule", async (kind) => {
    const queries = await AutoMoviePhysicsPhysicalGeometry.prepare();
    for (const [x, y, expected] of [[2, 2.5, -0.5], [0, 2, null]] as const) {
      const a = cap("a", 2 ** 54, x);
      const b = cap("b", 2 ** 54, y);
      const one = kind === "sphere" ? { ...a, shape: { ...SPHERE, transform: a.shape.transform } } : a;
      for (const [first, second] of [[one, b], [b, one]] as const) {
        const hit = readNativePhysicalGeometryContact(first, second, 0);
        assert.deepEqual(queries.contact(first, second, 0), hit);
        const scene = measureScene({ seconds: 0, tolerance: 0, maxComparisons: 4, refinement: "region",
          parts: [first, second].map((part, i) => ({
            id: String(i), geometry: { kind: "shape", basis: "displayed", collider: part },
          })),
        });
        assert.equal(hit?.separation ?? null, expected);
        assert.deepEqual(scene.findings.map((f) => f.separation), expected === null ? [] : [expected]);
        if (hit) {
          assert.equal(hit.point.x, 2 ** 54 + (x + y) / 2);
          assert.deepEqual(scene.findings[0]!.point, hit.point);
        }
        assert.deepEqual(scene.unavailablePairs, []);
        assert.equal(scene.budgetExhausted, false);
      }
    }
  });
  test.each([0.125, 0.0625])("compares the true round depth at tolerance %d", (tolerance) => {
    for (const make of [collider, cap]) for (const x of [0, -(2 ** -57), 2 ** -57]) {
      const scene = AutoMoviePhysicsInspection.scene({
        seconds: 0, tolerance, maxComparisons: 4, refinement: "region",
        parts: [make("a", x, 0), make("b", 0.875, 0)].map((part) => ({
          id: part.body, geometry: { kind: "shape", basis: "displayed", collider: part },
        })),
        allowances: [{ first: "a", second: "b", startSeconds: 0, endSeconds: 1, maxPenetration: 0.125 }],
      });
      assert.equal(scene.compared.shapes, 1);
      assert.deepEqual(scene.findings.map((f) => [f.separation, f.status]),
        [[-0.125, x > 0 ? "confirmed" : tolerance === 0.125 ? "candidate" : "permitted"]]);
    }
  });
  test.each([
    [2 ** 54, 2, 0.5, 2 ** 54, 2.5, 0.5, 0, -0.5],
    [2 ** 54, 0, 0.5, 2 ** 54, 2, 0.5, 0, null],
    [1, -(2 ** -54), 1, -0.125 - 2 ** -55, 0, 0.125, 0, -(2 ** -55)],
    [-(2 ** -54), 0, 0.5, 2, 0, 0.5, 1, null],
    [0, 0, 0.5, 2, 0, 0.5, 1, 1],
  ] as const)("direct and swept sphere contact at %d plus %d against radius %d and pose %d plus %d",
    (x, local, radius, y, other, size, prediction, expected) => {
      const placed = (body: string, at: number, offset: number, r: number) => ({
        ...collider(body, at),
        shape: { ...SPHERE, radius: r, transform: { ...SPHERE.transform, position: { x: offset, y: 0, z: 0 } } },
      });
      const a = placed("a", x, local, radius), b = placed("b", y, other, size);
      for (const [first, second] of [[a, b], [b, a]] as const) {
        const receipt = readNativePhysicalGeometryContact(first, second, 0, prediction);
        const scene = measureScene({
          seconds: 0, tolerance: prediction, maxComparisons: 4, refinement: "region",
          parts: [first, second].map((one) => ({
            id: one.body, geometry: { kind: "shape", basis: "displayed", collider: one },
          })),
        });
        assert.deepEqual([receipt?.separation ?? null, scene.findings.map((hit) => hit.separation)],
          [expected, expected === null ? [] : [expected]]);
        if (receipt) {
          if (x === y) assert.equal(receipt.point.x, x + (local + other) / 2);
          assert.deepEqual(scene.findings[0]!.point, receipt.point);
        }
        assert.deepEqual(scene.unavailablePairs, []);
        assert.equal(scene.budgetExhausted, false);
      }
    });
  test("reads overlapping spheres with their depth and mid point", () => {
    const receipt: IAutoMovieContactReceipt | null =
      readNativePhysicalGeometryContact(collider("a", 0), collider("b", 0.75), 1);
    assert.ok(receipt);
    assert.equal(receipt.separation, -0.25);
    assert.equal(receipt.compression, 0.25);
    assert.deepEqual(receipt.point, { x: 0.375, y: 0, z: 0 });
    assert.deepEqual(receipt.normal, { x: 1, y: 0, z: 0 });
  });

  test("admits a gap only within the prediction", () => {
    const a = collider("a", 0);
    const b = collider("b", 1.25);
    assert.equal(readNativePhysicalGeometryContact(a, b, 0), null);
    assert.equal(readNativePhysicalGeometryContact(a, b, 0, 0.5)?.separation, 0.25);
  });

  const BOX = {
    kind: "box" as const, id: "cube", material: "solid", transform: SPHERE.transform,
    halfExtents: { x: 0.5, y: 0.5, z: 0.5 },
  };
  const CAPSULE = { ...SPHERE, kind: "capsule" as const, halfLength: 1 };
  for (const [name, one, two] of [
    ["two spheres", SPHERE, SPHERE],
    ["a capsule and a sphere", CAPSULE, SPHERE],
    ["a sphere and a box", SPHERE, BOX],
    ["two boxes", BOX, BOX],
  ] as const)
    test(`never states the depth of ${name} as less than it is`, () => {
      // They overlap by 0.125 + shift metres. The next numbers beside 0.125 are 2^-55 above and 2^-56 below it.
      for (const [shift, lower] of [
        [2 ** -57, -0.125 - 2 ** -55],
        [0, -0.125],
        [-(2 ** -57), -0.125],
      ] as const) {
        const a = { ...collider("a", shift), shape: one };
        const b = { ...collider("b", 0.875), shape: two };
        for (const [first, second] of [[a, b], [b, a]] as const) {
          const receipt = readNativePhysicalGeometryContact(first, second, 0);
          assert.ok(receipt);
          assert.equal(receipt.separation, -0.125);
          assert.equal(receipt.separationLower, lower);
          const { findings } = measureScene({
            seconds: 0, tolerance: 0, maxComparisons: 4, refinement: "region",
            parts: [first, second].map((part) => ({
              id: part.body, geometry: { kind: "shape", basis: "displayed", collider: part },
            })),
          });
          assert.deepEqual(findings.map((hit) => [hit.separation, hit.separationLower]), [[-0.125, lower]]);
        }
      }
    });

  test("prepared boxes and a kept reader give the receipt of a query without them", () => {
    for (const [one, two] of [[SPHERE, SPHERE], [CAPSULE, BOX], [BOX, BOX]] as const) {
      const boundsA = AutoMovieGeometryPhysics.preparePhysicalShapeBounds(one, true);
      const boundsB = AutoMovieGeometryPhysics.preparePhysicalShapeBounds(two, true);
      const reader = AutoMovieGeometryPhysics.prepareShapePairContact(one, two);
      let asked: number = 0;
      // Overlap, a gap within the prediction, one beyond it, and the first place again.
      for (const [x, reads] of [[0.75, 1], [1.25, 1], [4, 0], [0.75, 1]] as const) {
        const a = { ...collider("a", 0), shape: one };
        const b = { ...collider("b", x), shape: two };
        asked = 0;
        const receipt = readNativePhysicalGeometryContact(a, b, 0, 0.5, {
          a: boundsA(a.pose),
          b: boundsB(b.pose),
          read: () => {
            ++asked;
            return reader;
          },
        });
        assert.equal(receipt?.separation ?? null, reads ? x - 1 : null);
        assert.deepEqual(receipt, readNativePhysicalGeometryContact(a, b, 0, 0.5));
        // Boxes that are apart already answer, so no reader has to exist.
        assert.equal(asked, reads);
      }
    }
  });

  test("refuses a negative prediction before reading either shape", () => {
    const unread: IAutoMoviePreparePhysicalGeometry.ICollider = {
      ...collider("a", 0),
      get shape(): never {
        throw new Error("Unexpected shape read");
      },
    };
    assert.throws(
      () => readNativePhysicalGeometryContact(unread, unread, 0, -1),
      /Invalid physical contact query time or prediction/,
    );
  });
});

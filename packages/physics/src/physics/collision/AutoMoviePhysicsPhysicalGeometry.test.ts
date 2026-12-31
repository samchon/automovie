import { ulps } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMoviePhysicalShape,
  IAutoMoviePreparePhysicalGeometry,
} from "@automovie/interface";

import { AutoMoviePhysicsPhysicalGeometry } from "./AutoMoviePhysicsPhysicalGeometry";

/** The rounding of a chain of some thousand operations on values of order one. */
const ROUNDING: number = ulps(1, 2 ** 12);

/**
 * How far a native clearance query may stand from the closed-form height,
 * metres: the query's iterative distance stops within ten micrometres.
 */
const CLEARANCE: number = 1e-5;

describe("AutoMoviePhysicsPhysicalGeometry.prepare", (): void => {
  /**
   * Native geometry finds penetrations and reads a rotated box's clearance. Its
   * contact receipts have no measured impulse.
   */
  test("native geometry finds penetrations and reads a rotated box's clearance", async (): Promise<void> => {
    const geometry: IAutoMoviePreparePhysicalGeometry.IQueries =
      await AutoMoviePhysicsPhysicalGeometry.prepare();
    const sphere: IAutoMoviePhysicalShape = {
      kind: "sphere",
      id: "surface",
      radius: 0.1,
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
        shape: sphere,
        pose: {
          position: { x, y: 1, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
        },
      };
    }
    const hit: ReturnType<IAutoMoviePreparePhysicalGeometry.IQueries["contact"]> =
      geometry.contact(collider("a", 0), collider("b", 0.15), 1);
    assert.ok(hit !== null &&
        hit.separation < 0 &&
        hit.impulse === null &&
        geometry.contact(collider("a", 0), collider("b", 0.25), 1) === null, "geometry contacts surfaces without inventing impulse");
    const box: IAutoMoviePreparePhysicalGeometry.ICollider = {
      body: "box",
      link: "root",
      shape: {
        id: "box",
        kind: "box",
        halfExtents: { x: 0.225, y: 0.27, z: 0.108 },
        material: "solid",
        transform: sphere.transform,
      },
      pose: {
        position: { x: 0, y: 1, z: 0 },
        rotation: { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 },
      },
    };
    const floor: IAutoMoviePreparePhysicalGeometry.ICollider = {
      body: "floor",
      link: "root",
      shape: {
        id: "floor",
        kind: "box",
        halfExtents: { x: 20, y: 0.5, z: 20 },
        material: "solid",
        transform: sphere.transform,
      },
      pose: {
        position: { x: 0, y: -0.5, z: 0 },
        rotation: sphere.transform.rotation,
      },
    };
    const clearance: ReturnType<
      IAutoMoviePreparePhysicalGeometry.IQueries["contact"]
    > = geometry.contact(box, floor, 0, 1);
    assert.ok(Math.abs(geometry.minimumY(box) - 0.775) < ROUNDING &&
        clearance !== null &&
        Math.abs(clearance.separation - 0.775) < CLEARANCE &&
        clearance.normal.y < -0.999 &&
        clearance.impulse === null &&
        geometry.contact(box, floor, 0) === null, "a quarter-turn swaps the vertical box extent without inventing floor overlap");
  });

  test("retains a box contact and a strict capsule cutoff below a shared translation step", async () => {
    const queries = await AutoMoviePhysicsPhysicalGeometry.prepare();
    const frame = (x: number) => ({ position: { x, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } });
    for (const x of [0, 2 ** 54, 0]) {
      const pose = frame(x);
      const box = (body: string, centre: number, half = 0.5): IAutoMoviePreparePhysicalGeometry.ICollider => ({
        body, link: "root", pose,
        shape: {
          kind: "box", material: "solid", id: body, transform: frame(centre),
          halfExtents: { x: half, y: 0.5, z: 0.5 },
        },
      });
      const left = box("left", 2), right = box("right", 2.5);
      const narrow = box("narrow", 2.5, 0.5 - 2 ** -54);
      const tube: IAutoMoviePreparePhysicalGeometry.ICollider = {
        body: "rod", link: "root", pose,
        shape: {
          kind: "capsule", material: "solid", id: "tube", transform: frame(0),
          halfLength: 0.25, radius: 0.5,
        },
      };
      for (const reverse of [false, true]) {
        const hit = queries.contact(reverse ? right : left, reverse ? left : right, 3);
        assert.ok(hit);
        assert.equal(hit.separation, -0.5);
        assert.equal(hit.compression, 0.5);
        assert.equal(hit.normal.x, reverse ? -1 : 1);
        // Opposing faces at 2 and 2.5 give a midpoint of 2.25 before translation.
        assert.equal(hit.point.x, x ? x + 4 : 2.25);
        const first = reverse ? narrow : tube, second = reverse ? tube : narrow;
        assert.equal(queries.contact(first, second, 3, 1.5), null);
        const admitted = queries.contact(first, second, 3, 1.5 + Number.EPSILON);
        assert.ok(admitted);
        assert.equal(admitted.separation, 1.5);
        assert.equal(admitted.point.x, x + 1.25);
        assert.equal(admitted.normal.x, reverse ? -1 : 1);
      }
    }
  });

  test.each([8, 16])("keeps a prediction boundary through %i translated queries and pose edits", async (count) => {
    const queries = await AutoMoviePhysicsPhysicalGeometry.prepare();
    const still = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
    let frames: number = 0;
    const collider = (body: string, x: number): IAutoMoviePreparePhysicalGeometry.ICollider => ({
      body,
      link: "origin",
      pose: { ...still, position: { x, y: 0, z: 0 } },
      shape: {
        kind: "sphere",
        radius: 0.1,
        id: body,
        material: "solid",
        get transform() {
          ++frames;
          return still;
        },
      },
    });
    const a = collider("a", 4.25);
    const b = collider("b", 5.25);
    for (let i: number = 0; i < count; ++i) {
      b.pose.position.x = 6.25 + i;
      assert.equal(queries.contact(a, b, i, 0.8), null);
    }
    // One bounds frame per collider, no pair preparation on rejected poses.
    assert.equal(frames, 2 * count);
    for (const shift of [0, 2 ** 54]) {
      const left = collider("left", shift);
      for (let i = 0; i < count; ++i) {
        const right = collider("right", shift + 12);
        const [first, second] = i % 2 ? [right, left] as const : [left, right] as const;
        assert.equal(queries.contact(first, second, i, 0), null);
      }
      // The same outward faces already separate the pair at either scale.
      assert.equal(frames, (shift ? 6 : 4) * count);
    }
    for (const x of [5.25, 4.375, 6.25, 5.25]) {
      b.pose.position.x = x;
      const fresh = await AutoMoviePhysicsPhysicalGeometry.prepare();
      for (const [first, second] of [[a, b], [b, a]] as const) {
        const hit = queries.contact(first, second, 2, 0.8);
        assert.deepEqual(hit, fresh.contact(first, second, 2, 0.8));
        if (x === 5.25) {
          // The rounded facing bounds differ by 0.8000000000000007.
          assert.equal(hit?.separation, 0.8);
          assert.equal(queries.contact(first, second, 2, 0.8 - Number.EPSILON), null);
        } else if (x === 6.25) assert.equal(hit, null);
        else assert.ok(hit && hit.compression > 0);
      }
      assert.equal(queries.minimumY(b), fresh.minimumY(b));
      const point = { x: x + 1, y: 0, z: 0 };
      assert.deepEqual(queries.project(b, point), fresh.project(b, point));
    }
  });

  test("refuses a negative prediction and rescales unrelated capsule/box pairs across axes", async (): Promise<void> => {
    const geometry: IAutoMoviePreparePhysicalGeometry.IQueries =
      await AutoMoviePhysicsPhysicalGeometry.prepare();
    const still = { x: 0, y: 0, z: 0, w: 1 };
    const capsule = (sL: number): IAutoMoviePreparePhysicalGeometry.ICollider => ({
      body: "cap",
      link: "root",
      shape: {
        kind: "capsule",
        id: "cap",
        radius: 0.05 * sL,
        halfLength: 0.2 * sL,
        material: "solid",
        transform: { position: { x: 0, y: 0, z: 0 }, rotation: still },
      },
      pose: {
        position: { x: 0, y: 0, z: 0.4 * sL },
        rotation: { x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 },
      },
    });
    const wall = (sL: number): IAutoMoviePreparePhysicalGeometry.ICollider => ({
      body: "wall",
      link: "root",
      shape: {
        kind: "box",
        id: "wall",
        halfExtents: { x: 1 * sL, y: 1 * sL, z: 0.1 * sL },
        material: "solid",
        transform: { position: { x: 0, y: 0, z: 0 }, rotation: still },
      },
      pose: { position: { x: 0, y: 0, z: 0 }, rotation: still },
    });

    assert.throws(() => geometry.contact(capsule(1), wall(1), 0, -0.01));

    // Capsule rotated 90 deg about X has axis along Z, extending 0.25*sL along Z -> gap to wall (z=0.1*sL) is 0.05*sL.
    const base = geometry.contact(capsule(1), wall(1), 0, 0.2);
    const sL: number = 2.7;
    const scaled = geometry.contact(capsule(sL), wall(sL), 0, 0.2 * sL);
    assert.ok(base !== null && scaled !== null);
    assert.ok(Math.abs(base.separation - 0.05) < CLEARANCE);
    assert.ok(Math.abs(scaled.separation / base.separation - sL) < 1e-4);
    assert.ok(base.normal.z < -0.999);
  });
});

import { ulps } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMoviePhysicalShape,
  IAutoMoviePreparePhysicalGeometry,
} from "@automovie/interface";

import { AutoMoviePhysicsPhysicalGeometry as Geometry } from "./AutoMoviePhysicsPhysicalGeometry";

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
      await Geometry.prepare();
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
        bone: "root",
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
      bone: "root",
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
      bone: "root",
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

  test("refuses NaN, infinite, and negative prediction and rescales unrelated capsule/box pairs across axes", async (): Promise<void> => {
    const geometry: IAutoMoviePreparePhysicalGeometry.IQueries =
      await Geometry.prepare();
    const still = { x: 0, y: 0, z: 0, w: 1 };
    const capsule = (sL: number): IAutoMoviePreparePhysicalGeometry.ICollider => ({
      body: "cap",
      bone: "root",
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
      bone: "root",
      shape: {
        kind: "box",
        id: "wall",
        halfExtents: { x: 1 * sL, y: 1 * sL, z: 0.1 * sL },
        material: "solid",
        transform: { position: { x: 0, y: 0, z: 0 }, rotation: still },
      },
      pose: { position: { x: 0, y: 0, z: 0 }, rotation: still },
    });

    for (const bad of [Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY, -0.01]) {
      assert.throws(() => geometry.contact(capsule(1), wall(1), 0, bad));
    }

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

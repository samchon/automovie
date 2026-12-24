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
});

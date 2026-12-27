import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";
import type { IAutoMovieRenderViewerSubjectBounds } from "../../scene/viewer/IAutoMovieRenderViewerSubjectBounds";
import type { IAutoMovieRenderViewerSubjectLens } from "../../scene/viewer/IAutoMovieRenderViewerSubjectLens";
import type { IAutoMovieRenderViewerSubjectPose } from "../../scene/skeletal/IAutoMovieRenderViewerSubjectPose";
import type { IAutoMovieRenderViewerViewpoint } from "../../scene/camera/IAutoMovieRenderViewerViewpoint";
import { applyViewerSubjectPose } from "./applyViewerSubjectPose";
import { frameViewerSubject } from "./frameViewerSubject";

describe("frameViewerSubject", (): void => {
  /** Tolerance of the closed-form trigonometry, metres. */
  const TOLERANCE: number = 1e-12;

  const cube: IAutoMovieRenderViewerSubjectBounds = {
    min: { x: 1, y: 2, z: 3 },
    max: { x: 3, y: 4, z: 5 },
  };
  const square: IAutoMovieRenderViewerSubjectLens = { fovDeg: 60, aspect: 1 };
  const slope: number = (1 / Math.sqrt(3));

  function view(
    azimuthDeg: number,
    elevationDeg: number,
    distanceFactor: number = 1,
  ): IAutoMovieRenderViewerViewpoint {
    return { id: "view", azimuthDeg, elevationDeg, distanceFactor };
  }

  function close(actual: number, expected: number, name: string): void {
    assert.ok(Math.abs(actual - expected) <= TOLERANCE, `${name}: ${actual} vs ${expected}`);
  }

  function eyeOffset(pose: IAutoMovieRenderViewerSubjectPose): [number, number, number] {
    return [
      pose.position.x - pose.target.x,
      pose.position.y - pose.target.y,
      pose.position.z - pose.target.z,
    ];
  }

  /** The largest share of the picture's half that a corner reaches. */
  function reach(bounds: IAutoMovieRenderViewerSubjectBounds, pose: IAutoMovieRenderViewerSubjectPose): THREE.Vector3 {
    const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera();
    applyViewerSubjectPose(camera, pose);
    const most: THREE.Vector3 = new THREE.Vector3();
    for (const x of [bounds.min.x, bounds.max.x])
      for (const y of [bounds.min.y, bounds.max.y])
        for (const z of [bounds.min.z, bounds.max.z]) {
          const at: THREE.Vector3 = new THREE.Vector3(x, y, z).project(camera);
          most.max(new THREE.Vector3(Math.abs(at.x), Math.abs(at.y), Math.abs(at.z)));
        }
    return most;
  }

  test("aims at the box centre and stands its margin off the near face", (): void => {
    // The near face lies 1 m before the centre and is 1 m high from it.
    const distance: number = 1 + 1.25 / slope;
    const cases: readonly (readonly [string, IAutoMovieRenderViewerViewpoint, readonly number[]])[] = [
      ["front", view(0, 0, 1.25), [0, 0, distance]],
      ["right", view(90, 0, 1.25), [distance, 0, 0]],
      ["top", view(0, 90, 1.25), [0, distance, 0]],
    ];
    for (const [name, viewpoint, expected] of cases) {
      const pose: IAutoMovieRenderViewerSubjectPose = frameViewerSubject(cube, viewpoint, square, 100);
      assert.deepEqual(pose.target, { x: 2, y: 3, z: 4 }, name);
      eyeOffset(pose).forEach((value: number, axis: number): void => close(value, expected[axis]!, `${name} axis ${axis}`));
      close(pose.near, (distance - 1) / 2, `${name} near`);
      assert.equal(pose.far, 100, `${name} far`);
      assert.equal(pose.lens, square);
    }
  });

  test("fills the height of a ship's front and the width of its side", (): void => {
    const ship: IAutoMovieRenderViewerSubjectBounds = {
      min: { x: -5, y: 0, z: -50 },
      max: { x: 5, y: 10, z: 50 },
    };
    const lens: IAutoMovieRenderViewerSubjectLens = { fovDeg: 40, aspect: 16 / 9 };
    const front: THREE.Vector3 = reach(ship, frameViewerSubject(ship, view(0, 0), lens, 0));
    const side: THREE.Vector3 = reach(ship, frameViewerSubject(ship, view(90, 0), lens, 0));
    assert.ok(Math.abs(front.y - 1) < 1e-9 && front.x < 1);
    assert.ok(Math.abs(side.x - 1) < 1e-9 && side.y < 1);
  });

  test("touches the edge and cuts nothing from any direction, lens and size", (): void => {
    const cases: readonly (readonly [
      name: string, size: readonly [number, number, number],
      azimuth: number, elevation: number, rollDeg: number, fovDeg: number, aspect: number,
    ])[] = [
      ["a wide box from the front quarter", [4, 1, 2], 30, 20, 0, 40, 16 / 9],
      ["a tall box from below in a tall picture", [0.5, 3, 0.5], 200, -35, 0, 25, 0.5],
      ["a rolled box", [2, 1, 3], 130, 10, 75, 60, 2],
      ["a box near a pole", [1000, 400, 700], 250, 89, 10, 100, 1],
      ["a grain through a long lens", [0.001, 0.0002, 0.0007], 315, -60, 300, 10, 1.5],
    ];
    for (const [name, [x, y, z], azimuth, elevation, rollDeg, fovDeg, aspect] of cases) {
      const bounds: IAutoMovieRenderViewerSubjectBounds = { min: { x: 0, y: 0, z: 0 }, max: { x, y, z } };
      const most: THREE.Vector3 = reach(
        bounds,
        frameViewerSubject(bounds, { ...view(azimuth, elevation), rollDeg }, { fovDeg, aspect }, 0),
      );
      assert.ok(Math.abs(Math.max(most.x, most.y) - 1) < 1e-6, `${name}: ${most.x}, ${most.y}`);
      assert.ok(most.z <= 1, `${name}: ${most.z}`);
    }
  });

  test("fits a flat plank by the side that a roll, a pole or an extreme picture asks for", (): void => {
    // Half sides 4 m and 1 m. A picture as wide as `aspect` heights needs max(|y|, |x| / aspect) / slope.
    const upright: IAutoMovieRenderViewerSubjectBounds = {
      min: { x: -4, y: -1, z: 0 },
      max: { x: 4, y: 1, z: 0 },
    };
    const lying: IAutoMovieRenderViewerSubjectBounds = {
      min: { x: -4, y: 0, z: -1 },
      max: { x: 4, y: 0, z: 1 },
    };
    const rolled = (viewpoint: IAutoMovieRenderViewerViewpoint, rollDeg: number): IAutoMovieRenderViewerViewpoint =>
      ({ ...viewpoint, rollDeg });
    const cases: readonly (readonly [
      name: string, bounds: IAutoMovieRenderViewerSubjectBounds, viewpoint: IAutoMovieRenderViewerViewpoint,
      aspect: number, height: number, up: readonly [number, number, number],
    ])[] = [
      ["level", upright, view(0, 0), 1, 4, [0, 1, 0]],
      ["level and wide", upright, view(0, 0), 100, 1, [0, 1, 0]],
      ["level and narrow", upright, view(0, 0), 0.01, 400, [0, 1, 0]],
      // Counter-clockwise as seen from behind the camera, whose left is -X.
      ["rolled and wide", upright, rolled(view(0, 0), 90), 100, 4, [-1, 0, 0]],
      ["rolled and narrow", upright, rolled(view(0, 0), 90), 0.01, 100, [-1, 0, 0]],
      ["upside down", upright, rolled(view(0, 0), 180), 100, 1, [0, -1, 0]],
      ["from the top", lying, view(0, 90), 100, 1, [0, 0, -1]],
      ["from the top, turned", lying, view(90, 90), 100, 4, [-1, 0, 0]],
      ["from the bottom", lying, view(0, -90), 100, 1, [0, 0, 1]],
      ["from the top, rolled", lying, rolled(view(0, 90), 90), 100, 4, [-1, 0, 0]],
    ];
    for (const [name, bounds, viewpoint, aspect, height, up] of cases) {
      const pose: IAutoMovieRenderViewerSubjectPose =
        frameViewerSubject(bounds, viewpoint, { fovDeg: 60, aspect }, 0);
      const distance: number = AutoMovieGeometryMath.hypot(...eyeOffset(pose));
      assert.ok(Math.abs(distance * slope / height - 1) <= 1e-9, `${name}: ${distance}`);
      assert.ok(pose.up);
      close(pose.up.x, up[0], `${name} up x`);
      close(pose.up.y, up[1], `${name} up y`);
      close(pose.up.z, up[2], `${name} up z`);
    }
  });

  test("shows a line seen end on in its own length", (): void => {
    const line: IAutoMovieRenderViewerSubjectBounds = {
      min: { x: 0, y: 0, z: -1 },
      max: { x: 0, y: 0, z: 1 },
    };
    close(eyeOffset(frameViewerSubject(line, view(0, 0), square, 0))[2], 1 + 1 / slope, "distance");
  });

  test("refuses a lens outside its angular and aspect domains", (): void => {
    const lenses: readonly (readonly [IAutoMovieRenderViewerSubjectLens, RegExp])[] = [
      [{ fovDeg: 0, aspect: 1 }, /field of view must be within \(0, 180\) degrees, not 0/u],
      [{ fovDeg: 180, aspect: 1 }, /field of view must be within \(0, 180\) degrees, not 180/u],
      [{ fovDeg: 60, aspect: 0 }, /aspect must be positive, not 0/u],
    ];
    for (const [lens, message] of lenses)
      assert.throws((): unknown => frameViewerSubject(cube, view(0, 0), lens, 0), message);
  });
});

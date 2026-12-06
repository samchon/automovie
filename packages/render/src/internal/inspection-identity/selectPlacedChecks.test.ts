import type { IAutoMovieRigidTransform } from "@automovie/interface";
import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IAutoMovieRenderSelectPlacedChecksCustody } from "../../scene/IAutoMovieRenderSelectPlacedChecksCustody";
import type { IAutoMovieRenderSelectPlacedChecksGrip } from "../../scene/IAutoMovieRenderSelectPlacedChecksGrip";
import type { IAutoMovieRenderSelectPlacedChecksSupport } from "../../scene/IAutoMovieRenderSelectPlacedChecksSupport";
import { selectPlacedChecks } from "./selectPlacedChecks";

describe("selectPlacedChecks", (): void => {
  const scene: THREE.Group = new THREE.Group();

  function at(x: number): IAutoMovieRigidTransform {
    return { position: { x, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
  }

  test("selects the support phase that owns the second of a half-open window", (): void => {
    const socket: THREE.Object3D = new THREE.Object3D();
    const support: THREE.Object3D = new THREE.Object3D();
    const anchor = { x: 0, y: 0, z: 0 };
    const supports: IAutoMovieRenderSelectPlacedChecksSupport[] = [
      {
        key: "rail",
        required: true,
        path: "rail",
        paths: ["hero", "rail"],
        maxGap: 0.01,
        maxSlip: 0.02,
        phases: [
          { from: 0, to: 1, socket, support, anchor },
          { from: 1, to: 2, socket, support, anchor },
        ],
      },
    ];
    const selected = selectPlacedChecks({ scene, time: { filmTime: 1 }, fps: 24, supports });
    assert.deepEqual(selected, [
      {
        key: "rail",
        required: true,
        paths: ["hero", "rail"],
        input: { kind: "scene-support", path: "rail.phases[1]", maxGap: 0.01, maxSlip: 0.02, sample: { socket, support, anchor } },
      },
    ]);
    assert.deepEqual(selectPlacedChecks({ scene, time: { filmTime: 2 }, fps: 24, supports }), []);
  });

  test("reads a sampled grip law only at the checked second and a static one at its boundary", (): void => {
    const hand: THREE.Object3D = new THREE.Object3D();
    const prop: THREE.Object3D = new THREE.Object3D();
    const sampled: number[] = [];
    const grips: IAutoMovieRenderSelectPlacedChecksGrip[] = [
      {
        key: "grip",
        required: false,
        path: "grip",
        maxDistance: 0.05,
        maxAngle: 0.1,
        windows: [
          {
            from: 0,
            to: 4,
            hand,
            prop,
            expected: {
              type: "sampled",
              sample: (seconds: number): IAutoMovieRigidTransform => {
                sampled.push(seconds);
                return at(seconds);
              },
            },
          },
          { from: 4, to: 5, hand, prop, expected: { type: "static", transform: at(2) } },
        ],
      },
    ];
    const expected = (filmTime: number): unknown =>
      selectPlacedChecks({ scene, time: { filmTime }, fps: 24, grips }).map((check) =>
        check.input.kind === "scene-grip" ? [check.input.path, check.input.sample?.expected.position.x] : null,
      );
    assert.deepEqual(expected(3), [["grip.windows[0]", 3]]);
    assert.deepEqual(expected(4), [["grip.windows[1]", 2]]);
    assert.deepEqual(sampled, [3]);
  });

  test("names the scheduled holder and the nearest declared holder carrying the prop", (): void => {
    const left: THREE.Object3D = new THREE.Object3D();
    const held: THREE.Object3D = new THREE.Object3D();
    const loose: THREE.Object3D = new THREE.Object3D();
    const stray: THREE.Object3D = new THREE.Object3D();
    const wrist: THREE.Object3D = new THREE.Object3D();
    left.add(wrist);
    wrist.add(held);
    scene.add(left, loose);
    const input = (prop: THREE.Object3D, filmTime: number): unknown[] => {
      const custody: IAutoMovieRenderSelectPlacedChecksCustody[] = [
        {
          key: "custody",
          required: true,
          path: "prop",
          prop,
          holders: { left },
          // Listed out of order: selection never depends on read order.
          schedule: [
            { from: 3, holder: null },
            { from: 0, holder: "left" },
          ],
        },
      ];
      return selectPlacedChecks({ scene, time: { filmTime }, fps: 24, custody }).map((check) => check.input);
    };
    assert.deepEqual(input(held, 1), [{ kind: "custody", path: "prop", allowed: ["left"], holder: "left" }]);
    assert.deepEqual(input(held, 4), [{ kind: "custody", path: "prop", allowed: [null], holder: "left" }]);
    assert.deepEqual(input(loose, 1), [{ kind: "custody", path: "prop", allowed: ["left"], holder: null }]);
    assert.deepEqual(input(stray, 1), [{ kind: "custody", path: "prop", allowed: ["left"] }]);
    assert.deepEqual(input(held, -1), []);
  });
});

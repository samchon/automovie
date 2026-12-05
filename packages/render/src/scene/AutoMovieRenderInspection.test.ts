import type {
  IAutoMovieInspectionDiagnostics,
  IAutoMovieMark,
  IAutoMovieSceneCollision,
} from "@automovie/interface";
import * as THREE from "three";

import { assert, describe, test } from "../../../../test/src/support/unit";
import {
  AutoMovieRenderInspection,
  type IAutoMovieRenderSelectPlacedChecksGrip,
} from "../index";

describe("AutoMovieRenderInspection", (): void => {
  test("AutoMovieRenderInspection.focus bounds what an inspection focus names", (): void => {
    function cube(x: number): THREE.Mesh {
      const mesh: THREE.Mesh = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2));
      mesh.position.x = x;
      mesh.updateMatrixWorld(true);
      return mesh;
    }
    const objects = [
      { path: "a", object: cube(0) },
      { path: "b", object: cube(5) },
    ];
    const flagged: IAutoMovieMark = {
      path: "flag",
      kind: "flag",
      label: "flag",
      color: 0,
      shape: { type: "points", points: [0, 0, 0, 2, 4, 6] },
      flagged: true,
      anchor: null,
    };
    const marks = [{ mark: flagged, anchor: null }];
    assert.deepEqual(
      AutoMovieRenderInspection.focus({
        focus: { type: "pattern", pattern: "b" },
        objects,
        marks: [],
      }),
      { min: { x: 4, y: -1, z: -1 }, max: { x: 6, y: 1, z: 1 } },
      "pattern",
    );
    assert.deepEqual(
      AutoMovieRenderInspection.focus({
        focus: { type: "flagged" },
        objects,
        marks,
      }),
      { min: { x: 0, y: 0, z: 0 }, max: { x: 2, y: 4, z: 6 } },
      "flagged",
    );
    assert.throws(
      (): void => {
      AutoMovieRenderInspection.focus({
        focus: { type: "pattern", pattern: "zzz" },
        objects,
        marks: [],
      });
    },
      (): boolean => true,
      "no match",
    );
    assert.throws(
      (): void => {
      AutoMovieRenderInspection.focus({
        focus: { type: "flagged" },
        objects,
        marks: [],
      });
    },
      (): boolean => true,
      "nothing flagged",
    );
  });

  test("AutoMovieRenderInspection.observeRendererFrame counts the submissions of one drawn frame", (): void => {
    const render: { calls: number; triangles: number } = {
      calls: 41,
      triangles: 99,
    };
    const info: {
      autoReset: boolean;
      render: { calls: number; triangles: number };
      reset: () => void;
    } = {
      autoReset: true,
      render,
      reset: (): void => {
        render.calls = 0;
        render.triangles = 0;
      },
    };
    const seen: boolean[] = [];
    const result = AutoMovieRenderInspection.observeRendererFrame({
      renderer: { info },
      draw: (): string => {
        seen.push(info.autoReset);
        render.calls += 2;
        render.triangles += 10;
        render.calls += 1;
        render.triangles += 4;
        return "done";
      },
    });
    assert.deepEqual(result.output, "done", "output");
    assert.deepEqual(
      [result.observed.drawCalls, result.observed.triangles],
      [3, 14],
      "counts",
    );
    assert.deepEqual(seen, [false], "reset disabled while drawing");
    assert.deepEqual(info.autoReset, true, "restored");
    assert.throws(
      (): void => {
      AutoMovieRenderInspection.observeRendererFrame({
        renderer: { info },
        draw: (): void => {
          throw new Error("draw failed");
        },
      });
    },
      (): boolean => true,
      "throwing draw",
    );
    assert.deepEqual(info.autoReset, true, "restored after throw");
  });

  test("placed collision observation discloses motion without source-certified cells", (): void => {
    const root = new THREE.Scene();
    const firstCord: IAutoMovieSceneCollision.IGroup = {
      id: "cord-z",
      kind: "deformable-body",
    };
    const groups: IAutoMovieSceneCollision.IGroup[] = [
      firstCord,
      { id: "rigid", kind: "rigid-assembly" },
      { id: "cord-a", kind: "deformable-body" },
      firstCord,
    ];
    const parts: IAutoMovieSceneCollision.IPart[] = groups.map(
      (group, index): IAutoMovieSceneCollision.IPart => ({
        id: `part-${index}`,
        group,
        geometry: {
          kind: "envelope",
          bounds: {
            min: { x: index * 3, y: 0, z: 0 },
            max: { x: index * 3 + 1, y: 1, z: 1 },
          },
        },
      }),
    );
    const layer: AutoMovieRenderInspection.IPlacedSceneCollisionLayer = {
      id: "main",
      root,
      localSeconds: 0,
      required: true,
      opaque: new Map([[root, parts]]),
    };
    function coverage(
      sweeps: typeof layer.sweeps,
    ): IAutoMovieInspectionDiagnostics.ICoverage[] {
      const limits = {
        comparisons: 100,
        posedVertices: 0,
        surfaceTriangles: 0,
        sweptCells: 16,
      };
      const spent = { ...limits };
      const result = AutoMovieRenderInspection.observePlacedSceneCollisions({
        time: { filmTime: 0 },
        layers: [{ ...layer, sweeps }],
        geometry: {
          contact() {
            throw new Error("Separated envelopes do not need a contact query");
          },
        },
        limits,
        spent,
      });
      assert.deepEqual(spent.sweptCells, 0, "sweep work spent");
      return result.coverage.filter((row) => row.basis === "swept");
    }
    const disclosures = [
      ['["main","sweeps"]', "no-certified-motion-cells"],
      ['["main","sweeps","cord-z"]', "uncertified-cord-motion"],
      ['["main","sweeps","cord-a"]', "uncertified-cord-motion"],
    ] as const;
    const expected: IAutoMovieInspectionDiagnostics.ICoverage[] = disclosures.map(
      ([key, reason]): IAutoMovieInspectionDiagnostics.ICoverage => ({
        check: "collision",
        key,
        required: false,
        success: false,
        type: "unsupported",
        reason,
        basis: "swept",
      }),
    );
    assert.deepEqual(coverage(undefined), expected, "missing cells");
    assert.deepEqual(coverage([]), [], "explicitly empty cells");
  });

  test("selects the checks active at the placed sample", (): void => {
    const scene: THREE.Group = new THREE.Group();
    const socket: THREE.Object3D = new THREE.Object3D();
    const support: THREE.Object3D = new THREE.Object3D();
    const anchor: { x: number; y: number; z: number } = { x: 0, y: 0, z: 0 };
    function at(filmTime: number): { filmTime: number } {
      return { filmTime };
    }

    const supports = [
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
    const second = AutoMovieRenderInspection.selectPlacedChecks({
      scene,
      time: at(1),
      fps: 24,
      supports,
    });
    assert.deepEqual(
      second.map((check) => [
        check.key,
        check.required,
        check.paths,
        check.input.kind === "scene-support" ? check.input.path : null,
      ]),
      [["rail", true, ["hero", "rail"], "rail.phases[1]"]],
      "support phase",
    );
    assert.deepEqual(
      AutoMovieRenderInspection.selectPlacedChecks({
        scene,
        time: at(2),
        fps: 24,
        supports,
      }),
      [],
      "support over",
    );

    const hand: THREE.Object3D = new THREE.Object3D();
    const prop: THREE.Object3D = new THREE.Object3D();
    const grips: readonly IAutoMovieRenderSelectPlacedChecksGrip[] = [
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
              sample: (filmTime: number) => ({
                position: { x: filmTime, y: 0, z: 0 },
                rotation: { x: 0, y: 0, z: 0, w: 1 },
              }),
            },
          },
          {
            from: 4,
            to: 5,
            hand,
            prop,
            expected: {
              type: "static",
              transform: {
                position: { x: 2, y: 0, z: 0 },
                rotation: { x: 0, y: 0, z: 0, w: 1 },
              },
            },
          },
        ],
      },
    ];
    const gripped = AutoMovieRenderInspection.selectPlacedChecks({
      scene,
      time: at(3),
      fps: 24,
      grips,
    });
    const grip = gripped[0];
    assert.deepEqual(
      grip !== undefined && grip.input.kind === "scene-grip"
        ? grip.input.sample?.expected.position.x
        : null,
      3,
      "grip expected at the second",
    );

    const fixed = AutoMovieRenderInspection.selectPlacedChecks({
      scene,
      time: at(4),
      fps: 24,
      grips,
    })[0];
    assert.deepEqual(
      fixed?.input.kind === "scene-grip"
        ? fixed.input.sample?.expected.position.x
        : null,
      2,
      "grip switches to the constant at the owned boundary",
    );
    const left: THREE.Object3D = new THREE.Object3D();
    const held: THREE.Object3D = new THREE.Object3D();
    left.add(held);
    scene.add(left);
    const loose: THREE.Object3D = new THREE.Object3D();
    scene.add(loose);
    const stray: THREE.Object3D = new THREE.Object3D();
    function custody(carried: THREE.Object3D) {
      return [
        {
          key: "custody",
          required: true,
          path: "prop",
          prop: carried,
          holders: { left },
          schedule: [
            { from: 0, holder: "left" },
            { from: 3, holder: null },
          ],
        },
      ];
    }
    function input(carried: THREE.Object3D, filmTime: number): unknown[] {
      return AutoMovieRenderInspection.selectPlacedChecks({
        scene,
        time: at(filmTime),
        fps: 24,
        custody: custody(carried),
      }).map((check) => check.input);
    }
    assert.deepEqual(
      input(held, 1),
      [
      { kind: "custody", path: "prop", allowed: ["left"], holder: "left" },
    ],
      "held",
    );
    assert.deepEqual(
      input(held, 4),
      [
      { kind: "custody", path: "prop", allowed: [null], holder: "left" },
    ],
      "later entry",
    );
    assert.deepEqual(
      input(loose, 1),
      [
      { kind: "custody", path: "prop", allowed: ["left"], holder: null },
    ],
      "loose in the scene",
    );
    assert.deepEqual(
      input(stray, 1),
      [
      { kind: "custody", path: "prop", allowed: ["left"] },
    ],
      "elsewhere",
    );
  });
});

import {
  AutoMovieEngineFlame,
  AutoMovieEngineTransform,
} from "@automovie/engine";
import type { IAutoMovieFlameCue, IAutoMovieModel } from "@automovie/interface";
import {
  AutoMovieRenderFlame,
  type IAutoMovieRenderModelObject,
} from "@automovie/render";
import { TestValidator } from "@nestia/e2e";
import * as THREE from "three";

import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { vertexColourMesh } from "../../../../tooling/test-runner/src/support/render/vertexColourMesh";
import { vertexColourModel } from "../../../../tooling/test-runner/src/support/render/vertexColourModel";

/**
 * The mounted flame shares its fixed shape preparation across visible samples.
 *
 * Scenarios:
 *
 * 1. Three nonsequential reads use one authored radius read each, including
 *    when the radius is inherited. The excluded end time leaves its buffers
 *    untouched.
 * 2. A changed radius and seed reach the same mounted buffers. Returning to the
 *    mounted shape keeps exact seek results and disposal remains idempotent.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Specifies the visible and hidden samples, live cue values and ownership boundaries.
 * @evidence contracts/development/testing.md#behavioral-verification Prepares and observes the native Three mesh through its public Render owner, compares its sampled attributes, and monitors actual disposal.
 * @evidence contracts/development/testing.md#independent-expectations The authored radius getter distinguishes one sampling check from rebuilding the meridian's sixteen radii. Independent Engine single-time queries provide the expected Float32 attributes at the explicitly chosen seconds.
 */
export function test_render_scene_prepare_flames(): void {
  let radius: number = 0.03125;
  let radiusReads: number = 0;
  const height: number = 0.125;
  class AuthoredSize implements IAutoMovieFlameCue.ISizeSmall {
    public readonly kind = "small" as const;
    public readonly height: number = height;

    public get radius(): number {
      ++radiusReads;
      return radius;
    }
  }
  const cue: IAutoMovieFlameCue = {
    id: "lamp",
    seed: 7,
    node: "prop",
    emitter: "wick",
    size: new AuthoredSize(),
    on: { start: 0.5, end: 1.5 },
    emission: {
      luminance: 2,
      color: { r: 1, g: 0.5, b: 0.25, a: null, hex: null },
    },
  };
  const model: IAutoMovieModel = vertexColourModel([vertexColourMesh()]);
  model.affordances = [
    {
      id: "wick",
      kind: "socket",
      frame: AutoMovieEngineTransform.identity(),
      extent: null,
    },
  ];
  const target: IAutoMovieRenderModelObject = {
    object: new THREE.Group(),
    bones: new Map(),
    parts: new Map(),
  };
  const mounted: ReturnType<typeof AutoMovieRenderFlame.prepare> =
    AutoMovieRenderFlame.prepare({
      shot: { duration: 2, flames: [cue] },
      scene: {
        lights: [],
        nodes: [
          {
            id: "prop",
            model: model.id,
            transform: AutoMovieEngineTransform.identity(),
            motion: null,
            pose: null,
          },
        ],
      },
      models: [model],
      resolveNode: () => target,
    });

  try {
    const child: THREE.Object3D | undefined = target.object.children[0];
    if (!(child instanceof THREE.Mesh)) throw new Error("Flame mesh is missing");
    const mesh: THREE.Mesh = child;
    const position = mesh.geometry.getAttribute("position");
    const normal = mesh.geometry.getAttribute("normal");
    if (
      !(position instanceof THREE.BufferAttribute) ||
      !(normal instanceof THREE.BufferAttribute)
    )
      throw new Error("Flame attributes are missing");
    const index: THREE.BufferAttribute | null = mesh.geometry.index;
    function matches(values: ArrayLike<number>, expected: number[]): boolean {
      return (
        values.length === expected.length &&
        expected.every((value: number, index: number): boolean =>
          nclose(values[index]!, Math.fround(value), 0),
        )
      );
    }
    function checkPose(time: number): void {
      mounted.apply(time);
      const exact: AutoMovieEngineFlame.ISampleAutoMovieFlameResult =
        AutoMovieEngineFlame.sampleAutoMovieFlame(
          {
            id: cue.id,
            seed: cue.seed,
            size: { kind: "small", height, radius },
          },
          time,
        );
      TestValidator.predicate(
        `the mounted flame reads the current shape at ${time}`,
        mesh.visible &&
          matches(position.array, exact.mesh.positions) &&
          matches(normal.array, exact.mesh.normals ?? []),
      );
    }
    radiusReads = 0;
    for (const time of [0.75, 1.25, 0.75]) checkPose(time);
    const positionVersion: number = position.version;
    mounted.apply(1.5);
    TestValidator.predicate(
      "three visible samples check the radius once each and the excluded end writes nothing",
      radiusReads === 3 &&
        !mesh.visible &&
        position.version === positionVersion,
    );

    radius *= 2;
    checkPose(0.75);
    cue.seed = 19;
    checkPose(1.25);
    radius = 0.03125;
    cue.seed = 7;
    checkPose(0.75);
    TestValidator.predicate(
      "live shape changes retain the mounted buffers and index ordering",
      mesh.geometry.getAttribute("position") === position &&
        mesh.geometry.getAttribute("normal") === normal &&
        mesh.geometry.index === index,
    );
    let disposals: number = 0;
    mesh.geometry.addEventListener("dispose", () => ++disposals);
    mounted.dispose();
    mounted.dispose();
    TestValidator.predicate(
      "disposal detaches and releases the mounted geometry once",
      mesh.parent === null && disposals === 1,
    );
  } finally {
    mounted.dispose();
  }
}

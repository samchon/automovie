import {
  AutoMovieGeometryFilmPassOperations,
} from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type {
  IAutoMovieFilmOptics,
  IAutoMovieFilmPassPlan,
  IAutoMovieFilmShading,
} from "@automovie/interface";
import * as THREE from "three";

import type { IFilmMediumPass } from "../volumetric-lighting/IFilmMediumPass";
import { prepareFilmMediumTarget } from "../volumetric-lighting/prepareFilmMediumTarget";
import { BEAUTY_SAMPLES } from "./BEAUTY_SAMPLES";
import { createFilmPassTarget } from "./createFilmPassTarget";
import { createFilmProbeTexture } from "./createFilmProbeTexture";
import { createFilmResponseStage } from "./createFilmResponseStage";
import type { IFilmIndirectTargets } from "./IFilmIndirectTargets";
import type { IFilmKernelTargets } from "./IFilmKernelTargets";
import type { IFilmSampleSum } from "./IFilmSampleSum";
import type { IFilmTargets } from "./IFilmTargets";
import { prepareFilmIndirectTargets } from "./prepareFilmIndirectTargets";
import { prepareFilmResponseTargets } from "./prepareFilmResponseTargets";
import { prepareFilmSampleSumTargets } from "./prepareFilmSampleSumTargets";

const KERNELS: IAutoMovieFilmOptics.IGlareKernel[] = [
  { deviation: 0.002, weight: 0.6 },
  { deviation: 0.01, weight: 0.3 },
  { deviation: 0.05, weight: 0.1 },
];

/** A texture's size, its colour type and its depth attachment. */
type Held = [number, number, number, IAutoMovieFilmPassPlan.ITarget["depth"]];

function hold(target: THREE.WebGLRenderTarget): Held {
  return [
    target.width,
    target.height,
    target.texture.type,
    target.depthTexture !== null
      ? "texture"
      : target.depthBuffer
        ? "buffer"
        : null,
  ];
}

/** Every film target Render allocates for one second, in the plan's order. */
function allocate(props: IAutoMovieFilmPassPlan.IProps): Held[] {
  const { optics, shading, width, height } = props;
  const response: IFilmTargets = prepareFilmResponseTargets(
    createFilmResponseStage(),
    width,
    height,
    optics,
  );
  const held: Held[] = [
    response.linear,
    ...response.pyramid,
    ...response.kernels.flatMap(
      (kernel: IFilmKernelTargets): THREE.WebGLRenderTarget[] => [
        kernel.across,
        kernel.output,
      ],
    ),
    ...(response.spread === null ? [] : [response.spread]),
  ].map(hold);
  if (optics.samples !== undefined) {
    const sum: Pick<IFilmSampleSum, "sums"> = { sums: null };
    held.push(...prepareFilmSampleSumTargets(sum, width, height).map(hold));
  }
  if (shading?.occlusion !== undefined) {
    const stage: { targets: IFilmIndirectTargets | null } = { targets: null };
    const indirect = prepareFilmIndirectTargets(stage, width, height);
    held.push(
      ...[indirect.normal, indirect.raw, indirect.visibility].map(hold),
    );
  }
  if (shading?.probes !== undefined) {
    // A 2 x 1 x 3 grid; the bake itself needs a renderer.
    const [strip] = AutoMovieGeometryFilmPassOperations.planFilmProbeTargets(6);
    const grid: THREE.DataTexture = createFilmProbeTexture({
      min: { x: 0, y: 0, z: 0 },
      spacing: 1,
      counts: { x: 2, y: 1, z: 3 },
      probes: Array.from({ length: 6 }, () => ({
        coefficients: new Array<number>(27).fill(0),
        valid: true,
      })),
    });
    held.push(
      hold(createFilmPassTarget(strip, THREE.NearestFilter)),
      [grid.image.width, grid.image.height, grid.type, null],
    );
  }
  if (props.medium) {
    const pass: Pick<IFilmMediumPass, "target"> = { target: null };
    const medium: THREE.WebGLRenderTarget = prepareFilmMediumTarget(pass, width, height);
    for (const texture of medium.textures)
      held.push([medium.width, medium.height, texture.type, hold(medium)[3]]);
  }
  return held;
}

describe("createFilmPassTarget", (): void => {
  test("multisamples only the frame geometry is drawn into", (): void => {
    const targets: IFilmTargets = prepareFilmResponseTargets(
      createFilmResponseStage(),
      64,
      96,
      { ev100: 0, toneMapping: "none", glare: { strength: 0.2, kernels: KERNELS } },
    );
    assert.equal(targets.linear.samples, BEAUTY_SAMPLES);
    assert.deepEqual(
      [
        ...targets.pyramid,
        ...targets.kernels.flatMap(
          (kernel: IFilmKernelTargets): THREE.WebGLRenderTarget[] => [
            kernel.across,
            kernel.output,
          ],
        ),
        targets.spread!,
      ].filter((target: THREE.WebGLRenderTarget): boolean => target.samples !== 0),
      [],
    );
  });

  test("allocates exactly the planned targets for every combination of passes and rasters", (): void => {
    const glares: (IAutoMovieFilmOptics.IGlare | undefined)[] = [
      undefined,
      { strength: 0, kernels: KERNELS },
      { strength: 0.2, kernels: [] },
      { strength: 0.2, kernels: KERNELS },
      { strength: 1, kernels: [{ deviation: 0.1, weight: 3 }] },
      { strength: 1, kernels: [{ deviation: 0.002, weight: 1, streak: { deviation: 0.5, turn: 30 } }] },
    ];
    const shadings: IAutoMovieFilmShading[] = [
      {},
      { occlusion: { radius: 0.5 } },
      {
        occlusion: { radius: 0.5 },
        probes: {
          min: { x: 0, y: 0, z: 0 },
          max: { x: 1, y: 0, z: 2 },
          spacing: 1,
          layer: 1,
          revision: "a",
        },
      },
    ];
    // The widest kernel, 0.05 of the height, gains its first level at 80 rows,
    // and one of 0.1 at 40.
    const rasters: [number, number][] = [
      [1, 1],
      [1, 2],
      [81, 79],
      [81, 80],
      [1281, 721],
      [1920, 1080],
      [2560, 1440],
    ];
    for (const [width, height] of rasters)
      for (const glare of glares)
        for (const samples of [undefined, 4])
          for (const shading of shadings)
            for (const medium of [false, true]) {
              const props: IAutoMovieFilmPassPlan.IProps = {
                optics: { ev100: 0, toneMapping: "none", glare, samples },
                shading,
                medium,
                width,
                height,
              };
              assert.deepEqual(
                allocate(props),
                AutoMovieGeometryFilmPassOperations.planFilmPasses(props).passes.flatMap((pass) =>
                  pass.targets.map(
                    (target): Held => [
                      target.width,
                      target.height,
                      target.format === "rgba32f"
                        ? THREE.FloatType
                        : THREE.HalfFloatType,
                      target.depth,
                    ],
                  ),
                ),
                JSON.stringify(props),
              );
            }
  });
});

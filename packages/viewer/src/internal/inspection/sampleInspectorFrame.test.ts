import type { IAutoMovieFilmOptics } from "@automovie/interface";
import { AutoMovieRenderSceneLayout } from "@automovie/render";
import assert from "node:assert/strict";
import * as THREE from "three";
import { test } from "vitest";

import { InspectorMountRecording } from "../test/viewer/InspectorMountRecording";
import { sampleInspectorFrame } from "./sampleInspectorFrame";

interface IRecorded {
  readonly steps: string[];
  readonly optics: IAutoMovieFilmOptics | undefined;
}

/** Sample second 1 of a subject with these optics. */
async function sample(
  optics: IAutoMovieFilmOptics | undefined,
  camera: THREE.Camera = new THREE.PerspectiveCamera(),
): Promise<IRecorded> {
  const steps: string[] = [];
  const used: IAutoMovieFilmOptics | undefined = await sampleInspectorFrame(
    {
      response: {
        draw: (): void => {
          steps.push("draw");
        },
        accumulate: ({ index, count }): void => {
          steps.push(`add ${index} of ${count}`);
        },
        dispose: (): void => {},
      },
      indirect: {
        draw: ({ sample: index, samples }, draw: () => void): void => {
          steps.push(`light ${index}/${String(samples)}`);
          draw();
        },
        dispose: (): void => {},
      },
      lens: new THREE.PerspectiveCamera(),
    },
    {
      renderer: new InspectorMountRecording.Renderer(),
      instance: {
        scene: new THREE.Scene(),
        camera,
        fps: 24,
        ...(optics === undefined
          ? {}
          : { optics: (): IAutoMovieFilmOptics => optics }),
      },
      seconds: 1,
      width: 64,
      height: 36,
      seek: async (seconds: number): Promise<void> => {
        steps.push(seconds === 1 ? "place" : seconds < 1 ? "before" : "after");
      },
      camera: (): THREE.Camera => camera,
      taken: (count: number, of: number): void => {
        steps.push(`${count}/${of}`);
      },
    },
  );
  return { steps, optics: used };
}

test("draws every sample of the optics inside the indirect light and places the second again", async (): Promise<void> => {
  const optics: IAutoMovieFilmOptics = {
    ev100: 9,
    toneMapping: "none",
    shutter: { angle: 180 },
    samples: 3,
  };
  const { steps, optics: used }: IRecorded = await sample(optics);
  assert.equal(used, optics);
  assert.equal(steps[0], "place");
  assert.equal(steps.at(-1), "place");
  assert.deepEqual(
    steps.filter((step: string): boolean => /light|add|\//u.test(step)),
    [0, 1, 2].flatMap((index: number): string[] => [
      `light ${index}/3`,
      `add ${index} of 3`,
      `${index + 1}/3`,
    ]),
  );
});

test("places a second once whose optics average nothing", async (): Promise<void> => {
  for (const optics of [undefined, { ev100: 9, toneMapping: "none" } as const])
    assert.deepEqual(await sample(optics), { steps: ["place"], optics: undefined });
});

test("draws a panorama camera as one sample and records panorama-one-sample fault", async (): Promise<void> => {
  const built = AutoMovieRenderSceneLayout.buildScene({
    scene: {
      id: "panorama-scene",
      name: "panorama-scene",
      nodes: [],
      lights: [],
      space: null,
      environment: null,
      cameras: [
        {
          id: "pano",
          transform: {
            translation: { x: 0, y: 0, z: 0 },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
            scale: { x: 1, y: 1, z: 1 },
          },
          fovY: 90,
          near: 0.1,
          far: 100,
          depthPrecision: { minimumDepthBits: 24, maximumStepMeters: 0.1 },
          projection: { type: "panorama" },
        },
      ],
    },
    getModelObject: () => undefined,
  });
  const panorama: THREE.Camera = built.cameras[0]!;
  const optics: IAutoMovieFilmOptics = {
    ev100: 9,
    toneMapping: "none",
    shutter: { angle: 180 },
    samples: 3,
  };
  const sampled: IRecorded = await sample(optics, panorama);
  assert.deepEqual(sampled, { steps: ["place"], optics: undefined });
  const faults = panorama.userData.automovieDrawFaults as
    | Record<string, { readonly code: string; readonly category?: string }>
    | undefined;
  assert.ok(faults !== undefined);
  assert.ok(
    Object.values(faults).some(
      (fault): boolean =>
        fault.code === "panorama-one-sample" && fault.category === "warning",
    ),
  );
  // Clearing optics.samples clears the prior panorama-one-sample fault.
  assert.deepEqual(await sample({ ev100: 9, toneMapping: "none" }, panorama), {
    steps: ["place"],
    optics: undefined,
  });
  assert.equal(panorama.userData.automovieDrawFaults, undefined);
});

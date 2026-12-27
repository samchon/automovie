import type { IAutoMovieFilmOptics } from "@automovie/interface";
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
async function sample(optics: IAutoMovieFilmOptics | undefined): Promise<IRecorded> {
  const steps: string[] = [];
  const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera();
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

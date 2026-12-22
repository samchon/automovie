import type { IPlaygroundComposition } from "@automovie/gallery";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { orderBakeJobs } from "../../build/orderBakeJobs";

interface IStubJob {
  readonly id: string;
  readonly composition: IPlaygroundComposition;
}

function stub(
  id: string,
  bodies: readonly string[],
  options?: { readonly garment?: boolean; readonly gaitMount?: boolean },
): IStubJob {
  return {
    id,
    composition: {
      version: 3,
      seed: id,
      performers: bodies.map((body: string, i: number) => ({
        subject: `p${i}`,
        body,
        x: i,
        z: 0,
        yaw: 0,
        proficiency: "trained",
        actions: [],
      })),
      mutuals: [],
      ...(options?.garment
        ? { garments: [{ subject: "trousers", kind: "trousers", wearer: "p0" }] }
        : {}),
      ...(options?.gaitMount
        ? {
            objects: [{
              subject: "mount",
              producer: "createHorse",
              x: 0,
              z: 0,
              yaw: 0,
              gait: { type: "equine", reference: 1.6 },
            }],
          }
        : {}),
    },
  };
}

describe("orderBakeJobs", (): void => {
  test("schedules draped-garment and multi-mount compositions early and groups by body set", (): void => {
    const input: readonly IStubJob[] = [
      stub("solo-m1-a", ["m1"]),
      stub("solo-f1-a", ["f1"]),
      stub("pair-a", ["m1", "f1"]),
      stub("mounted-ensemble", ["m1", "f1", "m1", "f1"], { gaitMount: true }),
      stub("solo-m1-b", ["m1", "m1"]),
      stub("actorless-study", []),
      stub("draped-f1", ["f1"], { garment: true }),
      stub("pair-b", ["f1", "m1"]),
      stub("draped-m2", ["m2"], { garment: true }),
      stub("solo-f1-b", ["f1"]),
      stub("single-rider", ["f1"], { gaitMount: true }),
    ];

    const ordered: IStubJob[] = orderBakeJobs(input);
    assert.deepEqual(
      ordered.map(({ id }): string => id),
      [
        // Tier 0: draped-garment compositions, grouped by body set.
        "draped-f1",
        "draped-m2",
        // Tier 1: large ensembles with gait-driven mounts (>= 4 performers).
        "mounted-ensemble",
        // Tier 2: remaining compositions grouped by sorted distinct body set, stable within bucket.
        "actorless-study",
        "solo-f1-a",
        "solo-f1-b",
        "single-rider",
        "pair-a",
        "pair-b",
        "solo-m1-a",
        "solo-m1-b",
      ],
    );
  });

  test("preserves relative order across identical body-set signatures regardless of job id", (): void => {
    const input: readonly IStubJob[] = [
      stub("z-first", ["m1"]),
      stub("a-second", ["m1"]),
      stub("m-third", ["m1"]),
    ];
    const ordered: IStubJob[] = orderBakeJobs(input);
    assert.deepEqual(
      ordered.map(({ id }): string => id),
      ["z-first", "a-second", "m-third"],
    );
  });
});

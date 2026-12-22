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
  hasGarment: boolean = false,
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
      ...(hasGarment
        ? { garments: [{ subject: "trousers", kind: "trousers", wearer: "p0" }] }
        : {}),
    },
  };
}

describe("orderBakeJobs", (): void => {
  test("schedules heavy garment and cavalry scenes early and groups remaining jobs by body set", (): void => {
    const input: readonly IStubJob[] = [
      stub('scene-m1-a "default"', ["m1"]),
      stub('scene-f1-a "default"', ["f1"]),
      stub('scene-pair-a "default"', ["m1", "f1"]),
      stub('cavalry-charge "default"', ["m1", "f1", "m1", "f1"]),
      stub('scene-m1-b "default"', ["m1", "m1"]),
      stub('entity-ocean "default"', []),
      stub('entity-trouser-bend "default"', ["f1"], true),
      stub('scene-pair-b "default"', ["f1", "m1"]),
      stub('entity-trouser-bend "body swap"', ["m2"], true),
      stub('scene-f1-b "default"', ["f1"]),
    ];

    const ordered: IStubJob[] = orderBakeJobs(input);
    assert.deepEqual(
      ordered.map(({ id }): string => id),
      [
        // Tier 0: draped-garment scenes, grouped by body set.
        'entity-trouser-bend "default"',
        'entity-trouser-bend "body swap"',
        // Tier 1: cavalry-charge squadron.
        'cavalry-charge "default"',
        // Tier 2: remaining scenes grouped by sorted distinct body set, stable within bucket.
        'entity-ocean "default"',
        'scene-f1-a "default"',
        'scene-f1-b "default"',
        'scene-pair-a "default"',
        'scene-pair-b "default"',
        'scene-m1-a "default"',
        'scene-m1-b "default"',
      ],
    );
  });

  test("extracts scene ids from bake-prefixed job ids", (): void => {
    const input: readonly IStubJob[] = [
      stub("motion stand", ["m1"]),
      stub("scene cavalry-charge", ["m1", "f1"]),
      stub("scene entity-trouser-bend", ["f1"]),
      stub("scene greeting", ["m1"]),
    ];
    const ordered: IStubJob[] = orderBakeJobs(input);
    assert.deepEqual(
      ordered.map(({ id }): string => id),
      [
        "scene entity-trouser-bend",
        "scene cavalry-charge",
        "motion stand",
        "scene greeting",
      ],
    );
  });
});

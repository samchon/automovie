import type { IPlaygroundComposition } from "@automovie/gallery";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { orderBakeJobs } from "./orderBakeJobs";

interface IStubJob {
  readonly id: string;
  readonly composition: IPlaygroundComposition;
}

/** A job of people with the named bodies who do nothing. */
function stub(id: string, bodies: readonly string[]): IStubJob {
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
    },
  };
}

function ids(jobs: readonly IStubJob[]): string[] {
  return jobs.map(({ id }: IStubJob): string => id);
}

describe("orderBakeJobs", (): void => {
  test("lets jobs of the same bodies follow each other", (): void => {
    const input: readonly IStubJob[] = [
      stub("solo-b-1", ["b"]),
      stub("solo-a-1", ["a"]),
      stub("pair-1", ["b", "a"]),
      stub("solo-b-2", ["b", "b"]),
      stub("nobody", []),
      stub("pair-2", ["a", "b"]),
      stub("solo-a-2", ["a"]),
    ];
    assert.deepEqual(ids(orderBakeJobs(input)), [
      "nobody",
      "solo-a-1",
      "solo-a-2",
      "pair-1",
      "pair-2",
      "solo-b-1",
      "solo-b-2",
    ]);
  });

  test("looks at the bodies and at nothing else of a job", (): void => {
    const plain: IStubJob = stub("z-plain", ["a"]);
    const furnished: IStubJob = stub("a-furnished", ["a"]);
    const input: readonly IStubJob[] = [
      plain,
      {
        ...furnished,
        composition: {
          ...furnished.composition,
          objects: [{ subject: "crate", producer: "createCrate", x: 0, z: 0, yaw: 0 }],
        },
      },
      stub("m-last", ["a"]),
    ];
    assert.deepEqual(ids(orderBakeJobs(input)), ids(input));
  });
});

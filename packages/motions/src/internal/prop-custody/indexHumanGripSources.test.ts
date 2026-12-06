import type { IAutoMovieMotionHumanSegment } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import type { IHumanPersonGripSources } from "./IHumanPersonGripSources";
import { indexHumanGripSources } from "./indexHumanGripSources";

/** A performer holding the given props, with each hold field read counted. */
function person(
  subject: string,
  holds: string[],
  reads: { count: number },
): IAutoMovieMotionHumanSegment.IPerson {
  return {
    performer: { subject },
    segments: [],
    overlays: [],
    holds: holds.map((prop) => ({
      get prop(): string {
        ++reads.count;
        return prop;
      },
      side: "left",
    })),
  } as unknown as IAutoMovieMotionHumanSegment.IPerson;
}

function summary(
  entries: readonly IHumanPersonGripSources[] | undefined,
): [string, number][] {
  return (entries ?? []).map(({ subject, sources }) => [subject, [...sources].length]);
}

describe("indexHumanGripSources", () => {
  test("groups each person's sources by prop, people in cast order", () => {
    const reads = { count: 0 };
    const index = indexHumanGripSources(
      [person("ana", ["cup", "bag", "cup"], reads), person("ben", ["cup"], reads), person("cy", ["hat"], reads)],
      new Set(["cup", "bag"]),
    );
    assert.deepEqual(summary(index.get("cup")), [
      ["ana", 2],
      ["ben", 1],
    ]);
    assert.deepEqual(summary(index.get("bag")), [["ana", 1]]);
    assert.equal(index.has("hat"), false, "a prop outside the requested set");
  });

  test("reads every record once however many props it indexes", () => {
    // Each hold is visited once while indexing: its subject read once to filter
    // and once to group, independent of the number of indexed props.
    for (const props of [["cup"], ["cup", "bag", "hat", "pen", "saw"]]) {
      const reads = { count: 0 };
      const cast = [person("ana", ["cup", "bag", "hat"], reads), person("ben", ["pen", "saw", "cup"], reads)];
      const index = indexHumanGripSources(cast, new Set(props));
      const indexed: number = [...index.values()].reduce(
        (sum, entries) => sum + entries.reduce((n, { sources }) => n + [...sources].length, 0),
        0,
      );
      assert.equal(reads.count, 6 + indexed, `reads with ${props.length} props`);
    }
  });
});

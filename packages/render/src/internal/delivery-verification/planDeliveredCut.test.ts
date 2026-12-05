import { assert, test } from "../../../../../test/src/support/unit";
import { planDeliveredCut } from "./planDeliveredCut";

test("planDeliveredCut maps timeline entries onto the frames drawn", (): void => {
  function entry(
    index: number,
    start: number,
  ): {
    entry: number;
    shot: string;
    start: number;
    played: number;
    offset: number;
  } {
    return {
      entry: index,
      shot: `shot:${index}`,
      start,
      played: 1,
      offset: 0,
    };
  }
  const times: number[] = [0, 0.5, 1, 1.5];
  assert.deepEqual(
    planDeliveredCut({
      timeline: { entries: [entry(0, 0), entry(1, 1)], runtime: 2 },
      times,
    }).map(
      (row: { liveFrames: [number, number] }): [number, number] =>
        row.liveFrames,
    ),
    [
      [0, 2],
      [2, 4],
    ],
    "two entries",
  );
  assert.deepEqual(
    planDeliveredCut({
      timeline: {
        entries: [entry(0, 0), entry(1, 0.7), entry(2, 0.8)],
        runtime: 2,
      },
      times,
    }).map(
      (row: { liveFrames: [number, number] }): [number, number] =>
        row.liveFrames,
    ),
    [
      [0, 2],
      [2, 2],
      [2, 4],
    ],
    "passed over",
  );
  assert.throws(
    (): void => {
    planDeliveredCut({ timeline: { entries: [], runtime: 0 }, times });
  },
    (): boolean => true,
    "no entries",
  );
});

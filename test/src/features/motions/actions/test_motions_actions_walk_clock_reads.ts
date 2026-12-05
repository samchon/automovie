import { TestValidator } from "@nestia/e2e";

import type {
  IWalkTempoClock,
} from "../../../../../packages/motions/src/internal/walk-tempo/IWalkTempoClock";
import type {
  IWalkTempoPlan,
} from "../../../../../packages/motions/src/internal/walk-tempo/IWalkTempoPlan";
import {
  retimeWalk,
} from "../../../../../packages/motions/src/internal/walk-tempo/retimeWalk";
import {
  walkTempoEntrainment,
} from "../../../../../packages/motions/src/internal/walk-tempo/walkTempoEntrainment";
import { nclose } from "../../internal/nclose";

/**
 * The entrained walk resolves cues before reading the body's pose.
 *
 * Scenarios:
 *
 * 1. Preparation inverts the clock once per cue and plant-window endpoint,
 *    plus once for the action end.
 * 2. Repeated and shuffled full, selected and horizontal reads each use only
 *    one forward map. The source sees both clocks at the opening, through
 *    the entrained step and after the last strike, including clamped reads.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Walk playback carries both clocks and resolves cue times only in preparation.
 * @evidence contracts/development/testing.md#behavioral-verification Wraps both directions of the real clock with call counters and interleaves the three prepared readers.
 * @evidence contracts/development/testing.md#independent-expectations Integrates the step's sinusoidal rate to obtain expected plan seconds, with exact strikes and unit rate outside them.
 */
export function test_motions_actions_walk_clock_reads(): void {
  const span: number = 1.25;
  const amplitude: number = 2 * (1 / span - 1);
  const start: number = 1;
  const last: number = start + span;
  const end: number = last + 1;
  function integrated(u: number): number {
    return (
      start +
      span * (u + amplitude * (u / 2 - Math.sin(2 * Math.PI * u) / (4 * Math.PI)))
    );
  }
  const clock: IWalkTempoClock = walkTempoEntrainment(
    [
      { time: 1, side: "left" },
      { time: 2, side: "right" },
    ],
    [start, last],
  )!;
  let forward: number = 0;
  let inverse: number = 0;
  const posture: IWalkTempoPlan["posture"] = (
    planned,
    _projection,
    _evaluation,
    film,
  ) => ({
    root: { x: planned, y: 0, z: film ?? -1 },
    yaw: 0,
    pitch: 0,
    roll: 0,
    joints: {},
    limbs: {},
  });
  const plan: IWalkTempoPlan = {
    end: 3,
    events: [
      { name: "leftHeelStrike0", time: 1 },
      { name: "touch", time: integrated(0.25) },
      { name: "rightHeelStrike1", time: 2 },
    ],
    contacts: [
      {
        part: "leftFoot",
        kind: "plant",
        start: 1 / 3,
        end: 2 / 3,
        support: { kind: "ground" },
      },
    ],
    contact: "touch",
    posture,
    preparePosture: () => posture,
    horizontalRoot: (planned, film) => ({ x: planned, z: film ?? -1 }),
  };
  const paced: ReturnType<typeof retimeWalk> = retimeWalk(plan, {
    toPlan: (film: number): number => {
      ++forward;
      return clock.toPlan(film);
    },
    toFilm: (planned: number): number => {
      ++inverse;
      return clock.toFilm(planned);
    },
  });
  const selected: ReturnType<NonNullable<typeof paced.preparePosture>> =
    paced.preparePosture!(["root"]);
  TestValidator.equals(
    "preparation clock calls",
    { forward, inverse },
    { forward: 0, inverse: 6 },
  );
  TestValidator.predicate(
    "cues stay ordered and the plant stays between strikes",
    paced.end === end &&
      paced.events[0]!.time === start &&
      nclose(paced.events[1]!.time, start + span / 4, 1e-9) &&
      paced.events[2]!.time === last &&
      paced.contacts[0]!.start === start / end &&
      paced.contacts[0]!.end === last / end &&
      paced.contact === "touch",
  );

  const samples: readonly (readonly [read: number, film: number, plan: number])[] = [
    [1 + span * 0.8, 1 + span * 0.8, integrated(0.8)],
    [0.5, 0.5, 0.5],
    [end + 1, end, 3],
    [start, start, 1],
    [last + 0.5, last + 0.5, 2.5],
    [last, last, 2],
    [-1, 0, 0],
    [1 + span * 0.8, 1 + span * 0.8, integrated(0.8)],
  ];
  for (const [read, film, planned] of samples) {
    TestValidator.predicate(
      `both clocks reach all readers at ${read} s`,
      [
        paced.posture(read).root,
        selected(read).root,
        paced.horizontalRoot!(read),
      ].every(({ x, z }) => nclose(x, planned, 1e-12) && z === film),
    );
  }
  TestValidator.equals(
    "sampling performs one forward map per reader and no new inverse",
    { forward, inverse },
    { forward: 3 * samples.length, inverse: 6 },
  );
}

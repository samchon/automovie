import type {
  IAutoMovieMotionHumanApproach,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanRun,
  IAutoMovieMotionHumanWalkParams,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanGait,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { strict as assert } from "node:assert";

import { humanFixtureBody } from "../../../features/internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../../features/internal/motionActionContext";
import { nclose } from "../../../features/internal/nclose";

/**
 * Preserve the six historical named walking and running rows.
 *
 * Scenarios:
 * 1. The stroll, hurry, trudge and swagger schedule the same gait and
 *    footfall events as the original pace, stride and carriage presets.
 * 2. The jog and sprint select their original run paces and retain run cuts.
 * 3. The jog takes longer than the sprint along the same level route.
 *
 */
async function test_motions_locomotion_historical_gait_rows_plan(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const entry = motionActionContext(body, { to: { x: 0, y: 0, z: 14 } });
  const walkingRows = [
    [
      AutoMovieMotionHumanGait.stroll,
      { pace: "slow", stride: 0.9, armSwing: 0.8 },
    ],
    [
      AutoMovieMotionHumanGait.hurry,
      { pace: "fast", stride: 1.1, armSwing: 1.3 },
    ],
    [
      AutoMovieMotionHumanGait.trudge,
      { pace: "slow", stride: 0.8, armSwing: 0.4 },
    ],
    [
      AutoMovieMotionHumanGait.swagger,
      { pace: "normal", armSwing: 1.5, elbows: 20 },
    ],
  ] as const satisfies readonly (
    readonly [typeof AutoMovieMotionHumanGait.walk, Partial<IAutoMovieMotionHumanWalkParams>]
  )[];
  for (const [row, preset] of walkingRows)
    samePlan(
      row(entry),
      AutoMovieMotionHumanGait.walk({
        ...entry,
        params: { ...entry.params, ...preset },
      }),
    );

  const jogging: IAutoMovieMotionHumanPrepared = AutoMovieMotionHumanGait.jog(
    entry,
  );
  const sprinting: IAutoMovieMotionHumanPrepared =
    AutoMovieMotionHumanGait.sprint(entry);
  for (const [plan, pace] of [
    [jogging, "jog"],
    [sprinting, "sprint"],
  ] as const satisfies readonly (
    readonly [IAutoMovieMotionHumanPrepared, IAutoMovieMotionHumanRun.IParams["pace"]]
  )[])
    samePlan(
      plan,
      AutoMovieMotionHumanGait.run({
        ...entry,
        params: { ...entry.params, pace },
      }),
    );
  assert.ok(sprinting.end < jogging.end);
}

/** Compare the row's authored clock, footfalls and available cuts. */
function samePlan(
  row: IAutoMovieMotionHumanPrepared,
  template: IAutoMovieMotionHumanPrepared,
): void {
  assert.ok(nclose(row.end, template.end));
  assert.equal(row.ends?.kind, template.ends?.kind);
  assert.deepEqual(row.interrupts, template.interrupts);
  assert.ok(row.events.some(({ name }) => /HeelStrike\d+$/.test(name)));
  assert.deepEqual(
    row.events.map(({ name }) => name),
    template.events.map(({ name }) => name),
  );
  for (const [index, event] of row.events.entries())
    assert.ok(nclose(event.time, template.events[index]!.time), event.name);
}

/**
 * Verify the three historical person-approach presets.
 *
 * Scenarios:
 * 1. The rows select the historical side, distance and tracking options.
 * 2. They retain the approach's arrival cue, footfalls and cuts.
 * 3. A world point is admitted by an ordinary approach. The three rows
 *    refuse it because they need a person.
 */
async function test_motions_locomotion_historical_approach_rows_plan(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const leader: IAutoMovieMotionHumanPosture = motionActionContext(
    body,
    {},
    {
      at: { x: 0, y: 0, z: 7 },
    },
  ).entry.posture;
  const context = motionActionContext<IAutoMovieMotionHumanApproach.IParams>(
    body,
    { target: { kind: "person", subject: "leader", region: "sternum" } },
    {
      partners: [
        {
          subject: "leader",
          body,
          plan: {
            end: 2,
            events: [],
            contacts: [],
            posture: (): IAutoMovieMotionHumanPosture => leader,
          },
        },
      ],
    },
  );
  const rows = [
    [
      AutoMovieMotionHumanGait.follow,
      { from: "behind", at: "social", track: "pace" },
    ],
    [
      AutoMovieMotionHumanGait.escort,
      { from: "left", at: "personal", track: "pace" },
    ],
    [AutoMovieMotionHumanGait.confront, { from: "front", at: "faceToFace" }],
  ] as const satisfies readonly (
    readonly [typeof AutoMovieMotionHumanGait.approach, Partial<IAutoMovieMotionHumanApproach.IParams>]
  )[];
  for (const [prepare, preset] of rows) {
    const row: IAutoMovieMotionHumanPrepared = prepare(context);
    assert.equal(row.decisive, "arrive");
    assert.ok(row.events.some(({ name }) => name === "arrive"));
    samePlan(
      row,
      AutoMovieMotionHumanGait.approach({
        ...context,
        params: { ...context.params, ...preset },
      }),
    );
  }

  const point = {
    ...context,
    params: {
      target: { kind: "point", frame: "world", at: { x: 0, y: 1.2, z: 7 } },
    } satisfies IAutoMovieMotionHumanApproach.IParams,
  };
  assert.equal(AutoMovieMotionHumanGait.approach(point).decisive, "arrive");
  for (const [prepare, preset] of rows)
    assert.throws(
      () => prepare(point),
      (error: unknown): boolean =>
        error instanceof AutoMovieMotionHumanRefusal &&
        error.kind === "parameter" &&
        error.axis === ("track" in preset ? "track" : "from"),
    );
}

/** Case bodies comparing historical gait and approach rows with explicit presets. */
export const historicalLocomotionScenarios = {
  test_motions_locomotion_historical_gait_rows_plan,
  test_motions_locomotion_historical_approach_rows_plan,
} as const;

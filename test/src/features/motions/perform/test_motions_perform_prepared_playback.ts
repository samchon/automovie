import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPosture,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanEveryday,
  AutoMovieMotionHumanObject,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanPhases,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { motionClock } from "../../../../../packages/motions/src/internal/phase-clock/motionClock";
import { planHumanAction } from "../../../../../packages/motions/src/internal/action-preparation/planHumanAction";
import { prepareHumanPart } from "../../../../../packages/motions/src/internal/action-preparation/prepareHumanPart";
import { prepareHumanPlan } from "../../../../../packages/motions/src/internal/action-preparation/prepareHumanPlan";
import { planStretchHoldClock } from "../../../../../packages/motions/src/internal/stretching/planStretchHoldClock";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";

/**
 * A prepared evaluator reads tracks on their action clock and layers later
 * tracks over earlier ones. A native stand expresses its support as tracks.
 *
 * Scenarios:
 *
 * 1. Seek across overlapping, adjacent, zero-width and uncovered windows.
 *    Each track writes at its opening second and stops writing at its end.
 * 2. The settled action prepares its writer once at placement and replaces the
 *    prepared channel reader. Each seek calls the replacement reader and the
 *    exact installed writer on the action clock. A root-only seek keeps the
 *    position written at that second.
 * 3. A grounded stand prepares two leg tracks and a root track. A stand on
 *    a prop carries those tracks in that prop's input frame.
 * 4. A compact stretch publishes its still interval while its original
 *    reader remains installed. Replacing that reader withdraws the interval.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names prepared track precedence, boundary and seek behavior, and support-relative stand data.
 * @evidence contracts/development/testing.md#behavioral-verification Reads a prepared motion with overlapping root-channel writers in shuffled order and inspects motions prepared by the stand template with ground and prop supports. A placed action observes one placed preparation, its replacement reader and exact installed writer.
 * @evidence contracts/development/testing.md#independent-expectations The track on [1, 4) is declared last and writes yaw 6 over its overlaps. At 4 only [3, 5) writes yaw 1. At 5 the adjacent [5, 6) writes yaw 3. The zero-width track at 8 leaves yaw 5 from [7, 9).
 */
export async function test_motions_perform_prepared_playback(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context = motionActionContext(body, {});
  const tracks: IAutoMovieMotionHumanPreparedPosture[] = [
    [3, 5],
    [0, 3],
    [5, 6],
    [8, 8],
    [7, 9],
    [1, 4],
  ].map(([start, end], index): IAutoMovieMotionHumanPreparedPosture => ({
    type: "posture",
    name: `phase-${index}`,
    slot: index,
    start: start!,
    end: end!,
    over: true,
    channels: ["root"],
    driven: ["root"],
    read: () => ({ ...context.entry.posture, yaw: index + 1 }),
  }));
  const motion: IAutoMovieMotionHumanPrepared = {
    ...prepareHumanPart({ tracks }),
    end: 10,
    interrupts: {},
  };
  const read = AutoMovieMotionHumanEvaluator.prepareRead(body, motion);
  for (const [seconds, yaw] of [
    [8.001, 5],
    [3, 6],
    [-1, 0],
    [0, 2],
    [4, 1],
    [5, 3],
    [8, 5],
    [9, 0],
    [6.99, 0],
    [2, 6],
    [5.001, 3],
    [10, 0],
    [3, 6],
  ] as const)
    TestValidator.predicate(
      `the active ordered tracks at ${seconds} s`,
      nclose(read(seconds, []).yaw, yaw, 1e-12),
    );

  let setups: number = 0;
  const replacementReads: number[] = [];
  let settledYaw: number | undefined;
  let settledHasPrepareRead: boolean = false;
  const writer: IAutoMovieMotionHumanPreparedPosture.IPlacement["placed"] =
    (t, pose) =>
      pose.root === null
        ? pose
        : {
            ...pose,
            root: {
              ...pose.root,
              translation: { ...pose.root.translation, x: 0.01 * t },
            },
          };
  const playing = AutoMovieMotionHumanChain.subject("actor").play({
    name: "hold",
    params: {},
    template(entered: IAutoMovieMotionHumanActionContext) {
      const phases = AutoMovieMotionHumanPhases.sequence(entered, {
        phases: [{ name: "held", length: 2, fixed: true, event: false }],
      });
      const original: IAutoMovieMotionHumanActionPlan["posture"] =
        () => entered.entry.posture;
      const action: IAutoMovieMotionHumanActionPlan = {
        end: phases.end,
        events: [],
        contacts: [],
        posture: original,
      };
      const settled: IAutoMovieMotionHumanActionPlan["posture"] = () => ({
        ...entered.entry.posture,
        yaw: 6,
      });
      const plan: IAutoMovieMotionHumanActionPlan = {
        ...action,
        prepare: () => ({
          ...action,
          posture: settled,
          preparePosture: () => settled,
          preparePlaced: (_person, segment) => {
            ++setups;
            settledHasPrepareRead = segment.motion.tracks.some(
              (track) =>
                track.type === "posture" && track.prepareRead !== undefined,
            );
            settledYaw = segment.composed.read(segment.offset + 0.25).posture.yaw;
            return {
              read: (t) => {
                replacementReads.push(t);
                return { ...entered.entry.posture, yaw: 12 };
              },
              placed: writer,
            };
          },
        }),
      };
      return AutoMovieMotionHumanAuthoring.prepare(entered, {
        phases,
        base: prepareHumanPlan(planHumanAction(plan, entered)),
        parts: [],
      });
    },
  }).sync({ of: "clock", event: "play" });
  const performance = new AutoMovieMotionHumanPerformance({
    seed: "prepared-playback",
    performers: [
      {
        subject: "actor",
        body,
        at: { x: 0, y: 0, z: 0 },
        yaw: 0,
        proficiency: { type: "level", level: "trained" },
      },
    ],
    composition: playing.node,
    cues: { clock: [{ name: "play", time: 2 }] },
  });
  const segment = performance.segments("actor")[0]!;
  const installed = segment.motion.tracks.find(
    (track) => track.type === "posture",
  );
  const sameWriter: boolean = installed?.placed === writer;
  const hasPrepareRead: boolean = installed?.prepareRead !== undefined;
  if (
    setups !== 1 ||
    !nclose(segment.offset, 2, 1e-12) ||
    settledYaw === undefined ||
    !nclose(settledYaw, 6, 1e-12) ||
    !settledHasPrepareRead ||
    !sameWriter ||
    hasPrepareRead
  )
    throw new Error(
      `Expected one setup at film second 2 with settled yaw 6, the exact writer, and the prepared channel reader removed. Found ${JSON.stringify({
        setups,
        offset: segment.offset,
        settledYaw: settledYaw ?? null,
        sameWriter,
        settledHasPrepareRead,
        hasPrepareRead,
      })}`,
    );
  const posture = performance.posture("actor");
  for (const local of [1.5, 0.2, 1.5]) {
    replacementReads.length = 0;
    const shown = posture(2 + local);
    if (
      setups !== 1 ||
      !replacementReads.some((t) => nclose(t, local, 1e-12)) ||
      !nclose(shown.yaw, 12, 1e-12) ||
      !nclose(shown.root.x, 0.01 * local, 1e-12)
    )
      throw new Error(
        `Expected the replacement reader and writer at action second ${local} with yaw 12 and root x ${0.01 * local}. Found ${JSON.stringify({
          setups,
          replacementReads,
          yaw: shown.yaw,
          rootX: shown.root.x,
        })}`,
      );
    TestValidator.predicate(
      `reading the root alone keeps the placed translation at ${local} s`,
      nclose(
        segment.composed.read(2 + local, ["root"]).posture.root.x,
        0.01 * local,
        1e-12,
      ),
    );
  }

  const grounded = AutoMovieMotionHumanEveryday.stand(
    motionActionContext(body, { hold: 0.7 }),
  );
  const deck = AutoMovieMotionHumanObject.prop(
    "deck",
    { affordances: [] },
    { at: { x: 0, y: 0, z: 0 }, yaw: 0 },
  );
  const carried = AutoMovieMotionHumanEveryday.stand(
    motionActionContext(
      body,
      { hold: 0.7, on: { prop: deck.subject } },
      { props: [deck] },
    ),
  );
  const support = carried.inputs.find(
    ({ target }) => target.type === "root" && target.entity === deck.subject,
  );
  TestValidator.predicate(
    "the grounded stand has direct leg tracks and the carried stand binds its support",
    grounded.inputs.length === 0 &&
      grounded.tracks.some((track) => track.type === "root") &&
      grounded.tracks.some((track) => track.type === "limb" && track.limb === "leftLeg") &&
      grounded.tracks.some((track) => track.type === "limb" && track.limb === "rightLeg") &&
      grounded.tracks.every((track) => track.type !== "posture") &&
      support !== undefined &&
      carried.tracks.some((track) => track.type === "root" && track.input === support.name) &&
      carried.tracks.some((track) => track.type === "limb" && track.limb === "leftLeg" && track.input === support.name) &&
      carried.tracks.some((track) => track.type === "limb" && track.limb === "rightLeg" && track.input === support.name),
  );

  const stretchContext = motionActionContext(body, {
    kind: "crossBody" as const,
  });
  const stretch = planStretchHoldClock(
    stretchContext,
    motionClock(4, [
      { name: "reachEnd", time: 1 },
      { name: "release", time: 3 },
    ]),
    (clock) => ({
      end: clock.end,
      events: clock.events(),
      contacts: [],
      posture: (t) => ({ ...stretchContext.entry.posture, yaw: t }),
    }),
  );
  const interval = stretch.still;
  const original = stretch.posture;
  TestValidator.predicate(
    "the stretch's original reader declares the compact interval in seconds",
    interval !== undefined &&
      nclose(interval.start, 1, 1e-12) &&
      nclose(interval.end, 3, 1e-12) &&
      nclose(original(2).yaw, original(1).yaw, 1e-12),
  );
  stretch.posture = (...args) => original(...args);
  TestValidator.predicate(
    "an equivalent wrapper does not own the original still interval",
    stretch.still === undefined,
  );
}

import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFootStrike,
  IAutoMovieMotionHumanLexiconParams,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanWorkout,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanStrike,
} from "@automovie/motions";

import { humanFixtureBody } from "../../../../test/src/features/internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../../../test/src/features/internal/motionActionContext";
import { assert, test } from "../../../../test/src/support/unit";
import { humanSportWorkoutChinUp } from "../internal/sports-vocabulary/humanSportWorkoutChinUp";

void test("a prepared foot strike leaves its occurrence unread during playback", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const watched = watchOccurrence(
    motionActionContext<IAutoMovieMotionHumanFootStrike.IParams>(body, {
      technique: "stomp",
      at: { kind: "point", frame: "world", at: { x: 0.25, y: 0.18, z: 0.45 } },
    }),
  );
  const motion: IAutoMovieMotionHumanPrepared =
    AutoMovieMotionHumanStrike.footStrike(watched.context);
  const sample: ReturnType<typeof AutoMovieMotionHumanEvaluator.prepareRead> =
    AutoMovieMotionHumanEvaluator.prepareRead(body, motion);
  const entry: IAutoMovieMotionHumanPosture = watched.context.entry.posture;
  const read = (seconds: number): IAutoMovieMotionHumanPosture =>
    sample(seconds, [], undefined, entry);
  const first: number = motion.end / 4;
  const last: number = (motion.end * 3) / 4;
  assert.equal(motion.decisive, "impact");
  watched.seal();
  assertReplay(read, first, last);

  const rebuilding = (seconds: number): IAutoMovieMotionHumanPosture => {
    const rebuilt = AutoMovieMotionHumanStrike.footStrike(watched.context);
    return AutoMovieMotionHumanEvaluator.prepareRead(body, rebuilt)(
      seconds, [], undefined, entry,
    );
  };
  const serializing = (seconds: number): IAutoMovieMotionHumanPosture => {
    JSON.stringify(watched.context);
    return read(seconds);
  };
  for (const mutant of [rebuilding, serializing])
    assert.throws(
      () => assertReplay(mutant, first, last),
      /fixed occurrence read during playback/u,
    );
});

void test("a prepared chin-up replays its rise with the fixed bar still admitted", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const bar: IAutoMovieMotionHumanProp = {
    subject: "bar",
    fixed: true,
    frame: {
      position: { x: 0, y: 2.1, z: 0.25 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    },
    points: {},
    affordances: [
      {
        id: "bar",
        kind: "bar",
        extent: null,
        frame: {
          translation: { x: 0, y: 0, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
          scale: { x: 1, y: 1, z: 1 },
        },
      },
    ],
  };
  const params: IAutoMovieMotionHumanLexiconParams["sportWorkout"]["chinUp"] = {
    count: 1,
    on: { prop: "bar", affordance: "bar" },
  };
  const resolved: IAutoMovieMotionHumanWorkout.IParams = {
    ...params,
    kind: "chinUp",
  };
  assert.deepEqual(humanSportWorkoutChinUp.resolve?.(params), resolved);
  const watched = watchOccurrence(
    motionActionContext<IAutoMovieMotionHumanWorkout.IParams>(
      body,
      resolved,
      { props: [bar] },
    ),
  );
  const plan: IAutoMovieMotionHumanActionPlan = humanSportWorkoutChinUp.plan(
    watched.context,
  );
  assert.ok(watched.props.includes("bar"));
  const hang = plan.events.find(({ name }) => name === "hang1");
  const top = plan.events.find(({ name }) => name === "top1");
  assert.ok(hang !== undefined && top !== undefined);
  assert.deepEqual(
    plan.contacts
      .filter(({ kind, support }) =>
        kind === "grip" && support.kind === "prop" && support.subject === "bar",
      )
      .map(({ part }) => part),
    ["leftHand", "rightHand"],
  );
  const saved = { ...watched.context };
  watched.seal();
  assertReplay(plan.posture, hang.time, top.time);
  assert.ok(plan.posture(top.time).root.y > plan.posture(hang.time).root.y);

  const comparing = (seconds: number): IAutoMovieMotionHumanPosture => {
    [saved].find((scene) => {
      assert.deepEqual(scene, watched.context);
      return true;
    });
    return plan.posture(seconds);
  };
  assert.throws(
    () => assertReplay(comparing, hang.time, top.time),
    /fixed occurrence read during playback/u,
  );
});

/** Let preparation consume the occurrence and reject later rereads. */
function watchOccurrence<P extends object>(
  original: IAutoMovieMotionHumanActionContext<P>,
): {
  context: IAutoMovieMotionHumanActionContext<P>;
  props: readonly string[];
  seal: () => void;
} {
  const { params, prop, ...context }: typeof original = original;
  const props: string[] = [];
  let reads: number = 0;
  let sealed: boolean = false;
  return {
    context: {
      get params(): P {
        assert.ok(!sealed, "fixed occurrence read during playback");
        ++reads;
        return params;
      },
      ...context,
      prop(subject: string): ReturnType<typeof prop> {
        assert.ok(!sealed, "fixed occurrence read during playback");
        props.push(subject);
        return prop(subject);
      },
    },
    props,
    seal: (): void => {
      assert.ok(reads > 0, "the planned occurrence must exercise the witness");
      sealed = true;
    },
  };
}

/** Compare two distinct samples after reverse and repeated reads. */
function assertReplay(
  read: (seconds: number) => IAutoMovieMotionHumanPosture,
  firstTime: number,
  lastTime: number,
): void {
  const first: IAutoMovieMotionHumanPosture = read(firstTime);
  const last: IAutoMovieMotionHumanPosture = read(lastTime);
  assert.notDeepEqual(first, last);
  assert.deepEqual(read(firstTime), first);
  assert.deepEqual(read(lastTime), last);
}

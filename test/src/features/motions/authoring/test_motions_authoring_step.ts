import { AutoMovieEngineBoneIndex, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanStep,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanDefaults,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanPosture,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanReach,
  AutoMovieMotionHumanRefusal,
  AutoMovieMotionHumanStep,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { captureRefusal } from "../../internal/captureRefusal";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";
import { vclose } from "../../internal/vclose";

/**
 * `AutoMovieMotionHumanStep` moves the support in whole steps: `toward` walks
 * to a frame inside an act, `capture` catches a push, `stance` chooses the base
 * pose that brings goals within reach. (`shuffle`, `climbing` and `climb`
 * have their own cases.)
 *
 * On a trained m-average performer standing at the origin facing +Z:
 *
 * Scenarios:
 *
 * 1. `toward` a frame 1.5 m ahead after a 0.4 s wait, yields the same
 *    root and ankles as `locomote` over the same native walk. The arms hold
 *    during the wait and swing while walking. All heel strikes occur at
 *    their measured seconds after the wait.
 * 2. `toward` refuses a window 1 µs shorter than the steps with `parameter`
 *    (axis `end`), feasible from the opening plus the measured duration.
 * 3. `capture` of a 5 N·s push is absorbed: the part has no primitive and no
 *    event. A 1500 N·s push reports the asymptotic capture limit (`base`, axis
 *    `impulse`). A push 1 µN·s above that limit has the same refusal. A push
 *    1 µN·s below needs a longer window (`parameter`, axis `time`) and lands
 *    its last step at the end of that window. At 0.7 times the limit,
 *    the k-th landing `capture<k>` falls
 *    exactly `k` step periods after the push, the root keeps its height, the
 *    root's horizontal change equals the ankles' midpoint's at the end, and
 *    the feet move along the push; the four defaults read are reported.
 * 4. `stance`: a hand goal within reach chooses `stay` at the entry root; a
 *    goal 1.1 m ahead chooses `step`, its root moved toward the goal by
 *    exactly the step `Reach.measure` says it needs; the candidates' order
 *    decides (`step` first wins even when `stay` would hold); a goal no
 *    candidate covers is refused with `reach` (axis `goals`).
 * 5. The same `toward` twice samples identically.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name each member's decision, its timing, its geometry and its refusals.
 * @evidence contracts/development/testing.md#behavioral-verification Composes each Step part over the entered base through the public act and reads postures, events, defaults and refusals.
 * @evidence contracts/development/testing.md#independent-expectations The authored wait fixes the first instant and the target fixes the route. The measurement and locomotion commands independently expose the same schedule and placed gait. Capture timing follows the documented step period.
 */
export async function test_motions_authoring_step(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
  );
  const entry = context.entry;

  // 1: toward and locomote place the same native walk.
  const arrival: IAutoMovieVector3 = { x: 0, y: 0, z: 1.5 };
  const target: IAutoMovieMotionFrameTarget = world(arrival);
  const route: IAutoMovieMotionHumanStep.IMeasureLocomote = {
    mode: "walk", path: [arrival], face: 0,
  };
  const routed: IAutoMovieMotionHumanStep.ILocomoteMeasure =
    AutoMovieMotionHumanStep.measureLocomote(context, route);
  if (!routed.success) throw new Error(routed.reason);
  const window = (length: number) =>
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "wait", length: 0.4, still: true, event: false },
        { name: "go", length, fixed: true },
        { name: "rest", length: 0.5, still: true },
      ],
    });
  const phases = window(routed.duration);
  const from: number = phases.time("go");
  const towardProps: IAutoMovieMotionHumanStep.IToward<"wait" | "go" | "rest" | "start" | "end"> = {
    phases,
    target,
    start: "go",
    end: "rest",
  };
  const towardPart: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanStep.toward(context, towardProps);
  const stepped: ReadPosture = act(context, phases, [towardPart]);
  const base: ReadPosture = act(context, phases, []);
  const travelled: ReadPosture = act(context, phases, [], AutoMovieMotionHumanStep.locomote(
    context, { ...route, phases, start: "go", end: "rest" },
  ));
  const display = AutoMovieMotionHumanPosture.prepareDisplay(body);
  const demand = body.poseResolution.prepareBones(["leftFoot", "rightFoot"]);
  function feet(posture: IAutoMovieMotionHumanPosture) {
    const bones = demand.map(display(posture));
    return {
      left: bones[AutoMovieEngineBoneIndex.leftFoot]!.worldPosition,
      right: bones[AutoMovieEngineBoneIndex.rightFoot]!.worldPosition,
    };
  }
  const samples: number[] = [];
  for (let t: number = 0; t <= phases.end + 1e-12; t += 1 / 30) samples.push(t);
  TestValidator.predicate(
    "toward holds the entry arms during the wait and swings them while stepping",
    unchangedArms(stepped(from / 2), base(from / 2)) &&
      samples.some((t: number): boolean => t > from && t < from + routed.duration &&
        !unchangedArms(stepped(t), base(t))),
  );
  const strikes = towardPart.events.filter(({ name }) => /HeelStrike\d+$/.test(name));
  TestValidator.predicate(
    "toward places every measured heel strike after its opening",
    strikes.length === routed.footfalls.length &&
      strikes.every(({ name, time }, i): boolean =>
        name.startsWith(routed.footfalls[i]!.side) &&
        nclose(time - from, routed.footfalls[i]!.time, 1e-9)),
  );

  // 2: toward's window.
  const short = window(routed.duration - 1e-6);
  const tooShort: AutoMovieMotionHumanRefusal | null = captureRefusal(
    AutoMovieMotionHumanRefusal,
    () => AutoMovieMotionHumanStep.toward(context, { ...towardProps, phases: short }),
  );
  TestValidator.predicate(
    "toward refuses a window shorter than its steps on end",
    tooShort?.kind === "parameter" &&
      tooShort.axis === "end" &&
      tooShort.feasible?.kind === "range" &&
      nclose(tooShort.feasible.minimum ?? NaN, short.time("go") + routed.duration, 1e-9),
  );

  // 3: capture.
  const pushWindow = (length: number) =>
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "push", length: 0.2, still: true, event: false },
        { name: "recover", length, still: true },
      ],
    });
  const pushPhases = pushWindow(2.8);
  const push = (
    impulse: IAutoMovieVector3,
    phases: typeof pushPhases = pushPhases,
  ): IAutoMovieMotionHumanPreparedPart =>
    AutoMovieMotionHumanStep.capture(context, {
      phases,
      impulse,
      time: "recover",
    });
  const absorbed: IAutoMovieMotionHumanPreparedPart = push({ x: 0, y: 0, z: 5 });
  TestValidator.predicate(
    "a small push is absorbed without a step",
    absorbed.tracks.length === 0 && absorbed.events.length === 0,
  );
  const hopeless: AutoMovieMotionHumanRefusal | null = captureRefusal(
    AutoMovieMotionHumanRefusal,
    () => push({ x: 0, y: 0, z: 1500 }),
  );
  TestValidator.predicate(
    "a push beyond capture is refused on impulse with the asymptotic limit",
    hopeless?.kind === "base" &&
      hopeless.axis === "impulse" &&
      hopeless.feasible?.kind === "range" &&
      (hopeless.feasible.maximum ?? 0) > 5,
  );
  const limit: number =
    hopeless?.feasible?.kind === "range" ? hopeless.feasible.maximum ?? 0 : 0;
  const beyond: AutoMovieMotionHumanRefusal | null = captureRefusal(
    AutoMovieMotionHumanRefusal,
    () => push({ x: 0, y: 0, z: limit + 1e-6 }),
  );
  TestValidator.predicate(
    "a push 1 µN·s above the asymptotic limit is refused on impulse",
    beyond?.kind === "base" && beyond.axis === "impulse",
  );
  const within: IAutoMovieVector3 = { x: 0, y: 0, z: limit - 1e-6 };
  const timeRefusal: AutoMovieMotionHumanRefusal | null = captureRefusal(
    AutoMovieMotionHumanRefusal,
    () => push(within),
  );
  if (
    timeRefusal?.kind !== "parameter" ||
    timeRefusal.axis !== "time" ||
    timeRefusal.feasible?.kind !== "range" ||
    timeRefusal.feasible.maximum === undefined
  )
    throw new Error("a push 1 µN·s below the asymptotic limit needs more time");
  const latestPush: number = timeRefusal.feasible.maximum;
  const recovery = pushWindow(pushPhases.end - latestPush);
  const finalLanding = push(within, recovery).events.at(-1);
  TestValidator.predicate(
    "the same push lands its last capture step at the end of the extended window",
    latestPush < pushPhases.time("recover") &&
      finalLanding !== undefined &&
      /^capture\d+$/.test(finalLanding.name) &&
      nclose(finalLanding.time, recovery.end, 1e-9),
  );
  const shoved: IAutoMovieMotionHumanPreparedPart = push({
    x: 0,
    y: 0,
    z: 0.7 * limit,
  });
  const period: number = AutoMovieMotionHumanDefaults.number(context, {
    key: "step.period",
  }).value;
  const at: number = pushPhases.time("recover");
  const caught: ReadPosture = act(context, pushPhases, [shoved]);
  const end: number = pushPhases.end;
  const landings = shoved.events.filter((e) => /^capture\d+$/.test(e.name));
  TestValidator.predicate(
    "a hard push steps, each landing one period after the last",
    landings.length >= 1 &&
      landings.every(
        (e, k) =>
          e.name === `capture${k + 1}` &&
          nclose(e.time, at + (k + 1) * period, 1e-9),
      ),
  );
  TestValidator.predicate(
    "the root keeps its height while catching the push",
    samples
      .filter((t) => t <= end)
      .every((t) => nclose(caught(t).root.y, entry.posture.root.y, 1e-9)),
  );
  const ankles = (t: number): IAutoMovieVector3 => {
    const placed = feet(caught(t));
    return AutoMovieEngineVector3.prepareLerp(placed.left, placed.right)(0.5);
  };
  const moved: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(ankles(end * (1 - Number.EPSILON)), ankles(0));
  const rootMoved: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    caught(end * (1 - Number.EPSILON)).root,
    caught(0).root,
  );
  TestValidator.predicate(
    "the root follows the ankles' midpoint along the push",
    nclose(rootMoved.x, moved.x, 1e-9) && nclose(rootMoved.z, moved.z, 1e-9) && moved.z > 0,
  );
  TestValidator.equals(
    "capture reports the defaults it read",
    shoved.defaults.map((use) => use.key),
    ["step.length", "step.clearance", "step.period", "balance.margin"],
  );

  // 4: stance.
  const shoulder: IAutoMovieVector3 = { x: -0.18, y: 1.35, z: 0.35 };
  const near: IAutoMovieMotionFrameTarget = world(shoulder);
  const farPoint: IAutoMovieVector3 = { x: -0.18, y: 1.2, z: 1.1 };
  const far: IAutoMovieMotionFrameTarget = world(farPoint);
  const hand = { type: "hand", side: "right" } as const;
  const stay: IAutoMovieMotionHumanStep.IStance = AutoMovieMotionHumanStep.stance(context, {
    goals: [{ effector: hand, target: near }],
    candidates: ["stay", "step"],
  });
  TestValidator.predicate(
    "a goal within reach stays at the entry root",
    stay.candidate === "stay" && vclose(stay.root.position, entry.posture.root, 0),
  );
  const need: number = AutoMovieMotionHumanReach.prepareMeasure(context, {
    limb: "rightArm",
    side: "right",
    target: far,
    effector: hand,
  })(0).step;
  const toward: IAutoMovieVector3 = AutoMovieEngineVector3.normalize({
    x: farPoint.x - entry.posture.root.x,
    y: 0,
    z: farPoint.z - entry.posture.root.z,
  });
  const step: IAutoMovieMotionHumanStep.IStance = AutoMovieMotionHumanStep.stance(context, {
    goals: [{ effector: hand, target: far }],
    candidates: ["stay", "step"],
  });
  TestValidator.predicate(
    "a goal out of reach steps toward it by the step it needs",
    need > 0 &&
      step.candidate === "step" &&
      vclose(
        step.root.position,
        AutoMovieEngineVector3.addScaled(entry.posture.root, toward, need),
        1e-9,
      ),
  );
  TestValidator.predicate(
    "the candidates' order decides",
    AutoMovieMotionHumanStep.stance(context, {
      goals: [{ effector: hand, target: near }],
      candidates: ["step", "stay"],
    }).candidate === "step",
  );
  const uncovered: AutoMovieMotionHumanRefusal | null = captureRefusal(
    AutoMovieMotionHumanRefusal,
    () =>
      AutoMovieMotionHumanStep.stance(context, {
        goals: [{ effector: hand, target: far }],
        candidates: ["stay"],
      }),
  );
  TestValidator.predicate(
    "a goal no candidate covers is refused on goals",
    uncovered?.kind === "reach" && uncovered.axis === "goals",
  );

  // 5: determinism.
  const again: ReadPosture = act(context, phases, [
    AutoMovieMotionHumanStep.toward(context, towardProps),
  ]);
  TestValidator.equals(
    "the same toward samples identically",
    samples.map((t) => JSON.stringify(again(t))),
    samples.map((t) => JSON.stringify(stepped(t))),
  );

  // 1, continued: both commands use the same placed native gait.
  TestValidator.predicate(
    "toward steps as locomote does",
    samples.filter((t) => t <= from + routed.duration).every((t) => {
      const a = stepped(t);
      const b = travelled(t);
      return (
        vclose(a.root, b.root, 1e-9) &&
        vclose(feet(a).left, feet(b).left, 1e-9) &&
        vclose(feet(a).right, feet(b).right, 1e-9)
      );
    }),
  );
}

/** Compare the four swinging joints to the posture beneath the walk. */
function unchangedArms(
  shown: IAutoMovieMotionHumanPosture,
  beneath: IAutoMovieMotionHumanPosture,
): boolean {
  return (["leftUpperArm", "rightUpperArm", "leftLowerArm", "rightLowerArm"] as const)
    .every((bone): boolean => JSON.stringify(shown.joints[bone]) === JSON.stringify(beneath.joints[bone]));
}

/**
 * Compose an act of parts over the entered base.
 *
 * @param context The occurrence's context.
 * @param phases The act's phases.
 * @param parts The parts.
 * @returns The act's plan.
 */
type ReadPosture = (time: number) => IAutoMovieMotionHumanPosture;

function act(
  context: IAutoMovieMotionHumanActionContext,
  phases: Parameters<typeof AutoMovieMotionHumanBase.entered>[1]["phases"],
  parts: IAutoMovieMotionHumanPreparedPart[],
  base = AutoMovieMotionHumanBase.entered(context, { phases }),
): ReadPosture {
  const motion = AutoMovieMotionHumanAuthoring.prepare(context, { phases, base, parts });
  const read = AutoMovieMotionHumanEvaluator.prepareRead(context.body, motion);
  return (time) => read(time, [], undefined, context.entry.posture);
}

/**
 * A world frame at a point, unrotated.
 *
 * @param position The point, metres.
 * @returns The frame target.
 */
function world(position: IAutoMovieVector3): IAutoMovieMotionFrameTarget {
  return {
    type: "world",
    transform: { position, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  };
}

import { AutoMovieEngineBoneIndex, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanBase,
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
 * 1. `toward` a frame 1.5 m ahead, over a window of `Base.route`'s seconds
 *    after a 0.4 s wait, steps exactly as `Base.travel` over the same route
 *    and window: the root and both leg goals agree at every sample up to the
 *    arrival (after it toward holds the arrival stance, travel stands); the arms
 *    stay the base's; the last footfall falls `route.lastFootfall` after
 *    `from`.
 * 2. `toward` refuses a window 1 µs shorter than the steps with `parameter`
 *    (axis `to`), feasible from `from + seconds`, and accepts the exact one.
 * 3. `capture` of a 5 N·s push is absorbed: the part has no primitive and no
 *    event. A 1500 N·s push is beyond capture (`base`, axis `impulse`), its
 *    feasible maximum the largest push caught: 1 µN·s inside it is caught and
 *    1 µN·s beyond it refused. A forward push of 0.7 of that largest steps:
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
 * @evidence contracts/development/testing.md#independent-expectations Expectations come from other public owners (Base.route and travel, Reach.measure, Defaults), the documented step period and the stair's risers, never stored outputs.
 */
export async function test_motions_authoring_step(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
  );
  const entry = context.entry;

  // 1: toward agrees with Base.travel over the same route and window.
  const target: IAutoMovieMotionFrameTarget = world({ x: 0, y: 0, z: 1.5 });
  const route: IAutoMovieMotionHumanBase.IRoute = { target };
  const routed: IAutoMovieMotionHumanBase.IRouted =
    AutoMovieMotionHumanBase.route(context, route);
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
  const travelled = act(context, phases, [], AutoMovieMotionHumanBase.travel(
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
    "toward leaves the arms to the base",
    samples.every(
      (t) =>
        (["leftUpperArm", "rightUpperArm", "leftLowerArm", "rightLowerArm"] as const)
          .every((bone) => JSON.stringify(stepped(t).joints[bone]) === JSON.stringify(base(t).joints[bone])),
    ),
  );
  const footfall: number | undefined = towardPart.events.find(
    (e) => e.name === "lastFootfall",
  )?.time;
  TestValidator.predicate(
    "toward's last footfall falls the route's after from",
    footfall !== undefined &&
      nclose(footfall - from, routed.lastFootfall, 1e-9),
  );

  // 2: toward's window.
  const short = window(routed.duration - 1e-6);
  const tooShort: AutoMovieMotionHumanRefusal | null = captureRefusal(
    AutoMovieMotionHumanRefusal,
    () => AutoMovieMotionHumanStep.toward(context, { ...towardProps, phases: short }),
  );
  TestValidator.predicate(
    "toward refuses a window shorter than its steps on to",
    tooShort?.kind === "parameter" &&
      tooShort.axis === "to" &&
      tooShort.feasible?.kind === "range" &&
      nclose(tooShort.feasible.minimum ?? NaN, short.time("go") + routed.duration, 1e-9),
  );

  // 3: capture.
  const pushPhases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "push", length: 0.2, still: true, event: false },
      { name: "recover", length: 2.8, still: true },
    ],
  });
  const push = (impulse: IAutoMovieVector3): IAutoMovieMotionHumanPreparedPart =>
    AutoMovieMotionHumanStep.capture(context, {
      phases: pushPhases,
      impulse,
      time: "recover",
    });
  const absorbed: IAutoMovieMotionHumanPreparedPart = push({ x: 0, y: 0, z: 5 });
  TestValidator.predicate(
    "a small push is absorbed without a step",
    absorbed.tracks.length === 0 && absorbed.events.length === 0,
  );
  // The largest push the steps catch, as the refusal of a hopeless one states
  // it; 0.7 of it steps.
  const hopeless: AutoMovieMotionHumanRefusal | null = captureRefusal(
    AutoMovieMotionHumanRefusal,
    () => push({ x: 0, y: 0, z: 1500 }),
  );
  TestValidator.predicate(
    "a push beyond capture is refused on impulse with the largest it catches",
    hopeless?.kind === "base" &&
      hopeless.axis === "impulse" &&
      hopeless.feasible?.kind === "range" &&
      (hopeless.feasible.maximum ?? 0) > 5,
  );
  const largest: number =
    hopeless?.feasible?.kind === "range" ? hopeless.feasible.maximum ?? 0 : 0;
  TestValidator.predicate(
    "a push 1 µN·s inside the largest is caught and one 1 µN·s beyond is refused",
    captureRefusal(AutoMovieMotionHumanRefusal, () =>
      push({ x: 0, y: 0, z: largest - 1e-6 }),
    ) === null &&
      captureRefusal(AutoMovieMotionHumanRefusal, () =>
        push({ x: 0, y: 0, z: largest + 1e-6 }),
      )?.axis === "impulse",
  );
  const shoved: IAutoMovieMotionHumanPreparedPart = push({
    x: 0,
    y: 0,
    z: 0.7 * largest,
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

  // 1, continued: toward and Base.travel step alike up to the arrival; after
  // it toward holds the arrival stance and travel stands quietly on it.
  TestValidator.predicate(
    "toward steps as Base.travel does",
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

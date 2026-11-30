import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanStep,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanDefaults,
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
 * pose that brings goals within reach, and `climbing` and `climb` time and
 * climb a flight of stairs. (`shuffle` has its own case.)
 *
 * On a trained m-average performer standing at the origin facing +Z:
 *
 * Scenarios:
 *
 * 1. `toward` a frame 1.5 m ahead, over a window of `Base.route`'s seconds
 *    after a 0.4 s wait, steps exactly as `Base.travel` over the same route
 *    and window: the root and both leg goals agree at every sample; the arms
 *    stay the base's; the last footfall falls `route.lastFootfall` after
 *    `from`.
 * 2. `toward` refuses a window 1 µs shorter than the steps with `parameter`
 *    (axis `to`), feasible from `from + seconds`, and accepts the exact one.
 * 3. `capture` of a 5 N·s push is absorbed: the part has no primitive and no
 *    event. A 70 N·s forward push steps: the k-th landing `capture<k>` falls
 *    exactly `k` step periods after the push, the root keeps its height, the
 *    root's horizontal change equals the ankles' midpoint's at the end, and
 *    the feet move along the push; the four defaults read are reported. A
 *    1500 N·s push is beyond capture (`base`, axis `impulse`).
 * 4. `stance`: a hand goal within reach chooses `stay` at the entry root; a
 *    goal 1.1 m ahead chooses `step`, its root moved toward the goal by
 *    exactly the step `Reach.measure` says it needs; the candidates' order
 *    decides (`step` first wins even when `stay` would hold); a goal no
 *    candidate covers is refused with `reach` (axis `goals`).
 * 5. `climbing`: step over step takes one step per tread and one more, step
 *    by step two per tread, both at one period, and the settle is
 *    `stairs.settle` periods.
 * 6. `climb` up three treads of 0.17 m ends with both ankles three risers
 *    higher, down three treads three risers lower, with one `treadContact`
 *    event per step `climbing` counted; a riser above the body's range is
 *    refused with `parameter` (axis `riser`).
 * 7. The same `toward` twice samples identically.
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
  const phases = window(routed.seconds);
  const from: number = phases.at("go");
  const towardProps: IAutoMovieMotionHumanStep.IToward<"wait" | "go" | "rest" | "start" | "end"> = {
    phases,
    target,
    from: "go",
    to: "rest",
  };
  const towardPart: IAutoMovieMotionHumanAuthoring.IPart =
    AutoMovieMotionHumanStep.toward(context, towardProps);
  const stepped: IAutoMovieMotionHumanActionPlan = act(context, phases, [towardPart]);
  const base: IAutoMovieMotionHumanActionPlan = act(context, phases, []);
  const travelled: IAutoMovieMotionHumanActionPlan = AutoMovieMotionHumanBase.travel(
    context,
    { ...route, phases, from: "go", to: "rest" },
  );
  const samples: number[] = [];
  for (let t: number = 0; t <= phases.duration + 1e-12; t += 1 / 30) samples.push(t);
  TestValidator.predicate(
    "toward steps as Base.travel does",
    samples.every((t) => {
      const a = stepped.posture(t);
      const b = travelled.posture(t);
      return (
        vclose(a.root, b.root, 1e-9) &&
        vclose(a.limbs.leftLeg!.point, b.limbs.leftLeg!.point, 1e-9) &&
        vclose(a.limbs.rightLeg!.point, b.limbs.rightLeg!.point, 1e-9)
      );
    }),
  );
  TestValidator.predicate(
    "toward leaves the arms to the base",
    samples.every(
      (t) =>
        JSON.stringify(stepped.posture(t).limbs.leftArm) ===
          JSON.stringify(base.posture(t).limbs.leftArm) &&
        JSON.stringify(stepped.posture(t).limbs.rightArm) ===
          JSON.stringify(base.posture(t).limbs.rightArm),
    ),
  );
  const footfall: number | undefined = towardPart.events.find(
    (e) => e.name === "lastFootfall",
  )?.share;
  TestValidator.predicate(
    "toward's last footfall falls the route's after from",
    footfall !== undefined &&
      nclose(footfall * phases.duration - from, routed.lastFootfall, 1e-9),
  );

  // 2: toward's window.
  const short = window(routed.seconds - 1e-6);
  const tooShort: AutoMovieMotionHumanRefusal | null = captureRefusal(
    AutoMovieMotionHumanRefusal,
    () => AutoMovieMotionHumanStep.toward(context, { ...towardProps, phases: short }),
  );
  TestValidator.predicate(
    "toward refuses a window shorter than its steps on to",
    tooShort?.kind === "parameter" &&
      tooShort.axis === "to" &&
      tooShort.feasible?.kind === "range" &&
      nclose(tooShort.feasible.minimum ?? NaN, short.at("go") + routed.seconds, 1e-9),
  );

  // 3: capture.
  const pushPhases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "push", length: 0.2, still: true, event: false },
      { name: "recover", length: 2.8, still: true },
    ],
  });
  const push = (impulse: IAutoMovieVector3): IAutoMovieMotionHumanAuthoring.IPart =>
    AutoMovieMotionHumanStep.capture(context, {
      phases: pushPhases,
      impulse,
      at: "recover",
    });
  const absorbed: IAutoMovieMotionHumanAuthoring.IPart = push({ x: 0, y: 0, z: 5 });
  TestValidator.predicate(
    "a small push is absorbed without a step",
    absorbed.primitives.length === 0 && absorbed.events.length === 0,
  );
  const shoved: IAutoMovieMotionHumanAuthoring.IPart = push({ x: 0, y: 0, z: 70 });
  const period: number = AutoMovieMotionHumanDefaults.number(context, {
    key: "step.period",
  }).value;
  const at: number = pushPhases.at("recover");
  const caught: IAutoMovieMotionHumanActionPlan = act(context, pushPhases, [shoved]);
  const end: number = pushPhases.duration;
  const landings = shoved.events.filter((e) => /^capture\d+$/.test(e.name));
  TestValidator.predicate(
    "a hard push steps, each landing one period after the last",
    landings.length >= 1 &&
      landings.every(
        (e, k) =>
          e.name === `capture${k + 1}` &&
          nclose(e.share * end, at + (k + 1) * period, 1e-9),
      ),
  );
  TestValidator.predicate(
    "the root keeps its height while catching the push",
    samples
      .filter((t) => t <= end)
      .every((t) => nclose(caught.posture(t).root.y, entry.posture.root.y, 1e-9)),
  );
  const ankles = (t: number): IAutoMovieVector3 => {
    const p = caught.posture(t);
    return AutoMovieEngineVector3.lerp(p.limbs.leftLeg!.point, p.limbs.rightLeg!.point, 0.5);
  };
  const moved: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(ankles(end), ankles(0));
  const rootMoved: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    caught.posture(end).root,
    caught.posture(0).root,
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
  const hopeless: AutoMovieMotionHumanRefusal | null = captureRefusal(
    AutoMovieMotionHumanRefusal,
    () => push({ x: 0, y: 0, z: 1500 }),
  );
  TestValidator.predicate(
    "a push beyond capture is refused on impulse",
    hopeless?.kind === "base" && hopeless.axis === "impulse",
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
  const need: number = AutoMovieMotionHumanReach.measure(context, {
    limb: "rightArm",
    side: "right",
    target: far,
    seconds: 0,
    effector: hand,
  }).step;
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

  // 5: climbing.
  const over: IAutoMovieMotionHumanStep.IClimbed = AutoMovieMotionHumanStep.climbing(context, {
    count: 3,
  });
  const by: IAutoMovieMotionHumanStep.IClimbed = AutoMovieMotionHumanStep.climbing(context, {
    count: 3,
    pattern: "stepByStep",
  });
  const climbPeriod: number = over.seconds / over.steps;
  const settle: number = AutoMovieMotionHumanDefaults.number(context, {
    key: "stairs.settle",
  }).value;
  TestValidator.predicate(
    "step over step takes a step per tread and one more, step by step two per tread",
    over.steps === 4 && by.steps === 6,
  );
  TestValidator.predicate(
    "both patterns step at one period and settle for stairs.settle periods",
    nclose(by.seconds / by.steps, climbPeriod, 1e-12) &&
      nclose(over.settle, settle * climbPeriod, 1e-12),
  );

  // 6: climb up and down.
  const riser: number = 0.17;
  for (const [direction, sign] of [
    ["up", 1],
    ["down", -1],
  ] as const) {
    const climbPhases = AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "climb", length: over.seconds, fixed: true, event: false },
        { name: "settle", length: over.settle, still: true },
      ],
    });
    const part: IAutoMovieMotionHumanAuthoring.IPart = AutoMovieMotionHumanStep.climb(context, {
      phases: climbPhases,
      count: 3,
      riser,
      tread: 0.28,
      direction,
      to: "settle",
    });
    const climbed: IAutoMovieMotionHumanActionPlan = act(context, climbPhases, [part]);
    const last = climbed.posture(climbPhases.duration);
    TestValidator.predicate(
      `climbing ${direction} three treads moves both ankles by three risers`,
      // The sole lands flat on each tread, so the ankle keeps its height
      // above the sole: 1e-6 m bounds the leg solve's placement.
      nclose(last.limbs.leftLeg!.point.y - entry.feet.left.ankle.y, sign * 3 * riser, 1e-6) &&
        nclose(last.limbs.rightLeg!.point.y - entry.feet.right.ankle.y, sign * 3 * riser, 1e-6),
    );
    TestValidator.equals(
      `climbing ${direction} lands once per step`,
      part.events.filter((e) => /^treadContact\d+$/.test(e.name)).length,
      over.steps,
    );
  }
  const steep: AutoMovieMotionHumanRefusal | null = captureRefusal(
    AutoMovieMotionHumanRefusal,
    () =>
      AutoMovieMotionHumanStep.climb(context, {
        phases,
        count: 3,
        riser: 0.6,
        to: "rest",
      }),
  );
  TestValidator.predicate(
    "a riser beyond the body's range is refused on riser",
    steep?.kind === "parameter" && steep.axis === "riser",
  );

  // 7: determinism.
  const again: IAutoMovieMotionHumanActionPlan = act(context, phases, [
    AutoMovieMotionHumanStep.toward(context, towardProps),
  ]);
  TestValidator.equals(
    "the same toward samples identically",
    samples.map((t) => JSON.stringify(again.posture(t))),
    samples.map((t) => JSON.stringify(stepped.posture(t))),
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
function act(
  context: IAutoMovieMotionHumanActionContext,
  phases: Parameters<typeof AutoMovieMotionHumanBase.entered>[1]["phases"],
  parts: IAutoMovieMotionHumanAuthoring.IPart[],
): IAutoMovieMotionHumanActionPlan {
  return AutoMovieMotionHumanAuthoring.act(context, {
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    parts,
  });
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

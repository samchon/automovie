import { AutoMovieEngineMotionStack } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanModifier,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieMotionInfluence,
  IAutoMovieMotionModifier,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanAuthoring } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanPhases } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanPhases";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { syntheticHumanPlan } from "../../internal/synthetic/syntheticHumanPlan";

/** A modifier window with 0.25 s ramps inside a 2 s action, seconds. */
const WINDOW: IAutoMovieMotionInfluence = {
  from: 0.5,
  to: 1.5,
  rise: 0.25,
  fall: 0.25,
  peak: 1,
};

/** The samples of the action, every 1/48 s from 0 to 2. */
const SECONDS: readonly number[] = Array.from(
  { length: 97 },
  (_: unknown, i: number): number => i / 48,
);

/**
 * The modifier stack's weighting is exact at its ends, monotonic through its
 * ramps and smooth at its edges, its order is fixed whatever order the act
 * lists stages in, and its samples do not depend on the order they are read.
 *
 * On a 2 s still base, a head primitive holds the neck's first angle at 20
 * degrees; the probe modifiers are this test's own objects.
 *
 * Scenarios:
 *
 * 1. The weight never falls through the rise and never rises through the
 *    fall, sampled every 1/480 s across the window.
 * 2. Influence 0 and 1 are exact: a set-30 modifier leaves the neck at exactly
 *    20 outside its window and sets exactly 30 on its plateau.
 * 3. A modifier with no window in the action (it opens after the end) or with
 *    a peak of 0 leaves every sampled posture identical to the act without it.
 * 4. The neck is C¹ across the window's four edges: its finite-difference
 *    rate on either side of each edge stays below 1e-3 of the ramp's own
 *    scale (10 degrees over a 0.25 s ramp).
 * 5. Three modifiers in the warp, aim and layer stages give the same posture
 *    at every sample in each of the six list orders.
 * 6. Two layer modifiers in one stage compose in list order, and the samples
 *    read forward, backward and shuffled are identical.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name monotonicity, exact ends, identity, continuity, stage order and determinism.
 * @evidence contracts/development/testing.md#behavioral-verification Composes acts from probe parts and samples their plans' postures over the action.
 * @evidence contracts/development/testing.md#independent-expectations The exact values are the probes' own numbers at weights 0 and 1; continuity follows from the minimum-jerk ramp's zero rate at both ends; orders are compared against one another.
 */
export async function test_motions_authoring_act_influence(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const context = motionActionContext(body, {});
  const base: IAutoMovieMotionHumanActionPlan = syntheticHumanPlan({
    duration: 2,
  });
  const phases: IAutoMovieMotionHumanPhases<string> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [{ name: "act", length: 2, fixed: true, event: false }],
    });
  const act = (
    ...modifiers: IAutoMovieMotionHumanModifier[]
  ): IAutoMovieMotionHumanActionPlan =>
    AutoMovieMotionHumanAuthoring.act(context, {
      phases,
      base,
      parts: [part([primitive()], []), part([], modifiers)],
    });
  const neck = (plan: IAutoMovieMotionHumanActionPlan, seconds: number): number =>
    plan.posture(seconds).joints.neck?.[0] ?? 0;
  const sample = (
    plan: IAutoMovieMotionHumanActionPlan,
    order: readonly number[] = SECONDS,
  ): Map<number, string> =>
    new Map(
      order.map((seconds: number): [number, string] => [
        seconds,
        JSON.stringify(plan.posture(seconds)),
      ]),
    );

  let monotonic: boolean = true;
  for (let i: number = 1; i <= 480; ++i) {
    const a: number = AutoMovieEngineMotionStack.weight(
      WINDOW,
      WINDOW.from + ((i - 1) / 480) * (WINDOW.to - WINDOW.from),
    );
    const b: number = AutoMovieEngineMotionStack.weight(
      WINDOW,
      WINDOW.from + (i / 480) * (WINDOW.to - WINDOW.from),
    );
    const t: number = WINDOW.from + (i / 480) * (WINDOW.to - WINDOW.from);
    if (t <= WINDOW.from + WINDOW.rise && b < a) monotonic = false;
    if (t > WINDOW.to - WINDOW.fall && b > a) monotonic = false;
  }
  TestValidator.predicate(
    "the weight rises monotonically and falls monotonically",
    monotonic,
  );

  const set: IAutoMovieMotionHumanModifier = probe("set", "aim", { set: 30 });
  const plan: IAutoMovieMotionHumanActionPlan = act(set);
  TestValidator.predicate(
    "influence 0 and 1 are exact",
    neck(plan, 0.25) === 20 &&
      neck(plan, WINDOW.from) === 20 &&
      neck(plan, WINDOW.to) === 20 &&
      neck(plan, 1.75) === 20 &&
      neck(plan, 1) === 30,
  );

  const plain: Map<number, string> = sample(act());
  TestValidator.predicate(
    "a modifier with no window in the action, or a peak of 0, is the identity",
    JSON.stringify([...sample(
      act({ ...set, influence: { ...WINDOW, from: 3, to: 4 } }),
    )]) === JSON.stringify([...plain]) &&
      JSON.stringify([...sample(
        act({ ...set, influence: { ...WINDOW, peak: 0 } }),
      )]) === JSON.stringify([...plain]),
  );

  // A step of 1e-5 of the ramp leaves a rate of 10·(10/r)·(h/r)² beside an
  // edge, far below 1e-3 of the ramp's scale 10/r; a kink would leave 10/r.
  const h: number = 1e-5 * WINDOW.rise;
  const scale: number = 10 / WINDOW.rise;
  const smooth: boolean = [
    WINDOW.from,
    WINDOW.from + WINDOW.rise,
    WINDOW.to - WINDOW.fall,
    WINDOW.to,
  ].every(
    (edge: number): boolean =>
      Math.abs(neck(plan, edge + h) - neck(plan, edge)) / h <= 1e-3 * scale &&
      Math.abs(neck(plan, edge) - neck(plan, edge - h)) / h <= 1e-3 * scale,
  );
  TestValidator.predicate("the neck is C¹ across the window's edges", smooth);

  const staged: IAutoMovieMotionHumanModifier[] = [
    probe("warp", "warp", { add: 1 }),
    probe("aim", "aim", { scale: 2 }),
    probe("layer", "layer", { add: -3 }),
  ];
  const reference: string = JSON.stringify([...sample(act(...staged))]);
  const orders: number[][] = [
    [0, 1, 2],
    [0, 2, 1],
    [1, 0, 2],
    [1, 2, 0],
    [2, 0, 1],
    [2, 1, 0],
  ];
  TestValidator.predicate(
    "the stage order is fixed whatever the list order",
    orders.every(
      (order: number[]): boolean =>
        JSON.stringify([
          ...sample(act(...order.map((i: number) => staged[i]!))),
        ]) === reference,
    ) && neck(act(...staged), 1) === (20 + 1) * 2 - 3,
  );

  const layered: IAutoMovieMotionHumanActionPlan = act(
    probe("first", "layer", { scale: 2 }),
    probe("second", "layer", { add: 5 }),
  );
  const forward: Map<number, string> = sample(layered);
  const backward: Map<number, string> = sample(layered, [...SECONDS].reverse());
  const shuffled: Map<number, string> = sample(
    layered,
    SECONDS.map((_: number, i: number): number => SECONDS[(i * 37) % 97]!),
  );
  TestValidator.predicate(
    "one stage composes in list order, and samples read in any order agree",
    neck(layered, 1) === 20 * 2 + 5 &&
      SECONDS.every(
        (s: number): boolean =>
          forward.get(s) === backward.get(s) && forward.get(s) === shuffled.get(s),
      ),
  );
}

/*
 * A part with only primitives and modifiers.
 */
function part(
  primitives: IAutoMovieMotionHumanPrimitive[],
  modifiers: IAutoMovieMotionHumanModifier[],
): IAutoMovieMotionHumanAuthoring.IPart {
  return {
    primitives,
    modifiers,
    events: [],
    claims: [],
    defaults: [],
    leans: [],
    attachments: [],
  };
}

/*
 * The head primitive: the neck's first angle at 20 degrees over the action.
 */
function primitive(): IAutoMovieMotionHumanPrimitive {
  return {
    channels: ["head"],
    from: 0,
    to: 2,
    write: (
      posture: IAutoMovieMotionHumanPosture,
    ): IAutoMovieMotionHumanPosture => ({
      ...posture,
      joints: { ...posture.joints, neck: [20, 0, 0] },
    }),
  };
}

/*
 * A probe modifier over WINDOW on the head: it sets, adds to or scales the
 * neck's first angle.
 */
function probe(
  name: string,
  stage: IAutoMovieMotionModifier.Stage,
  change: { set?: number; add?: number; scale?: number },
): IAutoMovieMotionHumanModifier {
  return {
    name,
    stage,
    channels: ["head"],
    influence: WINDOW,
    write: (
      props: IAutoMovieMotionHumanModifier.IWrite,
    ): IAutoMovieMotionHumanPosture => {
      const x: number = props.posture.joints.neck?.[0] ?? 0;
      return {
        ...props.posture,
        joints: {
          ...props.posture.joints,
          neck: [
            change.set ?? x * (change.scale ?? 1) + (change.add ?? 0),
            0,
            0,
          ],
        },
      };
    },
  };
}

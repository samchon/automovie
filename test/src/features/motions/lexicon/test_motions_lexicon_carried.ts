import type {
  IAutoMovieMotionCoupling,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanCarried,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanRefusal,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanCarryPerson,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { motionCoupleContext } from "../../internal/motionCoupleContext";
import { motionHumanBody } from "../../internal/motionHumanBody";
import { nclose } from "../../internal/nclose";

/** The refusal a call throws, or null. */
function refusal(run: () => unknown): IAutoMovieMotionHumanRefusal | null {
  try {
    run();
  } catch (error) {
    if (error instanceof AutoMovieMotionHumanRefusal) return error;
    throw error;
  }
  return null;
}

/** The share of the plan's duration at which a named event falls, or NaN. */
function share(plan: IAutoMovieMotionHumanActionPlan, name: string): number {
  return (
    plan.events.find((e: IAutoMovieMotionEvent): boolean => e.name === name)
      ?.share ?? Number.NaN
  );
}

/**
 * The named carries' two laws (`borne` and `bearing`) lay out one clock from
 * one set of parameters and carry the body through the Bearing owner: the lift,
 * the hold and the set-down fall at the same instants for both roles; the borne
 * body rests on its bearer over the hold with load shares that balance it,
 * starts where it stood and ends standing on the floor; two helpers find their
 * roles from `beside`; and each documented fault is refused on its axis.
 *
 * An average man (`a`) carries the smallest woman (`b`) piggyback for 2 s with
 * a 0.6 s lift and a 0.4 s set-down; an average woman (`c`) is a second helper
 * for the supported walk.
 *
 * Scenarios:
 *
 * 1. Both roles' plans last 2 s, the hold opening at 0.6 s (share 0.3) and the
 *    set-down at 1.6 s (share 0.8).
 * 2. The borne plan's contacts hold from share 0.3 to 0.8 and their load shares
 *    sum to 1; it starts at the entry root and ends with the root back at the
 *    floor's height.
 * 3. In a supported walk, the helper whose carry is the other side reads the same
 *    coupling as the first helper, and the supported walk's mutual plans the
 *    helped person for 2 s resting on both helpers. 4.A borne person with no
 *    bearer, a bearing with no person carried, a lift and set-down that leave
 *    nothing to hold, and a second helper on a carry with no other side are
 *    each refused on their axis.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Defines the carry's shared clock, the borne body's rest, start and end, the helpers' roles and the refusal axes.
 * @evidence contracts/development/testing.md#behavioral-verification Plans both laws of a piggyback and of a supported walk on real bodies and submits each faulty parameter.
 * @evidence contracts/development/testing.md#independent-expectations A 0.6 s lift and a 0.4 s set-down in 2 s put the hold at shares 0.3 to 0.8; load shares of a body at rest on point supports sum to 1.
 */
export function test_motions_lexicon_carried(): void {
  const laws = AutoMovieMotionHumanCarryPerson.carryPerson;
  const cast: Readonly<Record<string, motionCoupleContext.IMember>> = {
    a: { body: motionHumanBody("m-average"), at: { x: 0, y: 0, z: 0 } },
    b: { body: motionHumanBody("f-small"), at: { x: 0, y: 0, z: -0.4 } },
    c: { body: motionHumanBody("f-average"), at: { x: -0.8, y: 0, z: 0 } },
  };
  const pair: Readonly<Record<string, string>> = { bearer: "a", borne: "b" };
  const solves: IAutoMovieMotionCoupling[] = [];
  const timing = {
    carry: "piggyback" as const,
    hold: 2,
    lift: 0.6,
    setDown: 0.4,
  };
  const borneContext = <P extends object>(
    params: P,
  ): IAutoMovieMotionHumanActionContext<P> =>
    motionCoupleContext("b", cast, pair, solves, params);
  const bearerContext = <P extends object>(
    params: P,
  ): IAutoMovieMotionHumanActionContext<P> =>
    motionCoupleContext("a", cast, pair, solves, params);

  // 1. One clock for both roles.
  const borneParams: IAutoMovieMotionHumanCarried.IBorne = {
    ...timing,
    partner: "a",
  };
  const borne: IAutoMovieMotionHumanActionPlan = laws.borne.plan(
    borneContext(borneParams),
  );
  const bearing: IAutoMovieMotionHumanActionPlan = laws.bearing.plan(
    bearerContext<IAutoMovieMotionHumanCarried.IBearing>({
      ...timing,
      of: "b",
    }),
  );
  TestValidator.predicate(
    "both roles hold and set down at the same instants",
    nclose(borne.duration, 2, 1e-12) &&
      nclose(bearing.duration, 2, 1e-12) &&
      nclose(share(borne, "held"), 0.3, 1e-12) &&
      nclose(share(borne, "setDown"), 0.8, 1e-12) &&
      nclose(share(bearing, "held"), 0.3, 1e-12) &&
      nclose(share(bearing, "setDown"), 0.8, 1e-12),
  );

  // 2. The borne body rests on its bearer over the hold, from and to its feet.
  const resting: readonly IAutoMovieMotionHumanContactWindow[] =
    borne.contacts.filter(
      (w: IAutoMovieMotionHumanContactWindow): boolean =>
        w.support?.kind === "person",
    );
  const entry = borneContext(borneParams).entry.posture;
  TestValidator.predicate(
    "the borne body rests on its bearer over the hold",
    resting.length > 0 &&
      resting.every(
        (w: IAutoMovieMotionHumanContactWindow): boolean =>
          nclose(w.from, 0.3, 1e-12) && nclose(w.to, 0.8, 1e-12),
      ) &&
      nclose(
        resting.reduce(
          (sum: number, w: IAutoMovieMotionHumanContactWindow): number =>
            sum + (w.load ?? 0),
          0,
        ),
        1,
        1e-9,
      ),
  );
  TestValidator.predicate(
    "the borne body starts where it stood and ends on the floor",
    nclose(borne.posture(0).root.y, entry.root.y, 1e-9) &&
      nclose(borne.posture(2).root.y, entry.root.y, 1e-6),
  );

  // 3. Two helpers find their roles from `beside`.
  const trio: Readonly<Record<string, string>> = {
    bearer: "a",
    borne: "b",
    second: "c",
  };
  const before: number = solves.length;
  laws.bearing.plan(
    motionCoupleContext<IAutoMovieMotionHumanCarried.IBearing>(
      "a",
      cast,
      trio,
      solves,
      { carry: "supported", of: "b", beside: "c", hold: 2 },
    ),
  );
  laws.bearing.plan(
    motionCoupleContext<IAutoMovieMotionHumanCarried.IBearing>(
      "c",
      cast,
      trio,
      solves,
      { carry: "supportedLeft", of: "b", beside: "a", hold: 2 },
    ),
  );
  TestValidator.predicate(
    "the second helper reads the first helper's coupling",
    solves.length === before + 2 &&
      solves[before]!.bearers?.["second"] !== undefined &&
      JSON.stringify(solves[before]) === JSON.stringify(solves[before + 1]),
  );
  // The supported walk's mutual names the helped person's carrier and length
  // in the borne law's own terms, so the helped role plans on both helpers.
  const helped = AutoMovieMotionHumanCarryPerson.Coupled.supportWalk.act(
    "helped",
    { duration: 2 },
    { helper: "a", second: "c", helped: "b" },
  );
  const walked: IAutoMovieMotionHumanActionPlan = laws.borne.plan(
    motionCoupleContext(
      "b",
      cast,
      trio,
      solves,
      helped.params as IAutoMovieMotionHumanCarried.IBorne,
    ),
  );
  TestValidator.predicate(
    "the supported walk's helped person rests on both helpers",
    helped.name === "borne" &&
      nclose(walked.duration, 2, 1e-12) &&
      walked.contacts.some(
        (w: IAutoMovieMotionHumanContactWindow): boolean =>
          w.support?.kind === "person" && w.support.subject === "c",
      ),
  );

  // 4. Refusals.
  for (const [title, kind, axis, run] of [
    [
      "a borne person with no bearer",
      "participant",
      "partner",
      () =>
        laws.borne.plan(
          // An untyped screenplay can omit the required carrier.
          borneContext({ ...timing } as IAutoMovieMotionHumanCarried.IBorne),
        ),
    ],
    [
      "a bearing with no person carried",
      "parameter",
      "of",
      () =>
        laws.bearing.plan(
          // An untyped screenplay can omit the required person carried.
          bearerContext({ ...timing } as IAutoMovieMotionHumanCarried.IBearing),
        ),
    ],
    [
      "a lift and set-down that leave nothing to hold",
      "parameter",
      "lift",
      () =>
        laws.borne.plan(
          borneContext({ ...borneParams, lift: 1.5, setDown: 0.6 }),
        ),
    ],
    [
      "a second helper on a carry with no other side",
      "parameter",
      "with",
      () => laws.borne.plan(borneContext({ ...borneParams, with: "c" })),
    ],
  ] as const) {
    const found: IAutoMovieMotionHumanRefusal | null = refusal(run);
    TestValidator.predicate(
      `${title} is refused on its axis`,
      found !== null && found.kind === kind && found.axis === axis,
    );
  }
}

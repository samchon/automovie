import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanFlight,
  IAutoMovieMotionHumanModifier,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieMotionHumanRefusal,
  IAutoMovieMotionInfluence,
  IAutoMovieMotionPropLaunch,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanAuthoring } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanPhases } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanRefusal } from "../../../../../packages/motions/src/law/AutoMovieMotionHumanRefusal";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { syntheticHumanPlan } from "../../internal/synthetic/syntheticHumanPlan";

/**
 * An act's plan reports what its parts recorded: events after the phases',
 * the decisive instant as its contact, slot claims, consumed defaults and
 * attachments in list order; and an act or law the composition cannot honour
 * is refused on the axis at fault.
 *
 * On a 2 s still base, with fixed phases `reach` (1.2 s, no event) and
 * `taken` (0.8 s):
 *
 * Scenarios:
 *
 * 1. Two parts' events, claims, defaults and attachments reach the plan in
 *    list order: the events `taken` then `closed`, the claims on the cup's
 *    `handle` then the chair's `seat`, the defaults `grip.closure` then
 *    `contact.point`, the hold in `holds`, the wear in `wears`, the tool in
 *    `wields`, each without its tag; the decisive `taken` is the contact, and
 *    the declared physical window from 1.2 to 1.6 s is the plan's; the cues
 *    are ordered by second, then entity, then name; the ball's launch is
 *    resolved on the composed posture at 1.5 s, and the sitter's leap is the
 *    plan's flight.
 * 2. A law declared from an authored one keeps its name and cut table, and
 *    its plan is the composed act's.
 * 3. Refusals: two modifiers named alike on `parts[1].modifiers[0].name`;
 *    ramps longer than a window on `parts[0].modifiers[0].influence`; a peak
 *    of 1.5 on the same axis; two parts claiming the handle at once on
 *    `parts[1].claims[0]` (`affordance`); two tools on `attachments`
 *    (`affordance`); two parts each planning a flight on `flight`
 *    (`affordance`); a decisive instant the act lacks on `decisive`, offering
 *    the act's events; two primitives on the head at once (`channel`).
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name each reported field, the law wrapper and each refusal axis.
 * @evidence contracts/development/testing.md#behavioral-verification Composes acts of in-memory parts and reads the plans' records and the refusals' fields.
 * @evidence contracts/development/testing.md#independent-expectations The expected records are the parts' own inputs in list order with their tags removed; the refusal axes are the parts' positions.
 */
export async function test_motions_authoring_act_report(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const context = motionActionContext(body, {});
  const base: IAutoMovieMotionHumanActionPlan = syntheticHumanPlan({
    duration: 2,
  });
  const phases: IAutoMovieMotionHumanPhases<string> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "reach", length: 1.2, fixed: true, event: false },
        { name: "taken", length: 0.8, fixed: true },
      ],
    });
  const giver: IAutoMovieMotionHumanAuthoring.IPart = {
    ...empty(),
    events: [{ name: "closed", share: 0.7 }],
    claims: [claim("cup", "handle", 0.5, 2)],
    defaults: [{ key: "grip.closure", value: 0.2, unit: "s", source: { type: "provisional", missing: "closure time across grasp widths" }, overridden: false }],
    attachments: [
      { type: "hold", side: "right", prop: "cup", from: 1.2 },
      { type: "tool", prop: "cup", side: "right", tip: "rim" },
    ],
  };
  const sitter: IAutoMovieMotionHumanAuthoring.IPart = {
    ...empty(),
    claims: [claim("chair", "seat", 0, 2)],
    defaults: [{ key: "contact.point", value: 0.01, unit: "m", source: { type: "cited", citation: "a study, table 1" }, overridden: true }],
    attachments: [
      { type: "wear", prop: "hat", bone: "head", from: 0 },
      {
        type: "launch",
        prop: "ball",
        seconds: 1.5,
        resolve: (
          posture: IAutoMovieMotionHumanPrimitive.Reader,
        ): IAutoMovieMotionPropLaunch => ({
          prop: "ball",
          seconds: 1.5,
          point: posture(1.5).root,
          velocity: { x: 0, y: 2, z: 1 },
        }),
      },
    ],
    cues: [
      { entity: "horse", name: "legAid", seconds: 1.2 },
      { entity: "dog", name: "halt", seconds: 1.2 },
      { entity: "horse", name: "halt", seconds: 0.4 },
    ],
    flight: LEAP,
  };
  const act: IAutoMovieMotionHumanAuthoring.IAct = {
    phases,
    base,
    parts: [giver, sitter],
    decisive: "taken",
    physical: { from: 1.2, to: 1.6 },
  };
  const plan: IAutoMovieMotionHumanActionPlan =
    AutoMovieMotionHumanAuthoring.act(context, act);
  TestValidator.equals(
    "the parts' records reach the plan in list order, untagged",
    {
      events: plan.events,
      contact: plan.contact,
      physicalWindow: plan.physicalWindow,
      claims: plan.claims,
      defaults: plan.defaults,
      holds: plan.holds,
      wears: plan.wears,
      wields: plan.wields,
      cues: plan.cues,
      launches: plan.launches,
      flight: plan.flight,
    },
    {
      events: [
        { name: "taken", share: 0.6 },
        { name: "closed", share: 0.7 },
      ],
      contact: "taken",
      physicalWindow: { from: 1.2, to: 1.6 },
      claims: [claim("cup", "handle", 0.5, 2), claim("chair", "seat", 0, 2)],
      defaults: [
        { key: "grip.closure", value: 0.2, unit: "s", source: { type: "provisional", missing: "closure time across grasp widths" }, overridden: false },
        { key: "contact.point", value: 0.01, unit: "m", source: { type: "cited", citation: "a study, table 1" }, overridden: true },
      ],
      holds: [{ side: "right", prop: "cup", from: 1.2 }],
      wears: [{ prop: "hat", bone: "head", from: 0 }],
      wields: { prop: "cup", side: "right", tip: "rim" },
      cues: [
        { entity: "horse", name: "halt", seconds: 0.4 },
        { entity: "dog", name: "halt", seconds: 1.2 },
        { entity: "horse", name: "legAid", seconds: 1.2 },
      ],
      launches: [
        {
          prop: "ball",
          seconds: 1.5,
          point: base.posture(1.5).root,
          velocity: { x: 0, y: 2, z: 1 },
        },
      ],
      flight: LEAP,
    },
  );

  const law: IAutoMovieMotionHumanActionLaw<object> =
    AutoMovieMotionHumanAuthoring.law({
      name: "wave",
      interrupts: {},
      plan: (): IAutoMovieMotionHumanAuthoring.IAct => act,
    });
  TestValidator.predicate(
    "a declared law keeps its identity and plans the composed act",
    law.name === "wave" &&
      JSON.stringify(law.interrupts) === "{}" &&
      JSON.stringify(law.plan(context).claims) === JSON.stringify(plan.claims),
  );

  const refused = (
    title: string,
    parts: IAutoMovieMotionHumanAuthoring.IPart[],
    kind: IAutoMovieMotionHumanRefusal.Kind,
    axis: string,
    decisive?: string,
  ): void => {
    let found: IAutoMovieMotionHumanRefusal | null = null;
    try {
      AutoMovieMotionHumanAuthoring.act(context, {
        phases,
        base,
        parts,
        ...(decisive === undefined ? {} : { decisive }),
      });
    } catch (error: unknown) {
      if (!(error instanceof AutoMovieMotionHumanRefusal)) throw error;
      found = error;
    }
    TestValidator.predicate(
      title,
      found !== null &&
        found.kind === kind &&
        found.axis === axis &&
        !found.fix.includes(". "),
    );
  };
  const named = (
    name: string,
    influence: IAutoMovieMotionInfluence = {
      from: 0,
      to: 2,
      rise: 0.2,
      fall: 0.2,
      peak: 1,
    },
  ): IAutoMovieMotionHumanAuthoring.IPart => ({
    ...empty(),
    modifiers: [
      {
        name,
        stage: "layer",
        channels: ["head"],
        influence,
        write: (
          props: IAutoMovieMotionHumanModifier.IWrite,
        ): IAutoMovieMotionHumanPosture => props.posture,
      },
    ],
  });
  refused(
    "a repeated modifier name",
    [named("nod"), named("nod")],
    "parameter",
    "parts[1].modifiers[0].name",
  );
  refused(
    "ramps longer than the window",
    [named("nod", { from: 0, to: 1, rise: 0.6, fall: 0.6, peak: 1 })],
    "parameter",
    "parts[0].modifiers[0].influence",
  );
  refused(
    "a peak above 1",
    [named("nod", { from: 0, to: 1, rise: 0.1, fall: 0.1, peak: 1.5 })],
    "parameter",
    "parts[0].modifiers[0].influence",
  );
  refused(
    "two parts on one slot at once",
    [
      { ...empty(), claims: [claim("cup", "handle", 0, 1)] },
      { ...empty(), claims: [claim("cup", "handle", 0.5, 1.5)] },
    ],
    "affordance",
    "parts[1].claims[0]",
  );
  refused(
    "two tools",
    [
      {
        ...empty(),
        attachments: [
          { type: "tool", prop: "knife", side: "right", tip: "tip" },
          { type: "tool", prop: "fork", side: "left", tip: "tip" },
        ],
      },
    ],
    "affordance",
    "attachments",
  );
  refused(
    "two flights",
    [
      { ...empty(), flight: LEAP },
      { ...empty(), flight: LEAP },
    ],
    "affordance",
    "flight",
  );
  refused(
    "a decisive instant the act lacks",
    [empty()],
    "parameter",
    "decisive",
    "release",
  );
  const head: IAutoMovieMotionHumanPrimitive = {
    channels: ["head"],
    from: 0,
    to: 2,
    write: (posture: IAutoMovieMotionHumanPosture): IAutoMovieMotionHumanPosture =>
      posture,
  };
  refused(
    "two primitives on one channel at once",
    [
      { ...empty(), primitives: [head] },
      { ...empty(), primitives: [head] },
    ],
    "channel",
    "channel",
  );
}

/*
 * A short upright leap between 0.5 and 1 s.
 */
const LEAP: IAutoMovieMotionHumanFlight = {
  from: 0.5,
  to: 1,
  momentum: { kind: "turns", somersault: 0, twist: 0 },
};

/*
 * A part that contributes nothing.
 */
function empty(): IAutoMovieMotionHumanAuthoring.IPart {
  return {
    primitives: [],
    modifiers: [],
    events: [],
    claims: [],
    defaults: [],
    leans: [],
    attachments: [],
  };
}

/*
 * The performer's right hand on an entity's site over a window.
 */
function claim(
  entity: string,
  site: string,
  from: number,
  to: number,
): IAutoMovieMotionHumanAuthoring.IPart["claims"][number] {
  return {
    entity,
    site,
    role: "grip",
    holder: { entity: "a", effector: "rightHand" },
    from,
    to,
  };
}

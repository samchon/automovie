import type {
  AutoMovieHumanoidBone,
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanContactWindow,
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
import { nclose } from "../../internal/nclose";
import { syntheticHumanPlan } from "../../internal/synthetic/syntheticHumanPlan";

/**
 * Degrees two plateau angles may differ by: the blend interpolates each joint
 * through quaternions, whose round trip from Euler angles rounds near 1e-12
 * degrees, so the closed-form sums hold to well within 1e-9.
 */
const EXACT: number = 1e-9;

/** The window every modifier spans unless a scenario says otherwise, seconds. */
const FULL: IAutoMovieMotionInfluence = {
  from: 0.25,
  to: 1.75,
  rise: 0.25,
  fall: 0.25,
  peak: 1,
};

/**
 * An act composes its primitives over the base and then its modifiers by
 * stage and list order, each moving the posture so far toward its output by
 * its influence on its own channels.
 *
 * On a 2 s still base, a head primitive sets the neck's first angle to 20
 * degrees over the whole action; the probe modifiers below are this test's
 * own objects.
 *
 * Scenarios:
 *
 * 1. A `layer` modifier adding 10 listed before an `aim` modifier setting 30
 *    gives 40 on the plateau: the stages run in their order, not the list's.
 * 2. With the aim's peak at 0.5, the plateau reads 20 + 0.5·(30 − 20) + 10 =
 *    35; outside both windows (0.1 s) the primitive's 20 stands, unchanged by
 *    any modifier.
 * 3. Within one stage the list order holds: set-5 then add-1 gives 6, add-1
 *    then set-5 gives 5.
 * 4. Modifiers on disjoint channels (the neck, the left forearm) commute, and
 *    a modifier's write outside its channels (the root) is ignored.
 * 5. Each modifier is prepared exactly once per act, in run order, and its
 *    `before` reads the posture so far: the layer's reads the aim's 35 on the
 *    plateau.
 * 6. The plan's channels are the primitives' and the modifiers'.
 * 7. Composing and sampling an act leaves the base as it was: its posture at
 *    0.5, 1 and 1.5 s reads the same before and after, and its channels and
 *    events are the same lists.
 * 8. A base planting the left foot and seating the pelvis over the whole 2 s
 *    gives way where a primitive claims the left leg from 0.5 to 1 s: the
 *    plan reports the plant over shares 0 to 0.25 and 0.5 to 1, the seat
 *    whole; a head primitive leaves both whole; a left-hand grip on a cup
 *    stays whole under a left-arm primitive, since the grip moves with the
 *    hand.
 * 9. Four layer modifiers that each read the posture before them at the
 *    second they write and add 1 give 24 on the plateau, and one read of the
 *    plan writes each of them exactly once: the posture before a modifier is
 *    the kept prefix, not the modifiers before it run again.
 * 10. An act yielding only the left arm reports that as the plan's yields;
 *     one that declares none leaves the law's to stand (no plan yields).
 * 11. A travelling base's footfall `leftHeelStrike1` at share 0.5 reaches the
 *     plan's events after the phases' (an `act` event the base repeats is
 *     listed once), and may be the act's decisive instant.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name stage order, weighting, list order, commutation, channel masking, preparation and the channel claims.
 * @evidence contracts/development/testing.md#behavioral-verification Composes acts from probe primitives and modifiers and reads their plans' postures, preparation calls and channels.
 * @evidence contracts/development/testing.md#independent-expectations Each expected angle is the probes' arithmetic combined by the influence weights by hand: 1 on a plateau, the peak where it is lower, 0 outside the window.
 */
export async function test_motions_authoring_act_stack(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const context = motionActionContext(body, {});
  const base: IAutoMovieMotionHumanActionPlan = syntheticHumanPlan({
    duration: 2,
  });
  const phases: IAutoMovieMotionHumanPhases<string> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [{ name: "act", length: 2, fixed: true, event: false }],
    });
  const neck = (
    plan: IAutoMovieMotionHumanActionPlan,
    seconds: number,
  ): number => plan.posture(seconds).joints.neck?.[0] ?? 0;
  const act = (
    ...modifiers: IAutoMovieMotionHumanModifier[]
  ): IAutoMovieMotionHumanActionPlan =>
    AutoMovieMotionHumanAuthoring.act(context, {
      phases,
      base,
      parts: [part([primitive()], []), part([], modifiers)],
    });

  const aimed: IAutoMovieMotionHumanModifier = probe("aim", "aim", "head", {
    set: 30,
  });
  const layered: IAutoMovieMotionHumanModifier = probe(
    "layer",
    "layer",
    "head",
    { add: 10 },
  );
  TestValidator.predicate(
    "the stages run in their order, not the list's",
    nclose(neck(act(layered, aimed), 1), 40, EXACT),
  );

  const halved: IAutoMovieMotionHumanModifier = {
    ...aimed,
    influence: { ...FULL, peak: 0.5 },
  };
  const weighed: IAutoMovieMotionHumanActionPlan = act(layered, halved);
  TestValidator.predicate(
    "each modifier moves the posture so far by its weight",
    nclose(neck(weighed, 1), 35, EXACT) && neck(weighed, 0.1) === 20,
  );

  const set: IAutoMovieMotionHumanModifier = probe("set", "layer", "head", {
    set: 5,
  });
  const add: IAutoMovieMotionHumanModifier = probe("add", "layer", "head", {
    add: 1,
  });
  TestValidator.predicate(
    "within a stage the list order holds",
    nclose(neck(act(set, add), 1), 6, EXACT) &&
      nclose(neck(act(add, set), 1), 5, EXACT),
  );

  const arm: IAutoMovieMotionHumanModifier = probe(
    "arm",
    "reach",
    "leftArm",
    { set: 45, bone: "leftLowerArm" },
  );
  const one: IAutoMovieMotionHumanPosture = act(aimed, arm).posture(1);
  const two: IAutoMovieMotionHumanPosture = act(arm, aimed).posture(1);
  TestValidator.predicate(
    "disjoint channels commute and a write outside the channels is ignored",
    JSON.stringify(one) === JSON.stringify(two) &&
      nclose(one.joints.leftLowerArm![0], 45, EXACT) &&
      one.root.y === base.posture(1).root.y,
  );

  const calls: string[] = [];
  let read: number | undefined;
  const counted = (
    modifier: IAutoMovieMotionHumanModifier,
    spy?: (before: IAutoMovieMotionHumanPrimitive.Reader) => void,
  ): IAutoMovieMotionHumanModifier => ({
    ...modifier,
    prepare: (props: IAutoMovieMotionHumanModifier.IPrepare): void => {
      calls.push(modifier.name);
      spy?.(props.before);
    },
  });
  const prepared: IAutoMovieMotionHumanActionPlan = act(
    counted(layered, (before: IAutoMovieMotionHumanPrimitive.Reader): void => {
      read = before(1).joints.neck?.[0];
    }),
    counted(halved),
  );
  prepared.posture(1);
  prepared.posture(0.5);
  TestValidator.predicate(
    "each modifier is prepared once in run order on the posture so far",
    JSON.stringify(calls) === JSON.stringify(["aim", "layer"]) &&
      read !== undefined &&
      nclose(read, 25, EXACT),
  );

  TestValidator.equals(
    "the plan's channels are the primitives' and the modifiers'",
    act(arm).channels,
    ["head", "leftArm"] satisfies AutoMovieMotionHumanChannel[],
  );

  const SAMPLES: readonly number[] = [0.5, 1, 1.5];
  const snapshot = (): string =>
    JSON.stringify({
      postures: SAMPLES.map((s: number): IAutoMovieMotionHumanPosture =>
        base.posture(s),
      ),
      channels: base.channels,
      events: base.events,
    });
  const before: string = snapshot();
  const composed: IAutoMovieMotionHumanActionPlan = act(layered, halved, arm);
  SAMPLES.forEach((s: number): IAutoMovieMotionHumanPosture => composed.posture(s));
  TestValidator.equals("composing leaves the base as it was", snapshot(), before);

  const PLANT: IAutoMovieMotionHumanContactWindow = {
    part: "leftFoot",
    kind: "plant",
    from: 0,
    to: 1,
    support: { kind: "ground" },
  };
  const SEAT: IAutoMovieMotionHumanContactWindow = {
    part: "seat",
    kind: "seat",
    from: 0,
    to: 1,
    support: { kind: "ground" },
  };
  const planted: IAutoMovieMotionHumanActionPlan = syntheticHumanPlan({
    duration: 2,
    contacts: [PLANT, SEAT],
  });
  const lifted = (
    primitive: IAutoMovieMotionHumanPrimitive,
  ): readonly IAutoMovieMotionHumanContactWindow[] =>
    AutoMovieMotionHumanAuthoring.act(context, {
      phases,
      base: planted,
      parts: [part([primitive], [])],
    }).contacts;
  TestValidator.equals(
    "a base's foot plant gives way where a primitive moves that leg",
    lifted({ ...leg(), from: 0.5, to: 1 }),
    [
      { ...PLANT, from: 0, to: 0.25 },
      { ...PLANT, from: 0.5, to: 1 },
      SEAT,
    ],
  );
  TestValidator.equals(
    "a head primitive leaves the base's windows whole",
    lifted(primitive()),
    [PLANT, SEAT],
  );
  const GRIP: IAutoMovieMotionHumanContactWindow = {
    part: "leftHand",
    kind: "grip",
    from: 0,
    to: 1,
    support: { kind: "prop", subject: "cup" },
  };
  TestValidator.equals(
    "a grip stays whole under a primitive moving its arm",
    AutoMovieMotionHumanAuthoring.act(context, {
      phases,
      base: syntheticHumanPlan({ duration: 2, contacts: [GRIP] }),
      parts: [part([{ ...leg(), channels: ["leftArm"], from: 0.5, to: 1 }], [])],
    }).contacts,
    [GRIP],
  );

  const writes: number[] = [0, 0, 0, 0];
  const reading: IAutoMovieMotionHumanModifier[] = writes.map(
    (_: number, k: number): IAutoMovieMotionHumanModifier => ({
      name: `read${k}`,
      stage: "layer",
      channels: ["head"],
      influence: FULL,
      write: (
        props: IAutoMovieMotionHumanModifier.IWrite,
      ): IAutoMovieMotionHumanPosture => {
        ++writes[k]!;
        const before: number = props.before(props.seconds).joints.neck?.[0] ?? 0;
        return {
          ...props.posture,
          joints: { ...props.posture.joints, neck: [before + 1, 0, 0] },
        };
      },
    }),
  );
  const chained: IAutoMovieMotionHumanActionPlan = act(...reading);
  writes.fill(0);
  const plateau: number = neck(chained, 1);
  TestValidator.predicate(
    "one read writes each modifier once on the kept prefixes",
    nclose(plateau, 24, EXACT) &&
      writes.every((count: number): boolean => count === 1),
  );

  TestValidator.equals(
    "an act's own yields reach the plan; none leaves the law's",
    [
      AutoMovieMotionHumanAuthoring.act(context, {
        phases,
        base,
        parts: [],
        yields: ["leftArm"],
      }).yields,
      AutoMovieMotionHumanAuthoring.act(context, { phases, base, parts: [] })
        .yields,
    ],
    [["leftArm"], undefined],
  );

  const named: IAutoMovieMotionHumanPhases<string> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [{ name: "act", length: 2, fixed: true }],
    });
  const travelling: IAutoMovieMotionHumanActionPlan = {
    ...base,
    events: [
      { name: "act", share: 0 },
      { name: "leftHeelStrike1", share: 0.5 },
    ],
  };
  const stepped: IAutoMovieMotionHumanActionPlan =
    AutoMovieMotionHumanAuthoring.act(context, {
      phases: named,
      base: travelling,
      parts: [],
      decisive: "leftHeelStrike1",
    });
  TestValidator.equals(
    "the base's events follow the phases', each name once, and may be decisive",
    [
      stepped.events.map((event) => event.name),
      stepped.contact,
    ],
    [["act", "leftHeelStrike1"], "leftHeelStrike1"],
  );
}

/*
 * A left-leg primitive over the whole action that holds the leg as it is.
 */
function leg(): IAutoMovieMotionHumanPrimitive {
  return {
    channels: ["leftLeg"],
    from: 0,
    to: 2,
    write: (posture: IAutoMovieMotionHumanPosture): IAutoMovieMotionHumanPosture =>
      posture,
  };
}

/*
 * A part with only primitives and modifiers.
 */
function part(
  primitives: IAutoMovieMotionHumanPrimitive[],
  modifiers: IAutoMovieMotionHumanModifier[],
): IAutoMovieMotionHumanAuthoring.IPart {
  return AutoMovieMotionHumanAuthoring.part({ primitives, modifiers });
}

/*
 * The head primitive: the neck's first angle at 20 degrees over the action.
 */
function primitive(): IAutoMovieMotionHumanPrimitive {
  return {
    channels: ["head"],
    from: 0,
    to: 2,
    write: (posture: IAutoMovieMotionHumanPosture): IAutoMovieMotionHumanPosture => ({
      ...posture,
      joints: { ...posture.joints, neck: [20, 0, 0] },
    }),
  };
}

/*
 * A probe modifier over FULL: it sets a bone's first angle, or adds to it, and
 * always lifts the root by a metre, which its channels must mask.
 */
function probe(
  name: string,
  stage: IAutoMovieMotionModifier.Stage,
  channel: AutoMovieMotionHumanChannel,
  change: { set?: number; add?: number; bone?: AutoMovieHumanoidBone },
): IAutoMovieMotionHumanModifier {
  const bone: AutoMovieHumanoidBone = change.bone ?? "neck";
  return {
    name,
    stage,
    channels: [channel],
    influence: FULL,
    write: (
      props: IAutoMovieMotionHumanModifier.IWrite,
    ): IAutoMovieMotionHumanPosture => ({
      ...props.posture,
      root: { ...props.posture.root, y: props.posture.root.y + 1 },
      joints: {
        ...props.posture.joints,
        [bone]: [
          change.set ?? (props.posture.joints[bone]?.[0] ?? 0) + change.add!,
          0,
          0,
        ],
      },
    }),
  };
}

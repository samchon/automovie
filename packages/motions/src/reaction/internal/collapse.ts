import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanCollapse,
  IAutoMovieMotionHumanJoints,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPose,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanVariation,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanPose } from "../../authoring/AutoMovieMotionHumanPose";
import { AutoMovieMotionHumanTrunk } from "../../authoring/AutoMovieMotionHumanTrunk";
import { AutoMovieMotionHumanVariation } from "../../authoring/AutoMovieMotionHumanVariation";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/*
 * A staged collapse in a chosen direction and tone, for a faint or a fatal hit
 * (`IAutoMovieMotionHumanCollapse`).
 *
 * An optional sag softens the knees and inclines the trunk first
 * (`AutoMovieMotionHumanTrunk.crouch`), the feet still bearing. The legs then give way: the knees, or
 * for `backward` the seat, meet the floor `LANDED` after the sag, about the
 * pelvis's free fall slowed by the buckling legs, a protective body's hands
 * reach it `HANDS` later and the body is down `SETTLE` after that; these are
 * physical times the manner never stretches, and they, the sag, the fold's
 * and the brace's sizes scatter from one fall to the next (`SIZE`). The
 * way down is a floor transition (`AutoMovieMotionHumanBase.lieDown`): onto
 * the seat and the back for `backward` (the knockdown's buckle), onto the
 * knees and face down for `forward`, onto the knees and the side the body
 * falls to for `sideways`. The feet keep their place until the first landing,
 * every pose rests its lowest collider on the floor and the plan ends lying.
 * `inPlace` folds onto the knees with the trunk over them and stays there
 * (`AutoMovieMotionHumanPose.keys` on the floor, `FOLD`). A protective body
 * brings its arms toward the floor ahead of the trunk while it goes down
 * (`AutoMovieMotionHumanPose.add`, `BRACE`): both arms falling forward, the
 * arm on the falling side falling sideways; a limp body lets the transition's
 * arms trail. A sideways fall goes to the side away from the blow (the
 * `target`), or to the left without one, unless `side` names it.
 *
 * Events: `sag` when the legs give way, `knees` (also `stroke`) at the first
 * landing, `down` when the body is down. Nothing cancels it: a collapsed
 * performer stays down.
 */
export const collapse: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanCollapse.IParams> =
  AutoMovieMotionHumanAuthoring.law({
    name: "collapse",
    physical: true,
    interrupts: {},
    // A collapse interrupts whatever the body was doing, at any instant.
    accepts: {
      any: [
        AutoMovieMotionHumanCut.row({
          target: "any",
          window: "anytime",
          blend: "reflex",
        }),
      ],
    },
    plan: act,
  });

/*
 * A time of the fall, the same at every skill, scattered from one fall to the
 * next.
 */
function timed(
  key: string,
  duration: number,
  missing: string,
): IAutoMovieMotionHumanVariation.IRange {
  return {
    key: `collapse.${key}`,
    novice: duration,
    elite: duration,
    unit: "s",
    axis: "timing",
    scatter: [0.12, 0.1],
    source: { type: "provisional", missing },
  };
}

/*
 * Seconds from the legs' giving way to the first landing.
 */
const LANDED: IAutoMovieMotionHumanVariation.IRange = timed(
  "landed",
  0.45,
  "a measured collapse knee- or seat-contact time",
);

/*
 * Seconds from the first landing to a protective body's hands on the floor,
 * before its trunk: 0.6 of the time to lying.
 */
const HANDS: IAutoMovieMotionHumanVariation.IRange = timed(
  "hands",
  0.39,
  "a measured time from a collapse's knee contact to its hands' contact",
);

/*
 * Seconds from the hands' contact to the body's being down.
 */
const SETTLE: IAutoMovieMotionHumanVariation.IRange = timed(
  "settle",
  0.26,
  "a measured time from a collapse's hands' contact to lying",
);

/*
 * How far this fall's sag, fold and brace go as a share of their stage
 * readings, scattered from one fall to the next.
 */
const SIZE: IAutoMovieMotionHumanVariation.IRange = {
  key: "collapse.size",
  novice: 1,
  elite: 1,
  unit: "",
  scatter: [0.15, 0.08],
  source: {
    type: "provisional",
    missing: "the trial-to-trial scatter of a staged collapse's angles",
  },
};

/*
 * The sag at full weight: the knees' flexion and the trunk's forward
 * inclination, degrees (provisional stage readings).
 */
const SAG: { knee: number; pitch: number } = { knee: 15, pitch: 4 };

/*
 * The in-place fold at the knees' landing and at rest, degrees: the hips'
 * and knees' flexion and the trunk's forward pitch over them (provisional
 * stage readings).
 */
const FOLD: Readonly<Record<"knees" | "down", { hip: number; knee: number; pitch: number }>> =
  {
    knees: { hip: 95, knee: 130, pitch: 30 },
    down: { hip: 95, knee: 135, pitch: 25 },
  };

/*
 * A protective arm at its fullest, degrees: a forward fall's shoulder
 * flexion toward the floor ahead, a sideways fall's abduction toward the
 * floor at the side, and the elbow's slight bend (provisional).
 */
const BRACE: { ahead: number; aside: number; elbow: number } = {
  ahead: 90,
  aside: 50,
  elbow: 15,
};

/*
 * A collapse's act: the sag, the fall onto the floor along the direction's
 * route, the protective arms, then the body held down.
 * Parameter context: The authored direction, tone, side, target, sag and
 * hold.
 * Returns: The act.
 * When the sag or the hold is negative.
 */
function act(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCollapse.IParams>,
): IAutoMovieMotionHumanAuthoring.IAct {
  const p: IAutoMovieMotionHumanCollapse.IParams = context.params;
  const direction: IAutoMovieMotionHumanCollapse.Direction =
    p.direction ?? "forward";
  const sag: number = AutoMovieMotionHumanRefusal.Bound.least("sag", p.sag ?? 0, 0, "s");
  const hold: number = AutoMovieMotionHumanRefusal.Bound.least("hold", p.hold ?? 1, 0, "s");
  const phases: IAutoMovieMotionHumanPhases<CollapseInstant> =
    AutoMovieMotionHumanPhases.sequence(context, {
      names: { knees: "stroke" },
      phases: [
        { name: "sagging", length: sag, event: false },
        {
          name: "sag",
          length: { type: "range", range: LANDED },
          fixed: true,
        },
        {
          name: "knees",
          length: { type: "range", range: HANDS },
          fixed: true,
        },
        {
          name: "hands",
          length: { type: "range", range: SETTLE },
          fixed: true,
          event: false,
        },
        { name: "down", length: hold, still: true },
      ],
    });
  const side: AutoMovieHumanSide = p.side ?? away(context);
  const size: IAutoMovieMotionHumanVariation.IQuantified =
    AutoMovieMotionHumanVariation.quantity(context, { range: SIZE });
  return {
    phases,
    base:
      direction === "inPlace"
        ? AutoMovieMotionHumanBase.entered(context, { phases })
        : AutoMovieMotionHumanBase.lieDown(context, {
            phases,
            start: "sag",
            route: route(direction, side),
          }),
    decisive: "knees",
    physical: { start: 0, end: phases.time("down") },
    parts: [
      AutoMovieMotionHumanAuthoring.part({ variations: [size.use] }),
      ...(sag > 0
        ? [
            AutoMovieMotionHumanTrunk.crouch(context, {
              phases,
              start: "start",
              end: "knees",
              rise: phases.time("sag"),
              fall: phases.time("knees") - phases.time("sag"),
              depth: {
                type: "knee",
                degrees: SAG.knee * size.value,
                heels: "flat",
              },
              pitch: SAG.pitch * size.value,
            }),
          ]
        : []),
      ...(direction === "inPlace" ? [folded(context, phases)] : []),
      ...((p.tone ?? "limp") === "protective" && direction !== "inPlace"
        ? [braced(context, phases, direction, side, size.value)]
        : []),
    ],
  };
}

/*
 * The side a sideways fall goes to: away from the blow, to the left with no
 * blow or one from straight ahead.
 */
function away(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCollapse.IParams>,
): AutoMovieHumanSide {
  if (context.params.target === undefined) return "left";
  const across: number = AutoMovieMotionHumanFrame.relative(context, {
    target: AutoMovieMotionHumanFrame.of(context, {
      target: context.params.target,
    }),
    in: { type: "root" },
    seconds: 0,
  }).position.x;
  return across > 0 ? "right" : "left";
}

/*
 * The floor postures a staged fall goes through: onto the seat and the back
 * backward, onto the knees and face down forward, onto the knees and the
 * falling side sideways.
 */
function route(
  direction: Exclude<IAutoMovieMotionHumanCollapse.Direction, "inPlace">,
  side: AutoMovieHumanSide,
): IAutoMovieMotionHumanBase.IFloorStage<CollapseInstant>[] {
  if (direction === "backward")
    return [
      { posture: "sit", time: "knees" },
      { posture: "supine", time: "down" },
    ];
  return [
    { posture: "kneel", time: "knees" },
    {
      posture:
        direction === "forward"
          ? "prone"
          : side === "left"
            ? "lateralLeft"
            : "lateralRight",
      time: "down",
    },
  ];
}

/*
 * An in-place collapse's fold: the entry, the knees' landing and the rest
 * over them, keyed on the floor with the pelvis over where it stood.
 */
function folded(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCollapse.IParams>,
  phases: IAutoMovieMotionHumanPhases<CollapseInstant>,
): IAutoMovieMotionHumanAuthoring.IPart {
  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
  function key(
    at: "knees" | "hands" | "down",
  ): IAutoMovieMotionHumanPose.IKey<CollapseInstant> {
    const fold: { hip: number; knee: number; pitch: number } =
      FOLD[at === "down" ? "down" : "knees"];
    const legs: IAutoMovieMotionHumanJoints.Angles = {
      leftUpperLeg: [fold.hip, 5, 0],
      rightUpperLeg: [fold.hip, 5, 0],
      leftLowerLeg: [fold.knee, 0, 0],
      rightLowerLeg: [fold.knee, 0, 0],
    };
    return {
      time: at,
      posture: {
        ...entry,
        pitch: fold.pitch,
        roll: 0,
        joints: { ...entry.joints, ...legs },
        limbs: {},
      },
    };
  }
  return AutoMovieMotionHumanPose.keys(context, {
    phases,
    keys: [
      { time: "sag", posture: { ...entry, limbs: {} } },
      // The knees land and stop before the trunk settles over them.
      key("knees"),
      key("hands"),
      key("down"),
    ],
    support: { type: "surface", under: entry.root },
    pivot: "hips",
  });
}

/*
 * A protective body's arms: raised toward the floor from the legs' giving
 * way, fullest as the hands reach it, back on the transition's arms as the
 * body is down.
 */
function braced(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCollapse.IParams>,
  phases: IAutoMovieMotionHumanPhases<CollapseInstant>,
  direction: Exclude<IAutoMovieMotionHumanCollapse.Direction, "inPlace">,
  side: AutoMovieHumanSide,
  size: number,
): IAutoMovieMotionHumanAuthoring.IPart {
  const angles: IAutoMovieMotionHumanJoints.Angles = {};
  for (const arm of ["left", "right"] as const) {
    if (direction === "sideways" && arm !== side) continue;
    angles[`${arm}UpperArm` as const] =
      direction === "sideways"
        ? [0, BRACE.aside * size, 0]
        : [BRACE.ahead * size, 0, 0];
    angles[`${arm}LowerArm` as const] = [BRACE.elbow * size, 0, 0];
  }
  return AutoMovieMotionHumanPose.add(context, {
    phases,
    start: "sag",
    end: "down",
    rise: phases.time("hands") - phases.time("sag"),
    fall: phases.time("down") - phases.time("hands"),
    angles,
  });
}

/*
 * The collapse's instants.
 */
type CollapseInstant =
  | "start"
  | "sagging"
  | "sag"
  | "knees"
  | "stroke"
  | "hands"
  | "down"
  | "end";

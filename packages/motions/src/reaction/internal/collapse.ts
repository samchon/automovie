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
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanPose } from "../../authoring/AutoMovieMotionHumanPose";
import { AutoMovieMotionHumanTrunk } from "../../authoring/AutoMovieMotionHumanTrunk";
import { HumanBound } from "../../law/internal/HumanBound";

/*
 * A staged collapse in a chosen direction and tone, for a faint or a fatal hit
 * (`IAutoMovieMotionHumanCollapse`).
 *
 * An optional sag softens the knees and slumps the trunk first
 * (`AutoMovieMotionHumanTrunk.crouch`). The legs then give way: the knees, or
 * for `backward` the seat, meet the floor `LANDED` after the sag, about the
 * pelvis's free fall slowed by the buckling legs, and the body is down
 * `DOWN` after it; both are physical times the manner never stretches. The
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
 * Seconds from the legs' giving way to the first landing (provisional;
 * missing: a measured collapse knee- or seat-contact time).
 */
const LANDED: number = 0.45;

/*
 * Seconds from the legs' giving way to the body's being down (provisional;
 * missing: a measured time from the first landing to lying).
 */
const DOWN: number = 1.1;

/*
 * The sag at full weight: the knees' flexion and the trunk's forward
 * inclination, degrees (provisional).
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
    down: { hip: 110, knee: 140, pitch: 25 },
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
 * The share of the time from the first landing to the body's being down at
 * which a protective body's hands reach the floor, before its trunk
 * (provisional).
 */
const HANDS: number = 0.6;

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
  const sag: number = HumanBound.least("sag", p.sag ?? 0, 0, "s");
  const hold: number = HumanBound.least("hold", p.hold ?? 1, 0, "s");
  const phases: IAutoMovieMotionHumanPhases<CollapseInstant> =
    AutoMovieMotionHumanPhases.sequence(context, {
      names: { knees: "stroke" },
      phases: [
        { name: "sagging", length: sag, event: false },
        { name: "sag", length: LANDED, fixed: true },
        {
          name: "knees",
          length: HANDS * (DOWN - LANDED),
          fixed: true,
        },
        {
          name: "hands",
          length: (1 - HANDS) * (DOWN - LANDED),
          fixed: true,
          event: false,
        },
        { name: "down", length: hold, still: true },
      ],
    });
  const side: AutoMovieHumanSide = p.side ?? away(context);
  return {
    phases,
    base:
      direction === "inPlace"
        ? AutoMovieMotionHumanBase.entered(context, { phases })
        : AutoMovieMotionHumanBase.lieDown(context, {
            phases,
            from: "sag",
            route: route(direction, side),
          }),
    decisive: "knees",
    physical: { from: 0, to: phases.at("down") },
    parts: [
      ...(sag > 0
        ? [
            AutoMovieMotionHumanTrunk.crouch(context, {
              phases,
              from: "start",
              to: "knees",
              rise: phases.at("sag"),
              fall: phases.at("knees") - phases.at("sag"),
              depth: { type: "knee", degrees: SAG.knee, heels: "flat" },
              pitch: SAG.pitch,
            }),
          ]
        : []),
      ...(direction === "inPlace" ? [folded(context, phases)] : []),
      ...((p.tone ?? "limp") === "protective" && direction !== "inPlace"
        ? [braced(context, phases, direction, side)]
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
      { posture: "sit", at: "knees" },
      { posture: "supine", at: "down" },
    ];
  return [
    { posture: "kneel", at: "knees" },
    {
      posture:
        direction === "forward"
          ? "prone"
          : side === "left"
            ? "lateralLeft"
            : "lateralRight",
      at: "down",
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
    at: "knees" | "down",
  ): IAutoMovieMotionHumanPose.IKey<CollapseInstant> {
    const fold: { hip: number; knee: number; pitch: number } = FOLD[at];
    const legs: IAutoMovieMotionHumanJoints.Angles = {
      leftUpperLeg: [fold.hip, 5, 0],
      rightUpperLeg: [fold.hip, 5, 0],
      leftLowerLeg: [fold.knee, 0, 0],
      rightLowerLeg: [fold.knee, 0, 0],
    };
    return {
      at,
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
      { at: "sag", posture: { ...entry, limbs: {} } },
      key("knees"),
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
): IAutoMovieMotionHumanAuthoring.IPart {
  const angles: IAutoMovieMotionHumanJoints.Angles = {};
  for (const arm of ["left", "right"] as const) {
    if (direction === "sideways" && arm !== side) continue;
    angles[`${arm}UpperArm` as const] =
      direction === "sideways" ? [0, BRACE.aside, 0] : [BRACE.ahead, 0, 0];
    angles[`${arm}LowerArm` as const] = [BRACE.elbow, 0, 0];
  }
  return AutoMovieMotionHumanPose.add(context, {
    phases,
    from: "sag",
    to: "down",
    rise: phases.at("hands") - phases.at("sag"),
    fall: phases.at("down") - phases.at("hands"),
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

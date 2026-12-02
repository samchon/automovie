import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanGive,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanVariation,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanLook } from "../../authoring/AutoMovieMotionHumanLook";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanTrunk } from "../../authoring/AutoMovieMotionHumanTrunk";
import { AutoMovieMotionHumanVariation } from "../../authoring/AutoMovieMotionHumanVariation";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/*
 * Giving way to a contact: the head turned aside by a slap, or the trunk
 * carried by a hand that pushes or pulls, then a return to what the body held.
 * It is the receiver's part of a stage slap, a grab or a light push that does
 * not cost the feet their place; a push that does is `stagger`. A leg giving
 * way to a low kick is not a give: use `stagger` or a short `step`.
 *
 * The contact is a frame target (the striking hand, the grabbing arm) read at
 * the start (`AutoMovieMotionHumanFrame.of`); sync the action's start to the
 * contact of the action it answers. The head turns to the side away from it
 * (toward it for a pull) by looking at a point `TURN` off the facing at eye
 * height (`AutoMovieMotionHumanLook.at`, the eyes and the head) and rolls
 * `TILT` the same way (`AutoMovieMotionHumanLook.tilt`); or the body above the
 * hips tilts about the hip joints by `LEAN` and the hips travel `SHIFT` of the
 * stature away from it (`AutoMovieMotionHumanTrunk.lean`). Each size is times
 * the intensity. The movement peaks after `RISE`, holds `HOLD` and recovers
 * over `RETURN`, each size and time read at the performer's skill with their
 * style and this give's scatter (`AutoMovieMotionHumanVariation`). It rides
 * whatever base the body is on
 * (`Base.entered`); the feet and the arms stay as they were.
 *
 * Every size and time is provisional: the research located no study of a
 * slapped head's rotation, and the stage-combat convention (the receiver turns
 * the head with the hand's passage) gives the direction only.
 *
 * Events: `strokeStart` at the start, `stroke` at the peak, `relax` as the
 * return opens.
 */
export const give: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanGive.IParams> =
  AutoMovieMotionHumanAuthoring.law({
    name: "give",
    // Anything may follow from the peak on, a stagger or a knockdown at any
    // time.
    interrupts: AutoMovieMotionHumanCut.table({
      rows: [
        { target: "any", window: "fromStroke", blend: "smooth" },
        { target: "stagger", window: "anytime", blend: "reflex" },
        { target: "knockdown", window: "anytime", blend: "reflex" },
      ],
    }),
    // A reaction interrupts whatever the body was doing, at any instant.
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
 * A size or a time of the give, the same at every skill, scattered from one
 * give to the next. Every one is provisional: the research located no study
 * of a slapped head's rotation.
 */
function provisional(
  key: string,
  value: number,
  unit: IAutoMovieMotionHumanVariation.IRange["unit"],
  missing: string,
): IAutoMovieMotionHumanVariation.IRange {
  return {
    key: `give.${key}`,
    novice: value,
    elite: value,
    unit,
    ...(unit === "s" ? { axis: "timing" as const } : {}),
    scatter: [0.2, 0.12],
    source: { type: "provisional", missing },
  };
}

/*
 * The head's turn off the facing at full intensity, degrees, inside the
 * neck's rotation of about 80 degrees each way.
 */
const TURN: IAutoMovieMotionHumanVariation.IRange = provisional(
  "turn",
  45,
  "degrees",
  "a measured head rotation under a stage slap",
);

/*
 * The head's roll with the turn at full intensity, degrees.
 */
const TILT: IAutoMovieMotionHumanVariation.IRange = provisional(
  "tilt",
  8,
  "degrees",
  "a measured head roll under a stage slap",
);

/*
 * Seconds to the peak.
 */
const RISE: IAutoMovieMotionHumanVariation.IRange = provisional(
  "rise",
  0.12,
  "s",
  "a measured time to the peak of a contact give",
);

/*
 * Seconds held at the peak.
 */
const HOLD: IAutoMovieMotionHumanVariation.IRange = provisional(
  "hold",
  0.15,
  "s",
  "a measured hold at the peak of a contact give",
);

/*
 * Seconds of the return.
 */
const RETURN: IAutoMovieMotionHumanVariation.IRange = provisional(
  "return",
  0.45,
  "s",
  "a measured recovery time after a contact give",
);

/*
 * The trunk's tilt at full intensity, degrees: a quarter of the 45 degree
 * forward pitch at which a reacher steps instead.
 */
const LEAN: IAutoMovieMotionHumanVariation.IRange = provisional(
  "lean",
  11.25,
  "degrees",
  "a measured trunk excursion under a push the feet hold",
);

/*
 * The hips' travel at full intensity, a share of the stature.
 */
const SHIFT: IAutoMovieMotionHumanVariation.IRange = provisional(
  "shift",
  0.03,
  "",
  "a measured pelvis displacement under a push the feet hold",
);

/*
 * Metres to the point the turned head looks at: far enough that the eyes'
 * convergence plays no part.
 */
const FAR: number = 2;

/*
 * A give's act: the rise, the hold and the return, the head turned and
 * rolled or the trunk tilted and shifted away from the contact.
 * Parameter context: The authored contact, part, way and intensity.
 * Returns: The act.
 * When the intensity lies outside (0, 1].
 */
function act(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanGive.IParams>,
): IAutoMovieMotionHumanAuthoring.IAct {
  const p: IAutoMovieMotionHumanGive.IParams = context.params;
  const intensity: number = AutoMovieMotionHumanRefusal.Bound.within(
    "intensity",
    p.intensity ?? 1,
    0,
    1,
    "",
    "minimum",
  );
  const phases: IAutoMovieMotionHumanPhases<GiveInstant> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "strokeStart", length: { type: "range", range: RISE } },
        {
          name: "stroke",
          length: { type: "range", range: HOLD },
          still: true,
        },
        { name: "relax", length: { type: "range", range: RETURN } },
      ],
    });
  const window = {
    from: "start",
    to: "end",
    rise: phases.time("stroke"),
    fall: phases.time("end") - phases.time("relax"),
  } as const;
  const contact: IAutoMovieMotionFrameTarget | undefined =
    p.target === undefined
      ? undefined
      : AutoMovieMotionHumanFrame.of(context, { target: p.target });
  const pull: boolean = p.way === "toward";
  const parts: IAutoMovieMotionHumanAuthoring.IPart[] =
    (p.part ?? "head") === "head"
      ? head(context, phases, window, contact, pull, intensity)
      : trunk(context, phases, window, contact, pull, intensity);
  return {
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    decisive: "strokeStart",
    parts,
  };
}

/*
 * The head's give: a look at a point `TURN` off the facing at eye height on
 * the side away from the contact (toward it for a pull), and a roll the same
 * way. A contact straight ahead, or none, turns the head to the left.
 */
function head(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanGive.IParams>,
  phases: IAutoMovieMotionHumanPhases<GiveInstant>,
  window: { from: "start"; to: "end"; rise: number; fall: number },
  contact: IAutoMovieMotionFrameTarget | undefined,
  pull: boolean,
  intensity: number,
): IAutoMovieMotionHumanAuthoring.IPart[] {
  const across: number =
    contact === undefined
      ? 0
      : AutoMovieMotionHumanFrame.relative(context, {
          target: contact,
          in: { type: "root" },
          seconds: 0,
        }).position.x;
  const side: number = (across > 0) !== pull ? -1 : 1;
  const eyes: number =
    AutoMovieMotionHumanFrame.relative(context, {
      target: { type: "site", site: "face" },
      in: { type: "root" },
      seconds: 0,
    }).position.y;
  const turned: IAutoMovieMotionHumanVariation.IQuantified =
    AutoMovieMotionHumanVariation.quantity(context, { range: TURN });
  const tilted: IAutoMovieMotionHumanVariation.IQuantified =
    AutoMovieMotionHumanVariation.quantity(context, { range: TILT });
  return [
    AutoMovieMotionHumanAuthoring.part({
      variations: [turned.use, tilted.use],
    }),
    AutoMovieMotionHumanLook.at(context, {
      phases,
      ...window,
      recruit: "head",
      track: "frozen",
      // `FAR` ahead at eye height, in the root's frame turned about the
      // vertical by the give's turn.
      target: {
        type: "offset",
        of: {
          type: "offset",
          of: { type: "root" },
          transform: {
            position: { x: 0, y: 0, z: 0 },
            rotation: AutoMovieEngineQuaternion.fromAxisAngle(
              { x: 0, y: 1, z: 0 },
              side * turned.value * intensity,
            ),
          },
        },
        transform: {
          position: { x: 0, y: eyes, z: FAR },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
        },
      },
    }),
    AutoMovieMotionHumanLook.tilt(context, {
      phases,
      ...window,
      roll: side * tilted.value * intensity,
    }),
  ];
}

/*
 * The trunk's give: the body above the hips tilted about the hip joints and
 * the hips carried away from the contact (toward it for a pull), or back
 * from a contact ahead when none is named.
 */
function trunk(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanGive.IParams>,
  phases: IAutoMovieMotionHumanPhases<GiveInstant>,
  window: { from: "start"; to: "end"; rise: number; fall: number },
  contact: IAutoMovieMotionFrameTarget | undefined,
  pull: boolean,
  intensity: number,
): IAutoMovieMotionHumanAuthoring.IPart[] {
  const lean: IAutoMovieMotionHumanVariation.IQuantified =
    AutoMovieMotionHumanVariation.quantity(context, { range: LEAN });
  const shift: IAutoMovieMotionHumanVariation.IQuantified =
    AutoMovieMotionHumanVariation.quantity(context, { range: SHIFT });
  return [
    AutoMovieMotionHumanAuthoring.part({
      variations: [lean.use, shift.use],
    }),
    AutoMovieMotionHumanTrunk.lean(context, {
      phases,
      ...window,
      toward:
        contact === undefined
          ? { type: "heading", azimuth: pull ? 0 : 180 }
          : { type: "target", target: contact, away: !pull },
      angle: lean.value * intensity,
      share: "hips",
      shift: shift.value * context.body.measure.stature * intensity,
    }),
  ];
}

/*
 * The give's instants.
 */
type GiveInstant = "start" | "strokeStart" | "stroke" | "relax" | "end";

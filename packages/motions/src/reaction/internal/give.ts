import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanGive,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanLook } from "../../authoring/AutoMovieMotionHumanLook";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanTrunk } from "../../authoring/AutoMovieMotionHumanTrunk";
import { HumanBound } from "../../law/internal/HumanBound";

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
 * the intensity. The movement peaks after `RISE`, holds the first part of
 * `RETURN` and recovers over its second. It rides whatever base the body is on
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
 * The head's turn off the facing at full intensity, degrees (provisional),
 * inside the neck's rotation of about 80 degrees each way.
 */
const TURN: number = 45;

/*
 * The head's roll with the turn at full intensity, degrees (provisional).
 */
const TILT: number = 8;

/*
 * Seconds to the peak (provisional).
 */
const RISE: number = 0.12;

/*
 * Seconds held at the peak and seconds of the return (provisional).
 */
const RETURN: readonly [number, number] = [0.15, 0.45];

/*
 * The trunk's tilt at full intensity, degrees: a quarter of the 45 degree
 * forward pitch at which a reacher steps instead (provisional).
 */
const LEAN: number = 11.25;

/*
 * The hips' travel at full intensity, a share of the stature (provisional).
 */
const SHIFT: number = 0.03;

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
  const intensity: number = HumanBound.within(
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
        { name: "strokeStart", length: RISE },
        { name: "stroke", length: RETURN[0], still: true },
        { name: "relax", length: RETURN[1] },
      ],
    });
  const window = {
    from: "start",
    to: "end",
    rise: phases.at("stroke"),
    fall: phases.at("end") - phases.at("relax"),
  } as const;
  const contact: IAutoMovieMotionFrameTarget | undefined =
    p.target === undefined
      ? undefined
      : AutoMovieMotionHumanFrame.of(context, { target: p.target });
  const pull: boolean = p.way === "toward";
  const parts: IAutoMovieMotionHumanAuthoring.IPart[] =
    (p.part ?? "head") === "head"
      ? head(context, phases, window, contact, pull, intensity)
      : [
          AutoMovieMotionHumanTrunk.lean(context, {
            phases,
            ...window,
            toward:
              contact === undefined
                ? { type: "heading", azimuth: pull ? 0 : 180 }
                : { type: "target", target: contact, away: !pull },
            angle: LEAN * intensity,
            share: "hips",
            shift: SHIFT * context.body.measure.stature * intensity,
          }),
        ];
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
  const turn: number = (TURN * intensity * Math.PI) / 180;
  return [
    AutoMovieMotionHumanLook.at(context, {
      phases,
      ...window,
      recruit: "head",
      track: "frozen",
      target: {
        type: "offset",
        of: { type: "root" },
        transform: {
          position: {
            x: side * FAR * Math.sin(turn),
            y: eyes,
            z: FAR * Math.cos(turn),
          },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
        },
      },
    }),
    AutoMovieMotionHumanLook.tilt(context, {
      phases,
      ...window,
      roll: side * TILT * intensity,
    }),
  ];
}

/*
 * The give's instants.
 */
type GiveInstant = "start" | "strokeStart" | "stroke" | "relax" | "end";

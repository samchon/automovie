import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanDrape,
  IAutoMovieMotionHumanLimits,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBalance } from "../../authoring/AutoMovieMotionHumanBalance";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanBearing } from "../../authoring/AutoMovieMotionHumanBearing";
import { AutoMovieMotionHumanLimits } from "../../authoring/AutoMovieMotionHumanLimits";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { HumanBound } from "../../law/internal/HumanBound";

/*
 * A limp body laid across a saddle and carried (`IAutoMovieMotionHumanDrape`):
 * face down over the seat, folded at the hips as far as they go, the trunk,
 * arms and head hanging down the head's side and the legs down the other.
 *
 * A limp body has no muscle tone, so gravity alone shapes it. It is folded
 * over the saddle's ridge to the hip's full flexion, and it settles where its
 * centre of mass lies over the ridge, to the owner's tolerance
 * (`AutoMovieMotionHumanBalance.poise`):
 * the heavier trunk hangs nearer the vertical than the legs. Every free
 * segment hangs plumb: the arms straight down beyond the head, flexed at the
 * shoulder by 180 degrees less the trunk's tilt; the head straight down,
 * flexed at the neck by the trunk's tilt; the elbows and knees straight,
 * since gravity pulls a hanging forearm and a tilted shin into line. A joint
 * past its range stops at it (`AutoMovieMotionHumanLimits.of`). The pelvis
 * rests on the seat a half chest depth above it.
 *
 * The body is laid over `lay` seconds from its entry (`Base.settle` on the
 * seat, read live, so it meets a moving horse) and then carried for
 * `duration` seconds, the pelvis bearing on the seat from `laid`
 * (`Bearing.bear`, claiming the seat); the act ends lying. Refused: no carry
 * (`duration`) or no laying movement (`lay`), as the parameters' bounds.
 */
export const HumanDrape: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanDrape> =
  AutoMovieMotionHumanAuthoring.law({
    name: "drape",
    interrupts: {},
    plan: act,
  });

/*
 * Fold the body over the seat, poise it, lay it there and bear it.
 * Parameter context: The drape's carrier, seat, head side and times.
 * Returns: The act.
 * When `duration` or `lay` is not above 0.
 */
function act(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanDrape>,
): IAutoMovieMotionHumanAuthoring.IAct {
  const params: IAutoMovieMotionHumanDrape = context.params;
  const duration: number = HumanBound.above(
    "duration",
    params.duration,
    0,
    "s",
  );
  const lay: number = HumanBound.above("lay", params.lay ?? LAY, 0, "s");
  const phases: IAutoMovieMotionHumanPhases<DrapeInstant> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        // An authored lay keeps its length; the contract's own varies with
        // the performer's manner.
        { name: "lay", length: lay, fixed: params.lay !== undefined },
        { name: "laid", length: duration, still: true },
      ],
    });
  const seat: IAutoMovieMotionFrameTarget = {
    type: "site",
    entity: params.on,
    site: params.frame,
  };
  const lying: IAutoMovieMotionHumanPosture = poised(context);
  return {
    phases,
    base: AutoMovieMotionHumanBase.settle(context, {
      phases,
      posture: lying,
      frame: seat,
      from: "start",
      to: "laid",
    }),
    parts: [
      {
        ...AutoMovieMotionHumanBearing.bear(context, {
          effector: { type: "pelvis" },
          target: seat,
          phases,
          from: "laid",
        }),
        ends: { kind: "lying" },
      },
    ],
  };
}

/*
 * The draped posture in the seat's frame (+X the carrier's left, +Y up, +Z
 * its front): the family of folds over the ridge, from the trunk plumb to the
 * legs plumb, poised with its centre of mass over the pelvis.
 */
function poised(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanDrape>,
): IAutoMovieMotionHumanPosture {
  const joints: IAutoMovieMotionHumanLimits["joints"] =
    AutoMovieMotionHumanLimits.of(context).joints;
  const most = (bone: keyof typeof joints, wanted: number): number =>
    Math.min(wanted, joints[bone]?.flexion.maximum ?? wanted);
  // The fold: the hips at their full flexion, so the trunk and the thighs
  // part by 180 degrees less it.
  const hip: number = Math.min(
    most("leftUpperLeg", 180),
    most("rightUpperLeg", 180),
  );
  const spread: number = 180 - hip;
  // +1 with the head on the carrier's left (+X), -1 on its right.
  const side: number = (context.params.head ?? "left") === "left" ? 1 : -1;
  const root: IAutoMovieVector3 = {
    x: 0,
    y: context.body.measure.chestDepth / 2,
    z: 0,
  };
  // The trunk tilted `tilt` degrees from plumb toward the head's side: yawed
  // a quarter turn to that side and pitched face down past the horizontal.
  const fold = (share: number): IAutoMovieMotionHumanPosture => {
    const tilt: number = share * spread;
    const shoulder: number = 180 - tilt;
    return {
      root,
      yaw: side * 90,
      pitch: 180 - tilt,
      roll: 0,
      joints: {
        leftUpperLeg: [hip, 0, 0],
        rightUpperLeg: [hip, 0, 0],
        leftLowerLeg: [0, 0, 0],
        rightLowerLeg: [0, 0, 0],
        leftUpperArm: [most("leftUpperArm", shoulder), 0, 0],
        rightUpperArm: [most("rightUpperArm", shoulder), 0, 0],
        leftLowerArm: [0, 0, 0],
        rightLowerArm: [0, 0, 0],
        neck: [most("neck", tilt), 0, 0],
      },
      limbs: {},
    };
  };
  return AutoMovieMotionHumanBalance.poise(context, {
    posture: fold,
    over: root,
    axis: { x: side, y: 0, z: 0 },
  }).posture;
}

/*
 * The laying movement's seconds when `lay` is absent, as the drape's contract
 * states.
 */
const LAY: number = 0.6;

/*
 * The drape's phase instants: the laying from the start, laid at `laid`.
 */
type DrapeInstant = "start" | "lay" | "laid" | "end";

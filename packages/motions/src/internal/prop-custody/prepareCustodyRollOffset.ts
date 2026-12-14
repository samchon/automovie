import {
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreQuaternion,
  AutoMovieCoreRigidTransform,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanHeld,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareOffset as humanHandPrepareOffset } from "../hand-placement/human-hand/prepareOffset";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import { prepareHumanBeneathObservation } from "../reference-frames/prepareHumanBeneathObservation";
import { prepareHumanPostureLinkFrame } from "../reference-frames/prepareHumanPostureLinkFrame";
import { prepareHumanPostureSiteFrame } from "../reference-frames/prepareHumanPostureSiteFrame";

/** Bind a no-slip roll between the displayed index and little-finger pads. */
export function prepareCustodyRollOffset(
  context: IAutoMovieMotionHumanActionContext,
  held: IAutoMovieMotionHumanHeld.IHeld,
  site: IAutoMovieAffordance,
  start: number,
): IAutoMovieResult<(progress: number) => IAutoMovieRigidTransform, IAutoMovieMotionError, null> {
  const film: number = context.offset + start;
  const radius: number | undefined = site.radius;
  if (radius === undefined || radius <= 0)
    return refuseHumanMotion({
      kind: "parameter",
      axis: "move.site",
      value: site.id,
      reason: "the rolled site needs a positive radius",
      fix: "declare the round site's radius in metres",
    }, film);
  const { side, frame }: IAutoMovieMotionHumanHeld.IHeld = held;
  const suffix: "Left" | "Right" = side === "left" ? "Left" : "Right";
  const observed: ReturnType<ReturnType<typeof prepareHumanBeneathObservation>> =
    prepareHumanBeneathObservation(context)(start);
  if (!observed.success) return observed;
  const posture: IAutoMovieMotionHumanPosture = observed.value;
  const wrist: IAutoMovieRigidTransform =
    prepareHumanPostureLinkFrame(context.body, `${side}Hand`)(posture);
  const local: ReturnType<typeof AutoMovieCoreRigidTransform.prepareLocalPoint> =
    AutoMovieCoreRigidTransform.prepareLocalPoint(wrist);
  const grip: IAutoMovieVector3 =
    humanHandPrepareOffset(context.body, side, "grip")().point;
  function point(name: string): IAutoMovieVector3 {
    return AutoMovieCoreVector3.subtract(
      local(
        prepareHumanPostureSiteFrame(context.body, `${name}${suffix}`)(posture).position,
      ),
      grip,
    );
  }
  const index: IAutoMovieVector3 = point("indexPad");
  const little: IAutoMovieVector3 = point("littlePad");
  const shift: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
    little,
    index,
  );
  const distance: number = AutoMovieCoreVector3.length(shift);
  const normal: IAutoMovieVector3 =
    humanHandPrepareOffset(context.body, side, "palm")().normal;
  const centre: IAutoMovieVector3 =
    AutoMovieCoreRigidTransform.preparePoint(frame)(site.frame.translation);
  const spoke: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
    centre,
    index,
  );
  const spin: IAutoMovieVector3 = AutoMovieCoreVector3.cross(normal, spoke);
  const travel: number = AutoMovieCoreVector3.dot(spin, shift);
  const tolerance: number = AutoMovieCoreFilmTolerance.SITE;
  if (
    distance <= tolerance ||
    Math.abs(AutoMovieCoreVector3.length(spoke) - radius) > tolerance ||
    Math.abs(AutoMovieCoreVector3.dot(normal, spoke)) > tolerance ||
    AutoMovieCoreVector3.distance(
      shift,
      AutoMovieCoreVector3.scale(spin, (Math.sign(travel) * distance) / radius),
    ) > tolerance
  )
    return withContactWarnings(refuseHumanMotion({
      kind: "affordance",
      axis: "move.site",
      value: site.id,
      reason: "the displayed pads do not start and end on one tangent path of the round site",
      fix: "shape the pads and seat the rolling site on the index pad first",
    }, film, wrist.position), observed);
  // The engine's rolling constraint translates by radius times the arc
  // in AutoMovieCorePhysicalProp.roll. Here the pad path supplies that arc.
  const angle: number = (Math.sign(travel) * distance * 180) / (Math.PI * radius);
  const turn: (degrees: number) => IAutoMovieQuaternion =
    AutoMovieCoreQuaternion.prepareAxisAngle(normal);
  function value(progress: number): IAutoMovieRigidTransform {
    const rotation: IAutoMovieQuaternion = turn(progress * angle);
    return {
      position: AutoMovieCoreVector3.subtract(
        AutoMovieCoreVector3.addScaled(centre, shift, progress),
        AutoMovieCoreQuaternion.rotateVector(rotation, centre),
      ),
      rotation,
    };
  }
  return { ...observed, value };
}

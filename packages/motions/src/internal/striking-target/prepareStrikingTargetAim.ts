import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionTarget,
  IAutoMovieVector3,
} from "@automovie/interface";
import { readUnaimedStrikingTarget } from "./readUnaimedStrikingTarget";
import { readStrikingTargetStance } from "./readStrikingTargetStance";

/** Prepare a placed or unaimed target reader from the original occurrence. */
export function prepareStrikingTargetAim(
  context: IAutoMovieMotionHumanActionContext,
  target: IAutoMovieMotionTarget,
  range: (height: number) => number,
): (t: number) => IAutoMovieVector3 {
  if (target.kind !== "none") {
    const aim: ReturnType<typeof context.prepareAim> =
      context.prepareAim(target);
    return (t: number): IAutoMovieVector3 => aim(t).point;
  }
  const virtual: IAutoMovieVector3 = readUnaimedStrikingTarget(
    context.body.measure,
    target,
    readStrikingTargetStance(context.entry),
    range,
  );
  return (): IAutoMovieVector3 => virtual;
}

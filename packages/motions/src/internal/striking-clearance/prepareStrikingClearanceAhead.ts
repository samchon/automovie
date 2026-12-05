import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPerformerReader,
  IAutoMovieMotionTarget,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import { measureStrikingStanceLength } from "../striking-guard/measureStrikingStanceLength";
import { STRIKING_TARGET_LOOK_BACK } from "../striking-target/STRIKING_TARGET_LOOK_BACK";
import { prepareStrikingClearanceAlong } from "./prepareStrikingClearanceAlong";

/** Prepare clearance toward the target at the authored sample time. */
export function prepareStrikingClearanceAhead(
  context: Pick<IAutoMovieMotionHumanActionContext, AheadContext>,
  target: IAutoMovieMotionTarget,
  line: IAutoMovieVector3,
): (bones: IAutoMovieResolvedBones, launch: number) => number {
  if (target.kind !== "person") return (): number => Infinity;
  const other: IAutoMovieMotionHumanPerformerReader = context.performer(
    target.subject,
  );
  const along: ReturnType<typeof prepareStrikingClearanceAlong> = prepareStrikingClearanceAlong({
    body: context.body,
    other: other.body,
    line,
    limit: measureStrikingStanceLength(context.body),
  });
  const otherAt = other.prepareBones(other.body.colliders.bones);
  return (bones: IAutoMovieResolvedBones, launch: number): number =>
    along(bones, otherAt(launch - STRIKING_TARGET_LOOK_BACK));
}

type AheadContext = "body" | "performer";

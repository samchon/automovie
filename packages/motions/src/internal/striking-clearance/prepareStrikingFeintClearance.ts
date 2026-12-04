import { AutoMovieEngineBoneIndex, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPerformerReader,
  IAutoMovieMotionTarget,
  IAutoMovieResolvedBones,
} from "@automovie/interface";
import { STRIKING_TARGET_LOOK_BACK } from "../striking-target/STRIKING_TARGET_LOOK_BACK";
import type { IStrikingFeintPath } from "./IStrikingFeintPath";
import { readStrikingFeintShare } from "./readStrikingFeintShare";

/** Read the displayed gesture's available progress against the sampled pose. */
export function prepareStrikingFeintClearance(
  context: Pick<IAutoMovieMotionHumanActionContext, FeintContext>,
  target: IAutoMovieMotionTarget,
): (feint: IStrikingFeintPath) => number {
  if (target.kind !== "person") return (feint: IStrikingFeintPath): number => feint.declared;
  const other: IAutoMovieMotionHumanPerformerReader = context.performer(
    target.subject,
  );
  const girth: number =
    context.body.measure.forearmRadius + other.body.measure.forearmRadius;
  const guards: readonly number[] = [
    AutoMovieEngineBoneIndex.leftHand,
    AutoMovieEngineBoneIndex.rightHand,
    AutoMovieEngineBoneIndex.leftLowerArm,
    AutoMovieEngineBoneIndex.rightLowerArm,
  ];
  const guardAt = other.prepareBones(GUARD);
  return (feint: IStrikingFeintPath): number => {
    const theirs: IAutoMovieResolvedBones = guardAt(
      feint.launch - STRIKING_TARGET_LOOK_BACK,
    );
    const guard: number = Math.max(
      0,
      ...guards.map((bone: number): number =>
        AutoMovieEngineVector3.dot(
          AutoMovieEngineVector3.subtract(
            feint.aimed,
            theirs[bone]!.worldPosition,
          ),
          feint.line,
        ),
      ),
    );
    return readStrikingFeintShare(feint, guard, girth);
  };
}

type FeintContext = "body" | "performer";

const GUARD: readonly AutoMovieHumanoidBone[] = [
  "leftHand",
  "rightHand",
  "leftLowerArm",
  "rightLowerArm",
];

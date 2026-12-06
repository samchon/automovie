import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanProp,
} from "@automovie/interface";

/**
 * The bone of this performer a target prop rides: worn on it, or mounted on a
 * prop worn on it; none for a prop in the world.
 * Parameter context: The action's context.
 * Parameter subject: The target prop.
 * Returns: The bone, or none.
 */
export function readCarriedTargetBone(
  context: Pick<IAutoMovieMotionHumanActionContext, "subject"> & {
    prop(subject: string): {
      prop: Pick<IAutoMovieMotionHumanProp, "worn" | "mounted">;
    };
  },
  subject: string,
): AutoMovieHumanoidBone | undefined {
  const prop = context.prop(subject).prop;
  const worn: IAutoMovieMotionHumanProp["worn"] =
    prop.worn ??
    (prop.mounted === undefined
      ? undefined
      : context.prop(prop.mounted.prop).prop.worn);
  return worn !== undefined && worn.subject === context.subject
    ? worn.bone
    : undefined;
}

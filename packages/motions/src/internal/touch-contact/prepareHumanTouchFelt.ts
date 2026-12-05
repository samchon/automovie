import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionTarget,
  IAutoMovieMotionHumanPerformerReader,
  AutoMovieHumanoidBone,
  IAutoMovieVector3,
} from "@automovie/interface";
import { prepareStrikingRegion } from "../striking-body/prepareStrikingRegion";
import { HELD as HUMAN_PERCEPTION_HELD } from "../law/human-perception/HELD";

/**
 * The context whose aim reads a person as they are, for the hold.
 * Parameter context: The action's context.
 * Returns: The same context with a person's region placed on their bones a
 * held limb's feedback delay before the second; every other target aimed as
 * before.
 */
export function prepareHumanTouchFelt<
  Context extends Pick<IAutoMovieMotionHumanActionContext, Felt>,
>(context: Context): Context {
  return {
    ...context,
    prepareAim: (
      target: IAutoMovieMotionTarget,
    ): ((t: number) => IFeltResult) => {
      if (target.kind !== "person") return context.prepareAim(target);
      const other: IAutoMovieMotionHumanPerformerReader = context.performer(
        target.subject,
      );
      const bone: AutoMovieHumanoidBone =
        other.body.surfaces.regions[target.region].bone;
      const requested: readonly AutoMovieHumanoidBone[] = [bone];
      const region = prepareStrikingRegion(other.body, target.region);
      const bones = other.prepareBones(requested);
      return (t: number): IFeltResult =>
        region(bones(t - HUMAN_PERCEPTION_HELD));
    },
  };
}

/**
 * The record of `IFeltResult`'s site.
 */
type IFeltResult = { point: IAutoMovieVector3; normal: IAutoMovieVector3 };

/**
 * The alternatives of `Felt`'s site.
 */
type Felt = "prepareAim" | "performer";

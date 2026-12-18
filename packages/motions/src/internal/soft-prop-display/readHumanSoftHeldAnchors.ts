import type {
  IAutoMovieMotionHumanPerformanceSoft,
  IAutoMovieMotionHumanProp,
  IAutoMovieSoftAnchor,
} from "@automovie/interface";

/** List directly held soft particles in the domain's declared anchor order. */
export function readHumanSoftHeldAnchors(
  domain: IAutoMovieMotionHumanProp.ICompiledSoftDomain,
): IAutoMovieMotionHumanPerformanceSoft.IHandAnchor[] {
  return domain.anchors.flatMap(
    (
      a: IAutoMovieSoftAnchor,
    ): IAutoMovieMotionHumanPerformanceSoft.IHandAnchor[] =>
      a.binding?.kind === "actor-bone" &&
      (a.binding.bone === "leftHand" || a.binding.bone === "rightHand")
        ? [
            {
              particle: a.particle,
              person: a.binding.actor,
              side: a.binding.bone === "leftHand" ? "left" : "right",
            },
          ]
        : [],
  );
}

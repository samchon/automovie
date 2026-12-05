import type { IAutoMovieMotionHumanStrikingContact, IAutoMovieVector3 } from "@automovie/interface";
import { prepareStrikingColliderDistance } from "./prepareStrikingColliderDistance";

/** Keep the nearest named collider in source order for tied distances. */
export function prepareNearestStrikingCollider(
  shapes: readonly IAutoMovieMotionHumanStrikingContact.ICollider[],
): (
  p: IAutoMovieVector3,
) => IAutoMovieMotionHumanStrikingContact.INearestResult {
  const reads: ((p: IAutoMovieVector3) => number)[] = shapes.map(
    (
      shape: IAutoMovieMotionHumanStrikingContact.ICollider,
    ): ((p: IAutoMovieVector3) => number) => prepareStrikingColliderDistance(shape),
  );
  return (
    p: IAutoMovieVector3,
  ): IAutoMovieMotionHumanStrikingContact.INearestResult => {
    let best: INearestBest | undefined;
    for (let i: number = 0; i < shapes.length; ++i) {
      const d: number = reads[i]!(p);
      if (best === undefined || d < best.distance)
        best = { name: shapes[i]!.name, distance: d };
    }
    return best;
  };
}

type INearestBest = { name: string; distance: number };

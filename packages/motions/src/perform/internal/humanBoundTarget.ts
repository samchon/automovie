import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionTarget,
  IAutoMovieVector3,
} from "@automovie/interface";

/*
 * The live frame a limb bound to a target follows, at any site the target
 * names: another person's region, the wearer's own region or a prop's point,
 * each as that entity's site, so a wrist tied to a chair's rail rides the
 * rail and one tied to a partner's wrist rides that wrist; a point or a
 * shadow target is the fixed place it was aimed at when the binding went on.
 */
export function humanBoundTarget(
  target: IAutoMovieMotionTarget,
  place: IAutoMovieVector3,
): IAutoMovieMotionFrameTarget {
  switch (target.kind) {
    case "person":
      return { type: "site", entity: target.subject, site: target.region };
    case "self":
      return { type: "site", site: target.region };
    case "prop":
      return { type: "site", entity: target.subject, site: target.point };
    case "point":
    case "none":
      return {
        type: "world",
        transform: {
          position: place,
          rotation: AutoMovieEngineQuaternion.identity(),
        },
      };
  }
}

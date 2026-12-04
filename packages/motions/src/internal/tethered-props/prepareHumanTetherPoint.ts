import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanProp,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { refuseHumanTether as refuse } from "../../perform/internal/refuseHumanTether";
import type { HumanTetherPointReader } from "./HumanTetherPointReader";

/** Bind a prop's named local point to its later world frame. */
export function prepareHumanTetherPoint(owner: IAutoMovieMotionHumanProp, id: string): HumanTetherPointReader {
  const site: IAutoMovieAffordance | undefined = owner.affordances?.find(
    (a: IAutoMovieAffordance): boolean => a.id === id,
  );
  return (frame: IAutoMovieRigidTransform): IAutoMovieVector3 => {
    if (site === undefined)
      throw refuse(
        "tether",
        id,
        `the prop ${owner.subject} declares no point named ${id}`,
      );
    return AutoMovieEngineVector3.add(
      frame.position,
      AutoMovieEngineQuaternion.rotateVector(
        frame.rotation,
        site.frame.translation,
      ),
    );
  };
}

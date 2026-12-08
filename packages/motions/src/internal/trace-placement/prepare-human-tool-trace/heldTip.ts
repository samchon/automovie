import { AutoMovieEngineRigidTransform } from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEffectorHeld,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";

/** Read the prop's material point on the displayed entry, including a posed site. */
export function heldTip(
  context: IAutoMovieMotionHumanActionContext,
  effector: IAutoMovieMotionHumanEffectorHeld,
): IAutoMovieVector3 {
  const reader: IAutoMovieMotionHumanPropReader = context.prop(effector.prop);
  const time: number = context.entry.time;
  if (effector.site === undefined) return reader.frame(time).position;
  const site: string = effector.site;
  const prop: IAutoMovieMotionHumanProp = reader.prop;
  const point: IAutoMovieMotionHumanProp.IPointsEntry | undefined =
    prop.points[site];
  const affordance: IAutoMovieAffordance | undefined = prop.affordances?.find(
    (candidate: IAutoMovieAffordance): boolean => candidate.id === site,
  );
  if (point === undefined && affordance === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "effector.site",
      value: site,
      reason: `${effector.prop} has no material point named ${site}`,
      fix: "name a point declared by the prop",
    });
  const posed: ((t: number) => IAutoMovieRigidTransform) | undefined =
    reader.prepareSite?.(site);
  return posed !== undefined
    ? posed(time).position
    : AutoMovieEngineRigidTransform.preparePoint(reader.frame(time))(
        affordance?.frame.translation ?? point!.point,
      );
}

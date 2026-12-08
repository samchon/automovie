import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFrame,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { prepareReferenceFrameAt } from "./prepareReferenceFrameAt";

/** Read the distance between two prepared frame origins at the same second. */
export function prepareHumanReferenceDistance(
  context: IAutoMovieMotionHumanActionContext,
  props: Pick<IAutoMovieMotionHumanFrame.IDistanceProps, "from" | "to">,
): (t: number) => number {
  const from: (t: number) => IAutoMovieRigidTransform = prepareReferenceFrameAt(
    context,
    {
      target: props.from,
    },
  );
  const to: (t: number) => IAutoMovieRigidTransform = prepareReferenceFrameAt(
    context,
    {
      target: props.to,
    },
  );
  return (t: number): number =>
    AutoMovieEngineVector3.distance(from(t).position, to(t).position);
}

import type {
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/*
 * Read displayed placement and material at one film second. An externally
 * posed model supplies the whole local payload, including any absent geometry,
 * with the performance's articulation state composed on it. Otherwise use the
 * driven articulation when there is one, or declared rest.
 * Parameter prop: The placed prop.
 * Parameter frame: The action's displayed prop reader, including its carrier view.
 * Parameter driven: The pose from the performance's published articulation state,
 * or undefined if nothing drives it.
 * Parameter state: The performance's articulation state of the prop at a film
 * second.
 * Returns: The reader at a film second of the displayed frame and the prop-local
 * material.
 */
export function prepareHumanPerformancePropSnapshot(
  prop: IAutoMovieMotionHumanProp,
  frame: (t: number) => IAutoMovieRigidTransform,
  driven: (t: number) => IAutoMovieMotionHumanProp.IPosed | undefined,
  state: (t: number) => Readonly<Record<string, number>>,
): (t: number) => IAutoMovieMotionHumanPropReader.ISnapshot {
  return (t: number): IAutoMovieMotionHumanPropReader.ISnapshot => ({
    frame: frame(t),
    posed: prop.poseAt?.(t, state(t)) ??
      driven(t) ?? {
        affordances: prop.affordances ?? [],
        ...(prop.shapes === undefined ? {} : { shapes: prop.shapes }),
      },
  });
}

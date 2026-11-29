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
 * Parameter seconds: Film seconds.
 * Parameter frame: The action's displayed prop reader, including its carrier view.
 * Parameter driven: The pose from the performance's published articulation state,
 * or undefined if nothing drives it.
 * Parameter state: The performance's articulation state of the prop at a film
 * second.
 * Returns: The displayed frame and the prop-local material.
 */
export function HumanPerformancePropSnapshot(
  prop: IAutoMovieMotionHumanProp,
  seconds: number,
  frame: (seconds: number) => IAutoMovieRigidTransform,
  driven: (seconds: number) => IAutoMovieMotionHumanProp.IPosed | undefined,
  state: (seconds: number) => Readonly<Record<string, number>>,
): IAutoMovieMotionHumanPropReader.ISnapshot {
  return {
    frame: frame(seconds),
    posed: prop.poseAt?.(seconds, state(seconds)) ??
      driven(seconds) ?? {
        affordances: prop.affordances ?? [],
        ...(prop.shapes === undefined ? {} : { shapes: prop.shapes }),
      },
  };
}

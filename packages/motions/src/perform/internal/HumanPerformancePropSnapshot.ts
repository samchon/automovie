import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/* A placed prop can share one material sample with its named site. */
export const HUMAN_PERFORMANCE_PROP_MATERIAL: unique symbol = Symbol(
  "humanPerformancePropMaterial",
);

export interface IHumanPerformancePropSnapshot
  extends IAutoMovieMotionHumanPropReader.ISnapshot {
  external: boolean;
  traveled: boolean;
  travel: Readonly<Record<string, number>> | undefined;
}

export interface IHumanPerformancePropMaterial {
  fixed: boolean;
  snapshot: (t: number) => IHumanPerformancePropSnapshot;
  prepareSite: (
    id: string,
  ) => (
    t: number,
    sampled?: IHumanPerformancePropSnapshot,
    named?: IAutoMovieAffordance,
  ) => IAutoMovieRigidTransform;
}

export interface IHumanPerformancePropMaterialReader
  extends IAutoMovieMotionHumanPropReader {
  [HUMAN_PERFORMANCE_PROP_MATERIAL]?: IHumanPerformancePropMaterial;
}

/*
 * Read displayed placement and material at one film second. The external
 * pose and driven fallback share the same articulation state.
 */
export function prepareHumanPerformancePropSnapshot(
  prop: IAutoMovieMotionHumanProp,
  frame: (t: number) => IAutoMovieRigidTransform,
  travelAt: (t: number) => Readonly<Record<string, number>> | undefined,
): (t: number) => IHumanPerformancePropSnapshot {
  const rest: IAutoMovieMotionHumanProp.IPosed = {
    affordances: prop.affordances ?? [],
    ...(prop.shapes === undefined ? {} : { shapes: prop.shapes }),
  };
  const needsTravel: boolean =
    prop.poseAt !== undefined || prop.articulate !== undefined;
  return (t: number): IHumanPerformancePropSnapshot => {
    const displayed: IAutoMovieRigidTransform = frame(t);
    const travel: Readonly<Record<string, number>> | undefined =
      needsTravel ? travelAt(t) : undefined;
    const external: IAutoMovieMotionHumanProp.IPosed | undefined =
      prop.poseAt?.(t, travel ?? {});
    return {
      frame: displayed,
      posed:
        external ??
        (travel === undefined ? undefined : prop.articulate?.(travel)) ??
        { ...rest },
      external: external !== undefined,
      traveled: needsTravel,
      travel,
    };
  };
}

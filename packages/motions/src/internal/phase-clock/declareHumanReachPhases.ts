import type {
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanSequenceTiming,
} from "@automovie/interface";

/** Name the phases of one reach to a contact and back. */
export function declareHumanReachPhases<Alias extends string>(
  spec: IAutoMovieMotionHumanPhases.ISpec<Alias>,
): IAutoMovieMotionHumanSequenceTiming<
  IAutoMovieMotionHumanPhases.ReachPhase,
  Alias
> {
  return {
    type: "sequence",
    props: {
      phases: [
        { name: "ready", length: spec.delay ?? 0, still: true, event: false },
        { name: "strokeStart", length: 0 },
        { name: "approach", length: spec.approach },
        { name: "stroke", length: 0 },
        { name: "contact", length: spec.hold ?? 0, still: true },
        { name: "strokeEnd", length: 0 },
        { name: "relax", length: 0 },
        { name: "release", length: spec.release ?? spec.approach },
      ],
      ...(spec.manner === undefined ? {} : { manner: spec.manner }),
      ...(spec.names === undefined ? {} : { names: spec.names }),
    },
  };
}

import type {
  IAutoMovieMotionMovementEntity,
  IAutoMovieMotionTravelChainWave,
  IAutoMovieMotionTravelWave,
  IAutoMovieMotionWaveTransverse,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/** Body-wave actions for fish and eels. */
export namespace AutoMovieMotionFish {
  /** Head-to-tail link lengths and a lateral wave in the body's own frame. */
  export interface IBodyTail
    extends
      Omit<IAutoMovieMotionTravelWave, "type" | "hinges" | "plane" | "shape">,
      Omit<IAutoMovieMotionWaveTransverse, "type"> {}

  /** A body wave on a fish's own hinges at a fixed placement. */
  export type IBodyTailPose<Link extends string> = (
    | IBodyTail
    | (Omit<IAutoMovieMotionTravelChainWave, "type" | "hinges" | "plane" | "shape"> & {
        tailRatio: number;
      })
  ) & {
    /** The fish, facing its root's `+Z`, with every joint off the chain at rest. */
    model: NonNullable<IAutoMovieMotionMovementEntity["model"]>;

    /**
     * The body's hinges, head to tail, one fewer than `links`: the first rides
     * the root and each other the one ahead, each turning about the root's
     * `+Y`.
     */
    hinges: readonly Link[];

    /** The root's world frame at rest. */
    placement: IAutoMovieRigidTransform;

    /** The film second the wave starts; the first pose holds before. */
    start: number;

    /** The film second it ends, after `start`; the last pose holds after. */
    end: number;
  };

  /**
   * Drive a lateral body wave with the head anchored and +Z ahead.
   *
   * A broad envelope swims anguilliform; one concentrated toward the tail
   * swims subcarangiform to thunniform; one zero through the last link's
   * leading point swims ostraciiform. World travel and the pectoral fins are
   * staged separately.
   *
   * @see {@link https://doi.org/10.1109/48.757275 | Sfakiotakis et al., body-and-tail and paired-fin modes}
   * @see {@link https://doi.org/10.1186/s40638-014-0015-2 | Chowdhury et al., body-wave envelope}
   */
  export function bodyTail(props: IBodyTail): IAutoMovieMotionMovementEntity {
    const { amplitudes, ...wave } = props;
    return {
      type: "entity",
      travels: [
        {
          type: "wave",
          ...wave,
          plane: { x: 1, y: 0, z: 0 },
          shape: { type: "transverse", amplitudes },
        },
      ],
    };
  }

  /**
   * Play the wave of {@link bodyTail} on a fish's own hinges.
   *
   * The head stays where the placement rests it. World travel is staged
   * separately.
   *
   * State the wave by `tailRatio` to take the lengths of the links from the model.
   *
   * @todo Waits for a finding when the lengths of `links` differ from those of the
   *   model's own chain. Today nothing compares the two.
   */
  export function bodyTailPose<Link extends string>(
    props: IBodyTailPose<Link>,
  ): IAutoMovieMotionMovementEntity {
    const { model, hinges, placement, start, end, ...input } = props;
    const plane = { x: 1, y: 0, z: 0 };
    if ("tailRatio" in input) {
      const { tailRatio, ...wave } = input;
      return {
        type: "entity",
        model,
        course: { type: "placement", placement },
        travels: [
          {
            type: "chainWave",
            ...wave,
            hinges,
            plane,
            shape: { type: "quadratic", tailRatio },
          },
        ],
        start,
        end,
      };
    }
    const { amplitudes, ...wave } = input;
    return {
      type: "entity",
      model,
      course: { type: "placement", placement },
      travels: [
        {
          type: "wave",
          ...wave,
          hinges,
          plane,
          shape: { type: "transverse", amplitudes },
        },
      ],
      start,
      end,
    };
  }
}

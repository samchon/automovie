import type {
  IAutoMovieMotionMovementEntity,
  IAutoMovieMotionTravelChainWave,
  IAutoMovieMotionTravelWave,
  IAutoMovieMotionWaveSerpenoid,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/** Undulating snake bodies. */
export namespace AutoMovieMotionSnake {
  /** Link lengths from head to tail and the wave's winding and timing. */
  export interface ISerpentine
    extends
      Omit<IAutoMovieMotionTravelWave, "type" | "hinges" | "plane" | "shape">,
      Omit<IAutoMovieMotionWaveSerpenoid, "type"> {}

  /** A serpentine wave on a snake's own hinges at a fixed placement. */
  export type ISerpentinePose<Link extends string> = (
    | ISerpentine
    | (Omit<IAutoMovieMotionTravelChainWave, "type" | "hinges" | "plane" | "shape"> & {
        winding: number; bias?: number;
      })
  ) & {
    /** The snake, facing its root's `+Z`, with every joint off the chain at rest. */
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
   * Undulate a snake laterally in XZ with its head at the origin and +Z ahead.
   *
   * @see {@link https://doi.org/10.1186/s40638-014-0003-6 | Hirose's serpenoid curve in Rezapour et al. (2014)}
   */
  export function serpentine(
    props: ISerpentine,
  ): IAutoMovieMotionMovementEntity {
    const { winding, bias, ...wave } = props;
    return {
      type: "entity",
      travels: [
        {
          type: "wave",
          ...wave,
          plane: { x: 1, y: 0, z: 0 },
          shape: {
            type: "serpenoid",
            winding,
            ...(bias === undefined ? {} : { bias }),
          },
        },
      ],
    };
  }

  /**
   * Play the wave of {@link serpentine} on a snake's own hinges.
   *
   * The head stays where the placement rests it. World travel and ground
   * contact are staged separately.
   *
   * State the wave by `wavelengthRatio` to take the lengths of the links from the model.
   *
   * @todo Waits for a finding when the lengths of `links` differ from those of the
   *   model's own chain. Today nothing compares the two.
   */
  export function serpentinePose<Link extends string>(
    props: ISerpentinePose<Link>,
  ): IAutoMovieMotionMovementEntity {
    const { model, hinges, placement, start, end, winding, bias, ...wave } = props;
    const plane = { x: 1, y: 0, z: 0 };
    const shape: IAutoMovieMotionWaveSerpenoid = {
      type: "serpenoid",
      winding,
      ...(bias === undefined ? {} : { bias }),
    };
    return {
      type: "entity",
      model,
      course: { type: "placement", placement },
      travels: [
        "wavelengthRatio" in wave
          ? { type: "chainWave", ...wave, hinges, plane, shape }
          : { type: "wave", ...wave, hinges, plane, shape },
      ],
      start,
      end,
    };
  }
}

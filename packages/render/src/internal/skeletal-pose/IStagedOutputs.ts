import type { IAutoMovieStagedSamplePresent } from "@automovie/interface";

/** What writes the channels of a body, and the shapes that follow its joints, onto its model. */
export interface IStagedOutputs {
  /** Ids of the channels that nothing of the model is known to show. */
  readonly silent: readonly string[];

  /** Write one sample. */
  readonly write: (
    sample: Pick<IAutoMovieStagedSamplePresent, "frames" | "values">,
  ) => void;

  /**
   * Call a function while the targets that channels weigh have the weights of some
   * values, and give them back what is drawn. External sinks hear nothing of it.
   */
  readonly during: <T>(values: Float64Array, run: () => T) => T;

  /** What the channels add to the weight of a target, by its name among the names of its mesh. */
  readonly channelsOf: (
    name: string,
    names: ReadonlySet<string>,
  ) => readonly IStagedOutputs.IShare[];
}
export namespace IStagedOutputs {
  /** What one channel adds to an output. */
  export interface IShare {
    /** Number of the channel among the coordinates of the rig. */
    readonly channel: number;

    /** Units of the output for a unit of the channel. */
    readonly factor: number;
  }
}

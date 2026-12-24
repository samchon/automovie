import type { IAutoMovieExportFile } from "@automovie/interface";

/** A moving skinned model, what its source draws, and its files. */
export interface IExportPlay {
  /** Name of the subject in a finding. */
  readonly name: string;

  /** Largest distance in metres of any point of the delivered skin from the source. */
  readonly bound: number;

  /** Seconds at which both are compared, the first once more at the end. */
  readonly probes: readonly number[];

  /** Seconds that the delivered tracks must hold as keys. */
  readonly times: readonly number[];

  /** Channels of the clip. */
  readonly tracks: number;

  /** World matrices of the root and of every bone or part at each probe, column by column. */
  readonly nodes: readonly (readonly number[])[][];

  /** Metres from each bone or part to the farthest vertex it carries. */
  readonly radii: readonly number[];

  /** World coordinates of every vertex of the skin at each probe, one after another. */
  readonly vertices: readonly number[];

  /** Write the files, with the node of each bone or part in the order of `radii`. */
  deliver(format: "glb" | "gltf"): Promise<{
    readonly files: readonly IAutoMovieExportFile[];
    readonly pointers: readonly string[];
  }>;
}

/** What a WebGL2 context holds now, as its own calls stated it. */
export interface IAutoMovieRenderAllocations {
  /** Every live texture, renderbuffer and buffer with storage. */
  readonly list: () => readonly IAutoMovieRenderAllocations.IAllocation[];

  /** Forget everything, as a lost context does. */
  readonly clear: () => void;
}

/** The objects of a context. */
export namespace IAutoMovieRenderAllocations {
  /** One object with storage. */
  export interface IAllocation {
    /** The WebGL object. */
    readonly handle: object;

    /** Which of WebGL's objects it is. */
    readonly type: "texture" | "renderbuffer" | "buffer";

    /**
     * Bytes over all its levels, faces, layers and samples, without what a
     * driver adds. Null when a format has no known size.
     */
    readonly bytes: number | null;

    /** Format and size in words, such as `RGBA8 1024x1024`. */
    readonly text: string;
  }
}

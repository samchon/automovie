import type { IPhotoSubjectView } from "./IPhotoSubjectView";

/** Parameters of a model found from photos, and how well each is known. */
export interface IPhotoSubjectFit {
  /** One value for each parameter, in the order of the model. */
  values: number[];

  /** What the photos say about each parameter, in the same order. */
  parameters: IPhotoSubjectFit.IParameter[];

  /** The cameras, with every free value fitted. */
  cameras: IPhotoSubjectView.ICamera[];

  /** Remaining differences, in the order of the photos and then of the lengths. */
  residuals: IPhotoSubjectFit.IResidual[];

  /**
   * Whether the search came to rest. When false, more iterations or a nearer
   * start can still improve the values.
   */
  converged: boolean;

  /**
   * Trial steps taken.
   *
   * @type int64
   * @minimum 0
   */
  iterations: number;
}

export namespace IPhotoSubjectFit {
  export interface IParameter {
    path: string;
    value: number;

    /**
     * Where the value comes from.
     *
     * - `measured`: more from the photos than from the prior.
     * - `prior`: more from the prior.
     * - `limit`: the photos pull it beyond a limit, where it stopped.
     * - `unresolved`: nothing fixes it. It depends on where the search started.
     */
    source: "measured" | "prior" | "limit" | "unresolved";

    /** Standard deviation for the stated deviations of the marks, or null for `limit` and `unresolved`. */
    deviation: number | null;

    /**
     * Share of the value that the photos and lengths determine, about 1 without
     * a prior and 0 where only the prior speaks. Null like the deviation.
     */
    share: number | null;

    /**
     * For an unresolved parameter, its ratio to another one where the photos fix
     * that, as they do without any known size.
     */
    ratio?: { to: string; value: number; deviation: number };
  }

  export interface IResidual {
    /** Zero-based photo, or null for a length. */
    view: number | null;

    /** Name of the landmark, `from` and `to` of a length, or null for an outline. */
    name: string | null;

    /**
     * Pixels, or the unit of the shape for a length. For an outline, the root
     * mean square over its points.
     *
     * @minimum 0
     */
    error: number;

    /** The same in stated standard deviations. */
    deviations: number;
  }
}

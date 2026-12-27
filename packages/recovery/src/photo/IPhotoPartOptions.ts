/** What is known beside the points of a photo. */
export interface IPhotoPartOptions {
  /** Millimetres per pixel at the part. Omit to use a known length instead, or pass null to refuse an invalid ruler. */
  readonly mmPerPixel?: number | null;

  /** Known lengths by measure, in millimetres. The part's scale measure is read. */
  readonly known?: Readonly<Record<string, number>>;

  /**
   * Allowed range of each measure, in millimetres. The owner of the parameters
   * states them, such as `AutoMovieHumanParameters.limits("head")`. A measure
   * without limits only has to be positive.
   */
  readonly limits?: Readonly<Record<string, { readonly minimum: number; readonly maximum: number }>>;

  /** Replaces the part's own largest tilt. */
  readonly tiltDegrees?: number;

  /** Better lengths than the bare distances, from a model of what a view hides. */
  readonly correction?: {
    /** The measures it can supply. */
    readonly fields: readonly string[];

    /**
     * Lengths in pixels by measure, or `null` where it abstains. Called at most
     * once, for a front view that meets every condition of the part.
     */
    readonly read: () => Readonly<Record<string, number | null>> | null;
  };
}

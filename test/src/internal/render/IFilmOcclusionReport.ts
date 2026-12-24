/** Visibility the film's occlusion shader draws, read back from WebGL2. */
export interface IFilmOcclusionReport {
  /** WebGL2 errors across every pass. */
  readonly glErrors: number;

  /** The least visibility anywhere on a bare plane, one per view. */
  readonly planes: readonly IFilmOcclusionReport.IPlane[];

  /** Visibility on a floor beside a cylinder, one per size and step count. */
  readonly contact: readonly IFilmOcclusionReport.IContact[];

  /** Visibility along a corner of two walls, one per size. */
  readonly corners: readonly IFilmOcclusionReport.ICorner[];
}

export namespace IFilmOcclusionReport {
  /** One view of a bare plane. */
  export interface IPlane {
    /** Angle between the view and the plane's normal, degrees. */
    readonly tilt: number;

    /** Metres from the camera to the plane at the frame's centre. */
    readonly distance: number;

    /** The least visibility of any pixel. */
    readonly least: number;
  }

  /** One size of a corner whose view and occlusion radius grow with it. */
  export interface ICorner {
    /** Metres from the camera to the crease. */
    readonly distance: number;

    /** Mean difference from traced rays, drawn minus traced, absolute. */
    readonly error: number;
  }

  /** One size of a cylinder on a floor, drawn with one number of steps. */
  export interface IContact {
    /** The cylinder's radius, metres. */
    readonly radius: number;

    /** Horizon steps on each side of a slice. */
    readonly steps: number;

    /** Whether a film that states only its radius draws with these steps. */
    readonly film: boolean;

    /**
     * The largest difference of a pixel from traced rays, beyond what the rays
     * themselves change over the pixels that the blur mixes.
     */
    readonly excess: number;

    /** Mean difference beside the cylinder, within four of its radii. */
    readonly crease: number;

    /** Mean difference on the open floor, beyond twelve of its radii. */
    readonly open: number;
  }
}

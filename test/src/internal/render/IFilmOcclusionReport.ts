/** Visibility the film's occlusion shader draws, read back from WebGL2. */
export interface IFilmOcclusionReport {
  /** WebGL2 errors across every pass. */
  readonly glErrors: number;

  /** The least visibility anywhere on a bare plane, one per view. */
  readonly planes: readonly IFilmOcclusionReport.IPlane[];

  /** Mean visibility on a plane beside a cylinder lying on it. */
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

  /** Visibility at one distance from the contact line. */
  export interface IContact {
    /** Metres from the contact line. */
    readonly distance: number;

    /** Mean drawn visibility along the line at that distance. */
    readonly drawn: number;

    /** The cosine-weighted visibility beside an infinite cylinder. */
    readonly law: number;
  }
}

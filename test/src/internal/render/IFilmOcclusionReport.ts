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

  /** Visibility on the floor of a drilled hole, one per depth, the shallowest first. */
  readonly holes: readonly IFilmOcclusionReport.IHole[];
}

/** The measured cases of {@link IFilmOcclusionReport}. */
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

  /** One depth of a round hole in a plate, seen along its axis. */
  export interface IHole {
    /** Its depth, in radii of the hole. */
    readonly depth: number;

    /** Mean visibility on its floor in a film that states only its radius. */
    readonly film: number;

    /** Mean visibility on its floor in a film that states the most steps. */
    readonly visible: number;

    /** Mean difference of the latter from traced rays, absolute. */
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

    /** The pixel that is farthest from its rays by the measure of `excess`. */
    readonly worst: IPixel;

    /** Mean difference beside the cylinder, within four of its radii. */
    readonly crease: number;

    /** Mean difference on the open floor, beyond twelve of its radii. */
    readonly open: number;
  }

  /** One pixel of the floor beside a cylinder. */
  export interface IPixel {
    /** Its column, from the left. */
    readonly column: number;

    /** Its row, from the bottom. */
    readonly row: number;

    /** Its distance from the line where the cylinder touches the floor, in radii of the cylinder. */
    readonly distance: number;

    /** The visibility that the shader draws. */
    readonly drawn: number;

    /** The visibility that the traced rays give. */
    readonly law: number;

    /** What the rays change over the pixels that the blur mixes. */
    readonly mixed: number;
  }
}

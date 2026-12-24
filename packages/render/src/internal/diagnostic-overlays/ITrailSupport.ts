import type { IAutoMovieVector3 } from "@automovie/interface";

/** A declared socket seen in its displayed support's rigid frame, if it could be. */
export type ITrailSupport =
  | {
      /** The socket and the support were both observed. */
      readonly success: true;

      /** Canonical inspection identity of the support. */
      readonly path: string;

      /** The observed socket in local metres of the support. */
      readonly local: IAutoMovieVector3;

      /** Signed normal offset from the declared local anchor, in metres. */
      readonly gap: number;

      /** Magnitude of the tangential offset from that anchor, in metres. */
      readonly slip: number;
    }
  | {
      /** The placed sample could not be read. */
      readonly success: false;
    };

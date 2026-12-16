import type {
  IAutoMovieMotionHumanVerdicts,
  IAutoMoviePose,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { bakeMotionTracks } from "../../../internal/motion-tracks/bakeMotionTracks";
import { hydrateMotionTracks } from "../../../internal/motion-tracks/hydrateMotionTracks";
import type { IHumanVerdictInspectionPacket } from "../../../internal/verdict-inspection/IHumanVerdictInspectionPacket";

/** Transfer exact pose, prop and inspection samples from Node to a draw page. */
export namespace AutoMovieMotionTracks {
  /** An independent performance and the exact film times its consumers request. */
  export interface IInput {
    readonly source: IAutoMovieMotionHumanVerdicts.ISource;
    readonly times: readonly number[];
    readonly props: readonly string[];
  }

  /** A sample owns its pose and rigid transform snapshots. */
  export interface ISample {
    readonly time: number;
    readonly poses: Readonly<Record<string, IAutoMoviePose>>;
    readonly props: Readonly<Record<string, IAutoMovieRigidTransform>>;
  }

  /** JSON data returned by the default export of a motion-tracks module. */
  export interface IBaked {
    readonly samples: readonly ISample[];
    readonly verdicts: IHumanVerdictInspectionPacket;
  }

  /** Constant-time exact sample lookup. Treat the returned snapshots as borrowed. */
  export interface IPlayback {
    readonly verdicts: IHumanVerdictInspectionPacket;
    time(t: number): ISample;
  }

  /**
   * Prepare each distinct requested film second once on the source window.
   *
   * Default-export the result from a self-contained TypeScript module in a
   * motion-tracks directory under src/. Include sub-frame and inspection
   * times. Modules must depend only on static imports and perform no runtime
   * I/O. The capture, render and inspect hosts run them serially in Node.
   *
   * A film can use the prepared packet with `humanPerformance: () => playback`
   * and `(playback) => playback.verdicts` as its verdict reader. Keep the live
   * performance when seeking arbitrary clocks or reading bones or custody.
   */
  export function bake(input: IInput): IBaked {
    return bakeMotionTracks(input);
  }

  /** Index the snapshots once. Reading a time outside the supplied set throws. */
  export function hydrate(baked: IBaked): IPlayback {
    return hydrateMotionTracks(baked);
  }
}

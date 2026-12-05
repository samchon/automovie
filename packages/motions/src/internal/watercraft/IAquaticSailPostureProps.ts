import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionPropDrive,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { IAquaticSailControl } from "./IAquaticSailControl";
import type { Context as AquaticPostureContext } from "../aquatic-support/aquatic-posture/Context";
import type { IHull as IAquaticCrewHull } from "../aquatic-support/aquatic-crew/IHull";
import { markers as aquaticPostureMarkers } from "../aquatic-support/aquatic-posture/markers";

/** Prepared deck, carrier, controls and support inputs for the sailing posture. */
export interface IAquaticSailPostureProps {
  /**
   * The `duration` `AquaticSail.plan` prepared.
   */
  duration: number;

  /**
   * The `contacts` `AquaticSail.plan` prepared.
   */
  contacts: IAutoMovieMotionHumanContactWindow[];

  /**
   * The `drives` `AquaticSail.plan` prepared.
   */
  drives: IAutoMovieMotionPropDrive[];

  /**
   * The `leadStart` `AquaticSail.plan` prepared.
   */
  leadStart: number;

  /**
   * The `leadEnd` `AquaticSail.plan` prepared.
   */
  leadEnd: number;

  /**
   * The `aborted` `AquaticSail.plan` prepared.
   */
  aborted: boolean;

  /**
   * The `trailStart` `AquaticSail.plan` prepared.
   */
  trailStart: number;

  /**
   * The `trailEnd` `AquaticSail.plan` prepared.
   */
  trailEnd: number;

  /**
   * The `deck` `AquaticSail.plan` prepared.
   */
  deck: boolean;

  /**
   * The `upright` `AquaticSail.plan` prepared.
   */
  upright: IAutoMovieMotionHumanPosture;

  /**
   * The `body` `AquaticSail.plan` prepared.
   */
  body: AquaticPostureContext["body"];

  /**
   * The `initialSide` `AquaticSail.plan` prepared.
   */
  initialSide: number;

  /**
   * The `helm` `AquaticSail.plan` prepared.
   */
  helm: boolean;

  /**
   * The `hull` `AquaticSail.plan` prepared.
   */
  hull: IAquaticCrewHull;

  /**
   * The `lead` `AquaticSail.plan` prepared.
   */
  lead: AutoMovieHumanSide;

  /**
   * The `trail` `AquaticSail.plan` prepared.
   */
  trail: AutoMovieHumanSide;

  /**
   * The leading ankle's clearance pulse between release and replant,
   * `AquaticSail`'s `prepareSwing` over the leading step, at a ratio.
   */
  leadPulse: (u: number) => number;

  /**
   * The trailing ankle's clearance pulse over the trailing step, at a
   * ratio.
   */
  trailPulse: (u: number) => number;

  /**
   * The `cross` `AquaticSail.plan` prepared.
   */
  cross: number;

  /**
   * The `clearance` `AquaticSail.plan` prepared.
   */
  clearance: number;

  /**
   * The `hips` `AquaticSail.plan` prepared.
   */
  hips: IAutoMovieVector3;

  /**
   * The `hipsAt` `AquaticSail.plan` prepared.
   */
  hipsAt: ReturnType<typeof aquaticPostureMarkers>;

  /**
   * The `context` `AquaticSail.plan` prepared.
   */
  context: AquaticPostureContext;

  /**
   * The `plants` `AquaticSail.plan` prepared.
   */
  plants: IAutoMovieMotionHumanContactWindow[];

  /**
   * The `legsAt` `AquaticSail.plan` prepared.
   */
  legsAt: ReturnType<typeof aquaticPostureMarkers>;

  /**
   * The `controls` `AquaticSail.plan` prepared.
   */
  controls: readonly IAquaticSailControl[];

  /**
   * The `carrier` `AquaticSail.plan` prepared.
   */
  carrier: IAutoMovieMotionHumanPropReader;

  /**
   * The `shouldersAt` `AquaticSail.plan` prepared.
   */
  shouldersAt: ReturnType<typeof aquaticPostureMarkers>;
}

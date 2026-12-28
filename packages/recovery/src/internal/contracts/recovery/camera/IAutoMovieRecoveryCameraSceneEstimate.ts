import type {
  IAutoMovieRecoveryError,
} from "../../errors/IAutoMovieRecoveryError";
import type {
  IAutoMovieRecoveryMapJointFit,
} from "../fitting/IAutoMovieRecoveryMapJointFit";
import type {
  IAutoMovieRecoveryMapPose,
} from "../map/IAutoMovieRecoveryMapPose";
import type {
  IAutoMovieRecoverySceneLandmark,
} from "../observation/IAutoMovieRecoverySceneLandmark";
import type {
  IAutoMovieRecoverySceneAttempt,
} from "../reconstruction/IAutoMovieRecoverySceneAttempt";
import type {
  IAutoMovieRecoverySceneRegistration,
} from "../reconstruction/IAutoMovieRecoverySceneRegistration";
import type {
  IAutoMovieRecoverySceneTrackRefusal,
} from "../reconstruction/IAutoMovieRecoverySceneTrackRefusal";
import type {
  IAutoMovieRecoverySceneWork,
} from "../reconstruction/IAutoMovieRecoverySceneWork";
import type {
  IAutoMovieRecoveryCameraPairEstimate,
} from "./IAutoMovieRecoveryCameraPairEstimate";
import type {
  IAutoMovieRecoveryCameraSceneInput,
} from "./IAutoMovieRecoveryCameraSceneInput";
import type {
  IAutoMovieRecoveryCameraSource,
} from "./IAutoMovieRecoveryCameraSource";

/**
 * Completed sparse-scene evidence with the last qualified checkpoint and the
 * attempt/work records that led to it. Read `status` for component
 * qualification and `stopReason` for completeness. Views that share no
 * qualified map with this component can form `others`, each in its own frame.
 */
export interface IAutoMovieRecoveryCameraSceneEstimate {
  /** Schema of the completed scene estimate. */
  schema: "automovie-recovery-camera-scene-estimate-v1";

  /** Input identity of the asserted rigid scene. */
  objectId: string;

  /**
   * Qualification of the accepted component. `seed-only` has exactly the seed
   * views. `accepted-sparse-component` has additional registered views.
   */
  status: "accepted-sparse-component" | "seed-only" | "refused";

  /**
   * Reason the seed or incremental registration ended. After `cancelled` and
   * `budget-exhausted` the views registered so far are kept and `registration`
   * names the others.
   */
  stopReason:
    | "all-registered"
    | "no-qualified-growth"
    | "budget-exhausted"
    | "cancelled"
    | "seed-refused";

  /** Available global termination reasons for the seed or extension process. */
  refusalReasons: string[];
  /** Structured seed-transaction refusals when the seed could not be admitted. */
  errors?: readonly IAutoMovieRecoveryError[];

  /** Detached metadata for all supplied sources, in input order. */
  sources: IAutoMovieRecoveryCameraSource[];

  /**
   * Source indices of the pair that the component started from, the reference
   * camera first.
   */
  seedViews: [number, number];

  /**
   * Two-view qualification using direct reciprocal seed matches retained after
   * global conflict filtering.
   */
  seed: IAutoMovieRecoveryCameraPairEstimate;

  /** Admitted scene thresholds for point geometry, resection and joint fitting. */
  policy: IAutoMovieRecoveryCameraSceneInput["policy"];

  /** Original admitted limits for the whole run and for each fit. */
  budget: IAutoMovieRecoveryCameraSceneInput["budget"];

  /**
   * The first of `seedViews` has identity rotation and zero translation. The
   * translation of the second has norm one.
   */
  gauge: "first-camera-unit-seed-baseline";

  /** Physical length remains unknown in the unit-baseline gauge. */
  metricScale: "unknown";

  /**
   * Accepted world-to-camera poses in source order, with null for each
   * unregistered view.
   */
  poses: (IAutoMovieRecoveryMapPose | null)[];

  /** Source indices with a pose in the latest qualified checkpoint. */
  registeredViews: number[];

  /** Remaining source indices without a qualified pose. */
  unregisteredViews: number[];

  /**
   * Per-source state and necessary existing-map support at the final revision,
   * with linkage to the latest attempt.
   */
  registration: IAutoMovieRecoverySceneRegistration[];

  /**
   * Accepted growth revision. Zero is used before extension, including a
   * qualified seed with no later accepted view.
   */
  revision: number;

  /**
   * Accepted sparse points with their source measurements and strongest
   * observed supporting pair.
   */
  landmarks: IAutoMovieRecoverySceneLandmark[];

  /** Numbers of retained features in input source order. */
  featureCounts: number[];

  /** Total directed descriptor comparisons performed by the observation step. */
  descriptorComparisons: number;

  /** Count of reciprocal appearance links before transitive grouping. */
  intersectionMatches: number;

  /** Linked view-feature nodes, excluding isolated features. */
  linkedObservations: number;

  /**
   * Number of globally linked components before conflicting tracks are
   * withheld.
   */
  linkedTracks: number;

  /**
   * Components containing distinct features from the same source view, withheld
   * from geometry.
   */
  conflictingTracks: number;

  /**
   * Nonconflicting linked tracks absent from the current checkpoint's landmark
   * set.
   */
  untriangulatedTracks: number;

  /**
   * Tracks that at least two registered views observe but that give no
   * qualified point at the final revision. When the first pair was refused by
   * its joint fit, those that gave no point for this fit.
   */
  refusedTracks: IAutoMovieRecoverySceneTrackRefusal[];

  /**
   * Recorded candidate transactions, including work that did not produce an
   * accepted camera.
   */
  attempts: IAutoMovieRecoverySceneAttempt[];

  /**
   * Cumulative scene work across seed-component construction and subsequent
   * camera transactions. All components of one run share these totals.
   */
  work: IAutoMovieRecoverySceneWork;

  /**
   * Report from the latest accepted common-population joint fit, or null before
   * a checkpoint qualifies.
   */
  joint: IAutoMovieRecoveryMapJointFit | null;

  /**
   * Last completed joint report retained from a refused seed checkpoint. Its
   * own population is authoritative. A later refusal can retain an already
   * converged report. The field is absent before a report is retained and
   * after seed acceptance.
   */
  refusedSeedJoint?: IAutoMovieRecoveryMapJointFit;

  /**
   * Largest accepted retained-observation Euclidean distance in pixels, or null
   * without a checkpoint.
   */
  maximumReprojectionErrorPx: number | null;

  /**
   * Minimum across accepted points of their strongest observed acute
   * supporting-ray angle in radians, or null without a checkpoint.
   */
  minimumPointParallaxRadians: number | null;

  /**
   * Components of the remaining views, the one with most cameras first. No
   * common observation relates their frames or scales to this one. Theirs is
   * empty.
   */
  others: IAutoMovieRecoveryCameraSceneEstimate[];
}

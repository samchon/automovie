import type {
  IAutoMovieBodyMeasure,
  IAutoMovieHumanBodyAnthropometry,
  IAutoMovieHumanoidSurfaces,
  IAutoMoviePhysicalProfile,
  IAutoMovieSkeleton,
} from "@automovie/interface";

/**
 * A person of the ANSUR 1988 boundary population, prepared from the typed
 * canonical parameters by the public Human and engine APIs.
 *
 * Each test receives its own copy of the geometry. `humanFixtureBody` builds
 * a motion body when a test needs its evaluators.
 */
export interface IHumanFixture {
  /** The person's name in `MOTION_HUMAN_PEOPLE`, such as `m-average`. */
  name: string;

  /** The surveyed body mass, kilograms. */
  mass: number;

  /**
   * The canonical rig at its T-pose rest (+Y up, facing +Z, the left toward
   * +X), metres: `AutoMovieHumanCanonicalBody.prepare(...).skeleton`.
   */
  skeleton: IAutoMovieSkeleton;

  /**
   * The physical profile on the rig's bones, kilograms and metres:
   * `AutoMovieHumanCanonicalBody.prepare(...).profile`.
   */
  profile: IAutoMoviePhysicalProfile;

  /**
   * The measures the generator resolved that the rig cannot give, metres:
   * `AutoMovieHumanCanonicalBody.prepare(...).anthropometry`.
   */
  anthropometry: IAutoMovieHumanBodyAnthropometry;

  /**
   * The anthropometric measure of the rig and profile, metres and kilograms:
   * `AutoMovieEngineKinematics.measureAutoMovieHumanoidBodyWithSurfaces(skeleton,
   * profile).measure`.
   */
  measure: IAutoMovieBodyMeasure;

  /**
   * The anatomical regions and sockets as bone-local frames:
   * `AutoMovieEngineKinematics.measureAutoMovieHumanoidBodyWithSurfaces(skeleton,
   * profile).surfaces`.
   */
  surfaces: IAutoMovieHumanoidSurfaces.ISurfaces;
}

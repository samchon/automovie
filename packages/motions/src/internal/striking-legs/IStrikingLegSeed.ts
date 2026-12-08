import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/** The prepared placement and contact fields of one staged leg. */
export interface IStrikingLegSeed {
  /**
   * Fixed world ankle, metres.
   */
  point: IAutoMovieVector3;
  /**
   * Fixed world foot rotation.
   */
  rotation: IAutoMovieQuaternion;
  /**
   * Original fixed world knee hint, metres.
   */
  bend: IAutoMovieVector3;
  /**
   * Original forefoot support selection.
   */
  planted: boolean;
  /**
   * Original MTP offset, only for a planted foot.
   */
  contact: IAutoMovieVector3 | undefined;
}

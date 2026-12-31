import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import type { IFrameReader } from "./IFrameReader";
import type { IInfluenceOther } from "./IInfluenceOther";

/** A field that changes the weight of a fluid around a body. */
export interface IFluidPull extends IInfluenceOther {
  readonly law: AutoMoviePhysicsInfluencePreparing.ILaw.IField;

  /** Reads its frame. */
  readonly read: IFrameReader;

  /** The links around which it pulls. */
  readonly links: ReadonlySet<number>;
}

import type { IHumanTravel } from "./IHumanTravel";
import type { IHumanTravelSpan } from "./IHumanTravelSpan";

/**
 * A limb track that closes the bone.
 */
export interface IPrepareTravelHumanBoneClosing {
  /** Its window's first second. */
  start: number;

  /** Its last. */
  end: number;

  /** The bone's travel over a span it closes the limb in. */
  travel: (span: IHumanTravelSpan) => IHumanTravel;
}

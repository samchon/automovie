import type { IAutoMovieMotionHumanPickUp } from "@automovie/interface";

import type { IPickUpAlongPropRead } from "./IPickUpAlongPropRead";

/**
 * The asked share along, the prop and handle, and the props' records.
 */
export interface IPickUpAlongContext {
  /**
   * The pick-up's prop, handle and share along it.
   */
  params: Pick<
    IAutoMovieMotionHumanPickUp.IParams,
    "along" | "prop" | "handle"
  >;

  /**
   * A prop's affordances by subject.
   */
  prop: (subject: string) => IPickUpAlongPropRead;
}

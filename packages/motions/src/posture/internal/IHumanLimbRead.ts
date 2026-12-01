import type {
  IAutoMovieFitChainToTargetProps,
  IAutoMoviePose,
} from "@automovie/interface";

import type { HumanLimbView } from "./HumanLimbView";

/*
 * A limb's request as the fit reads it: on the records the chain reads
 * (`HumanLimbView`), a left limb's in their mirror image, its goal carried into
 * the world; the whole pose admitted first.
 */
export interface IHumanLimbRead {
  /*
   * The records the chain reads.
   */
  view: HumanLimbView.IView;

  /*
   * Whether the limb is a left one, read in its mirror image.
   */
  left: boolean;

  /*
   * The records the chain is posed on, mirrored for a left limb.
   */
  image: IAutoMoviePose;

  /*
   * The fit's request toward the carried goal.
   */
  request: IAutoMovieFitChainToTargetProps;
}

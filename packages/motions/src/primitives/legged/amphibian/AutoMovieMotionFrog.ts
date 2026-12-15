import {
  AutoMovieCoreMotionHop,
  type IAutoMovieCoreKernelError,
} from "@automovie/core";
import type { IAutoMovieResult } from "@automovie/interface";

import { hop as hopImplementation } from "../../../internal/nonhuman-locomotion/frog";

/** Action templates for frogs. */
export namespace AutoMovieMotionFrog {
  /** The hop's spring, body, ground point and repetition count. */
  export type IHop = Omit<AutoMovieCoreMotionHop.IProps, "direction">;

  /**
   * Stage repeated vertical hops at one ground point.
   *
   * The hind legs act as one effective spring. Rest leg length and rise above
   * takeoff are in metres; `distance: 0` hops in place. A supplied ground
   * query fixes the stance height at preparation; otherwise `origin.y` does.
   *
   * Time zero is incoming touchdown. The plan publishes touchdown, takeoff
   * and apex events and ends on the touchdown after the last flight. Each
   * `hops` entry names the fixed spring contact and its bearing window.
   * `at(t)` reads the body frame and `leg(t)` the spring length. Forward hops
   * and separate hind-leg and forelimb contacts are not modelled.
   *
   * @param props The effective spring, world support and hop settings.
   * @returns The prepared hop or the kernel's refusal and correction.
   * @see {@link AutoMovieCoreMotionHop.prepare} for admission and sampling.
   * @see {@link https://doi.org/10.1016/0021-9290(89)90224-8 | Blickhan's spring-mass model}
   * @see {@link https://github.com/ethz-adrl/towr/blob/d6c6787aba07/towr/src/monoped_gait_generator.cc | TOWR's repeated stance and flight}
   * @see {@link https://doi.org/10.1002/jmor.20504 | Reilly et al. on takeoff and landing across frog species}
   */
  export function hop(
    props: IHop,
  ): IAutoMovieResult<
    AutoMovieCoreMotionHop.IPlan,
    IAutoMovieCoreKernelError<AutoMovieCoreMotionHop.RefusalKind>,
    null
  > {
    return hopImplementation(props);
  }
}

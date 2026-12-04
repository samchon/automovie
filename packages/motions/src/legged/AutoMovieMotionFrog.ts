import { AutoMovieEngineMotionHop } from "@automovie/engine";
import { hop as hopImplementation } from "../internal/nonhuman-locomotion/frog";

/** Action templates for frogs. */
export namespace AutoMovieMotionFrog {
  /** The hop's spring, body, ground point and repetition count. */
  export type IHop = Omit<AutoMovieEngineMotionHop.IProps, "direction">;

  /**
   * Stage repeated vertical hops at one ground point.
   *
   * Give the hind legs an effective spring acting as a pair. Author the rest
   * leg length and rise above takeoff in metres. Give `distance: 0` for hops
   * in place. The ground query, when supplied, fixes the stance point's
   * height at preparation. Otherwise `origin.y` sets that height.
   *
   * Time zero is incoming touchdown. The plan publishes touchdown, takeoff
   * and apex events, ending on the incoming touchdown after the last flight.
   * Each `hops` entry identifies the fixed spring contact and its bearing
   * window. Read the body frame with `at(t)` and the spring length with
   * `leg(t)`. Forward hops and distinct hind-leg and forelimb contacts
   * require a traveling hop primitive and a frog rig binding.
   *
   * @param props The effective spring, world support and hop settings.
   * @returns The prepared hop or the kernel's refusal and correction.
   * @see {@link AutoMovieEngineMotionHop.prepare} for admission and sampling.
   * @see {@link https://doi.org/10.1016/0021-9290(89)90224-8 | Blickhan's spring-mass model}
   * @see {@link https://github.com/ethz-adrl/towr/blob/d6c6787aba07/towr/src/monoped_gait_generator.cc | TOWR's repeated stance and flight}
   * @see {@link https://doi.org/10.1002/jmor.20504 | Reilly et al. on takeoff and landing across frog species}
   */
  export function hop(
    props: IHop,
  ): ReturnType<typeof AutoMovieEngineMotionHop.prepare> {
    return hopImplementation(props);
  }
}

import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBowViolinParams,
  IAutoMovieMotionHumanConduct,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";
import { prepareHumanConduct } from "../internal/conducting/prepareHumanConduct";
import {
  prepareHumanBowViolin,
} from "../internal/bowed-string-motion/prepareHumanBowViolin";

/** Conducting and bowed-string action templates. */
export namespace AutoMovieMotionHumanMusic {
  /**
   * Conduct a metered figure with a baton already in one hand.
   *
   * The figure lies in the performer's frontal plane. The tip passes the
   * ictuses on the beats, with a raised waypoint halfway between successive
   * ictuses. The figure follows Rudolf, The Grammar of Conducting, 3rd ed.
   * (1995). Its dimensions and rebound height are provisional staging values.
   *
   * At a fixed tempo the opening and recovery each take one beat period.
   * A locked track must supply every beat and leave a positive opening span.
   * The final interval of the locked track times the recovery. Ictuses emit
   * `beat.1` onward. `strokeStart` names the first and `strokeEnd` the
   * last. The baton returns to its entry point and stays in the entered grip.
   * Cuts may start at `strokeEnd` and preserve the grip.
   *
   * @param context The held baton with its `tip` site, meter and music cues.
   * @returns A prepared figure with the first ictus decisive.
   * @throws {AutoMovieMotionHumanRefusal} For an unavailable grip or tip,
   *   a nonpositive opening, an invalid clock, or an unreachable trace key.
   * @mechanics delegated
   */
  export function conduct(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanConduct.IParams>,
  ): IAutoMovieMotionHumanPrepared {
    return prepareHumanConduct(context);
  }

  /**
   * Draw one right-handed open-string stroke on a staged violin.
   *
   * The violin uses the archetype's outer-string bar convention. The bow's
   * `hairFrog` frame has +Z toward `hairTip` and +Y out from the hair.
   * The reach turns the hair across the selected string and lowers it onto
   * the sounding point near the bridge. The trace then moves the hair from
   * 18% to 42% of its length on a down-bow, or in reverse on an up-bow.
   * The line across the string follows Schoonderwaldt (2010). The chosen
   * hair range, tilt and clearances are provisional.
   *
   * `contact` is decisive. The score fixes the interval from `contact`
   * to `lift`. Skill varies the time to lift clear after the stroke.
   * The right hand retains the bow after the act.
   *
   * @param context The entered grip, fixed violin, selected outer string
   *   and stroke direction and duration.
   * @returns A prepared reach, stroke and lift over the entered base.
   * @throws {AutoMovieMotionHumanRefusal} For the wrong grip, a missing
   *   fixture, string or hair site, degenerate lengths, a nonpositive
   *   stroke or arm goals the performer cannot reach.
   * @see https://doi.org/10.3813/AAA.918314
   * @mechanics delegated
   */
  export function bowViolin(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanBowViolinParams>,
  ): IAutoMovieMotionHumanPrepared {
    return prepareHumanBowViolin(context);
  }
}

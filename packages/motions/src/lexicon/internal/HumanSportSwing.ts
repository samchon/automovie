import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";

import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";
import { HUMAN_SWING_BUNT } from "../presets/HUMAN_SWING_BUNT";
import { HUMAN_SWING_PUTT } from "../presets/HUMAN_SWING_PUTT";
import { HUMAN_SWING_SPIKE } from "../presets/HUMAN_SWING_SPIKE";
import { HumanSword } from "./HumanSword";
import { HumanSwordGuard } from "./HumanSwordGuard";

/*
 * Three blade-work rows under sport names, kept only for the scenes that
 * still call them; each has a precision stroke as its successor, which meets
 * the real ball with the implement (`HumanPrecisionSport`), and the scenes'
 * rewrite retires these rows with their calls:
 *
 * - `bunt` → `baseballBunt`;
 * - `putt` → `golfPutt`;
 * - `spike` → `volleyballSpike`.
 *
 * The putt keeps the cut's provisional 6 m/s at novice to 10 m/s at elite
 * (`HumanSword.SPEED`); the spike's hand reaches 11.9 m/s at contact
 * (`HAND_SPEED`).
 */
export namespace HumanSportSwing {
  /*
   * A volleyball spike's hand speed at contact, metres a second: 11.9 for elite
   * women (Vint and Hinrichs 2004, ISBS conference proceedings p. 135). No
   * lower-skill group was measured, so both ends take it.
   */
  export const HAND_SPEED: readonly [number, number] = [11.9, 11.9];

  /*
   * A bunt: the bat held level before the body in both hands. Kept only for
   * the scenes that still call it; its successor is `baseballBunt`.
   */
  export const bunt: IAutoMovieMotionHumanActionLaw<
    IAutoMovieMotionHumanLexiconParams["sportSwing"]["bunt"]
  > = AutoMovieMotionHumanActionRow.of(
    "bunt",
    HumanSwordGuard.guard,
    HUMAN_SWING_BUNT,
  );

  /*
   * A golf putt or chip as a level cut along the ground line. Kept only for
   * the scenes that still call it; its successor is `golfPutt`.
   */
  export const putt: IAutoMovieMotionHumanActionLaw<
    IAutoMovieMotionHumanLexiconParams["sportSwing"]["putt"]
  > = AutoMovieMotionHumanActionRow.of("putt", HumanSword.cut, HUMAN_SWING_PUTT);

  /*
   * A volleyball spike as the open hand brought down from overhead at 11.9
   * m/s (`HAND_SPEED`). Kept only for the scenes that still call it; its
   * successor is `volleyballSpike`.
   */
  export const spike: IAutoMovieMotionHumanActionLaw<
    IAutoMovieMotionHumanLexiconParams["sportSwing"]["spike"]
  > = AutoMovieMotionHumanActionRow.of(
    "spike",
    HumanSword.cutAt(HAND_SPEED),
    HUMAN_SWING_SPIKE,
  );
}

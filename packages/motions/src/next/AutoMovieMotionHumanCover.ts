import { HumanCover as HumanCoverLaw } from "../lexicon/internal/HumanCover";

/**
 * Moving against a cover: peeking, sidling, a window and a breach, with the
 * back or the chest against the wall.
 *
 * Laws and helpers, each the shipped function under the family name:
 *
 * - `cover`: Moving in cover along staged walls and doors: a corner peek, a wall
 *   sidle, a crouched pass under a window and a door breach, each planned
 *   against the named prop (`planCover`).
 *
 * A member here is the shipped law, preset or row itself, bound to its owner by
 * `typeof` and never wrapped, so its parameters, units, frames and refusals are
 * those its own comment states. The family's shared model and each law's
 * parameters are declared by {@link IAutoMovieMotionHumanCover} in
 * `@automovie/interface`.
 */
export namespace AutoMovieMotionHumanCover {
  /**
   * Registers `cover.moveInCover` to play a corner peek, a sidle along a wall,
   * a crouched passage under a window, or a door action on a staged prop.
   *
   * Use `IAutoMovieMotionHumanCover.IParams` from `@automovie/interface` to
   * select the move. A sidle stops `along` metres from the face's centre,
   * positive toward its right end as viewed from the front. The torso faces
   * away from the wall by default. Set `against: "chest"` to face it. The
   * clearance from the wall is `offset` metres, or `cover.offset` (0.05 m). A
   * window passage follows the wall below the `sill` affordance, with
   * `cover.sillMargin` (0.05 m) of head clearance. Both moves retain the
   * travelling base's footfall events, plants and gait timing variation.
   *
   * A missing, moving or empty wall face is refused on `face`. Use a fixed prop
   * with a named face that declares a positive width. A sidle whose `along`
   * lies beyond the face's end is refused on `along`. A window whose sill is
   * missing or too low is refused on `window`. Stage a higher sill or author
   * the passage as a different movement.
   */
  export import cover = HumanCoverLaw;
}

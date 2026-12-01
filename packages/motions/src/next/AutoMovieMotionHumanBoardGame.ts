/**
 * Tabletop handling composed from pickups and placements: a chess move with its
 * capture, a deal round the seats, cards laid face up, a shuffle's two held
 * packets joined, a chip stack pushed to the pot and a die released onto the
 * table. Every prop keeps its own subject from start to rest, and each step
 * hands it from its support to the hand and from the hand to its next support,
 * so one owner holds it at every instant. A seat or square beyond the arm is
 * refused with its distance. No timing is defined by the family: each prop
 * takes the pickup and the placement laws' own (provisional: no study of
 * tabletop speeds).
 *
 * A member here is the shipped law, preset or row itself, typed by its public
 * contract and never wrapped, so its parameters, units, frames and refusals are
 * those its own comment states. Each law's parameters are declared by
 * {@link IAutoMovieMotionHumanTabletop} in `@automovie/interface`.
 */
export namespace AutoMovieMotionHumanBoardGame {
}

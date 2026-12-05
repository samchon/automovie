/**
 * The angle the offer's searches resolve an arm's turn to, degrees: a tenth
 * of a degree, finer than the film's angular refinement
 * (`AutoMovieEngineFilmTolerance.REFINEMENT_ANGLE`, 0.5) because the clasp
 * chosen at the meeting is not continuous in it: resolved to 0.5 degrees, two
 * m-average partners' clasp in `test_sdk_motion_compose` put one ring finger
 * 20.9 mm into the other's hand, against none at 0.1.
 */
export const HANDSHAKE_OFFER_RESOLUTION: number = 0.1;

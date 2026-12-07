/**
 * The initial bound on x in TOPP-RA's backward pass (`m_initXBound`,
 * algorithm.hpp line 167): TOPP-RA's own, which keeps the stage programs away
 * from the numerical trouble of very large x (toppra issue 156).
 */
export const HUMAN_PATH_PARAMETERIZATION_INITIAL_X: Readonly<[number, number]> =
  [0, 100];

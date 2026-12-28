/**
 * Full binary primitive polynomials and initial odd numerators of the Sobol
 * dimensions after the first, whose directions are the inverse powers of two.
 *
 * Joe and Kuo, SIAM J. Sci. Comput. 30 (2008), 2635–2654, from
 * https://web.maths.unsw.edu.au/~fkuo/sobol/new-joe-kuo-6.21201
 * A design with more controls takes further rows of that file.
 */
export const SOBOL_DIRECTIONS: readonly (readonly [number, readonly number[]])[] = [
  [3, [1]],
  [7, [1, 3]],
  [11, [1, 3, 1]],
  [13, [1, 1, 1]],
  [19, [1, 1, 3, 3]],
];

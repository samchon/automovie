/**
 * Part of the tolerance by which two solids may move against each other while their points are
 * followed. On a surface of the radius `r` a way `m` leaves an error of `m^2 / 2r`, so 1/16 of the
 * tolerance or less wherever the radius is at least half of the tolerance.
 */
export const FOLLOWED: number = 1 / 4;

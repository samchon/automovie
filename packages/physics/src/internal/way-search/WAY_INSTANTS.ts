/**
 * Equal parts of the interval at whose bounds a way is read.
 *
 * A share of the time and no number of seconds, so a slow and a fast movement are read
 * at the same poses. A way that keeps all gaps there is read once more halfway between
 * them, because conditions at neighbouring instants can bend it sharply in between. It is
 * a filter: a proof follows the found way.
 */
export const WAY_INSTANTS: number = 200;

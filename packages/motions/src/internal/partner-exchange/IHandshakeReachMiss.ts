/**
 * A meeting missed, and by which bound.
 */
export type IHandshakeReachMiss = IMiss2 | IMiss3 | IMiss4 | IMiss5 | IMiss6;

/**
 * The record of `IMiss6`'s site.
 */
interface IMiss6 {
  bound: "pump";
  gap: number;
  partner: MissPartner;
  distance: number;
  reach: number;
  flexed: number;
}

/**
 * The alternatives of `MissPartner`'s site.
 */
type MissPartner = 0 | 1;

/**
 * The record of `IMiss5`'s site.
 */
interface IMiss5 {
  bound: "far";
  gap: number;
  elbows: number;
  forearms: number;
}

/**
 * The record of `IMiss4`'s site.
 */
interface IMiss4 {
  bound: "chests";
  gap: number;
  chests: number;
}

/**
 * The record of `IMiss3`'s site.
 */
interface IMiss3 {
  bound: "cross";
  gap: number;
}

/**
 * The record of `IMiss2`'s site.
 */
interface IMiss2 {
  bound: "apart";
  gap: number;
}

import { HUMAN_SWORD_THIRDS } from "./HUMAN_SWORD_THIRDS";

/**
 * Where a cut lands, as a share of the held thing's edge from its end by the
 * hand (`IAutoMovieMotionHumanStrikingHeld.ITool.span`): the centre of percussion of a uniform bar
 * swung about that end, two thirds of it, where the blow leaves no shock in
 * the hand (`I / (m d)` with `I = m L^2 / 3` and `d = L / 2`); and where a
 * parry first receives, as a share of the blade's length from the hand: the
 * forte's middle (`THIRDS`). A thing that declares no edge lands a cut with
 * its working point.
 */
export const HUMAN_SWORD_LANDS: Readonly<Record<LANDSEntryItem, number>> = {
  cut: 2 / 3,
  parry: HUMAN_SWORD_THIRDS[0],
};

/**
 * The alternatives of `LANDSEntryItem`'s site.
 */
type LANDSEntryItem = "cut" | "parry";

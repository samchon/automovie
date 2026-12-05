import type { IHumanFirearmReadyReady } from "./IHumanFirearmReadyReady";

/**
 * The ready positions' regions, from doctrine where it gives a number.
 *
 * Low ready: the muzzle 30 to 45 degrees below level (US Army TC 3-22.9,
 * 2016, para 6-19, the rifle's low ready; the handgun's at about 45: LAPD
 * Handgun Instructor Training School 2022, p. 19; UN FPU Firearms Basic 2015,
 * p. 46), the arms extended about 45 degrees down from the body (USMC MCRP
 * 3-01B, sect. 3015a), the hands at belt to lower-abdomen height (UN 2015, p.
 * 46, photograph). High ready, the muzzle up: at least 45 degrees above level
 * (TC 3-22.9, para 6-23), the hand up to about shoulder level with the elbow
 * bent (MCRP 3-01B, sect. 3016b). No source gives the hand's distance ahead
 * of the chest, the high ready's greatest elevation or a roll about the bore:
 * those bounds are provisional (0.3 to 0.5 of the arm ahead up high, 0.4 to
 * 0.75 down low, at most 75 degrees up, 30 degrees of roll either way).
 */
export const HUMAN_FIREARM_READY_READY: Readonly<Record<READYEntryItem, IHumanFirearmReadyReady>> = {
  lowReady: {
    elevation: [-45, -30, -45],
    roll: 30,
    ahead: [0.4, 0.75, 0.4],
    rise: [-0.5, -0.2, -0.3],
  },
  highReady: {
    elevation: [45, 75, (Math.atan2(0.85, 0.5) * 180) / Math.PI],
    roll: 30,
    ahead: [0.3, 0.5, 0.4],
    rise: [0, null, 0],
  },
};

/**
 * The alternatives of `READYEntryItem`'s site.
 */
type READYEntryItem = "lowReady" | "highReady";

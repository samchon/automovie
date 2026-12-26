import { assure } from "./assure";

/** When the feet of a walker stand in a pass. */
interface IWalkerGait {
  /** Share of the pass at which each foot comes down, by leg. */
  readonly phases: readonly number[];

  /** Share of the pass for which it then stands. */
  readonly stance: number;

  /** Seconds of a pass. Whatever the share is, a foot has 0.4 s for its swing. */
  readonly period: number;
}

/**
 * The order of the feet with which a walker on 2, 4 or 6 legs bears a trunk that goes evenly.
 *
 * Four feet take turns one by one, each front foot after the rear one of its side, so three of
 * them always stand around the trunk. Six feet take turns in two groups of three. Of two feet one
 * stands alone, so its sole has to reach below the trunk.
 */
export function walkerGait(legs: number): IWalkerGait {
  const gait: IWalkerGait | undefined = GAITS.get(legs);
  assure(gait, `no gait on ${legs} legs`);
  return gait;
}

const GAITS: ReadonlyMap<number, IWalkerGait> = new Map([
  [2, { phases: [0, 0.5], stance: 0.6, period: 1 }],
  [4, { phases: [0.25, 0.75, 0, 0.5], stance: 0.8, period: 2 }],
  [6, { phases: [0, 0.5, 0.5, 0, 0, 0.5], stance: 0.6, period: 1 }],
]);

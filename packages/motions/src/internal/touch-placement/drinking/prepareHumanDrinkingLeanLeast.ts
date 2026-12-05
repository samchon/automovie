import { HUMAN_DRINKING_LEAN_MOST } from "./HUMAN_DRINKING_LEAN_MOST";
import { HUMAN_DRINKING_LEAN_STEP } from "./HUMAN_DRINKING_LEAN_STEP";

/**
 * The least lean an attempt admits, in STEP degrees up to MOST:
 * every COARSE degrees first, then every step from the bracket's low
 * end up to the coarse lean that admitted, which returns the least admitting
 * lean when admission holds at every lean above the least one inside the
 * bracket.
 *
 * A coarse lean may fail only because the hand cannot turn the vessel to it:
 * its arm drinks, but a joint of the wrist stands at its range's end and
 * holds the vessel's axis some degrees off the asked one. That hand holds one
 * axis whatever lean is asked, so the miss falls a degree for each degree of
 * lean and is zero at the coarse lean plus the miss (measured on a held
 * glass: 54.7, 38.9, 25.0 and 10.2 degrees off at leans of 15, 30, 45 and 60,
 * so 69.7, 68.9, 70.0 and 70.2). Once two coarse leans in a row place that
 * zero within a step of each other, the grid's leans within a step of it are
 * tried at once, nearest it first: the window an arm is admitted in is two
 * steps wide and may hold no coarse lean, and past it the miss grows again,
 * so the coarse walk alone steps over it.
 * Parameter attempt: One lean's admission, from the lean and what the attempts
 * before it kept: its answer, or none, the least miss of the vessel's axis
 * among the arms it tried that drink, degrees (none when no arm it tried
 * drinks), and what it keeps.
 * Returns: The search, from what is kept before its first attempt, of the
 * answer at the least lean admitted, none when no lean tried admits, and what
 * the last attempt kept.
 */
export function prepareHumanDrinkingLeanLeast<T, K>(
  attempt: (lean: number, kept: K) => IAttempt<T, K>,
): (kept: K) => { found: T | undefined; kept: K } {
  return (first: K): { found: T | undefined; kept: K } => {
    const tried: number[] = [];
    let kept: K = first;
    let before: number | undefined;
    for (
      let coarse: number = 0;
      coarse <= HUMAN_DRINKING_LEAN_MOST + 1e-9;
      coarse += HUMAN_DRINKING_LEAN_COARSE
    ) {
      if (tried.includes(coarse)) continue;
      tried.push(coarse);
      const at: IAttempt<T, K> = attempt(coarse, kept);
      kept = at.kept;
      if (at.found === undefined) {
        const miss: number | undefined = at.miss;
        if (miss === undefined || miss <= HUMAN_DRINKING_LEAN_STEP) {
          before = undefined;
          continue;
        }

        // The zero is trusted only when two coarse leans in a row place it
        // within a step of each other: that is what a miss falling a degree
        // a degree of lean gives, and a hand that misses for another reason
        // costs no attempt beyond the coarse ones.
        const exact: number = coarse + miss;
        const agreed: boolean =
          before !== undefined &&
          Math.abs(exact - before) <= HUMAN_DRINKING_LEAN_STEP;
        before = exact;
        if (!agreed) continue;

        // The grid's lean nearest the zero first: a hand at its joint's end
        // shows the vessel at the zero's lean whatever is asked, so the lean
        // asked nearest it is the one the hand holds as asked, and a lean a
        // step short of it only adds that step to the goal's own miss (the
        // vessel's point then stands off its region by the miss times its
        // distance from the wrist, which the arm's plan cannot close).
        const window: number[] = [];
        for (
          let fine: number =
            Math.ceil(
              (exact - HUMAN_DRINKING_LEAN_STEP) / HUMAN_DRINKING_LEAN_STEP -
                1e-9,
            ) * HUMAN_DRINKING_LEAN_STEP;
          fine <=
          Math.min(HUMAN_DRINKING_LEAN_MOST, exact + HUMAN_DRINKING_LEAN_STEP) +
            1e-9;
          fine += HUMAN_DRINKING_LEAN_STEP
        )
          if (fine > coarse && !tried.includes(fine)) window.push(fine);
        window.sort(
          (a: number, b: number): number =>
            Math.abs(a - exact) - Math.abs(b - exact) || a - b,
        );
        for (const fine of window) {
          tried.push(fine);
          const reached: IAttempt<T, K> = attempt(fine, kept);
          kept = reached.kept;
          if (reached.found !== undefined)
            return { found: reached.found, kept };
        }
        continue;
      }
      for (
        let fine: number = Math.max(
          0,
          coarse - HUMAN_DRINKING_LEAN_COARSE + HUMAN_DRINKING_LEAN_STEP,
        );
        fine < coarse - 1e-9;
        fine += HUMAN_DRINKING_LEAN_STEP
      ) {
        if (tried.includes(fine)) continue;
        const finer: IAttempt<T, K> = attempt(fine, kept);
        kept = finer.kept;
        if (finer.found !== undefined) return { found: finer.found, kept };
      }
      return { found: at.found, kept };
    }
    return { found: undefined, kept };
  };
}

/**
 * The step between the leans the walk tries first, degrees, inside whose
 * first admitting bracket it tries every STEP (provisional).
 */
const HUMAN_DRINKING_LEAN_COARSE: number = 15;

/**
 * One lean's admission: its answer, the least miss of the arms it tried and
 * what it keeps for the next.
 */
interface IAttempt<T, K> {
  found: T | undefined;
  miss: number | undefined;
  kept: K;
}

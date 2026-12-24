/**
 * Draw nodes to a constraint that contact keeps them from at once.
 *
 * Codim-IPC 9c6cbe3a (Apache-2.0), `Library/FEM/Shell/IMPLICIT_EULER.h`, from
 * `DBCStiff`: a penalty per mass, doubled whenever the step comes near its
 * tolerance while less than 99 % of the way is done. Three Newton steps past the
 * thirtieth that close no more show the way blocked, the source's `stopMDBC`
 * "for character garment anim".
 *
 * @param gap Root of the summed squared distances still to go.
 */
export function approachGarmentTarget(gap: () => number): {
  /** Multiple of a node's mass, as a spring in the step's energy. */
  penalty: () => number;
  /** The `gate` of a descent. */
  gate: (iteration: number, near: boolean) => boolean | null;
  stalled: () => boolean;
} {
  const start: number = gap();
  const shares: number[] = [];
  let penalty: number = FIRST;
  let stalled: boolean = false;
  return {
    penalty: (): number => penalty,
    stalled: (): boolean => stalled,
    gate: (iteration, near): boolean | null => {
      const share: number = 1 - gap() / start;
      if (share >= MET) return true;
      shares.push(share);
      if (shares.length > 4) shares.shift();
      stalled = iteration >= 30 &&
        shares.every((one, i) => i === 0 || Math.abs(one - shares[i - 1]!) < STALLED);
      if (stalled) return true;
      if (!near || penalty >= LAST) return false;
      penalty *= 2;
      return null;
    },
  };
}
/** First penalty that draws nodes to a constraint, in multiples of their inertia, `DBCStiff`. */
const FIRST: number = 1e6;
/** The penalty doubles while it lies below this. */
const LAST: number = 1e8;
/** Share of the way at which the constraint counts as met, `progress`. */
const MET: number = 0.99;

/** Change of that share over a Newton step below which the way is blocked, `stopMDBC`. */
const STALLED: number = 0.001;

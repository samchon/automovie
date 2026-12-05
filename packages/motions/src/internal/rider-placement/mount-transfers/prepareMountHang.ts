import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";
import {
  prepareCoupledMount,
  type IPrepareCoupledMountResult,
  preparePrepareCoupledMountFoothold,
} from "./prepareCoupledMount";
import type { IPrepareMountMaterialSeatContext } from "./prepareMountMaterialSeat";
import type { IPrepareMountHangResult } from "./IPrepareMountHangResult";
import { prepareMountHangSwing } from "./prepareMountHangSwing";

/**
 * Hang each iron where its rider's leg puts it, then fit the seated key in the
 * irons as hung. An iron hangs on its leather (`EquineStirrup`): its tread
 * rides, through the iron's level, a swing hinge where the leather
 * leaves the barrel. A rider's foot rests in its iron against the horse's
 * side, so the leg carries the iron out from the barrel exactly as far as the
 * level foot needs to bear on its tread clear of the barrel and the tack: each
 * side's swing is the least within its hinge's travel at which the tread
 * admits that foot (`prepareCoupledMount.prepareFoothold`), found by bisection on
 * the material re-read at each swing. The coupled fit then seats the rider in
 * the irons as hung. A seat whose irons do not hang is fitted as it stands.
 * Parameter body: The rider.
 * Parameter support: The mount's material at its present travels.
 * Parameter preferred: The settled posture, with the admitted seat root.
 * Parameter rebind: The mount's material re-read with stated travels set.
 * Returns: The seated key and the travels it hangs the irons at, or why the
 * irons cannot be hung for this rider.
 */
export function prepareMountHang(
  body: IAutoMovieMotionHumanBody,
  support: IPrepareMountMaterialSeatContext,
  preferred: IAutoMovieMotionHumanPosture,
  rebind: (
    state: Readonly<Record<string, number>>,
  ) => IPrepareMountMaterialSeatContext | undefined,
): IPrepareMountHangResult {
  const swings: Record<AutoMovieHumanSide, IAutoMovieAffordance | undefined> = {
    left: prepareMountHangSwing(
      support.affordances,
      support.treads.left.affordance.id,
    ),
    right: prepareMountHangSwing(
      support.affordances,
      support.treads.right.affordance.id,
    ),
  };
  if (swings.left === undefined || swings.right === undefined) {
    const seated: IPrepareCoupledMountResult = prepareCoupledMount(
      body,
      support,
      preferred,
    );
    return seated.success
      ? {
          success: true,
          value: {
            key: seated.value,
            state: {},
            irons: { left: [], right: [] },
          },
        }
      : seated;
  }

  const state: Record<string, number> = {};
  for (const side of SIDES) {
    const swing: IAutoMovieAffordance = swings[side]!;
    function material(travel: number): IPrepareMountMaterialSeatContext | undefined {
      return rebind({ ...state, [swing.id]: travel });
    }
    const most: number = swing.travel ?? 0;
    const rest: IPrepareMountMaterialSeatContext | undefined = material(0);
    if (rest === undefined)
      return { success: false, reason: "the hung irons have no material seat" };
    const foothold = preparePrepareCoupledMountFoothold(body, preferred, side);
    if (foothold(rest)) {
      state[swing.id] = 0;
      continue;
    }
    function bears(travel: number): boolean {
      const observed: IPrepareMountMaterialSeatContext | undefined = material(
        travel,
      );
      return observed !== undefined && foothold(observed);
    }
    if (!bears(most))
      return {
        success: false,
        reason: `the ${side} iron gives its foot no bearing foothold within its ${most} degree swing from the barrel`,
      };
    let low: number = 0;
    let high: number = most;
    for (let step: number = 0; step < BISECTIONS; ++step) {
      const middle: number = (low + high) / 2;
      if (bears(middle)) high = middle;
      else low = middle;
    }
    state[swing.id] = high;
  }
  const hung: IPrepareMountMaterialSeatContext | undefined = rebind(state);
  if (hung === undefined)
    return { success: false, reason: "the hung irons have no material seat" };
  const seated: IPrepareCoupledMountResult = prepareCoupledMount(
    body,
    hung,
    preferred,
  );
  return seated.success
    ? {
        success: true,
        value: {
          key: seated.value,
          state,
          irons: { left: [swings.left.id], right: [swings.right.id] },
        },
      }
    : seated;
}

/**
 * Halvings of the swing's travel: twelve leave its 35 degrees at under a
 * hundredth of a degree, a few hundredths of a millimetre at the tread.
 */
const BISECTIONS: number = 12;

/**
 * The two sides, near first.
 */
const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];

export { preparePrepareMountHangDrive } from "./preparePrepareMountHangDrive";

export { prepareMountHangSwing } from "./prepareMountHangSwing";

export type { IPrepareMountHangResult } from "./IPrepareMountHangResult";

export type { IPrepareMountHangHung } from "./IPrepareMountHangHung";

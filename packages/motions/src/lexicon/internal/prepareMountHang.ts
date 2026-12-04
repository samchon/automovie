import { AutoMovieEngineMotionSampling } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionPropDrive,
  IAutoMovieResult,
} from "@automovie/interface";

import { prepareCoupledMount } from "./prepareCoupledMount";
import type { prepareMountMaterialSeat } from "./prepareMountMaterialSeat";

/*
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
  support: prepareMountMaterialSeat.IContext,
  preferred: IAutoMovieMotionHumanPosture,
  rebind: (
    state: Readonly<Record<string, number>>,
  ) => prepareMountMaterialSeat.IContext | undefined,
): prepareMountHang.IResult {
  const swings: Record<AutoMovieHumanSide, IAutoMovieAffordance | undefined> = {
    left: prepareMountHang.swing(
      support.affordances,
      support.treads.left.affordance.id,
    ),
    right: prepareMountHang.swing(
      support.affordances,
      support.treads.right.affordance.id,
    ),
  };
  if (swings.left === undefined || swings.right === undefined) {
    const seated: prepareCoupledMount.IResult = prepareCoupledMount(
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
    function material(travel: number): prepareMountMaterialSeat.IContext | undefined {
      return rebind({ ...state, [swing.id]: travel });
    }
    const most: number = swing.travel ?? 0;
    const rest: prepareMountMaterialSeat.IContext | undefined = material(0);
    if (rest === undefined)
      return { success: false, reason: "the hung irons have no material seat" };
    const foothold = prepareCoupledMount.prepareFoothold(body, preferred, side);
    if (foothold(rest)) {
      state[swing.id] = 0;
      continue;
    }
    function bears(travel: number): boolean {
      const observed: prepareMountMaterialSeat.IContext | undefined = material(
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
  const hung: prepareMountMaterialSeat.IContext | undefined = rebind(state);
  if (hung === undefined)
    return { success: false, reason: "the hung irons have no material seat" };
  const seated: prepareCoupledMount.IResult = prepareCoupledMount(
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

/*
 * The hung irons' seated key.
 */
export namespace prepareMountHang {
  /*
   * An iron's swing driven from one travel to another over a window of an
   * action, on the minimum-jerk share, held at its end: how a foot carries
   * its iron out as it comes into it and lets it hang back as it leaves.
   * Parameter prop: The mount's subject.
   * Parameter articulation: The swing's id.
   * Parameter window: The window's first and last action seconds.
   * Parameter duration: The action's seconds.
   * Parameter travel: The travel at the window's start and at its end.
   * Returns: The drive.
   */
  export function prepareDrive(
    prop: string,
    articulation: string,
    window: readonly [number, number],
    duration: number,
    travel: readonly [number, number],
  ): IAutoMovieMotionPropDrive {
    const [start, end]: readonly [number, number] = window;
    const span: number = end - start;
    const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
      AutoMovieEngineMotionSampling.prepareMinimumJerk();
    const [from, to]: readonly [number, number] = travel;
    const delta: number = to - from;
    return {
      prop,
      articulation,
      start: start / duration,
      end: Math.max(start, end) / duration,
      travel: (t: number): number =>
        from +
        delta *
          (span > 0
            ? share(Math.min(1, Math.max(0, (t - start) / span)))
            : 1),
    };
  }

  /*
   * The swing a tread hangs from: the first independent hinge up the tread's
   * chain of `rides`, past the iron's level, which follows the swing.
   * Parameter affordances: The mount's contacts.
   * Parameter tread: The tread's contact id.
   * Returns: The swing hinge, or undefined for a tread that does not hang.
   */
  export function swing(
    affordances: readonly IAutoMovieAffordance[],
    tread: string,
  ): IAutoMovieAffordance | undefined {
    let found: IAutoMovieAffordance | undefined = articulation(
      affordances,
      declared(affordances, tread)?.rides,
    );
    while (
      found !== undefined &&
      (found.follows !== undefined || articulation(affordances, found.rides))
    )
      found = articulation(affordances, found.rides);
    return found;
  }

  /*
   * The seated key and the irons' travels, or why they cannot be hung.
   */
  export type IResult = IAutoMovieResult<IHung>;

  /*
   * A seated key in irons hung for its legs.
   */
  export interface IHung {
    /*
     * The seated posture and its feet's goals on the hung treads.
     */
    key: prepareCoupledMount.IKey;

    /*
     * Each hanging iron's swing, degrees, by articulation id; none for irons
     * that do not hang.
     */
    state: Readonly<Record<string, number>>;

    /*
     * Each side's hanging iron's articulation ids, which `state` holds; none
     * for irons that do not hang.
     */
    irons: Readonly<Record<AutoMovieHumanSide, readonly string[]>>;
  }
}

/*
 * Halvings of the swing's travel: twelve leave its 35 degrees at under a
 * hundredth of a degree, a few hundredths of a millimetre at the tread.
 */
const BISECTIONS: number = 12;

/*
 * The two sides, near first.
 */
const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];

/*
 * A named hinge, or undefined for any other or missing affordance.
 */
function articulation(
  affordances: readonly IAutoMovieAffordance[],
  id: string | undefined,
): IAutoMovieAffordance | undefined {
  const found: IAutoMovieAffordance | undefined =
    id === undefined ? undefined : declared(affordances, id);
  return found?.kind === "hinge" ? found : undefined;
}

/*
 * The affordance first declared under an id.
 */
function declared(
  affordances: readonly IAutoMovieAffordance[],
  id: string,
): IAutoMovieAffordance | undefined {
  return affordances.find((a: IAutoMovieAffordance): boolean => a.id === id);
}

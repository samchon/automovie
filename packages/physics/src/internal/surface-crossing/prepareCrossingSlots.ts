import type { AutoMoviePhysicsSurfaceCrossing } from "../../services/AutoMoviePhysicsSurfaceCrossing";
import type { ICrossingForm } from "./ICrossingForm";
import type { ICrossingSlot } from "./ICrossingSlot";
import { measureCrossingExtent } from "./measureCrossingExtent";
import { prepareCrossingForm } from "./prepareCrossingForm";

/**
 * Take parts into a session, where parts that state the same arrays share what is made of them,
 * so a crowd of one shape costs one form.
 *
 * @returns A function that fills a slot with a part, or makes a new one for it.
 */
export function prepareCrossingSlots(): (
  source: AutoMoviePhysicsSurfaceCrossing.IPart,
  slot?: ICrossingSlot,
) => ICrossingSlot {
  interface IShared {
    readonly extent: Float64Array;
    readonly form: () => ICrossingForm;
  }
  const shared: Map<ArrayLike<number>, Map<ArrayLike<number>, IShared>> = new Map();
  function share({ positions, indices }: AutoMoviePhysicsSurfaceCrossing.IPart): IShared {
    let held: Map<ArrayLike<number>, IShared> | undefined = shared.get(positions);
    if (held === undefined) shared.set(positions, (held = new Map()));
    let one: IShared | undefined = held.get(indices);
    if (one === undefined) {
      let form: ICrossingForm | undefined;
      one = {
        extent: measureCrossingExtent(positions, indices),
        form: (): ICrossingForm => (form ??= prepareCrossingForm(positions, indices)),
      };
      held.set(indices, one);
    }
    return one;
  }
  return (source, slot): ICrossingSlot => {
    const { extent, form }: IShared = share(source);
    const stated = {
      source,
      form,
      extent,
      local: source.positions,
      error: source.error,
      part: null,
      posed: false,
    };
    return slot === undefined
      ? { ...stated, place: new Float64Array(12), box: new Float64Array(6), leaf: null }
      : Object.assign(slot, stated);
  };
}

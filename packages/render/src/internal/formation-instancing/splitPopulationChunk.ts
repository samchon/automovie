import type {
  IAutoMoviePopulationChunk,
  IAutoMoviePopulationSlot,
} from "@automovie/interface";

/**
 * Split the drawn members of a chunk by the prototype that they show and by
 * handedness, since one batch has one front face. A hero and a hidden member are
 * left out, and so is a flat one, which goes to `tellFlat`.
 */
export function splitPopulationChunk<Prototype extends { readonly id: string }>(
  { start, count }: Pick<IAutoMoviePopulationChunk, "start" | "count">,
  prototypes: readonly Prototype[],
  read: (slot: number) => IAutoMoviePopulationSlot,
  tellFlat: (slot: IAutoMoviePopulationSlot) => void,
): { prototype: Prototype; mirrored: boolean; slots: IAutoMoviePopulationSlot[] }[] {
  const direct: Map<string, IAutoMoviePopulationSlot[]> = new Map();
  const mirrored: Map<string, IAutoMoviePopulationSlot[]> = new Map();
  for (let index: number = start; index < start + count; ++index) {
    const slot: IAutoMoviePopulationSlot = read(index);
    if (slot.actor !== null || !slot.visible) continue;
    const { x, y, z } = slot.scale3;
    if (x === 0 || y === 0 || z === 0) {
      tellFlat(slot);
      continue;
    }
    // Signs, because the product of three small scales can vanish.
    const side: typeof direct =
      ((x < 0) !== (y < 0)) !== (z < 0) ? mirrored : direct;
    const slots: IAutoMoviePopulationSlot[] | undefined = side.get(
      slot.prototype,
    );
    if (slots === undefined) side.set(slot.prototype, [slot]);
    else slots.push(slot);
  }
  return prototypes.flatMap((prototype) =>
    [direct, mirrored].flatMap((side) => {
      const slots: IAutoMoviePopulationSlot[] | undefined = side.get(
        prototype.id,
      );
      return slots === undefined
        ? []
        : [{ prototype, mirrored: side === mirrored, slots }];
    }),
  );
}

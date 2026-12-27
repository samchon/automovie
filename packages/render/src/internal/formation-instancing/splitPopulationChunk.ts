import type {
  IAutoMoviePopulationChunk,
  IAutoMoviePopulationSlot,
} from "@automovie/interface";

/**
 * Split the drawn members of a chunk by the prototype that they show and by
 * handedness, since one batch has one front face. A hero and a hidden member are
 * left out, and so is a flat one, which goes to `tellFlat`. Transparent
 * members need sortable draws of their own, in slot order for depth ties.
 *
 * @reference [three.js WebGLRenderLists](https://github.com/mrdoob/three.js/blob/r187/src/renderers/webgl/WebGLRenderLists.js) sorts by draw depth and object ID.
 */
export function splitPopulationChunk<Prototype extends { readonly id: string }>(
  { start, count }: Pick<IAutoMoviePopulationChunk, "start" | "count">,
  prototypes: readonly Prototype[],
  ordered: ReadonlyMap<string, Prototype>,
  read: (slot: number) => IAutoMoviePopulationSlot,
  tellFlat: (slot: IAutoMoviePopulationSlot) => void,
): { prototype: Prototype; mirrored: boolean; slots: IAutoMoviePopulationSlot[] }[] {
  const direct: Map<string, IAutoMoviePopulationSlot[]> = new Map();
  const mirrored: Map<string, IAutoMoviePopulationSlot[]> = new Map();
  const separate: { prototype: Prototype; mirrored: boolean; slots: IAutoMoviePopulationSlot[] }[] = [];
  for (let index: number = start; index < start + count; ++index) {
    const slot: IAutoMoviePopulationSlot = read(index);
    if (slot.actor !== null || !slot.visible) continue;
    const { x, y, z } = slot.scale3;
    if (x === 0 || y === 0 || z === 0) {
      tellFlat(slot);
      continue;
    }
    // Signs, because the product of three small scales can vanish.
    const reflected: boolean = ((x < 0) !== (y < 0)) !== (z < 0);
    const prototype: Prototype | undefined = ordered.get(slot.prototype);
    if (prototype !== undefined) {
      separate.push({ prototype, mirrored: reflected, slots: [slot] });
      continue;
    }
    const side: typeof direct = reflected ? mirrored : direct;
    const slots: IAutoMoviePopulationSlot[] | undefined = side.get(
      slot.prototype,
    );
    if (slots === undefined) side.set(slot.prototype, [slot]);
    else slots.push(slot);
  }
  const batches = prototypes.flatMap((prototype) =>
    [direct, mirrored].flatMap((side) => {
      const slots: IAutoMoviePopulationSlot[] | undefined = side.get(
        prototype.id,
      );
      return slots === undefined
        ? []
        : [{ prototype, mirrored: side === mirrored, slots }];
    }),
  );
  return separate.length ? batches.concat(separate) : batches;
}

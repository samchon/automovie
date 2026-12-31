import type { ICollisionPartSurface } from "../collision-inspection/ICollisionPartSurface";
import type { IHeldMotionStart } from "./IHeldMotionStart";
import type { ILayerState } from "./ILayerState";
import type { StrayingReader } from "./StrayingReader";

/**
 * Whether a held check of the same two instants was made of another surface or another way of a
 * part, so that nothing decided with it holds any longer.
 *
 * Equal places at both ends do not tell this. The mesh, its triangles and its straying have to
 * be the same ones too. A smaller straying is another way as much as a larger one.
 *
 * @param last The layer at the drawn instant of the present check.
 * @param strays The straying of the present check.
 */
export function isHeldPartChanged(
  held: IHeldMotionStart,
  last: ILayerState,
  strays: StrayingReader,
  id: string,
): boolean {
  const first: ILayerState | undefined = held.instant.layers.get(last.layerId);
  const before: ILayerState | undefined = held.end.layers.get(last.layerId);
  if (first === undefined || before === undefined) return true;
  const then: ICollisionPartSurface | undefined = before.collected.surfaces.get(id);
  const now: ICollisionPartSurface | undefined = last.collected.surfaces.get(id);
  return (
    then?.drawn !== now?.drawn ||
    then?.rigidSnapshot?.topology !== now?.rigidSnapshot?.topology ||
    held.strays(first, before, id) !== strays(first, last, id)
  );
}

import type { AutoMovieRenderInspection } from "../../scene/inspection/AutoMovieRenderInspection";
import type { ICollisionPartSurface } from "../collision-inspection/ICollisionPartSurface";
import type { ILayerState } from "./ILayerState";
import type { StrayingReader } from "./StrayingReader";

/**
 * Ask the host once for each part and span of one observation how far the part strays.
 *
 * Only a rigid surface that one mesh draws with the same triangles at both instants is asked
 * for. Of a surface that deforms, is replaced or is no mesh of the scene nothing is known.
 */
export function prepareStrayingReader(
  measure: AutoMovieRenderInspection.IPlacedSceneCollisionMotionProps["straying"],
): StrayingReader {
  if (measure === undefined) return (): number => Infinity;
  const known: Map<ILayerState, Map<ILayerState, Map<string, number>>> = new Map();
  return (first, last, id): number => {
    let ends: Map<ILayerState, Map<string, number>> | undefined = known.get(first);
    if (ends === undefined) known.set(first, (ends = new Map()));
    let parts: Map<string, number> | undefined = ends.get(last);
    if (parts === undefined) ends.set(last, (parts = new Map()));
    let straying: number | undefined = parts.get(id);
    if (straying === undefined)
      parts.set(id, (straying = read(first, last, id)));
    return straying;
  };

  function read(first: ILayerState, last: ILayerState, id: string): number {
    const begin: ICollisionPartSurface | undefined = first.collected.surfaces.get(id);
    const end: ICollisionPartSurface | undefined = last.collected.surfaces.get(id);
    if (
      begin?.rigidSnapshot === undefined ||
      begin.drawn === undefined ||
      begin.drawn !== end?.drawn ||
      begin.rigidSnapshot.topology !== end.rigidSnapshot?.topology
    )
      return Infinity;
    const { topology, world } = begin.rigidSnapshot;
    return measure!({
      object: begin.drawn,
      ...(begin.slot === undefined ? {} : { slot: begin.slot }),
      bounds: topology.bounds,
      world,
      from: first.seconds,
      to: last.seconds,
    });
  }
}

import type {
  IAutoMovieMark,
  IAutoMovieMeshSectionChain,
} from "@automovie/interface";

import type { AutoMovieRenderInspection } from "../../scene/inspection/AutoMovieRenderInspection";
import type { IAutoMovieRenderSectionLayer } from "../../scene/inspection/IAutoMovieRenderSectionLayer";
import { INSPECTION_PALETTE } from "../inspection-identity/INSPECTION_PALETTE";
import type { ISectionCrossing } from "./ISectionCrossing";
import type { ISectionFrame } from "./ISectionFrame";
import { SECTION_CROSSING } from "./SECTION_CROSSING";
import { crossSectionLayers } from "./crossSectionLayers";
import { cutSectionLayer } from "./cutSectionLayer";
import { frameSection } from "./frameSection";
import { nameSectionLayer } from "./nameSectionLayer";

/**
 * Cut layers of any kind by any plane and draw the result as world marks: the
 * contours of each layer as lines in the plane, and each point where two layers
 * cross as a flagged point.
 */
export function markSectionLayers(
  { section, layers }: AutoMovieRenderInspection.IMarkSectionLayersProps,
): IAutoMovieMark[] {
  const frame: ISectionFrame = frameSection(section);
  function place([u, v]: readonly [number, number]): number[] {
    return [0, 1, 2].map((axis: number): number =>
      frame.origin[axis]! + u * frame.across[axis]! + v * frame.along[axis]!);
  }
  const cuts: IAutoMovieMeshSectionChain[][] = layers.map(
    (layer: IAutoMovieRenderSectionLayer): IAutoMovieMeshSectionChain[] =>
      cutSectionLayer(layer, frame),
  );
  return [
    ...cuts.flatMap((
      contours: IAutoMovieMeshSectionChain[],
      order: number,
    ): IAutoMovieMark[] => {
      const { layer }: IAutoMovieRenderSectionLayer = layers[order]!;
      return contours.map((
        { points, closed }: IAutoMovieMeshSectionChain,
      ): IAutoMovieMark => ({
        path: nameSectionLayer(layer),
        kind: nameSectionLayer(layer),
        label: `section of ${layer}`,
        color: INSPECTION_PALETTE.stage(order).color,
        shape: { type: "polyline", points: points.flatMap(place), closed },
        flagged: false,
        anchor: null,
      }));
    }),
    ...crossSectionLayers(cuts).map((
      { layers: pair, point }: ISectionCrossing,
      order: number,
    ): IAutoMovieMark => ({
      path: `${SECTION_CROSSING}/${layers[pair[0]]!.layer}/${layers[pair[1]]!.layer}/${order}`,
      kind: SECTION_CROSSING,
      label: "layer crossing",
      color: CROSSING,
      shape: { type: "points", points: place(point) },
      flagged: true,
      anchor: null,
    })),
  ];
}

/**
 * Colour of an unflagged crossing. Every crossing is flagged, so it only keeps
 * the kind's colour apart from the layers'.
 */
const CROSSING: number = 0x39ff14;

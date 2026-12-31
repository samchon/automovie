import type {
  IAutoMovieInspectionRequest,
  IAutoMovieInspectionTrail,
  IAutoMovieMark,
  IAutoMoviePlaybackLayer,
} from "@automovie/interface";

import type { AutoMovieRenderDraw } from "../../draw/AutoMovieRenderDraw";
import type { IAutoMovieRenderDrawScene } from "../../draw/IAutoMovieRenderDrawScene";
import { markInspectionTrails } from "../inspection-identity/markInspectionTrails";
import type { IDrawPlacement } from "./IDrawPlacement";
import { placeDrawLayer } from "./placeDrawLayer";
import { placePlannedLayer } from "./placePlannedLayer";
import { planDrawPicture } from "./planDrawPicture";
import { prepareDrawPlacementMarks } from "./prepareDrawPlacementMarks";

/**
 * Place the subject at a second as the shot its picture shows, after sampling
 * the trails the request asks for there, and return its own marks with those
 * trails' marks.
 *
 * `onPlaced` observes the settled scene with its placed entry. A placement
 * that reuses its standing seek (`IDrawPlacement.reusesPlacement`) keeps it
 * for a later pass at the same second and shot when no placement ran since.
 */
export async function placeDrawPlacementSecond(
  placement: IDrawPlacement,
  request: IAutoMovieInspectionRequest,
  seconds: number,
  preparedPlacement: Pick<IAutoMoviePlaybackLayer, "entry" | "shot"> | null | undefined,
  onPlaced?: (
    placed: Pick<IAutoMoviePlaybackLayer, "entry" | "shot"> | null,
    forget: () => void,
  ) => void,
  onTrails?: (trails: readonly IAutoMovieInspectionTrail[]) => void,
  onMarkFindings?: IAutoMovieRenderDrawScene.MarkReporter,
  place?: AutoMovieRenderDraw.IPreparedPicture["place"],
): Promise<IAutoMovieMark[]> {
  const { name, scene }: IDrawPlacement = placement;
  const readMarks: ReturnType<typeof prepareDrawPlacementMarks> =
    prepareDrawPlacementMarks(placement, request);
  const production = scene.production;
  const prior = placement.settled;
  const retained = prior && prior.production === production && prior.seeks === placement.seeks &&
    Object.is(prior.seconds, seconds) ? prior.planned : undefined;
  const planned = preparedPlacement === undefined
    ? (retained ?? planDrawPicture(name, scene, seconds).placed)
    : undefined;
  const placed = planned === undefined ? (preparedPlacement ?? null) : planned;
  const trails: IAutoMovieInspectionTrail[] =
    request.trail.length === 0 ? [] : await placement.trails(request, seconds);

  function forget(): void {
    placement.settled = null;
  }
  // A pass at the second and shot already standing keeps that placement when
  // no placement ran since: the subject and its soft props are exactly as the
  // standing seek left them, so the receipts are unchanged.
  const entry: number | null = placed?.entry ?? null;
  const shot: string | null = placed?.shot ?? null;
  const settled: IDrawPlacement["settled"] = placement.settled;
  // Trail sampling places the drawn second last, as its own plan places it.
  const sampled: boolean = request.trail.length !== 0 && place === undefined &&
    planned !== undefined && production === scene.production;
  if (
    sampled ||
    !placement.reusesPlacement ||
    settled === null ||
    settled.production !== production ||
    settled.seeks !== placement.seeks ||
    !Object.is(settled.seconds, seconds) ||
    settled.entry !== entry ||
    settled.shot !== shot
  ) {
    forget();
    if (place) await place(placed, seconds);
    else if (planned !== undefined && production === scene.production) {
      if (!sampled) await placePlannedLayer(scene, planned, seconds);
    } else await placeDrawLayer(name, scene, placed, seconds);
    if (placement.reusesPlacement && production === scene.production)
      placement.settled = {
        seconds, entry, shot, seeks: placement.seeks, production, planned: planned ?? undefined,
      };
  }
  onPlaced?.(placed && planned ? { ...placed } : placed, forget);
  const marks: IAutoMovieMark[] = [
    ...(readMarks?.(seconds, onMarkFindings) ?? []),
    ...markInspectionTrails(trails, seconds),
  ];
  if (trails.length !== 0) onTrails?.(trails);
  return marks;
}

import type {
  IAutoMovieFilmView,
  IAutoMovieInspectionDiagnostics,
  IAutoMovieProductionReader,
  IAutoMovieStagedMotion,
} from "@automovie/interface";
import type * as THREE from "three";

import { AutoMovieRenderPopulation } from "../../scene/formation/AutoMovieRenderPopulation";
import type { IAutoMovieRenderPopulationObject } from "../../scene/formation/IAutoMovieRenderPopulationObject";
import type { AutoMovieRenderInspection } from "../../scene/inspection/AutoMovieRenderInspection";
import type { preparePlacedPlay } from "../draw-session/preparePlacedPlay";
import { projectInspectionResult } from "../production-admission/projectInspectionResult";
import { restoreRenderModeState } from "../render-modes/restoreRenderModeState";
import type { IShotEffectPlacement } from "../shot-effects/IShotEffectPlacement";
import { findSharedPlay } from "./findSharedPlay";
import { isHeldAtOrigin } from "./isHeldAtOrigin";
import { prepareCarrierStraying } from "./prepareCarrierStraying";

/** Crowds kept across cuts, beyond those that the picture shows. */
const MAX_RETAINED_CROWDS: number = 6;

/**
 * Draw the crowds of the placed play (`IAutoMovieFilmView.populations`).
 *
 * A crowd is built once, however many shots and seconds show it, because the views
 * of one scene share its object. A placement then updates only its cues, what
 * carries its members and what the camera sees. The bodies of the play draw the
 * heroes. A play whose scene declares no crowd is read once and never again.
 *
 * What a crowd lacks is a fault on its group. A layer that cannot be read shows no
 * crowd, and `diagnostics` tells why.
 */
export function prepareFilmPopulations(props: {
  readonly scene: THREE.Scene;
  readonly camera: THREE.PerspectiveCamera | THREE.OrthographicCamera;
  /** Height of the picture, pixels. */
  readonly height: number;
  readonly playAt: ReturnType<typeof preparePlacedPlay>;
  /** Whether the shared reader already projected this placement's result. */
  readonly hasLayer?: (entryId: string, seconds: number) => boolean;
  readonly readLayer: (
    entryId: string,
    seconds: number,
  ) => ReturnType<IAutoMovieProductionReader["layer"]>;
  readonly production: Pick<IAutoMovieProductionReader, "layerClock">;
}): {
  place(seconds: number, placed?: IShotEffectPlacement): void;

  /**
   * Tell how far a member of a drawn crowd strays from the even straight way between
   * its places at two film seconds, both of which were placed.
   *
   * @returns Metres, never too small, 0 for a member that stands still and `Infinity`
   *   where nothing is known: for what is no member, over a cut, in a shot whose place
   *   changes and where `IAutoMovieRenderPopulationObject.straying` knows nothing.
   */
  straying(way: AutoMovieRenderInspection.IPlacedSceneCollisionWay): number;
  diagnostics(): Pick<IAutoMovieInspectionDiagnostics, "findings" | "coverage">;
  dispose(): void;
} {
  const { scene, camera, height, playAt, readLayer, production } = props;
  /** Built crowds, the least recently shown first. */
  const built: Map<
    IAutoMovieFilmView.ICrowd,
    IAutoMovieRenderPopulationObject
  > = new Map();
  /** Whether the scene of a play declares crowds, once a view of it was read. */
  const declares: Map<string, boolean> = new Map();
  /** The crowds of each play that shows the same ones at every second. */
  const settled: Map<string, ISettled> = new Map();
  const carriersOf: Map<
    IAutoMovieStagedMotion,
    ReturnType<typeof prepareCarrierStraying>
  > = new Map();
  let shown: readonly IAutoMovieRenderPopulationObject[] = [];
  let diagnostics: Pick<
    IAutoMovieInspectionDiagnostics,
    "findings" | "coverage"
  > = { findings: [], coverage: [] };
  let disposed: boolean = false;

  function crowdObject(
    crowd: IAutoMovieFilmView.ICrowd,
  ): IAutoMovieRenderPopulationObject {
    let object: IAutoMovieRenderPopulationObject | undefined = built.get(crowd);
    if (object === undefined) {
      const { record, models, motions, slotMotions, riders } = crowd;
      object = AutoMovieRenderPopulation.buildPopulation({
        population: record,
        models,
        motions,
        slotMotions,
        riders,
      });
      scene.add(object.object);
    }
    built.delete(crowd);
    built.set(crowd, object);
    return object;
  }

  function retire(kept: number): void {
    if (built.size <= kept) return;
    for (const [crowd, object] of [...built]) {
      if (built.size <= kept) return;
      built.delete(crowd);
      object.dispose();
    }
  }

  return {
    place: (seconds, placed): void => {
      if (disposed) return;
      for (const { object } of shown) object.visible = false;
      shown = [];
      diagnostics = { findings: [], coverage: [] };
      const entryId: string | null = playAt(seconds, placed)?.entryId ?? null;
      if (entryId === null || declares.get(entryId) === false) return;
      const read: ReturnType<IAutoMovieProductionReader["layer"]> = readLayer(
        entryId,
        seconds,
      );
      if (!read.success || read.value === null) {
        // The environment tells the refusal of a play that was never read.
        if (!props.hasLayer?.(entryId, seconds) && declares.has(entryId))
          diagnostics = projectInspectionResult("film-populations", read);
        return;
      }
      const { populations, populationsChange, staged } = read.value.view;
      declares.set(entryId, populations !== undefined);
      settled.delete(entryId);
      if (populations === undefined || populations.length === 0) return;
      if (populationsChange === false)
        settled.set(entryId, { motion: staged.motion, populations });
      const next: IAutoMovieRenderPopulationObject[] = [];
      shown = next;
      for (const { crowd, second, carried } of populations) {
        const object: IAutoMovieRenderPopulationObject = crowdObject(crowd);
        object.object.visible = true;
        next.push(object);
        object.update(camera, height, second, undefined, carried);
      }
      retire(Math.max(MAX_RETAINED_CROWDS, next.length));
    },
    diagnostics: (): Pick<
      IAutoMovieInspectionDiagnostics,
      "findings" | "coverage"
    > => diagnostics,
    straying: ({ object, slot, bounds, world, from, to }): number => {
      const entryId: string | null = findSharedPlay(playAt, from, to);
      const play: ISettled | undefined =
        entryId === null ? undefined : settled.get(entryId);
      if (entryId === null || play === undefined || slot === undefined) return Infinity;
      const population: IAutoMovieFilmView.IPopulation | undefined =
        play.populations.find(({ crowd }): boolean =>
          object.parent !== null && built.get(crowd)?.object === object.parent);
      if (population === undefined || !isHeldAtOrigin(object.parent!)) return Infinity;
      // Cues, heroes and the staged motion all run on the clock of the scene.
      const start: number | undefined = production.layerClock(entryId, from).value?.filmSecond;
      const end: number | undefined = production.layerClock(entryId, to).value?.filmSecond;
      if (start === undefined || end === undefined) return Infinity;

      const seat: IAutoMovieFilmView.ICarrier | undefined =
        population.carriers.find(({ slots }): boolean => slots.includes(slot));
      let carrier: IAutoMovieRenderPopulationObject.ICarrier | undefined;
      if (seat !== undefined) {
        const { motion } = play;
        let measure: ReturnType<typeof prepareCarrierStraying> | undefined =
          carriersOf.get(motion);
        if (measure === undefined)
          carriersOf.set(motion, (measure = prepareCarrierStraying(motion)));
        const { body, link } = seat;
        carrier = measure({ body, link, bounds, world, start, end });
      }
      return built.get(population.crowd)!.straying({
        object,
        slot,
        bounds,
        world,
        start,
        end,
        ...(carrier === undefined ? {} : { carrier }),
      });
    },
    dispose: (): void => {
      if (disposed) return;
      disposed = true;
      const objects: IAutoMovieRenderPopulationObject[] = [...built.values()];
      built.clear();
      declares.clear();
      settled.clear();
      carriersOf.clear();
      shown = [];
      restoreRenderModeState(
        objects.map((object): (() => void) => (): void => object.dispose()),
      );
    },
  };
}

/** What one play shows at all of its seconds. Of its crowds, only what does not change with the second is read. */
interface ISettled {
  readonly motion: IAutoMovieStagedMotion;
  readonly populations: readonly IAutoMovieFilmView.IPopulation[];
}

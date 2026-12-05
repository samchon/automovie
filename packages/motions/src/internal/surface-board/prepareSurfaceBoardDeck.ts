import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieAffordance, IAutoMovieVector3, IAutoMovieRigidTransform } from "@automovie/interface";
import type { ISurfaceBoardDeckContext } from "./ISurfaceBoardDeckContext";
import type { ISurfaceBoardDeck } from "./ISurfaceBoardDeck";
import { refuseSurfaceBoard } from "./refuseSurfaceBoard";
import { SURFACE_BOARD_CONTACT_GAP } from "./SURFACE_BOARD_CONTACT_GAP";

/**
 * Admit the board and use the prop's existing local affordances throughout.
 */
export function prepareSurfaceBoardDeck(context: ISurfaceBoardDeckContext, on: string): ISurfaceBoardDeck {
  const prop: ReturnType<ISurfaceBoardDeckContext["prop"]> = context.prop(on);
  function contact(
    id: string,
    kind: IAutoMovieAffordance["kind"],
  ): IAutoMovieAffordance {
    const candidate: IAutoMovieAffordance | undefined =
      prop.prop.affordances?.find(
        (affordance: IAutoMovieAffordance): boolean =>
          affordance.id === id && affordance.kind === kind,
      );
    if (candidate === undefined)
      return refuseSurfaceBoard(id, "the prop needs a " + kind + " affordance");
    return candidate;
  }
  const surface: IAutoMovieAffordance = contact("deck", "surface");
  const centre: IAutoMovieVector3 = surface.frame.translation;
  const width: number | undefined = surface.width;
  const length: number | undefined = surface.depth;
  const normal: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    surface.frame.rotation,
    UP,
  );
  if (
    width === undefined ||
    length === undefined ||
    width <= 0 ||
    length <= 0 ||
    AutoMovieEngineVector3.distance(normal, UP) > 1e-6
  )
    return refuseSurfaceBoard(
      on,
      "the scene prop needs a bounded horizontal deck in its own frame",
    );
  return {
    at: (t: number): IAutoMovieRigidTransform =>
      prop.frame(context.offset + t),
    site: (
      id: string,
      kind: IAutoMovieAffordance["kind"],
    ): IAutoMovieVector3 => contact(id, kind).frame.translation,
    plant: (point: IAutoMovieVector3, name: string): void => {
      if (
        Math.abs(point.x - centre.x) > width / 2 ||
        Math.abs(point.z - centre.z) > length / 2 ||
        Math.abs(point.y - centre.y) > SURFACE_BOARD_CONTACT_GAP
      )
        refuseSurfaceBoard(name, "the contact lies outside the board's deck");
    },
    centre,
    width,
    length,
  };
}

/**
 * Vertical in the deck frame.
 */
const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

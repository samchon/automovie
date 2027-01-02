import { AutoMovieGeometrySkinKeys } from "@automovie/geometry";
import type {
  IAutoMovieMesh,
  IAutoMovieMeshMorphTarget,
  IAutoMovieModel,
  IAutoMovieModelPart,
  IAutoMovieSkinTrack,
} from "@automovie/interface";
import type * as THREE from "three";

import type { IAutoMovieRenderShapeMorphDelta } from "../../scene/skeletal/IAutoMovieRenderShapeMorphDelta";
import { setDrawFault } from "../draw-faults/setDrawFault";
import type { IDrawnSkin } from "./IDrawnSkin";
import type { IModelSkinDrawing } from "./IModelSkinDrawing";
import type { ISkinWriter } from "./ISkinWriter";
import { nameSkinMiss } from "./nameSkinMiss";
import { prepareSkinWriter } from "./prepareSkinWriter";
import { readSkinTrack } from "./readSkinTrack";

/**
 * Prepare the drawing of the skins of one copy of a model.
 *
 * All copies of a model share what its skins are solved by, until an edit gives a copy a shape
 * of its own. The solving waits for the first pose, so a copy that only plays tracks never
 * prepares it.
 *
 * @param drawn The skins that are drawn, by the ids of their parts.
 * @param shared Gives what the skins of the model are solved by, one for all its copies.
 * @param owned Takes the geometries that are made for this copy alone.
 */
export function prepareModelSkinDrawing(
  model: IAutoMovieModel,
  drawn: ReadonlyMap<string, IDrawnSkin>,
  shared: () => AutoMovieGeometrySkinKeys.IModel,
  owned?: THREE.BufferGeometry[],
): IModelSkinDrawing {
  /** The model in the shape of this copy. */
  let shape: IAutoMovieModel = model;
  let solved: AutoMovieGeometrySkinKeys.IModel | null = null;
  const skins: ReadonlyMap<string, ISkin> = new Map(
    [...drawn].map(([id, skin]) => [
      id,
      {
        mesh: skin.pieces[0]!.mesh,
        weigh: solvesSkin(skin) ? prepareWeights(skin) : null,
        write: prepareSkinWriter(skin, owned),
        rest: skin.mesh.positions,
        laid: null,
      },
    ]),
  );
  const solves: boolean = [...skins.values()].some(
    ({ weigh }): boolean => weigh !== null,
  );
  let lastTracks: readonly IAutoMovieSkinTrack[] | null = null;
  let tracksByPart: Map<string, IAutoMovieSkinTrack> | null = null;
  return {
    solves,
    pose: (posed, onContact): void => {
      for (const { weigh, write, rest } of skins.values())
        if (!weigh) write(rest, NO_VERTICES, []);
      if (!solves) return;
      for (const { part, reach, draw, depends } of solversOf().skins) {
        const skin: ISkin | undefined = skins.get(part);
        if (!skin?.weigh) continue;
        const start: number = onContact ? performance.now() : 0;
        const weights: readonly number[] = skin.weigh();
        if (
          !skin.laid ||
          !sameDependency(skin.laid.frames, posed, depends) ||
          !same(skin.laid.weights, weights)
        )
          skin.laid = {
            frames: copyDependency(posed, depends),
            weights,
            surface: draw(posed, weights),
          };
        const { surface } = skin.laid;
        skin.write(skin.rest, reach, [{ surface, weight: 1 }]);
        nameSkinMiss(skin.mesh, surface.missed);
        onContact?.(performance.now() - start, surface.regions, surface.vertices.length);
      }
    },
    play: (tracks, second, side): void => {
      if (tracks !== lastTracks) {
        lastTracks = tracks;
        tracksByPart = new Map();
        for (let i: number = 0; i < tracks.length; ++i) {
          const one: IAutoMovieSkinTrack = tracks[i]!;
          if (!tracksByPart.has(one.part)) tracksByPart.set(one.part, one);
        }
      }
      for (const [id, { mesh, rest, write }] of skins) {
        const track: IAutoMovieSkinTrack | undefined = tracksByPart!.get(id);
        const shares: readonly ISkinWriter.IShare[] = track ? readSkinTrack(track, second, side) : [];
        write(rest, track?.reach ?? NO_VERTICES, shares);
        const first = shares[0];
        const secondKey = shares[1];
        nameSkinMiss(mesh,
          first && first.weight !== 0 ? first.surface.missed : undefined,
          secondKey && secondKey.weight !== 0 ? secondKey.surface.missed : undefined,
        );
      }
    },
    has: (part) => skins.has(part),
    reshape: (part, positions, normals): void => {
      const skin: ISkin = skins.get(part)!;
      // The caller may write its arrays again.
      skin.rest = Array.from(positions);
      edit(part, { positions: Array.from(positions), normals: Array.from(normals) });
      skin.write(skin.rest, NO_VERTICES, []);
    },
    retarget: (part, deltas): void => {
      const { targets } = meshOf(shape.parts.find(({ id }) => id === part)!);
      edit(part, { targets: targets?.map((target) => retarget(target, deltas)) });
    },
    rebind: (rig): void => renew({ ...shape, rig }),
  };

  function solversOf(): AutoMovieGeometrySkinKeys.IModel {
    if (solved) return solved;
    solved =
      shape === model ? shared() : AutoMovieGeometrySkinKeys.prepareModel(shape, shared());
    for (const part of solved.lost) {
      const mesh: THREE.Mesh | undefined = skins.get(part)?.mesh;
      if (mesh) setDrawFault(mesh, {
        code: "bone-missing",
        about: "contact",
        message: `The skin of "${part}" is drawn without its contacts, folds and strain, because it names a link that the rig of the model does not have.`,
      });
    }
    return solved;
  }

  function edit(part: string, by: Partial<IAutoMovieMesh>): void {
    renew({
      ...shape,
      parts: shape.parts.map((one): IAutoMovieModelPart =>
        one.id === part
          ? {
              ...one,
              geometry: { type: "mesh", mesh: { ...meshOf(one), ...by } },
            }
          : one,
      ),
    });
  }

  function renew(next: IAutoMovieModel): void {
    shape = next;
    solved = null;
    for (const skin of skins.values()) skin.laid = null;
  }
}

const NO_VERTICES: Int32Array = new Int32Array(0);

/** One drawn skin. */
interface ISkin {
  /** The mesh that carries what is wrong with the skin. */
  readonly mesh: THREE.Mesh;

  /** Read the weights of all targets as they are drawn, or null for a skin that solves nothing by itself. */
  readonly weigh: (() => readonly number[]) | null;

  readonly write: ISkinWriter;

  /** The rest positions of the shape, metres. */
  rest: ArrayLike<number>;

  /** The surface of the pose that was laid last, or null for a shape without one. */
  laid: ILaid | null;
}

interface ILaid {
  readonly frames: Float64Array;
  readonly weights: readonly number[];
  readonly surface: AutoMovieGeometrySkinKeys.ISurface;
}

/** Whether a pose of the joints alone gives a skin contacts, folds or strain. */
function solvesSkin({ mesh: { contact, skin } }: IDrawnSkin): boolean {
  return Boolean(contact || skin?.strain || skin?.correctives);
}

/** Whether two rows of one length hold equal numbers. */
function same(a: ArrayLike<number>, b: ArrayLike<number>): boolean {
  if (a.length !== b.length) return false;
  for (let i: number = 0; i < a.length; ++i) if (a[i] !== b[i]) return false;
  return true;
}

/** Whether a pose matches the stored link frames and coordinates that one skin depends on. */
function sameDependency(
  stored: Float64Array,
  posed: Parameters<AutoMovieGeometrySkinKeys.ISkin["draw"]>[0],
  depends: AutoMovieGeometrySkinKeys.ISkin["depends"],
): boolean {
  if (depends === undefined) return same(stored, posed.frames);
  const { links, coordinates } = depends;
  if (stored.length !== 7 * links.length + coordinates.length) return false;
  let cursor: number = 0;
  for (let i: number = 0; i < links.length; ++i) {
    const base: number = 7 * links[i]!;
    for (let k: number = 0; k < 7; ++k)
      if (stored[cursor++] !== posed.frames[base + k]) return false;
  }
  for (let i: number = 0; i < coordinates.length; ++i)
    if (stored[cursor++] !== posed.values[coordinates[i]!]) return false;
  return true;
}

/** Copy only the link frames and coordinates that one skin depends on. */
function copyDependency(
  posed: Parameters<AutoMovieGeometrySkinKeys.ISkin["draw"]>[0],
  depends: AutoMovieGeometrySkinKeys.ISkin["depends"],
): Float64Array {
  if (depends === undefined) return posed.frames.slice();
  const { links, coordinates } = depends;
  const copied: Float64Array = new Float64Array(
    7 * links.length + coordinates.length,
  );
  let cursor: number = 0;
  for (let i: number = 0; i < links.length; ++i) {
    const base: number = 7 * links[i]!;
    for (let k: number = 0; k < 7; ++k)
      copied[cursor++] = posed.frames[base + k]!;
  }
  for (let i: number = 0; i < coordinates.length; ++i)
    copied[cursor++] = posed.values[coordinates[i]!]!;
  return copied;
}

/**
 * Prepare the reading of the weights of all targets of a mesh.
 *
 * Each piece has its own list of influences, and every copy of a target has the same weight, so
 * one occurrence of each is read. A target that no piece draws has no weight.
 */
function prepareWeights(
  { mesh: { targets = [] }, pieces }: IDrawnSkin,
): () => readonly number[] {
  const places: ({ readonly mesh: THREE.Mesh; readonly index: number } | undefined)[] =
    targets.map(() => undefined);
  for (const { mesh } of pieces) {
    const sources: readonly number[] | undefined = mesh.geometry.userData.automovieSourceTargets;
    const { length }: readonly number[] = mesh.morphTargetInfluences ?? [];
    for (let index: number = 0; index < length; ++index)
      places[sources?.[index] ?? index] ??= { mesh, index };
  }
  return () => places.map((place) =>
    place === undefined
      ? 0
      : (place.mesh.morphTargetInfluences?.[place.index] ?? 0),
  );
}

/** The mesh of a part that has a skin. */
function meshOf({ geometry }: IAutoMovieModelPart): IAutoMovieMesh {
  return (geometry as Extract<typeof geometry, { readonly type: "mesh" }>).mesh;
}

/** The target with the displacements of an edit. Nothing solves with its normals. */
function retarget(
  target: IAutoMovieMeshMorphTarget,
  deltas: readonly IAutoMovieRenderShapeMorphDelta[],
): IAutoMovieMeshMorphTarget {
  const delta: IAutoMovieRenderShapeMorphDelta | undefined = deltas.find(
    ({ name }) => name === target.name,
  );
  return delta
    ? {
        ...target,
        indices: delta.indices ? Array.from(delta.indices) : null,
        positions: Array.from(delta.positions),
        normals: null,
      }
    : target;
}

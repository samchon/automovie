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
 * Prepare the drawing of the skins of one copy of a model that solve contacts, folds or strain.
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
    [...drawn].map(([id, skin]) => [id, {
      mesh: skin.pieces[0]!.mesh,
      weigh: prepareWeights(skin),
      write: prepareSkinWriter(skin, owned),
      rest: skin.mesh.positions,
      kept: [],
    }]),
  );
  let lastTracks: readonly IAutoMovieSkinTrack[] | null = null;
  let tracksByPart: Map<string, IAutoMovieSkinTrack> | null = null;
  return {
    pose: (posed, onContact): void => {
      for (const { part, reach, draw } of solversOf().skins) {
        const skin: ISkin | undefined = skins.get(part);
        if (!skin) continue;
        const start: number = onContact ? performance.now() : 0;
        const weights: readonly number[] = skin.weigh();
        let surface: AutoMovieGeometrySkinKeys.ISurface | undefined = recall(skin.kept, posed.frames, weights);
        if (!surface) {
          surface = draw(posed, weights);
          skin.kept.unshift({ frames: posed.frames.slice(), weights, surface });
          skin.kept.length = Math.min(skin.kept.length, KEPT_POSES);
        }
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
        nameSkinMiss(mesh, shares.find(({ surface, weight }) => weight !== 0 && surface.missed)?.surface.missed);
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
    solved = shape === model ? shared() : AutoMovieGeometrySkinKeys.prepareModel(shape, shared());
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
        one.id === part ? { ...one, geometry: { type: "mesh", mesh: { ...meshOf(one), ...by } } } : one,
      ),
    });
  }

  function renew(next: IAutoMovieModel): void {
    shape = next;
    solved = null;
    for (const { kept } of skins.values()) kept.length = 0;
  }
}

/** Poses whose surfaces stay. A film frame draws one pose, measures the motion from another, and draws the first again. */
const KEPT_POSES: number = 2;

const NO_VERTICES: Int32Array = new Int32Array(0);

/** One drawn skin. */
interface ISkin {
  /** The mesh that carries what is wrong with the skin. */
  readonly mesh: THREE.Mesh;

  /** Read the weights of all targets as they are drawn. */
  readonly weigh: () => readonly number[];

  readonly write: ISkinWriter;

  /** The rest positions of the shape, metres. */
  rest: ArrayLike<number>;

  /** The latest surfaces, the newest first. */
  readonly kept: IKept[];
}

interface IKept {
  readonly frames: Float64Array;
  readonly weights: readonly number[];
  readonly surface: AutoMovieGeometrySkinKeys.ISurface;
}

/** Find the surface of the same pose, and make it the newest. */
function recall(
  kept: IKept[],
  frames: Float64Array,
  weights: readonly number[],
): AutoMovieGeometrySkinKeys.ISurface | undefined {
  const at: number = kept.findIndex(
    (one) =>
      one.frames.every((value, i) => value === frames[i]) &&
      one.weights.every((value, i) => value === weights[i]),
  );
  if (at < 0) return undefined;
  const [found] = kept.splice(at, 1);
  kept.unshift(found!);
  return found!.surface;
}

/**
 * Prepare the reading of the weights of all targets of a mesh.
 *
 * Each piece has its own list of influences, and every copy of a target has the same weight, so
 * one occurrence of each is read. A target that no piece draws has no weight.
 */
function prepareWeights({ mesh: { targets = [] }, pieces }: IDrawnSkin): () => readonly number[] {
  const places: ({ readonly mesh: THREE.Mesh; readonly index: number } | undefined)[] =
    targets.map(() => undefined);
  for (const { mesh } of pieces) {
    const sources: readonly number[] | undefined = mesh.geometry.userData.automovieSourceTargets;
    const { length }: readonly number[] = mesh.morphTargetInfluences ?? [];
    for (let index: number = 0; index < length; ++index)
      places[sources?.[index] ?? index] ??= { mesh, index };
  }
  return () => places.map((place) =>
    place === undefined ? 0 : (place.mesh.morphTargetInfluences?.[place.index] ?? 0),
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
  const delta: IAutoMovieRenderShapeMorphDelta | undefined = deltas.find(({ name }) => name === target.name);
  return delta
    ? {
        ...target,
        indices: delta.indices ? Array.from(delta.indices) : null,
        positions: Array.from(delta.positions),
        normals: null,
      }
    : target;
}

import type { IAutoMovieRigJoint } from "@automovie/interface";

import type { IAutoMovieRenderShapeUpdate } from "../../scene/geometry/IAutoMovieRenderShapeUpdate";
import type { IAutoMovieRenderShapeMorphDelta } from "../../scene/skeletal/IAutoMovieRenderShapeMorphDelta";
import type { IAdmittedShapeUpdate } from "./IAdmittedShapeUpdate";
import type { IPartMorphSupport } from "./IPartMorphSupport";
import type { IPreparedShapePart } from "./IPreparedShapePart";
import type { IPreparedShapeRig } from "./IPreparedShapeRig";
import { buildPartMorphSupport } from "./buildPartMorphSupport";

/**
 * Take from a shape update what the instance has a place for, before anything is
 * written.
 *
 * An entry for a part or target that is not there, or of another length, is told and
 * left out, and so is a rig whose links are not those that the instance draws. Normals that do not fit their positions are derived from them.
 * An update that fits is returned as it is and allocates nothing for its entries.
 *
 * @param tell Hears what each entry left out was about, and what is wrong with it.
 */
export function admitShapeUpdate(
  shape: IAutoMovieRenderShapeUpdate,
  parts: ReadonlyMap<string, IPreparedShapePart>,
  rig: IPreparedShapeRig | null,
  morphSupportByPart: Map<IPreparedShapePart, Map<string, IPartMorphSupport>>,
  tell: (about: string, message: string) => void,
): IAdmittedShapeUpdate {
  const misfit: string | null = findRigMisfit(shape.rig, rig);
  if (misfit !== null) tell("rig", misfit);
  const kept: IAutoMovieRenderShapeUpdate["rig"] = misfit === null
    ? shape.rig
    : undefined;

  const positions: IAutoMovieRenderShapeUpdate["positions"] = keep(shape.positions, (
    id,
    values,
  ): boolean => {
    const part: IPreparedShapePart | undefined = parts.get(id);
    if (part !== undefined && values.length === 3 * part.vertices) return true;
    tell(`positions.${id}`, part === undefined
      ? `The positions of the update name the missing part "${id}".`
      : `The update carries ${values.length} position components for the ${part.vertices} source vertices of part "${id}".`);
    return false;
  });
  const normals: IAutoMovieRenderShapeUpdate["normals"] = keep(shape.normals, (
    id,
    values,
  ): boolean => {
    const placed: ArrayLike<number> | undefined = positions?.get(id);
    if (placed !== undefined && placed.length === values.length) return true;
    // Positions that were left out are told already.
    if (placed !== undefined || shape.positions?.has(id) !== true)
      tell(`normals.${id}`, placed === undefined
        ? `The update carries normals for part "${id}" without positions.`
        : `The update carries ${values.length} normal components against ${placed.length} position components of part "${id}", so its normals are derived.`);
    return false;
  });

  const grown: Map<IPreparedShapePart, Map<string, IPartMorphSupport>> = new Map();
  let morphDeltas: IAutoMovieRenderShapeUpdate["morphDeltas"] = keep(
    shape.morphDeltas,
    (id): boolean => {
      if (parts.has(id)) return true;
      tell(
        `morphDeltas.${id}`,
        `The morphDeltas of the update name the missing part "${id}".`,
      );
      return false;
    },
  );
  for (const [id, deltas] of morphDeltas ?? []) {
    const part: IPreparedShapePart = parts.get(id)!;
    let support: Map<string, IPartMorphSupport> | undefined = morphSupportByPart.get(
      part,
    );
    if (support === undefined) {
      support = buildPartMorphSupport(part);
      morphSupportByPart.set(part, support);
    }
    let kept: readonly IAutoMovieRenderShapeMorphDelta[] = deltas;
    for (const delta of deltas) {
      const wrong: string | null = findMisfit(part, delta);
      if (wrong === null) continue;
      tell(
        `morphDeltas.${id}.${delta.name}`,
        `The update of part "${id}" ${wrong}.`,
      );
      kept = kept.filter((other): boolean => other !== delta);
    }
    if (kept !== deltas) morphDeltas = new Map(morphDeltas).set(id, kept);
    const added: Map<string, IPartMorphSupport> | null = listGrownVertices(
      part,
      kept,
      support,
    );
    if (added !== null) grown.set(part, added);
  }

  const whole: boolean = kept === shape.rig &&
    positions === shape.positions && normals === shape.normals && morphDeltas === shape.morphDeltas;
  return {
    grown,
    shape: whole
      ? shape
      : {
          ...(kept && { rig: kept }),
          ...(positions && { positions }),
          ...(normals && { normals }),
          ...(morphDeltas && { morphDeltas }),
          ...(shape.onDiagnostics && { onDiagnostics: shape.onDiagnostics }),
        },
  };
}

/** Why the nodes of an instance cannot take a rig, or null when they can or none is given. */
function findRigMisfit(
  given: IAutoMovieRenderShapeUpdate["rig"],
  drawn: IPreparedShapeRig | null,
): string | null {
  if (given === undefined || given === drawn?.rig) return null;
  if (drawn === null)
    return "The update carries a rig, but the model has none.";
  const parents: ReadonlyMap<string, string> = parentsOf(
    drawn.rig.rig.joints ?? [],
  );
  const next: ReadonlyMap<string, string> = parentsOf(given.rig.joints ?? []);
  const ids: ReadonlySet<string> = new Set(
    given.rig.links.map(({ id }): string => id),
  );
  const astray: string | undefined =
    drawn.rig.rig.links.find(({ id }): boolean => !ids.has(id))?.id ??
    given.rig.links.find(
      ({ id }): boolean => !drawn.bones.has(id) || parents.get(id) !== next.get(id),
    )?.id;
  return astray === undefined
    ? null
    : `The rig of the update has the link "${astray}" not as the model draws it. Prepare the model again for other links.`;
}

function parentsOf(
  joints: readonly Pick<IAutoMovieRigJoint, "parent" | "child">[],
): ReadonlyMap<string, string> {
  return new Map(joints.map(({ parent, child }) => [child, parent]));
}

/** The same map where every entry fits, else a copy of those that do. */
function keep<Value>(
  entries: ReadonlyMap<string, Value> | undefined,
  fits: (id: string, value: Value) => boolean,
): ReadonlyMap<string, Value> | undefined {
  let kept: Map<string, Value> | undefined;
  for (const [id, value] of entries ?? []) {
    if (fits(id, value)) continue;
    kept ??= new Map(entries);
    kept.delete(id);
  }
  return kept ?? entries;
}

/** Why a part has no place for the deltas of a target, or null when it has. */
function findMisfit(
  part: IPreparedShapePart,
  { name, indices, positions, normals }: IAutoMovieRenderShapeMorphDelta,
): string | null {
  if (!part.targetNames.has(name))
    return `names the missing morph target "${name}"`;
  const count: number = indices?.length ?? part.vertices;
  if (positions.length !== 3 * count)
    return `carries ${positions.length} position delta components for morph target "${name}", expected ${3 * count}`;
  if (normals && normals.length !== 3 * count)
    return `carries ${normals.length} normal delta components for morph target "${name}", expected ${3 * count}`;
  for (let k: number = 0; indices && k < count; ++k)
    if (indices[k]! < 0 || indices[k]! >= part.vertices)
      return `moves vertex ${indices[k]} by morph target "${name}", out of range [0, ${part.vertices})`;
  return null;
}

/**
 * Collect the vertices that a target moves without an entry in the drawn layouts.
 *
 * @returns Those vertices by target name, or null when every one has an entry.
 */
function listGrownVertices(
  part: IPreparedShapePart,
  deltas: readonly IAutoMovieRenderShapeMorphDelta[],
  supportByTarget: ReadonlyMap<string, IPartMorphSupport>,
): Map<string, IPartMorphSupport> | null {
  const grown: Map<string, IPartMorphSupport> = new Map();
  function grow(
    name: string,
    channel: keyof IPartMorphSupport,
    v: number,
  ): void {
    let entry: IPartMorphSupport | undefined = grown.get(name);
    if (entry === undefined) {
      const words: number = Math.ceil(part.vertices / 32);
      entry =
        { posBits: new Uint32Array(words), normBits: new Uint32Array(words) };
      grown.set(name, entry);
    }
    entry[channel][v >>> 5] = entry[channel][v >>> 5]! | (1 << (v & 31));
  }
  for (const { name, indices, positions, normals } of deltas) {
    const support: IPartMorphSupport = supportByTarget.get(name)!;
    const count: number = indices?.length ?? part.vertices;
    for (let k: number = 0; k < count; ++k) {
      const v: number = indices ? indices[k]! : k;
      if (
        movesTriple(positions, 3 * k) &&
        ((support.posBits[v >>>
        5]! >>>
        (v &
        31)) &
        1) === 0
      )
        grow(name, "posBits", v);
      if (
        normals &&
        movesTriple(normals, 3 * k) &&
        ((support.normBits[v >>>
        5]! >>>
        (v &
        31)) &
        1) === 0
      )
        grow(name, "normBits", v);
    }
  }
  return grown.size === 0 ? null : grown;
}

function movesTriple(values: ArrayLike<number>, offset: number): boolean {
  return values[offset] !== 0 ||
    values[offset +
    1] !== 0 ||
    values[offset +
    2] !== 0;
}

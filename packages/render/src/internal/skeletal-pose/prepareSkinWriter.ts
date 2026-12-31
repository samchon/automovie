import { AutoMovieGeometrySkinKeys } from "@automovie/geometry";
import * as THREE from "three";

import type { IPreparedShapePiece } from "../scene-assembly/IPreparedShapePiece";
import { readBufferAttribute } from "../scene-assembly/readBufferAttribute";
import type { IDrawnSkin } from "./IDrawnSkin";
import type { ISkinCopies } from "./ISkinCopies";
import type { ISkinWriter } from "./ISkinWriter";
import { createContactGeometry } from "./createContactGeometry";

/**
 * Prepare what lays solved surfaces over the rest shape of one drawn skin.
 *
 * A displacement goes into the positions of every drawn copy of its vertex, and what it adds
 * to the normal goes into `skinTurn`, which the shader reads after the joints. The normals at
 * rest are never written. A piece gets positions of its own before the first write, so that
 * other copies of the model and the arrays of the model stay as they are, and `skinTurn` when
 * something first adds to a normal.
 *
 * @param owned Takes the geometries that are made for this copy alone. Without it the copy is the
 *   only one, and its geometries get the new attributes.
 */
export function prepareSkinWriter(
  { pieces, copies }: Pick<IDrawnSkin, "pieces" | "copies">,
  owned?: THREE.BufferGeometry[],
): ISkinWriter {
  const taken: Set<number> = new Set();
  /** The vertices that are not at rest, and those whose normal has an addition. */
  let moved: readonly Int32Array[] = [];
  let shaded: readonly Int32Array[] = [];
  /** What lies there. A body that stands still asks for the same again at every frame. */
  let last: ILaid | undefined;

  return (rest, reach, surfaces): void => {
    const laid: readonly ISkinWriter.IShare[] = surfaces.filter(
      ({ surface: { unit, vertices, shaded: lit }, weight }) =>
        weight !== 0 && (unit !== 0 || vertices.length !== 0 || lit.length !== 0),
    );
    if (moved.length === 0 && shaded.length === 0 && laid.length === 0) return;
    if (
      last &&
      last.rest === rest &&
      last.reach === reach &&
      sameShares(last.laid, laid)
    )
      return;
    last = { rest, reach, laid };
    const { first, next, piece, starts }: ISkinCopies = copies();
    const spans: Record<Name, (ISpan | undefined)[]> = {
      position: [],
      skinTurn: [],
    };
    for (const vertices of moved) lay("position", vertices, rest);
    for (const vertices of shaded) lay("skinTurn", vertices, null);
    for (const { surface, weight } of laid) {
      if (surface.unit !== 0) {
        add("position", reach, surface.corrected, weight * surface.unit);
        add(
          "skinTurn",
          reach,
          surface.shading,
          weight / AutoMovieGeometrySkinKeys.TURN_STEPS,
        );
      }
      add("position", surface.vertices, surface.shifts, weight);
      add("skinTurn", surface.shaded, surface.turns, weight);
    }
    const reached: readonly Int32Array[] = laid.some(
      ({ surface }) => surface.unit !== 0,
    )
      ? [reach]
      : [];
    moved =
      listFilled([...reached, ...laid.map(({ surface }) => surface.vertices)]);
    shaded =
      listFilled([...reached, ...laid.map(({ surface }) => surface.shaded)]);
    for (const name of NAMES)
      for (const span of spans[name]) if (span) upload(span);

    /** Put vertices to rest, or take away what was added to their normals. */
    function lay(
      name: Name,
      vertices: Int32Array,
      values: ArrayLike<number> | null,
    ): void {
      for (let i: number = 0; i < vertices.length; ++i) {
        const from: number = 3 * vertices[i]!;
        for (let at: number = first[vertices[i]!]!; at !== -1; at = next[at]!) {
          const { array, at: to }: ISpan = placeOf(name, at);
          for (let k: number = 0; k < 3; ++k)
            array[to +
            k] = values === null ? 0 : values[from + k]!;
        }
      }
    }

    function add(
      name: Name,
      vertices: Int32Array,
      by: ArrayLike<number>,
      scale: number,
    ): void {
      for (let i: number = 0; i < vertices.length; ++i)
        for (let at: number = first[vertices[i]!]!; at !== -1; at = next[at]!) {
          const { array, at: to }: ISpan = placeOf(name, at);
          for (let k: number = 0; k < 3; ++k)
            array[to +
            k]! += scale * by[3 * i +
            k]!;
        }
    }

    /** Find the numbers of a drawn vertex, and widen the span that is uploaded over them. */
    function placeOf(name: Name, drawn: number): ISpan {
      const number: number = piece[drawn]!;
      let span: ISpan | undefined = spans[name][number];
      if (span === undefined) {
        span = spanOf(attributeOf(name, number));
        spans[name][number] = span;
      }
      const at: number = 3 * (drawn - starts[number]!);
      if (at < span.low) span.low = at;
      if (at + 3 > span.high) span.high = at + 3;
      span.at = at;
      return span;
    }
  };

  function attributeOf(name: Name, number: number): THREE.BufferAttribute {
    const { mesh, geometry }: IPreparedShapePiece = pieces[number]!;
    if (!taken.has(number)) {
      taken.add(number);
      if (mesh.geometry === geometry) {
        if (owned) {
          mesh.geometry = createContactGeometry(geometry);
          owned.push(mesh.geometry);
        } else geometry.setAttribute("position", readBufferAttribute(geometry, "position").clone());
      }
    }
    if (name === "skinTurn" && !mesh.geometry.hasAttribute(name))
      mesh.geometry.setAttribute(
        name,
        new THREE.BufferAttribute(new Float32Array(3 * geometry.getAttribute("position").count), 3),
      );
    return readBufferAttribute(mesh.geometry, name);
  }
}

type Name = "position" | "skinTurn";

const NAMES: readonly Name[] = ["position", "skinTurn"];

/** What a call laid. Solved surfaces and rest positions are never written again, so each is known by itself. */
interface ILaid {
  readonly rest: ArrayLike<number>;
  readonly reach: Int32Array;
  readonly laid: readonly ISkinWriter.IShare[];
}

function sameShares(
  a: readonly ISkinWriter.IShare[],
  b: readonly ISkinWriter.IShare[],
): boolean {
  return a.length === b.length &&
    a.every(({ surface, weight }, i) => surface === b[i]!.surface && weight === b[i]!.weight);
}

/** The numbers of one attribute that a call wrote, from the lowest one to behind the highest one. */
interface ISpan {
  readonly attribute: THREE.BufferAttribute;
  readonly array: THREE.TypedArray;
  low: number;
  high: number;
  /** The first component of the current copy. */
  at: number;
}

function spanOf(attribute: THREE.BufferAttribute): ISpan {
  return { attribute, array: attribute.array, low: Infinity, high: 0, at: 0 };
}

function listFilled(lists: readonly Int32Array[]): readonly Int32Array[] {
  return lists.filter(({ length }) => length !== 0);
}

/**
 * Queue the upload of a span.
 *
 * One buffer keeps one span, which grows over all that waits, also while the piece is culled.
 * The untouched part inside it costs less than counting it.
 */
function upload({ attribute, low, high }: ISpan): void {
  let start: number = low;
  let end: number = high;
  for (const range of attribute.updateRanges) {
    start = Math.min(start, range.start);
    end = Math.max(end, range.start + range.count);
  }
  attribute.updateRanges.length = 1;
  attribute.updateRanges[0] = { start, count: end - start };
  attribute.needsUpdate = true;
}

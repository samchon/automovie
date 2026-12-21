import {
  AutoMovieGeometryFilmToleranceOperations,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieProjectSoftClothSelfContact as Cloth,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { IIndexedClothContact } from "./IIndexedClothContact";
import type { IndexedClothFeature } from "./IndexedClothFeature";
import type { IndexedClothMoment } from "./IndexedClothMoment";
import type { IndexedClothStencil } from "./IndexedClothStencil";
import type { IndexedClothSweptQuery } from "./IndexedClothSweptQuery";
import type { ProjectIndexedClothContact } from "./ProjectIndexedClothContact";
import type { RefitIndexedClothSweptTree } from "./RefitIndexedClothSweptTree";
import { indexedClothCoincidentNormal } from "./indexedClothCoincidentNormal";
import { indexedClothEdgeWeights } from "./indexedClothEdgeWeights";
import { indexedClothFaceWeights } from "./indexedClothFaceWeights";
import { prepareIndexedClothSweptTree } from "./prepareIndexedClothSweptTree";
import { readIndexedClothPoint } from "./readIndexedClothPoint";
import { separateIndexedClothStencil } from "./separateIndexedClothStencil";
import { weightIndexedClothStencil } from "./weightIndexedClothStencil";

const FILM_REFINEMENT = AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT;
const addScaledVector3 = AutoMovieGeometryVector3.addScaled;
const dotVector3 = AutoMovieGeometryVector3.dot;
const lengthVector3 = AutoMovieGeometryVector3.length;
const scaleVector3 = AutoMovieGeometryVector3.scale;
const subtractVector3 = AutoMovieGeometryVector3.subtract;

/**
 * Prepare swept face and edge bounds and mass-weighted contact stencils
 * over admitted indexed features.
 *
 * Bridson, Fedkiw and Anderson (2002), sections 6 and 7.1, describes the
 * refitted hierarchy and contact weights. A separating plane bounds the next
 * advance, as in FCL ae86ecde, conservative advancement (BSD-3-Clause).
 */
export function prepareIndexedClothSelfContact({
  count,
  triangles,
  edges,
  thickness,
  friction,
}: IIndexedClothContact): () => ProjectIndexedClothContact {
  const points: IndexedClothFeature[] = Array.from(
    { length: count },
    (_: unknown, index: number): IndexedClothFeature => [index],
  );
  const gap: number = 2 * thickness;
  const tolerance: number = FILM_REFINEMENT;
  const prepareFaces: ReturnType<typeof prepareIndexedClothSweptTree> =
    prepareIndexedClothSweptTree(triangles, gap);
  const prepareEdges: ReturnType<typeof prepareIndexedClothSweptTree> =
    prepareIndexedClothSweptTree(edges, gap);

  function preparePass(): ProjectIndexedClothContact {
    const refitFaces: RefitIndexedClothSweptTree = prepareFaces();
    const refitEdges: RefitIndexedClothSweptTree = prepareEdges();
    const faceWeights: Float64Array = new Float64Array(3);
    return (moment: IndexedClothMoment): Cloth.IResult =>
      projectPass(moment, refitFaces, refitEdges, faceWeights);
  }

  function projectPass(
    moment: IndexedClothMoment,
    refitFaces: RefitIndexedClothSweptTree,
    refitEdges: RefitIndexedClothSweptTree,
    faceWeights: Float64Array,
  ): Cloth.IResult {
    const queryFaces: IndexedClothSweptQuery = refitFaces(moment);
    const queryEdges: IndexedClothSweptQuery = refitEdges(moment);
    const result: Cloth.IResult = { faces: 0, edges: 0, swept: 0 };

    function project(ids: IndexedClothStencil, split: 1 | 2): void {
      const { position, predicted, inverseMass }: IndexedClothMoment = moment;
      if (ids.every((id: number): boolean => inverseMass[id] === 0)) return;
      const startA: Vector = readIndexedClothPoint(position, ids[0]);
      const startB: Vector = readIndexedClothPoint(position, ids[1]);
      const startC: Vector = readIndexedClothPoint(position, ids[2]);
      const startD: Vector = readIndexedClothPoint(position, ids[3]);
      const endA: Vector = readIndexedClothPoint(predicted, ids[0]);
      const endB: Vector = readIndexedClothPoint(predicted, ids[1]);
      const endC: Vector = readIndexedClothPoint(predicted, ids[2]);
      const endD: Vector = readIndexedClothPoint(predicted, ids[3]);
      if (
        separateIndexedClothStencil(
          startA, startB, startC, startD, endA, endB, endC, endD, split, gap,
        )
      )
        return;
      const delta: Vector[] = [
        subtractVector3(endA, startA),
        subtractVector3(endB, startB),
        subtractVector3(endC, startC),
        subtractVector3(endD, startD),
      ];
      let time: number = 0;
      for (;;) {
        const a: Vector = addScaledVector3(startA, delta[0]!, time);
        const b: Vector = addScaledVector3(startB, delta[1]!, time);
        const c: Vector = addScaledVector3(startC, delta[2]!, time);
        const d: Vector = addScaledVector3(startD, delta[3]!, time);
        const weights: IndexedClothStencil =
          split === 1
            ? indexedClothFaceWeights(a, b, c, d, faceWeights)
            : indexedClothEdgeWeights(a, b, c, d);
        const separation: Vector = weightIndexedClothStencil(
          [a, b, c, d],
          weights,
        );
        const distance: number = lengthVector3(separation);
        const relative: Vector = weightIndexedClothStencil(delta, weights);
        const normal: Vector =
          distance > 0
            ? scaleVector3(separation, 1 / distance)
            : indexedClothCoincidentNormal(a, b, c, d, split, relative);
        if (distance - gap > tolerance) {
          let closing: number = 0;
          for (let i: number = 0; i < split; ++i)
            for (let j: number = split; j < 4; ++j)
              closing = Math.max(
                closing,
                dotVector3(normal, subtractVector3(delta[j]!, delta[i]!)),
              );
          if (closing === 0) return;
          const next: number = time + (distance - gap) / closing;
          if (next > 1) return;
          if (next > time) {
            time = next;
            continue;
          }
        }
        const approach: number = dotVector3(relative, normal);
        const remaining: number = 1 - time;
        const push: number = gap - distance - remaining * approach;
        if (push <= 0) return;
        const mass: number = ids.reduce(
          (sum: number, id: number, at: number): number =>
            sum + inverseMass[id]! * weights[at]! ** 2,
          0,
        );
        if (mass === 0) return;

        const slide: Vector = scaleVector3(
          addScaledVector3(relative, normal, -approach),
          remaining,
        );
        const length: number = lengthVector3(slide);
        const correction: Vector = addScaledVector3(
          scaleVector3(normal, push),
          slide,
          length > 0 ? -Math.min(1, (friction * push) / length) : 0,
        );
        ids.forEach((id: number, at: number): void => {
          const scale: number = (inverseMass[id]! * weights[at]!) / mass;
          const base: number = 3 * id;
          predicted[base] += scale * correction.x;
          predicted[base + 1] += scale * correction.y;
          predicted[base + 2] += scale * correction.z;
        });
        if (split === 1) ++result.faces;
        else ++result.edges;
        if (time > 0 && time < 1) ++result.swept;
        return;
      }
    }

    for (let point: number = 0; point < count; ++point)
      queryFaces(points[point]!, 0, (slot: number): void => {
        const face: [number, number, number] = triangles[slot]!;
        if (!face.includes(point)) project([point, ...face], 1);
      });
    for (let at: number = 0; at + 1 < edges.length; ++at) {
      const edge: [number, number] = edges[at]!;
      queryEdges(edge, at + 1, (slot: number): void => {
        const other: [number, number] = edges[slot]!;
        if (!edge.includes(other[0]) && !edge.includes(other[1]))
          project([...edge, ...other], 2);
      });
    }
    return result;
  }

  return (): ProjectIndexedClothContact => {
    let project: ProjectIndexedClothContact | undefined;
    let active: boolean = false;
    return (moment: IndexedClothMoment): Cloth.IResult => {
      // Each run owns its buffers. A nested readIndexedClothPoint needs its own live bounds.
      if (active) return preparePass()(moment);
      project ??= preparePass();
      active = true;
      try {
        return project(moment);
      } finally {
        active = false;
      }
    };
  };
}

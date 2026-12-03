import { AutoMovieEngineSolidVector as V } from "@automovie/engine";
import type {
  IAutoMovieConstructionJoin,
  IAutoMovieConstructionNode,
  IAutoMovieConstructionRealization,
  IAutoMovieSolidSurface,
} from "@automovie/interface";

import type { NodeCanvasTypes as N } from "./render/NodeCanvasTypes";

/** Sample the realized guide and find its indexed row in the actual skin. */
export function FamilyConicInteriorGuides(
  real: IAutoMovieConstructionRealization.IRealization,
  root: IAutoMovieConstructionNode,
) {
  const declarations = new Map<
    string,
    IAutoMovieConstructionJoin.IInteriorGuide
  >();
  function collect(node: IAutoMovieConstructionNode): void {
    switch (node.type) {
      case "join":
        if (node.interiorGuide !== undefined)
          declarations.set(node.name, node.interiorGuide);
        collect(node.host);
        collect(node.part);
        break;
      case "port":
      case "continue":
        collect(node.host);
        collect(node.part);
        break;
      case "split":
        collect(node.host);
        for (const child of node.children) collect(child.part);
        break;
      case "trim":
        collect(node.host);
        break;
      case "profile":
      case "source":
      case "view":
        break;
    }
  }
  collect(root);

  const { mesh } = real;
  const missing: string[] = [];
  const guides = new Map<number, IGuide>();
  for (const [name, declaration] of declarations) {
    const join = real.joins.find((candidate) => candidate.name === name);
    const surface = join?.blend.chain.solid?.surface;
    const owner: number = mesh.owners.indexOf(name);
    const direction = V.unit(declaration.direction);
    if (
      join === undefined ||
      surface === undefined ||
      owner < 0 ||
      direction === null
    ) {
      missing.push(name);
      continue;
    }
    const { curve, length } = join.blend;
    const heights: number[] = curve.map((p): number => V.dot(p, direction));
    const lowest: number = Math.min(...heights);
    const clock: number =
      (2 * Math.PI * heights.indexOf(lowest)) / curve.length;
    const chord: number = V.norm(
      V.sub(surface.jet(length, clock).p, surface.jet(0, clock).p),
    );
    guides.set(owner, {
      name,
      direction,
      centre: length / 2,
      contact: { lowest, clock, chord },
      nominalHeight: lowest + declaration.chordShare * chord,
      chordShare: declaration.chordShare,
      surface,
      columns: curve.length,
      vertices: [],
    });
  }
  const used: Uint8Array = new Uint8Array(mesh.positions.length / 3);
  for (const vertex of mesh.indices) used[vertex] = 1;
  for (let vertex: number = 0; vertex < used.length; ++vertex) {
    if (used[vertex] === 0) continue;
    const [owner, u] = [
      mesh.coordinates[3 * vertex]!,
      mesh.coordinates[3 * vertex + 1]!,
    ];
    const guide: IGuide | undefined = guides.get(owner);
    if (
      guide !== undefined &&
      Math.abs(u - guide.centre) <= 8 * Number.EPSILON * guide.centre
    )
      guide.vertices.push(vertex);
  }
  for (const guide of guides.values())
    guide.vertices.sort(
      (a, b): number =>
        mesh.coordinates[3 * a + 2]! - mesh.coordinates[3 * b + 2]!,
    );

  function point(positions: readonly number[], vertex: number): N.Point {
    const at: number = 3 * vertex;
    return [positions[at]!, positions[at + 1]!, positions[at + 2]!];
  }

  /** Read the same indexed row before or after the figure is bound. */
  function curves(positions: readonly number[]): N.Curve[] {
    return [...guides.values()].flatMap(({ name, vertices }): N.Curve[] =>
      vertices.length < 3
        ? []
        : [
            {
              id: name + ".interior-guide",
              points: vertices.map(
                (vertex): N.Point => point(positions, vertex),
              ),
              closed: true,
              colour: "d67a00",
            },
          ],
    );
  }

  function evidence(unbound: readonly number[], bound: readonly number[]) {
    return {
      missing,
      guides: [...guides.values()].map((guide) => {
        const {
          name,
          direction,
          centre,
          contact,
          nominalHeight,
          chordShare,
          surface,
          columns,
          vertices,
        } = guide;
        const samples: number = 8 * columns;
        let lowestHeight: number = Infinity;
        let lowestClock: number = 0;
        let leastSpeed: number = Infinity;
        for (let i: number = 0; i < samples; ++i) {
          const clock: number = (2 * Math.PI * (i + 0.5)) / samples;
          const jet = surface.jet(centre, clock);
          const height: number = V.dot(jet.p, direction);
          if (height < lowestHeight) {
            lowestHeight = height;
            lowestClock = clock;
          }
          leastSpeed = Math.min(leastSpeed, V.norm(jet.v));
        }
        let maxMeshGap: number = 0;
        let maxBindMove: number = 0;
        for (const vertex of vertices) {
          const p: N.Point = point(unbound, vertex);
          const q: N.Point = point(bound, vertex);
          const clock: number = mesh.coordinates[3 * vertex + 2]!;
          maxMeshGap = Math.max(
            maxMeshGap,
            V.norm(V.sub(V.scale(p, 1000), surface.jet(centre, clock).p)),
          );
          maxBindMove = Math.max(maxBindMove, 1000 * V.norm(V.sub(q, p)));
        }
        return {
          name,
          direction,
          chordShare,
          centre,
          contact,
          nominalHeight,
          analytic: { samples, lowestHeight, lowestClock, leastSpeed },
          mesh: {
            vertices: vertices.length,
            maxGapMm: vertices.length === 0 ? null : maxMeshGap,
            maxBindMoveMm: vertices.length === 0 ? null : maxBindMove,
          },
        };
      }),
    };
  }

  return { curves, evidence };
}

interface IGuide {
  name: string;
  direction: N.Point;
  centre: number;
  contact: { lowest: number; clock: number; chord: number };
  nominalHeight: number;
  chordShare: number;
  surface: IAutoMovieSolidSurface;
  columns: number;
  vertices: number[];
}

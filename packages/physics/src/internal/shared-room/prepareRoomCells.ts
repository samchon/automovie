import type { ICrossingPart } from "../surface-crossing/ICrossingPart";
import type { IRoomCell } from "./IRoomCell";
import type { RoomFeature } from "./RoomFeature";
import { faceRoomTriangle } from "./faceRoomTriangle";
import { listCornerCells } from "./listCornerCells";
import { listEdgeCells } from "./listEdgeCells";
import { listNearTriangles } from "./listNearTriangles";

type Triple = readonly [number, number, number];

/**
 * Give the cells of any feature of a surface on both of its sides, each worked out once.
 *
 * The cells of all features together hold every place near the surface, because the nearest place of
 * the surface lies on a face, on an edge or at a corner. Pieces of a body may overlap, so either side
 * of a triangle can lie inside.
 *
 * @param cosine The cosine of the greatest angle between the axis of a cell and a direction in it.
 */
export function prepareRoomCells(
  { tree, indices, positions }: Pick<ICrossingPart, "tree" | "indices" | "positions">,
  cosine: number,
): (feature: RoomFeature) => readonly IRoomCell[] {
  const known: Map<string, readonly IRoomCell[]> = new Map();
  return (feature: RoomFeature): readonly IRoomCell[] => {
    const key: string = feature.join();
    let cells: readonly IRoomCell[] | undefined = known.get(key);
    if (cells === undefined) known.set(key, (cells = make(feature)));
    return cells;
  };

  function make(feature: RoomFeature): readonly IRoomCell[] {
    const [one, two, three]: readonly Triple[] = feature.map(at);
    if (three !== undefined) return cellsOfFace([...one!, ...two!, ...three]);
    // A triangle too narrow to face anywhere is left out, which only widens the cells.
    const tips: readonly (readonly Triple[])[] = listFacesAt(feature).map(
      (face: readonly number[]): readonly Triple[] =>
        face.filter((vertex: number): boolean => !feature.includes(vertex)).map(at),
    );
    return two !== undefined
      ? listEdgeCells(one!, two, tips.flat(), cosine)
      : listCornerCells(one!, tips.flat().flatMap((tip) => unite(tip, one!)), cosine);
  }

  function at(vertex: number): Triple {
    return [positions[3 * vertex]!, positions[3 * vertex + 1]!, positions[3 * vertex + 2]!];
  }

  /** The faces that hold all vertices of a feature. */
  function listFacesAt(feature: RoomFeature): readonly (readonly number[])[] {
    const places: readonly Triple[] = feature.map(at);
    const box: readonly number[] = [Math.min, Math.max].flatMap((choose): readonly number[] =>
      [0, 1, 2].map((axis: number): number => choose(...places.map((place: Triple): number => place[axis]!))),
    );
    return listNearTriangles(tree, box, 0)
      .filter((k: number): boolean => faceRoomTriangle(tree.corner, 9 * k) !== null)
      .map((k: number): readonly number[] =>
        Array.from(indices.subarray(3 * tree.order[k]!, 3 * tree.order[k]! + 3)),
      )
      .filter((face: readonly number[]): boolean =>
        feature.every((vertex: number): boolean => face.includes(vertex)),
      );
  }
}

/** The two cells of a face, straight above it and straight below it. */
function cellsOfFace(corners: readonly number[]): readonly IRoomCell[] {
  const normal: Triple | null = faceRoomTriangle(corners, 0);
  if (normal === null) return [];
  const back: Triple = [-normal[0], -normal[1], -normal[2]];
  return [
    { axis: normal, feet: corners, ways: [...normal, ...normal, ...normal], both: true },
    {
      axis: back,
      feet: [...corners.slice(6), ...corners.slice(3, 6), ...corners.slice(0, 3)],
      ways: [...back, ...back, ...back],
      both: true,
    },
  ];
}

/** The direction from a corner to a tip, or none where both lie in one place. */
function unite(tip: Triple, corner: Triple): readonly Triple[] {
  const [x, y, z]: Triple = [tip[0] - corner[0], tip[1] - corner[1], tip[2] - corner[2]];
  const most: number = Math.max(Math.abs(x), Math.abs(y), Math.abs(z));
  if (most === 0) return [];
  const [u, v, w]: Triple = [x / most, y / most, z / most];
  const length: number = Math.sqrt(u * u + v * v + w * w);
  return [[u / length, v / length, w / length]];
}

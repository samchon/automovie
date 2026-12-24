import type { ILooseCut } from "./ILooseCut";
import type { ILooseMatter } from "./ILooseMatter";
import type { ILooseMesh } from "./ILooseMesh";
import type { IMeshChange } from "./IMeshChange";
import { cornersOfSide } from "./cornersOfSide";
import { divideMesh } from "./divideMesh";
import { joinOrigins } from "./joinOrigins";
import { openMesh } from "./openMesh";

/**
 * Lay cuts into the mesh of a part and part it along every side whose second has come.
 *
 * Each tear of a cord is told, because each makes one more end. Of a statement, and of the tears of
 * all other matter, only the first opening is.
 *
 * @returns `null` when nothing changes.
 */
export function severMesh(
  { declared, mesh, rest }: ILooseMatter,
  cuts: readonly ILooseCut[],
  second: number,
): ISevered | null {
  const divided: IMeshChange | null = cuts.length > 0
    ? divideMesh(mesh, rest, cuts, [])
    : null;
  const whole: ILooseMesh = divided?.mesh ?? mesh;
  const opened: IMeshChange = openMesh(whole, declared.rest.length / 3, second);
  if (!divided && opened.copies.length === 0) return null;

  const met: ReadonlySet<number> = new Set(opened.copies.flat());
  const told: Set<number> = new Set(mesh.parted);
  const parted: { statement: number; point: number }[] = [];
  for (const side of whole.sides) {
    const point: number | undefined = cornersOfSide(side).find((corner) =>
      met.has(corner),
    );
    if (side.second > second || point === undefined) continue;
    if (
      told.has(side.statement) &&
      !(side.statement < 0 &&
      declared.type === "cord")
    )
      continue;
    told.add(side.statement);
    parted.push({ statement: side.statement, point });
  }
  return {
    parted,
    change: {
      ...(divided ? joinOrigins(divided, opened) : { points: opened.points, weights: opened.weights }),
      cells: divided
        ? opened.cells.map((cell) => divided.cells[cell])
        : opened.cells,
      copies: opened.copies,
      mesh: { ...opened.mesh, parted: [...told] },
    },
  };
}

/** A part whose mesh was divided or parted. */
interface ISevered {
  /** The change. */
  readonly change: IMeshChange;

  /** What parted it for the first time, with a point there as it is numbered afterwards. */
  readonly parted: readonly { readonly statement: number; readonly point: number }[];
}

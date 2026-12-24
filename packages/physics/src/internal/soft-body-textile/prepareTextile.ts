import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type {
  IAutoMovieConstraintError,
  IAutoMovieMotionLattice,
  IAutoMovieResult,
  IAutoMovieSoftAnchor,
  IAutoMovieVector3 as Point,
} from "@automovie/interface";

import type { AutoMoviePhysicsSoftBody as Soft } from "../../soft/AutoMoviePhysicsSoftBody";
import { placementError } from "../inspection/placementError";
import { SOFT_MAX_ANCHORS } from "../soft-body-limits/SOFT_MAX_ANCHORS";
import { SOFT_MAX_PARTICLES } from "../soft-body-limits/SOFT_MAX_PARTICLES";
import { measuredLattice } from "./measuredLattice";
import { softPlacement } from "./softPlacement";

/** Read only the measurements used by the chosen lattice, once before subdivision. */
export function prepareTextile({
  id, textile, root, dimensions, panel, firstEnd, secondEnd,
}: Soft.ITextile): IAutoMovieResult<IAutoMovieMotionLattice, IAutoMovieConstraintError, null> {
  const { rows, columns, staff } = textile;
  const errors: IAutoMovieConstraintError[] = [];
  if (!Number.isSafeInteger(rows) || rows < 2)
    errors.push(placementError("rows", rows, "at least two whole rows"));
  if (!Number.isSafeInteger(columns) || columns < 1)
    errors.push(placementError("columns", columns, "a positive whole column count"));
  if (rows * columns > SOFT_MAX_PARTICLES)
    errors.push(placementError("rows", rows, `at most ${SOFT_MAX_PARTICLES} particles across all columns`));
  if (staff !== undefined && (columns === 1 || !staff.trim() || staff === id))
    errors.push(placementError("staff", staff, "a separate named staff for a panel"));
  const supplied = textile.anchors ?? [];
  const hoist: number = staff === undefined ? 0 : columns;
  if (supplied.length + hoist > SOFT_MAX_ANCHORS)
    errors.push(placementError("anchors", supplied.length, `at most ${SOFT_MAX_ANCHORS} pins including the hoist`));
  const place = softPlacement("root", root, errors);
  if (!place || errors.length) return { success: false, errors, value: null };
  const ids: Set<string> = new Set();
  const particles: Set<number> = new Set();
  for (let column = 0; column < hoist; ++column) ids.add("hoist/" + column);
  for (const [index, pin] of supplied.entries()) {
    if (!Number.isInteger(pin.particle) || pin.particle < hoist || pin.particle >= columns * rows ||
        ids.has(pin.id) || particles.has(pin.particle))
      errors.push(placementError(`anchors[${index}]`, pin, "a unique pin on an unclaimed particle"));
    ids.add(pin.id);
    particles.add(pin.particle);
  }
  const anchors: IAutoMovieSoftAnchor[] = structuredClone([...supplied]);

  function measure(name: string): number {
    const value: number | undefined = dimensions[name];
    if (value === undefined || value <= 0)
      errors.push(placementError("dimensions." + name, value, "a positive finite model measurement"));
    return value!;
  }
  const length: number = measure("length");
  if (columns === 1) {
    const diameter: number = measure("diameter");
    const linearMass: number = measure("linearMass");
    if (!firstEnd)
      errors.push(placementError("firstEnd", firstEnd, "the first terminal"));
    if (!secondEnd)
      errors.push(placementError("secondEnd", secondEnd, "the second terminal"));
    if (firstEnd && secondEnd && V.distance(firstEnd, secondEnd) !== length)
      errors.push(placementError("length", length, "the unstrained distance between terminals"));
    if (!firstEnd || !secondEnd || errors.length)
      return { success: false, errors, value: null };
    const delta: Point = V.subtract(secondEnd, firstEnd);
    const kg: number = length * linearMass / (rows - 1);
    return measuredLattice({
      id,
      source: textile,
      columns,
      rows,
      radius: diameter / 2,
      anchors,
      place,
      local: (row) =>
        row === rows - 1
          ? secondEnd
          : V.addScaled(firstEnd, delta, row / (rows - 1)),
      mass: (row) => kg * share(row, rows),
    });
  }
  const width: number = measure("width");
  const thickness: number = measure("thickness");
  const arealMass: number = measure("arealMass");
  if (!panel)
    errors.push(placementError("panel", panel, "the panel's model-local centre frame"));
  const inModel = panel && softPlacement("panel", panel, errors);
  if (!inModel || errors.length) return { success: false, errors, value: null };
  const cell: number = width * length * arealMass /
    ((rows -
    1) *
    (columns -
    1));
  return measuredLattice({
    id, source: textile, columns, rows, radius: thickness / 2, anchors, place,
    local(row, column) {
      // The hoist starts at the panel's +X, -Z corner and runs along -X.
      const point: Point = inModel({
        x: width * (0.5 - column / (columns - 1)),
        y: 0,
        z: length * (row / (rows - 1) - 0.5),
      });
      if (row === 0 && staff !== undefined)
        anchors.push({ id: "hoist/" + column, particle: column, position: null,
          binding: { kind: "node", node: staff, offset: point } });
      return point;
    },
    mass: (row, column) => cell * share(row, rows) * share(column, columns),
  });
}

/** A terminal particle carries half an interval on each terminating axis. */
function share(index: number, count: number): number {
  return index === 0 || index === count - 1 ? 0.5 : 1;
}

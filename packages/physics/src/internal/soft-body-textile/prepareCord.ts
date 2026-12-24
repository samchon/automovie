import {
  AutoMovieGeometryMath,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieConstraintError,
  IAutoMovieMotionLattice,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMoviePhysicsSoftBody as Soft } from "../../soft/AutoMoviePhysicsSoftBody";
import { placementError } from "../inspection/placementError";
import { SOFT_MAX_PARTICLES } from "../soft-body-limits/SOFT_MAX_PARTICLES";
import { measuredLattice } from "./measuredLattice";
import { softPlacement } from "./softPlacement";

/** The full, unstrained line supplies link lengths. Pins move its ends at step zero. */
export function prepareCord({
  id, cord, root, from, to, length, radius,
}: Soft.ICord): IAutoMovieResult<IAutoMovieMotionLattice, IAutoMovieConstraintError, null> {
  const { links, owner, span, mass } = cord;
  const errors: IAutoMovieConstraintError[] = [];
  if (!Number.isSafeInteger(links) || links < 2 || links >= SOFT_MAX_PARTICLES)
    errors.push(placementError("links", links, `2 to ${SOFT_MAX_PARTICLES - 1} whole links`));
  if (!owner.trim() || owner === id)
    errors.push(placementError("owner", owner, "a separate named owner of the line"));
  if (!span.trim()) errors.push(placementError("span", span, "a named line"));
  if (mass <= 0)
    errors.push(placementError("mass", mass, "a positive finite total mass in kg"));
  const place = softPlacement("root", root, errors);
  const delta: IAutoMovieVector3 = V.subtract(to, from);
  const distance: number = V.length(delta);
  // Endpoint subtraction and Euclidean norm can overflow binary64 for extreme spans.
  if (distance <= 0 || AutoMovieGeometryMath.overflowsBinary64(distance))
    errors.push(placementError("span", span, "distinct finite endpoints"));
  if (length === null || length <= 0 || length < distance)
    errors.push(placementError("length", length, "a positive finite rest length covering the span"));
  if (!place || length === null || errors.length)
    return { success: false, errors, value: null };
  const rows: number = links + 1;
  const kg: number = mass / rows;
  const axis: IAutoMovieVector3 = V.normalize(delta);
  const excess: number = (length - distance) / 2;
  return measuredLattice({
    id,
    source: cord,
    rows,
    columns: 1,
    radius,
    place,
    anchors: [
      {
        id: "from",
        particle: 0,
        position: null,
        binding: { kind: "node", node: owner, offset: { ...from } },
      },
      {
        id: "to",
        particle: links,
        position: null,
        binding: { kind: "node", node: owner, offset: { ...to } },
      },
    ],
    local: (row) =>
      row === links
        ? V.addScaled(to, axis, excess)
        : V.addScaled(from, axis, length * (row / links) - excess),
    mass: () => kg,
  });
}

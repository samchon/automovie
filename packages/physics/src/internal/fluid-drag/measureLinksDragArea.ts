import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMoviePhysicsFluidDrag } from "../../services/AutoMoviePhysicsFluidDrag";
import type { IFindingReport } from "../findings/IFindingReport";
import { answerWith } from "../findings/answerWith";
import { createFindingReport } from "../findings/createFindingReport";
import { DRAG } from "../influence/DRAG";
import { prepareFlowSolid } from "../influence/prepareFlowSolid";

const MIN_NORMAL: number = Number.MIN_VALUE / Number.EPSILON;

/**
 * Measure the effective drag area `C_D · A` (m²) of links at rest under an
 * inviscid stream approaching from direction `out`, using the same solid-area
 * projection as the fluid influence law (`prepareFlowSolid` / `prepareFluidLaw`).
 *
 * Follows the standard quadratic drag law `F_D = ½ ρ v² C_D A` (Munson,
 * Okiishi, Huebsch and Rothmayer, *Fundamentals of Fluid Mechanics*, 7th ed.,
 * ch. 9, eq. 9.21): at unit dynamic pressure (`½ ρ v² = 1 Pa`), the projected
 * drag force along the stream equals `C_D · A` in square metres.
 *
 * What cannot be measured counts as 0 and is told, and so is a drag that is assumed.
 */
export function measureLinksDragArea(
  props: AutoMoviePhysicsFluidDrag.IMeasureProps,
): IAutoMovieStagingResult<number, number> {
  const { links, frames, out, flow } = props;
  const report: IFindingReport = createFindingReport(
    "AutoMoviePhysicsFluidDrag.measureArea",
  );
  const outLength: number = AutoMovieGeometryMath.hypot(out.x, out.y, out.z);
  // The length of a long direction can overflow, and then it scales to none.
  if (outLength === 0 || outLength === Infinity) {
    report.tell(
      "range",
      [out.x, out.y, out.z],
      "a direction with a length",
      "No side tells from where the stream comes, so no area is shown to it. 0 square metres are given.",
      "Give the direction from which the stream approaches.",
    );
    return answerWith(0, report.findings);
  }
  // A subnormal length loses direction precision and its reciprocal can overflow.
  const unitOut: IAutoMovieVector3 = outLength < MIN_NORMAL
    ? normalizeSmallDirection(out)
    : AutoMovieGeometryVector3.scale(out, 1 / outLength);
  const drag: number = flow?.drag ?? DRAG;
  let area: number = 0;
  let told: boolean = false;
  for (let index = 0; index < links.length; ++index) {
    const { id, solids } = links[index]!;
    if (solids.length === 0) continue;
    if (!told && flow?.drag === undefined) {
      told = true;
      report.tell(
        "missing",
        DRAG,
        "how strongly a stream pushes the links",
        `Nobody states how strongly the stream pushes the links. ${DRAG} times the area that is shown is taken.`,
        "State the `drag` of the links.",
      );
    }
    const frame: IAutoMovieRigidTransform | undefined = frames.get(id);
    if (frame === undefined) {
      report.tell(
        "reference",
        index,
        "a frame of every link with a solid",
        `No frame tells where link ${id} lies, so the area that it shows is not known. It counts as 0 square metres.`,
        "Give its frame at rest, or leave the link out.",
      );
      continue;
    }
    const from: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(
      AutoMovieGeometryQuaternion.inverse(frame.rotation),
      unitOut,
    );
    const fx: number = from.x;
    const fy: number = from.y;
    const fz: number = from.z;
    let linkArea: number = 0;
    for (let i: number = 0; i < solids.length; ++i) {
      const prepared = prepareFlowSolid(solids[i]!, 0);
      if (prepared === null) continue;
      const [a0, a1, a2] = prepared.axes;
      const [s0, s1, s2] = prepared.shown;
      const p0: number = s0 * (a0.x * fx + a0.y * fy + a0.z * fz);
      const p1: number = s1 * (a1.x * fx + a1.y * fy + a1.z * fz);
      const p2: number = s2 * (a2.x * fx + a2.y * fy + a2.z * fz);
      linkArea += drag * Math.sqrt(p0 * p0 + p1 * p1 + p2 * p2);
    }
    area += linkArea;
  }
  return answerWith(area, report.findings);
}

function normalizeSmallDirection({ x, y, z }: IAutoMovieVector3): IAutoMovieVector3 {
  const largest = Math.max(Math.abs(x), Math.abs(y), Math.abs(z));
  const scaled = { x: x / largest, y: y / largest, z: z / largest };
  return AutoMovieGeometryVector3.scale(scaled, 1 / AutoMovieGeometryMath.hypot(scaled.x, scaled.y, scaled.z));
}

import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieRigLink,
  IAutoMovieRigidTransform,
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMoviePhysicsFluidDrag } from "../../services/AutoMoviePhysicsFluidDrag";
import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import type { IFindingReport } from "../findings/IFindingReport";
import { answerWith } from "../findings/answerWith";
import { createFindingReport } from "../findings/createFindingReport";
import { DRAG } from "../influence/DRAG";
import { prepareInfluence } from "../influence/prepareInfluence";

const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

const WORLD: AutoMoviePhysicsInfluencePreparing.IFrameMoving = {
  type: "moves",
  move: {
    place: stand("place", [0, 0, 0]),
    attitude: stand("attitude", [0, 0, 0, 1]),
  },
};

/**
 * Measure the effective drag area `C_D · A` (m²) of links at rest under an
 * inviscid stream approaching from direction `out`, using the same fluid
 * influence law that simulations read.
 *
 * Follows the standard quadratic drag law `F_D = ½ ρ v² C_D A` (Munson,
 * Okiishi, Huebsch and Rothmayer, *Fundamentals of Fluid Mechanics*, 7th ed.,
 * ch. 9, eq. 9.21): evaluating each link under a unit-speed inviscid stream of
 * density `2 kg/m³` gives unit dynamic pressure (`½ ρ v² = 1 Pa`), so the
 * resulting drag force along the stream equals `C_D · A` in square metres.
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
  const unitOut: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(
    out,
    1 / outLength,
  );
  const solid: readonly Pick<IAutoMovieRigLink, "id" | "solids">[] =
    links.filter(({ solids }) => solids.length > 0);
  if (solid.length > 0 && flow?.drag === undefined)
    report.tell(
      "missing",
      DRAG,
      "how strongly a stream pushes the links",
      `Nobody states how strongly the stream pushes the links. ${DRAG} times the area that is shown is taken.`,
      "State the `drag` of the links.",
    );

  const area: number = solid.reduce(
    (
      sum: number,
      { id, solids }: Pick<IAutoMovieRigLink, "id" | "solids">,
    ): number => {
      const frame: IAutoMovieRigidTransform | undefined = frames.get(id);
      if (frame === undefined) {
        report.tell(
          "reference",
          links.findIndex((link) => link.id === id),
          "a frame of every link with a solid",
          `No frame tells where link ${id} lies, so the area that it shows is not known. It counts as 0 square metres.`,
          "Give its frame at rest, or leave the link out.",
        );
        return sum;
      }
      const from: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(
        AutoMovieGeometryQuaternion.inverse(frame.rotation),
        unitOut,
      );
      const value: AutoMoviePhysicsInfluencePreparing.IReader = report.take(prepareInfluence({
        body: {
          body: 0,
          links: [{ mass: 1, centre: ZERO, solids, flow: { drag: DRAG, ...flow }, moves: null }],
        },
        laws: [
          {
            // Half of density 2 times unit speed squared equals 1.
            type: "fluid",
            statement: 0,
            during: { start: 0, end: 1 },
            size: null,
            on: [0],
            surface: WORLD,
            bounded: false,
            density: 2,
            viscosity: 0,
            flow: AutoMovieGeometryVector3.scale(from, -1),
          },
        ],
        gravity: ZERO,
        interval: { start: 0, end: 1 },
        tolerance: 1e-9,
      }));
      const force: Float64Array = new Float64Array(6);
      value.read(
        0,
        Float64Array.of(0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0),
        force,
      );
      return sum - (force[0]! * from.x + force[1]! * from.y + force[2]! * from.z);
    },
    0,
  );
  return answerWith(area, report.findings);
}

function stand(
  kind: "place" | "attitude",
  values: readonly number[],
): IAutoMovieStagedCurve {
  return {
    kind,
    width: values.length as 3 | 4,
    times: Float64Array.of(0, 1),
    coefficients: Float64Array.from(
      values.flatMap((value: number): readonly number[] => [value, 0, 0, 0]),
    ),
  };
}

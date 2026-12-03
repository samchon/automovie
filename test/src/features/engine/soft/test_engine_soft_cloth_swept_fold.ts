import {
  AutoMovieEngineSoftBody,
  AutoMovieEngineSoftFurnishing,
} from "@automovie/engine";
import type {
  IAutoMovieProjectSoftClothSelfContact,
  IAutoMovieSoftBodyDomain,
  IAutoMovieSoftFurnishingFrame,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../internal/nclose";
import { softFurnishing } from "../../internal/softFurnishing";
import { softPanel } from "../../internal/softPanel";

/**
 * A swept fold stops on the incident side of a held triangle.
 *
 * Scenarios:
 * 1. Project a vertex that crosses the held triangle within one step.
 * 2. Friction removes the slide after contact, preserving the path to contact.
 * 3. Project two nonincident edges whose interiors approach closer than the gap.
 * 4. The furnished sheet projects the fold with self-contact enabled.
 * 5. Refuse a lattice with no faces and negative friction.
 */
export function test_engine_soft_cloth_swept_fold(): void {
  const settings: Pick<
    IAutoMovieProjectSoftClothSelfContact.IProps,
    "columns" | "rows" | "thickness" | "friction"
  > = { columns: 2, rows: 2, thickness: 0.05, friction: 0 };
  const position: Float64Array<ArrayBuffer> = new Float64Array([
    0, 0, 0, 1, 0, 0, 0, 1, 0, 0.3, 0.3, 1,
  ]);
  const inverseMass: Float64Array<ArrayBuffer> = new Float64Array([0, 0, 0, 1]);
  const free: Float64Array<ArrayBuffer> = position.slice();
  free[9] = 0.5;
  free[11] = -1;
  const predicted: Float64Array<ArrayBuffer> = free.slice();
  const result: IAutoMovieProjectSoftClothSelfContact.IResult =
    AutoMovieEngineSoftBody.prepareProjectSoftClothSelfContact(settings)({
      position,
      predicted,
      inverseMass,
    });
  TestValidator.predicate(
    "swept face contact",
    result.faces > 0 && result.swept > 0,
  );
  TestValidator.predicate(
    "held triangle stops the vertex at two half-thicknesses",
    nclose(predicted[11]!, 0.1, 1e-9) && nclose(predicted[9]!, 0.5, 1e-9),
  );

  const frictional: Float64Array<ArrayBuffer> = free.slice();
  AutoMovieEngineSoftBody.prepareProjectSoftClothSelfContact({
    ...settings,
    friction: 1,
  })({ position, predicted: frictional, inverseMass });
  // At the 0.1 m gap, 45% of the step has elapsed and x has moved 0.09 m.
  TestValidator.predicate(
    "friction removes only the remaining tangential displacement",
    nclose(frictional[9]!, 0.39, 1e-9) && nclose(frictional[11]!, 0.1, 1e-9),
  );

  const crossed: Float64Array = Float64Array.of(
    -1,
    0,
    0,
    1,
    0,
    0,
    0,
    -1,
    0.05,
    0,
    1,
    0.05,
  );
  const separated: Float64Array = crossed.slice();
  const edgeContact: IAutoMovieProjectSoftClothSelfContact.IResult =
    AutoMovieEngineSoftBody.prepareProjectSoftClothSelfContact(settings)({
      position: crossed,
      predicted: separated,
      inverseMass: Float64Array.of(1, 1, 0, 0),
    });
  // The closest points are the two midpoints. Both movable ends shift by the
  // full 0.05 m missing from the gap, while the opposite edge remains held.
  TestValidator.equals("only the two nonincident edges contact", edgeContact, {
    faces: 0,
    edges: 1,
    swept: 0,
  });
  TestValidator.predicate(
    "the first edge separates from the last edge",
    nclose(separated[2]!, -0.05, 1e-9) &&
      nclose(separated[5]!, -0.05, 1e-9) &&
      nclose(separated[8]!, 0.05, 1e-9) &&
      nclose(separated[11]!, 0.05, 1e-9),
  );

  const dt: number = 1 / 64;
  const domain: IAutoMovieSoftBodyDomain = softPanel({ columns: 2, rows: 2 });
  domain.rest = Array.from(position);
  domain.anchors = [0, 1, 2].map((particle: number) => ({
    id: `anchor-${particle}`,
    particle,
    position: null,
  }));
  domain.solver.fixedStepDuration = dt;
  domain.solver.gravity = { x: 0, y: 0, z: -2 / (dt * dt) };
  domain.solver.stiffness = { structural: 0, shear: 0, bend: 0 };
  domain.contact = { thickness: settings.thickness, friction: settings.friction };
  domain.selfCollision = true;
  const frame: IAutoMovieSoftFurnishingFrame =
    AutoMovieEngineSoftFurnishing.prepareLowerSoftFurnishing({
      furnishing: softFurnishing(),
      domain,
    })(dt);
  TestValidator.predicate(
    "furnishing runs the contact pass at its first step",
    frame.analysis.status === "solved" &&
      frame.state?.step === 1 &&
      nclose(frame.state.positions[11]!, 0.1, 1e-9),
  );
  TestValidator.predicate(
    "without self-contact it crosses the face",
    nclose(
      AutoMovieEngineSoftBody.prepareSimulateSoftBody({
        ...domain,
        selfCollision: false,
      })(1).positions[11]!,
      -1,
      1e-9,
    ),
  );

  TestValidator.error("one-wide lattice", () =>
    AutoMovieEngineSoftBody.prepareProjectSoftClothSelfContact({
      ...settings,
      rows: 1,
    }),
  );
  TestValidator.error("negative friction", () =>
    AutoMovieEngineSoftBody.prepareProjectSoftClothSelfContact({
      ...settings,
      friction: -1,
    }),
  );
}

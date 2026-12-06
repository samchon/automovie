import { AutoMovieEngineKinematics } from "@automovie/engine";
import { AutoMovieHumanCanonicalBody } from "@automovie/human";
import type { IAutoMovieHumanCanonicalBody } from "@automovie/interface";
import {
  AutoMovieRenderCollisionSource,
  AutoMovieRenderHumanPolygon,
} from "@automovie/render";
import { TestValidator } from "@nestia/e2e";
import type * as THREE from "three";

import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import type { IMotionHumanPerson } from "../../../../tooling/test-runner/src/support/people/IMotionHumanPerson";
import { MOTION_HUMAN_PEOPLE } from "../../../../tooling/test-runner/src/support/people/MOTION_HUMAN_PEOPLE";

/**
 * Polygon figures bind their profile joins and the fitted joins of their current face.
 *
 * Scenarios:
 *
 * 1. Before posing the face, a profiled figure declares its head and neck join
 *    with the humanoid skin give. A figure without a profile declares no body joins.
 * 2. Each placed face declares its two eye-to-head joins, its nose-to-head join
 *    and its two same-side eye-to-pupil joins. Each figure owns its own pairs.
 * 3. A held expression reuses the face. A gaze change replaces it and declares
 *    the new meshes' joins.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the profile's give, fitted joins and face replacement.
 * @evidence contracts/development/testing.md#behavioral-verification Reads the collision declarations of publicly constructed and posed figures.
 * @evidence contracts/development/testing.md#independent-expectations Enumerates the five fitted joins by anatomical side and checks the body profile's head and neck join independently of the face.
 */
export function test_render_scene_polygon_figure_contacts(): void {
  const person: IMotionHumanPerson = MOTION_HUMAN_PEOPLE["m-average"];
  const body: IAutoMovieHumanCanonicalBody.IBody =
    AutoMovieHumanCanonicalBody.prepare(person.params, {
      id: "m-average",
      mass: person.mass,
    });
  const rest: ReturnType<typeof AutoMovieHumanCanonicalBody.display> =
    AutoMovieHumanCanonicalBody.display(body);
  const figure: AutoMovieRenderHumanPolygon.IFigure =
    AutoMovieRenderHumanPolygon.createFigure({
      evaluate: () => rest,
      profile: body.profile,
    });
  const other: AutoMovieRenderHumanPolygon.IFigure =
    AutoMovieRenderHumanPolygon.createFigure({ evaluate: () => rest });
  try {
    const head: THREE.Mesh = figure.drawing.parts.get("head")!;
    const neck: THREE.Mesh = figure.drawing.parts.get("neck")!;
    const chest: THREE.Mesh = figure.drawing.parts.get("chest")!;
    const hand: THREE.Mesh = figure.drawing.parts.get("rightHand")!;
    function checkProfile(): void {
      const declaration: AutoMovieRenderCollisionSource.IJointedBody | undefined =
        AutoMovieRenderCollisionSource.jointedBody(figure.object);
      TestValidator.predicate(
        "the profiled figure declares the head and neck join and skin give",
        declaration !== undefined &&
          declaration.exclusions.some(
            ([a, b]): boolean =>
              (a === head && b === neck) || (a === neck && b === head),
          ) &&
          nclose(
            declaration.give,
            AutoMovieEngineKinematics.HUMANOID_SKIN_GIVE,
            1e-9,
          ),
      );
      TestValidator.predicate(
        "the chest and hand remain eligible for collision",
        !declaration!.exclusions.some(
          ([a, b]): boolean =>
            (a === chest && b === hand) || (a === hand && b === chest),
        ),
      );
    }
    checkProfile();
    TestValidator.equals(
      "a figure without a profile or face has no declaration",
      AutoMovieRenderCollisionSource.jointedBody(other.object),
      undefined,
    );

    figure.place(rest);
    other.place(rest);
    const earlier: THREE.Object3D = checkFace(figure);
    checkFace(other);
    const otherDeclaration: AutoMovieRenderCollisionSource.IJointedBody =
      AutoMovieRenderCollisionSource.jointedBody(other.object)!;
    TestValidator.predicate(
      "the unprofiled figure declares only its own fitted joins with zero give",
      otherDeclaration.exclusions.length === 5 &&
        nclose(otherDeclaration.give, 0, 1e-9),
    );
    checkProfile();

    figure.place(rest);
    TestValidator.predicate(
      "a held expression reuses the face",
      checkFace(figure) === earlier,
    );
    figure.place(rest, { eyes: { left: { horizontal: 5 } } });
    const current: THREE.Object3D = checkFace(figure);
    TestValidator.predicate(
      "a gaze change replaces and detaches the previous face",
      current !== earlier && earlier.parent === null,
    );
    checkProfile();
  } finally {
    other.dispose();
    figure.dispose();
  }
}

/** Read the exact fitted pairs from the current face's mesh identities. */
function checkFace(figure: AutoMovieRenderHumanPolygon.IFigure): THREE.Object3D {
  const face: THREE.Object3D =
    figure.drawing.head.object.getObjectByName("human.cartoon.face")!;
  const head: THREE.Mesh = figure.drawing.parts.get("head")!;
  const declaration: AutoMovieRenderCollisionSource.IJointedBody =
    AutoMovieRenderCollisionSource.jointedBody(figure.object)!;
  const names: string[] = declaration.exclusions
    .filter(([a, b]): boolean => a.parent === face || b.parent === face)
    .map(([a, b]): string =>
      [a, b]
        .map((part: THREE.Object3D): string =>
          part === head ? "head" : part.name.replace("human.cartoon.", ""),
        )
        .sort(compareText)
        .join(" | "),
    )
    .sort(compareText);
  TestValidator.equals("only the five fitted face joins are declared", names, [
    "eye.left | head",
    "eye.left | pupil.left",
    "eye.right | head",
    "eye.right | pupil.right",
    "head | nose",
  ]);
  return face;
}

function compareText(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

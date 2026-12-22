import type { IAutoMovieHumanSkeleton } from "@automovie/interface";
import type { Mesh } from "three";

import type { AutoMovieRenderHumanCartoon } from "../../scene/skeletal/AutoMovieRenderHumanCartoon";
import type { AutoMovieRenderHumanPolygon } from "../../scene/skeletal/AutoMovieRenderHumanPolygon";
import { JOINTED } from "../collision-inspection/JOINTED";
import type { IBuildHumanCartoonFaceResult } from "./IBuildHumanCartoonFaceResult";
import type { IHumanPolygonDrawing } from "./IHumanPolygonDrawing";
import { buildHumanCartoonFace } from "./buildHumanCartoonFace";
import { buildHumanPolygon } from "./buildHumanPolygon";
import { declareHumanPolygonFace } from "./declareHumanPolygonFace";
import { prepareCartoonEyeReader } from "./prepareCartoonEyeReader";

/**
 * A posed polygon figure with its cartoon face: the original polygon drawing
 * ({@link AutoMovieRenderHumanPolygon.build}) built once from the evaluator's neutral output,
 * and a face ({@link AutoMovieRenderHumanCartoon.buildFace}) on its actual head front.
 *
 * `place` applies an evaluated pose to the existing groups. The first call
 * builds the face, and each later call writes only the marks that changed. A
 * head pose without `eyes` takes the gaze of the placed eye joints. The
 * evaluator is a structural function (a Human skeleton evaluator fits); the
 * Viewer imports no figure generator.
 *
 * A supplied profile declares the same body joins as {@link build}. The face
 * excludes its fitted marks from the head and one another and preserves
 * the figure's other authored joins for the placed-scene collision check.
 *
 * @returns The figure's root object, its drawing, the pose port and disposal.
 */
export function createRenderPolygonFigure(
  input: AutoMovieRenderHumanPolygon.ICreateFigureProps,
): AutoMovieRenderHumanPolygon.IFigure {
  const { evaluate, partColors, profile } = input;
  const drawing: IHumanPolygonDrawing = buildHumanPolygon(evaluate({}), {
    ...(partColors === undefined ? {} : { partColors }),
    ...(profile === undefined ? {} : { profile }),
  });
  const headMesh: Mesh = drawing.parts.get("head")!;
  const readEyes: ReturnType<typeof prepareCartoonEyeReader> =
    prepareCartoonEyeReader(drawing.bones);
  let face: IBuildHumanCartoonFaceResult | null = null;
  let registered: unknown;
  let disposed: boolean = false;
  const figure: AutoMovieRenderHumanPolygon.IFigure = {
    object: drawing.object,
    drawing,
    unsupported: [],
    place: (
      output: Pick<IAutoMovieHumanSkeleton.IOutput, "posed" | "compression">,
      head?: AutoMovieRenderHumanCartoon.IHeadPose,
      expression?: AutoMovieRenderHumanCartoon.IExpression,
    ): void => {
      if (disposed) throw new Error("The polygon figure is disposed");
      drawing.setPose(output);
      const eyes: AutoMovieRenderHumanCartoon.IHeadPoseEyes | undefined =
        head?.eyes ?? readEyes?.();
      const pose: AutoMovieRenderHumanCartoon.IHeadPose | undefined =
        eyes === undefined ? head : { ...head, eyes };
      if (face === null) {
        face = buildHumanCartoonFace(drawing.head, expression, pose, true);
        drawing.opaque.set(face.object, []);
        drawing.head.object.add(face.object);
      } else face.place(expression, pose);
      // A host that binds its own joins replaces the declared body.
      if (
        registered === undefined ||
        registered !== drawing.object.userData[JOINTED]
      ) {
        declareHumanPolygonFace(
          drawing.object,
          headMesh,
          face.object,
          face.object,
        );
        registered = drawing.object.userData[JOINTED];
      }
      figure.unsupported = face.unsupported;
    },
    dispose: (): void => {
      if (disposed) return;
      disposed = true;
      if (face !== null) {
        drawing.head.object.remove(face.object);
        face.dispose();
        face = null;
      }
      drawing.dispose();
    },
  };
  return figure;
}

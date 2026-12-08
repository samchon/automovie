import type { IAutoMovieHumanSkeleton } from "@automovie/interface";

import type { AutoMovieRenderCollisionSource } from "../../scene/AutoMovieRenderCollisionSource";
import type { AutoMovieRenderHumanCartoon } from "../../scene/AutoMovieRenderHumanCartoon";
import type { AutoMovieRenderHumanPolygon } from "../../scene/AutoMovieRenderHumanPolygon";
import { readCollisionJointedBody } from "../collision-inspection/readCollisionJointedBody";
import type { ICartoonFaceInputSnapshot } from "./ICartoonFaceInputSnapshot";
import { buildHumanCartoonFace } from "./buildHumanCartoonFace";
import { buildHumanPolygon } from "./buildHumanPolygon";
import { cloneCartoonFaceInput } from "./cloneCartoonFaceInput";
import { declareHumanPolygonFace } from "./declareHumanPolygonFace";
import { sameCartoonFaceInput } from "./sameCartoonFaceInput";

/**
 * A posed polygon figure with its cartoon face: the original polygon drawing
 * ({@link AutoMovieRenderHumanPolygon.build}) built once from the evaluator's neutral output,
 * and a face ({@link AutoMovieRenderHumanCartoon.buildFace}) on its actual head front.
 *
 * `place` applies an evaluated pose to the existing groups and rebuilds the
 * face only when the head pose or expression changes by value, disposing the
 * previous face, so a held expression costs no geometry. The evaluator is a
 * structural function (a Human skeleton evaluator fits); the Viewer imports no
 * figure generator.
 *
 * A supplied profile declares the same body joins as {@link build}. Each
 * face declares its fitted eye and nose joins to the head and each pupil's
 * join to its own eye for the placed-scene collision check.
 *
 * The figure stays deliberately simple: a fix corrects a wrong value within the
 * same primitives, never adds geometry, detail or realism, because its job is a
 * cheap, deterministic silhouette for motion checks and diffusion hints.
 *
 * @returns The figure's root object, its drawing, the pose port and disposal.
 */
export function createRenderPolygonFigure(input: AutoMovieRenderHumanPolygon.ICreateFigureProps): AutoMovieRenderHumanPolygon.IFigure {
  const { evaluate, partColors, profile } = input;
  const drawing: AutoMovieRenderHumanPolygon.IDrawing = buildHumanPolygon(
    evaluate({}),
    {
      ...(partColors === undefined ? {} : { partColors }),
      ...(profile === undefined ? {} : { profile }),
    },
  );
  let body: AutoMovieRenderCollisionSource.IJointedBody | undefined =
    readCollisionJointedBody(drawing.object);
  let face: AutoMovieRenderHumanCartoon.IFace | null = null;
  let snapshot: ICartoonFaceInputSnapshot | null = null;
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
      if (snapshot !== null && sameCartoonFaceInput(snapshot, head, expression))
        return;
      const built: AutoMovieRenderHumanCartoon.IFace =
        buildHumanCartoonFace(drawing.head, expression, head);
      declareHumanPolygonFace(
        drawing.object,
        drawing.parts.get("head")!,
        built.object,
        body,
      );
      if (face !== null) {
        drawing.head.object.remove(face.object);
        face.dispose();
      }
      face = built;
      snapshot = cloneCartoonFaceInput(head, expression);
      drawing.head.object.add(built.object);
      figure.unsupported = built.unsupported;
    },
    dispose: (): void => {
      if (disposed) return;
      disposed = true;
      body = undefined;
      snapshot = null;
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

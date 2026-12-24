import type {
  AutoMovieFacialControlChannel,
  IAutoMovieHumanSkeleton,
  IAutoMovieStagedSampleBody,
} from "@automovie/interface";
import type { Mesh } from "three";

import type { IAutoMovieRenderBody } from "../../scene/mesh/IAutoMovieRenderBody";
import type { IAutoMovieRenderBodyBinding } from "../../scene/mesh/IAutoMovieRenderBodyBinding";
import type { IAutoMovieRenderBodyPlayer } from "../../scene/mesh/IAutoMovieRenderBodyPlayer";
import type { AutoMovieRenderHumanCartoon } from "../../scene/skeletal/AutoMovieRenderHumanCartoon";
import type { AutoMovieRenderHumanPolygon } from "../../scene/skeletal/AutoMovieRenderHumanPolygon";
import { JOINTED } from "../collision-inspection/JOINTED";
import { bindStagedBody } from "../skeletal-pose/bindStagedBody";
import { CARTOON_CHANNEL_UNITS } from "./CARTOON_CHANNEL_UNITS";
import type { IBuildHumanCartoonFaceResult } from "./IBuildHumanCartoonFaceResult";
import type { IHumanPolygonDrawing } from "./IHumanPolygonDrawing";
import { buildHumanCartoonFace } from "./buildHumanCartoonFace";
import { buildHumanPolygon } from "./buildHumanPolygon";
import { declareHumanPolygonFace } from "./declareHumanPolygonFace";
import { prepareCartoonEyeReader } from "./prepareCartoonEyeReader";
import { readCartoonChannels } from "./readCartoonChannels";

/**
 * A posed polygon figure with its cartoon face: the original polygon drawing
 * ({@link AutoMovieRenderHumanPolygon.build}) built once from the evaluator's neutral output,
 * and a face ({@link AutoMovieRenderHumanCartoon.buildFace}) on its actual head front.
 *
 * `place` applies an evaluated pose to the existing groups. The first call
 * builds the face, and each later call writes only the marks that changed. A
 * head pose without `eyes` takes the gaze of the placed eye joints. The
 * evaluator is a structural function (a Human skeleton evaluator fits); the
 * Viewer imports no figure generator. `bindBody` moves the figure with the
 * samples of a motion as any model is moved, and its face with their channels.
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
  const rest: ReturnType<typeof evaluate> = evaluate({});
  const drawing: IHumanPolygonDrawing = buildHumanPolygon(rest, {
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
      show(head, expression);
    },
    bindBody: (body: IAutoMovieRenderBody): IAutoMovieRenderBodyBinding => {
      if (disposed) throw new Error("The polygon figure is disposed");
      drawing.setPose(rest);
      const weights: Map<AutoMovieFacialControlChannel, number> = new Map();
      const { object, bones, helpers, parts }: IHumanPolygonDrawing = drawing;
      const binding: IAutoMovieRenderBodyBinding = bindStagedBody({
        object, bones, helpers, parts,
        expressionTargets: [{
          names: new Set(Object.keys(CARTOON_CHANNEL_UNITS)),
          setExpressionValue: (name: string, weight: number): void => {
            weights.set(name as AutoMovieFacialControlChannel, weight);
          },
        }],
      }, body);
      function express(sample: IAutoMovieStagedSampleBody): void {
        if (sample.type === "present")
          show(undefined, readCartoonChannels(weights).expression);
      }
      return {
        ...binding,
        write: (sample): void => {
          binding.write(sample);
          express(sample);
        },
        prepare: (motion, workers): IAutoMovieRenderBodyPlayer => {
          const player: IAutoMovieRenderBodyPlayer = binding.prepare(motion, workers);
          return {
            ...player,
            write: (sample, second, side): void => {
              player.write(sample, second, side);
              express(sample);
            },
          };
        },
      };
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

  /** Write the marks of the face for the placed head. */
  function show(
    head: AutoMovieRenderHumanCartoon.IHeadPose | undefined,
    expression: AutoMovieRenderHumanCartoon.IExpression | undefined,
  ): void {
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
  }
}

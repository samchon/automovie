import type { IAutoMovieStagedSampleBody } from "@automovie/interface";
import type { Mesh, Object3D, Vector3 } from "three";

import type { IAutoMovieRenderBody } from "../../scene/mesh/IAutoMovieRenderBody";
import type { IAutoMovieRenderBodyBinding } from "../../scene/mesh/IAutoMovieRenderBodyBinding";
import type { IAutoMovieRenderBodyPlayer } from "../../scene/mesh/IAutoMovieRenderBodyPlayer";
import type { AutoMovieRenderHumanCartoon } from "../../scene/skeletal/AutoMovieRenderHumanCartoon";
import type { AutoMovieRenderHumanPolygon } from "../../scene/skeletal/AutoMovieRenderHumanPolygon";
import type { IAutoMovieRenderFigureSkeleton } from "../../scene/skeletal/IAutoMovieRenderFigureSkeleton";
import { JOINTED } from "../collision-inspection/JOINTED";
import { bindStagedBody } from "../skeletal-pose/bindStagedBody";
import { CARTOON_CHANNEL_UNITS } from "./CARTOON_CHANNEL_UNITS";
import type { IBuildHumanCartoonFaceResult } from "./IBuildHumanCartoonFaceResult";
import type { IHumanPolygonDrawing } from "./IHumanPolygonDrawing";
import { buildHumanCartoonFace } from "./buildHumanCartoonFace";
import { buildHumanPolygon } from "./buildHumanPolygon";
import { declareHumanPolygonFace } from "./declareHumanPolygonFace";
import { prepareCartoonEyeReader } from "./prepareCartoonEyeReader";
import { pressHumanPolygonPart } from "./pressHumanPolygonPart";
import { readCartoonChannels } from "./readCartoonChannels";

/**
 * Build the drawing once from the evaluator's neutral pose or the measured
 * bind. Anatomical modules open in model axes. Each extra surface opens
 * on its declared frame, including the orientation of its parent.
 * `bindBody` puts both and the face on the rig's rest frames in one sweep.
 *
 * `place` applies an evaluated pose to the existing groups. First placement
 * builds the face, and each later call writes only the marks that changed. A
 * head pose without `eyes` takes the gaze of the placed eye joints. The
 * evaluator is a structural function (a Human skeleton evaluator fits); the
 * Viewer imports no figure generator. `bindBody` moves the figure with the
 * samples of a motion as any model is moved, and its face with their channels. A
 * channel `compression`, metres, presses the part that the figure states for it
 * as that of a pose does.
 *
 * A supplied profile declares the same body joins as {@link build}. The face
 * excludes its fitted marks from the head and one another and preserves
 * the figure's other authored joins for the placed-scene collision check.
 *
 * @returns The figure's root object, its drawing, the pose port and disposal.
 */
export function createRenderPolygonFigure(
  input: AutoMovieRenderHumanPolygon.ICreateFigureProps | AutoMovieRenderHumanPolygon.IBindFigureProps,
): AutoMovieRenderHumanPolygon.IFigure {
  const { partColors, profile } = input;
  const attachments = "humanoid" in input
    ? input.humanoid.attachments
    : undefined;
  const rest: Pick<IAutoMovieRenderFigureSkeleton.IOutput, "bones" | "posed"> =
    "evaluate" in input ? input.evaluate({}) : {
      bones: [...input.bones],
      posed: [
        ...input.bones.map(({ bone, position: [x, y, z] }) => ({
          bone,
          position: { x, y, z },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
        })),
        ...attachments?.map(({ bone, frame }) => ({ bone, ...frame })) ?? [],
      ],
    };
  const bind = "humanoid" in input
    ? attachments?.length
      ? {
          bones: input.humanoid.bones,
          joints: [
            ...input.humanoid.joints,
            ...attachments.map(({ bone }) => ({ bone, carrier: bone })),
          ],
        }
      : input.humanoid
    : undefined;
  const drawing: IHumanPolygonDrawing = buildHumanPolygon(rest, {
    ...(attachments && { attachments }),
    ...(partColors === undefined ? {} : { partColors }),
    ...(profile === undefined ? {} : { profile }),
  });
  const headMesh: Mesh = drawing.parts.get(drawing.roles.head)!;
  const readEyes: ReturnType<typeof prepareCartoonEyeReader> =
    prepareCartoonEyeReader(drawing.bones, drawing.roles);
  let face: IBuildHumanCartoonFaceResult | null = null;
  let registered: unknown;
  let disposed: boolean = false;
  const figure: AutoMovieRenderHumanPolygon.IFigure = {
    object: drawing.object,
    drawing,
    unsupported: [],
    place: (
      output: Pick<IAutoMovieRenderFigureSkeleton.IOutput, "posed" | "compression">,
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
      const weights: Map<string, number> = new Map();
      const { object, bones, helpers, parts, pressed }: IHumanPolygonDrawing = drawing;
      const depth: number = pressed?.depth ?? 0;
      const front: readonly Object3D[] =
        pressed === null
          ? []
          : [bones.get(pressed.bone), helpers.get(pressed.bone)].filter(
              (node): node is Object3D => node !== undefined,
            );
      let compression: number = 0;
      /** Where the pressed part stands without its compression. */
      let free: readonly Vector3[] = [];
      const binding: IAutoMovieRenderBodyBinding = bindStagedBody({
        object, bones, doubles: helpers, parts,
        ...(bind && { bind }),
        expressionTargets: [{
          names: new Set([...Object.keys(CARTOON_CHANNEL_UNITS), COMPRESSION]),
          setExpressionValue: (name: string, value: number): void => {
            if (name === COMPRESSION) compression = Math.min(depth, value);
            else weights.set(name, value);
          },
        }],
      }, body);
      if ("humanoid" in input) {
        show(undefined, undefined);
        object.updateMatrixWorld(true);
      }
      function release(): void {
        // A part that no link of the rig carries is not placed anew by the next sample.
        for (const [i, position] of free.entries()) {
          front[i]!.position.copy(position);
          front[i]!.scale.set(1, 1, 1);
        }
        free = [];
      }
      function express(sample: IAutoMovieStagedSampleBody): void {
        if (sample.type !== "present") return;
        if (compression > 0) {
          free = front.map(({ position }): Vector3 => position.clone());
          for (const node of front)
            pressHumanPolygonPart(node, depth, compression);
        }
        for (const node of front)
          if (!node.matrixAutoUpdate) node.updateMatrix();
        show(undefined, readCartoonChannels(weights).expression);
      }
      return {
        ...binding,
        write: (sample): void => {
          release();
          binding.write(sample);
          express(sample);
        },
        prepare: (motion): IAutoMovieRenderBodyPlayer => {
          const player: IAutoMovieRenderBodyPlayer = binding.prepare(motion);
          return {
            ...player,
            write: (sample, second, side): void => {
              release();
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

/** The number of a pose that the pressed part of a figure is compressed by. */
const COMPRESSION: string = "compression" satisfies keyof IAutoMovieRenderFigureSkeleton.IOutput;

import { AutoMovieEngineProduction } from "@automovie/engine";
import type {
  IAutoMovieProductionRenderLayer,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { Quaternion, Vector3 } from "three";
import { buildHumanPolygon } from "./buildHumanPolygon";
import type { IBuildPolygonShotActorInput } from "./IBuildPolygonShotActorInput";
import type { IBuildPolygonShotActorResult } from "./IBuildPolygonShotActorResult";

/**
 * Build a polygon actor and its source-frame sampler for a compiled shot. A
 * film host mounts the drawing in the shot scene and supplies `drawLayer` as a
 * layer preparation callback. Its source frame accounts for cuts and trims. If
 * an actor frame is supplied, the sampler also places the drawing at that world
 * frame under its rigid parent. Without a supplied frame the cue's shot axes
 * coincide with the drawing's axes at the origin. Dispose the drawing with the
 * usual polygon drawing owner.
 */
export function buildPolygonShotActor(
  input: IBuildPolygonShotActorInput,
): IBuildPolygonShotActorResult {
  const {
    shot,
    subject,
    opening,
    poseAt,
    actorFrameAt,
    frameRate,
    partColors,
  } = input;
  const drawing: ReturnType<typeof buildHumanPolygon> = buildHumanPolygon(
    opening,
    {
      ...(partColors === undefined ? {} : { partColors }),
      presentation: {
        subject,
        cues: shot.polygonBodyCues ?? [],
        poseAt,
        ...(actorFrameAt === undefined ? {} : { actorFrameAt }),
      },
    },
  );
  const parentFrame: IPolygonShotParentFrame | undefined =
    actorFrameAt === undefined
      ? undefined
      : {
          position: new Vector3(),
          rotation: new Quaternion(),
          scale: new Vector3(),
        };
  const shotId: string = shot.id;
  return {
    drawing,
    drawLayer: (layer: IAutoMovieProductionRenderLayer): void => {
      if (layer.shot !== shotId)
        throw new Error(`Polygon actor ${subject} belongs to shot ${shotId}`);
      const seconds: number =
        AutoMovieEngineProduction.productionFrameBoundaryToSeconds({
          frame: layer.sourceFrame,
          frameRate,
        });
      if (actorFrameAt === undefined) {
        drawing.drawAt!(seconds);
        return;
      }
      const {
        position: translation,
        rotation: orientation,
      }: IAutoMovieRigidTransform = actorFrameAt(seconds);
      const { x: tx, y: ty, z: tz }: IAutoMovieVector3 = translation;
      const { x, y, z, w }: IAutoMovieQuaternion = orientation;
      if (Math.abs(x ** 2 + y ** 2 + z ** 2 + w ** 2 - 1) > 1e-6)
        throw new Error(`Invalid staging frame for polygon actor ${subject}`);
      const position: Vector3 = new Vector3(tx, ty, tz);
      const rotation: Quaternion = new Quaternion(x, y, z, w).normalize();
      const parent = drawing.object.parent;
      if (parent !== null) {
        parent.worldToLocal(position);
        const frame: IPolygonShotParentFrame = parentFrame!;
        parent.matrixWorld.decompose(
          frame.position,
          frame.rotation,
          frame.scale,
        );
        rotation.premultiply(frame.rotation.invert());
      }
      drawing.drawAt!(seconds, { position, rotation });
    },
  };
}

interface IPolygonShotParentFrame {
  position: Vector3;
  rotation: Quaternion;
  scale: Vector3;
}

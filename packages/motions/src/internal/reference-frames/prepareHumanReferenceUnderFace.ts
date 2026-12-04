import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionFrameTargetSegment,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFrame,
  IAutoMovieMotionHumanPerformerReader,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import * as humanFrameScope from "./humanFrameScope";
import { prepareFirstHumanBinding } from "../../authoring/internal/prepareFirstHumanBinding";
import { prepareHumanFramePosture } from "./prepareHumanFramePosture";
import { preparePointHumanLink } from "../../authoring/internal/preparePointHumanLink";

/** Read the lowest authored link face, breaking ties in the original order. */
export function prepareHumanReferenceUnderFace(
  context: IAutoMovieMotionHumanActionContext,
  props: Pick<
    IAutoMovieMotionHumanFrame.IUnderProps,
    "link" | "share" | "entity"
  >,
): (t: number) => NonNullable<IAutoMovieMotionFrameTargetSegment["face"]> {
  const bind = prepareFirstHumanBinding(() => {
    const entity: string = props.entity ?? context.subject;
    const partner: IAutoMovieMotionHumanPerformerReader | undefined =
      entity === context.subject ? undefined : context.performer(entity);
    const body: IAutoMovieMotionHumanActionContext["body"] =
      partner?.body ?? context.body;
    const link: AutoMovieHumanoidBone = props.link as AutoMovieHumanoidBone;
    const point = preparePointHumanLink(body, link);
    const faces = FACES.map((face) => ({
      face,
      normal: AutoMovieEngineQuaternion.rotateVector(
        point(props.share, face).rotation,
        { x: 0, y: 1, z: 0 },
      ),
    }));
    let frame: (t: number) => IAutoMovieRigidTransform;
    if (partner === undefined) {
      const posture = prepareHumanFramePosture(context, undefined);
      const at = humanFrameScope.prepareLink(body, link);
      frame = (t) => at(posture(t));
    } else {
      const at = humanFrameScope.performer(entity, partner).link(link);
      frame = (t) => at(context.offset + t);
    }
    return (t: number): NonNullable<IAutoMovieMotionFrameTargetSegment["face"]> => {
      const { rotation }: IAutoMovieRigidTransform = frame(t);
      let lowest: NonNullable<IAutoMovieMotionFrameTargetSegment["face"]> = "front";
      let least: number = Infinity;
      for (const { face, normal } of faces) {
        const y: number = AutoMovieEngineQuaternion.rotateVector(rotation, normal).y;
        if (y < least) {
          least = y;
          lowest = face;
        }
      }
      return lowest;
    };
  });
  return (t) => bind()(t);
}

/*
 * A link's four faces, in the order `under` breaks ties.
 */
const FACES: readonly NonNullable<
  IAutoMovieMotionFrameTargetSegment["face"]
>[] = ["front", "back", "left", "right"];

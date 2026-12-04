import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPerformerReader,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBones,
} from "@automovie/interface";
import { prepareReadHumanCarrier } from "../../authoring/internal/prepareReadHumanCarrier";
import { readHumanFramePerformer as performerOf } from "./readHumanFramePerformer";
import { prepareHumanPostureBones } from "./prepareHumanPostureBones";

/** Bind the acting posture or named performer's posed body at a delayed second. */
export function prepareReferencePlacedBody(
  context: IAutoMovieMotionHumanActionContext,
  props: {
    entity?: string;
    before?: (t: number) => IAutoMovieMotionHumanPosture;
    delay?: number;
    links?: readonly AutoMovieHumanoidBone[];
  },
): {
  body: IAutoMovieMotionHumanBody;
  bones: (t: number) => IAutoMovieResolvedBones;
} {
  const entity: string = props.entity ?? context.subject;
  if (entity === context.subject) {
    const posture: (t: number) => IAutoMovieMotionHumanPosture =
      props.before ?? prepareReadHumanCarrier(context);
    // Only the links a read tests are resolved exactly, as the acting reader
    // resolves them.
    const posed: (
      posture: IAutoMovieMotionHumanPosture,
    ) => IAutoMovieResolvedBones = prepareHumanPostureBones(
      context.body,
      props.links,
    );
    return {
      body: context.body,
      bones: (t: number): IAutoMovieResolvedBones => posed(posture(t)),
    };
  }
  const reader: IAutoMovieMotionHumanPerformerReader | undefined = performerOf(
    context,
    entity,
  );
  if (reader === undefined)
    throw new Error(`The context has no performer ${entity} to place`);
  const offset: number = context.offset;
  const delay: number = props.delay ?? 0;
  const bones: (t: number) => IAutoMovieResolvedBones = reader.prepareBones();
  return {
    body: reader.body,
    bones: (t: number): IAutoMovieResolvedBones => bones(offset + t - delay),
  };
}

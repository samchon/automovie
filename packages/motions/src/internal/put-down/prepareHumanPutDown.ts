import type {
  AutoMovieHumanSide,
  IAutoMovieMotionContactFreedom,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPartCustodyPlace,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPutDown,
} from "@automovie/interface";

import { actWithHolder } from "../prop-custody/actWithHolder";
import { PUT_DOWN } from "./PUT_DOWN";

/** Lay a held prop on a mark, a bone or another prop's socket. */
export function prepareHumanPutDown(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPutDown.IParams>,
): ReturnType<typeof PUT_DOWN> {
  const { prop, hand } = context.params;
  const { target, via, freedom, at }: IDestination = declareDestination(context.params);
  const travel: IAutoMovieMotionHumanPhases.Length = {
    type: "aimed",
    reach: {
      type: "frames",
      from: via === undefined
        ? { type: "root", entity: prop }
        : { type: "site", entity: prop, site: via },
      to: at,
    },
    target: 0,
  };
  return PUT_DOWN(context, {
    timing: {
      phases: [
        { name: "carry", length: travel, event: false },
        { name: "placed", length: { type: "default", key: "grip.open" } },
        { name: "release", length: travel },
      ],
    },
    groups: [[
      actWithHolder(prop, hand, (side: AutoMovieHumanSide) => ({
        type: "custodyPlace",
        props: {
          prop,
          side,
          target,
          ...(via === undefined ? {} : { via }),
          ...(freedom === undefined ? {} : { freedom }),
          start: "start",
          time: "placed",
          end: "end",
        },
      })),
    ]],
  });
}

/** Where a prop goes, the point of it that is laid there and the place's frame. */
interface IDestination
  extends Pick<IAutoMovieMotionHumanPartCustodyPlace["props"], "target" | "via" | "freedom"> {
  /** The destination's frame, which the travel is measured to. */
  at: IAutoMovieMotionFrameTarget;
}

function declareDestination(
  params: IAutoMovieMotionHumanPutDown.IParams,
): IDestination {
  if (params.on !== undefined) {
    const { bone, offset }: IAutoMovieMotionHumanPutDown.IParamsOn = params.on;
    return {
      target: { type: "wear", on: { type: "link", link: bone }, offset },
      at: { type: "offset", of: { type: "link", link: bone }, transform: offset },
    };
  }
  if (params.onto !== undefined) {
    const { prop: entity, point: site, via }: IAutoMovieMotionHumanPutDown.IParamsOnto =
      params.onto;
    return {
      target: { type: "mount", entity, site },
      ...(via === undefined ? {} : { via }),
      at: { type: "site", entity, site },
    };
  }
  const mark: IAutoMovieMotionFrameTarget = {
    type: "world",
    transform: {
      position: params.to,
      rotation: params.rotation ?? { x: 0, y: 0, z: 0, w: 1 },
    },
  };
  const on: IAutoMovieMotionFrameTarget =
    params.yaw === undefined || params.rotation !== undefined
      ? mark
      : { type: "proportional", of: mark, axes: "world", yaw: params.yaw };
  return {
    target: { type: "rest", on },
    at: on,
    ...(params.yaw === undefined ? { freedom: ANY_HEADING } : {}),
  };
}

/** The prop may stand at any turn about the vertical. */
const ANY_HEADING: IAutoMovieMotionContactFreedom = {
  type: "slab",
  normal: { x: 0, y: 1, z: 0 },
  of: {
    type: "world",
    transform: {
      position: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    },
  },
};

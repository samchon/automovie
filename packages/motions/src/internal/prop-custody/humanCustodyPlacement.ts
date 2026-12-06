import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanPutDownPlacement,
} from "@automovie/interface";

import { ORIGIN } from "../reference-frames/ORIGIN";

/**
 * The placement a custody destination names, as the look-ahead reads it: a
 * world rest at its frame, a bone a prop is worn on, a socket it is mounted
 * on through its own `via` socket; none for a rest on any other frame, which
 * asks the grip nothing ahead.
 */
export function humanCustodyPlacement(
  props: IAutoMovieMotionHumanCustody.IDemands,
): IAutoMovieMotionHumanPutDownPlacement | undefined {
  const target: IAutoMovieMotionHumanCustody.IDestination = props.target;
  switch (target.type) {
    case "rest":
      return target.on.type === "world"
        ? {
            type: "world",
            prop: props.prop,
            hand: props.side,
            to: target.on.transform.position,
            rotation: target.on.transform.rotation,
          }
        : undefined;
    case "wear":
      return target.on.type === "link" && target.on.entity === undefined
        ? {
            type: "bone",
            prop: props.prop,
            hand: props.side,
            on: {
              bone: target.on.link as AutoMovieHumanoidBone,
              offset: target.offset ?? ORIGIN,
            },
          }
        : undefined;
    case "mount":
      return {
        type: "socket",
        prop: props.prop,
        hand: props.side,
        onto: {
          prop: target.entity,
          point: target.site,
          ...(props.via === undefined ? {} : { via: props.via }),
        },
      };
  }
}

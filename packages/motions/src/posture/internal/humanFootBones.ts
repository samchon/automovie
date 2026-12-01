import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";

import { HumanFootOutline } from "./HumanFootOutline";
import { HUMAN_FOOT_SOCKETS } from "./HUMAN_FOOT_SOCKETS";

/*
 * Collect the actual bones used by displayed foot sockets and sole outlines.
 * Parameter body: The canonical body whose actual surface and outline frames are
 * read.
 * Parameter sides: The feet an observation consumes; both when absent.
 * Returns: A fresh read-only bone-name union for genuine FK preparation;
 * ancestors remain the FK owner's responsibility.
 */
export function humanFootBones(
  body: IAutoMovieMotionHumanBody,
  sides: readonly AutoMovieHumanSide[] = ["left", "right"],
): readonly AutoMovieHumanoidBone[] {
  const bones: AutoMovieHumanoidBone[] = [];
  for (const side of sides) {
    for (const socket of HUMAN_FOOT_SOCKETS)
      if (!bones.includes(body.surfaces.sockets[`${socket}${side === "left" ? "Left" : "Right"}`]
          .bone)) bones.push(body.surfaces.sockets[`${socket}${side === "left" ? "Left" : "Right"}`]
          .bone);
    for (const frame of HumanFootOutline(body, side)) if (!bones.includes(frame.bone)) bones.push(frame.bone);
  }
  return bones;
}

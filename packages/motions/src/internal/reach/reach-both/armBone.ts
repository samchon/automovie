import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
} from "@automovie/interface";

import { motionHumanChannel } from "../../action-channels/motionHumanChannel";

export function armBone(
  bone: AutoMovieHumanoidBone,
  side: AutoMovieHumanSide,
): boolean {
  const channel = motionHumanChannel(bone);
  return channel === `${side}Arm` || channel === `${side}Hand`;
}

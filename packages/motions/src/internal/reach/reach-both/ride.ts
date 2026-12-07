import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import { armBone } from "./armBone";

/** Read the already laid driving arm instead of sampling a separate input pass. */
export function ride(
  part: IAutoMovieMotionHumanPreparedPart,
  follower: AutoMovieHumanSide,
  driver: AutoMovieHumanSide,
): IAutoMovieMotionHumanPreparedPart {
  const name: string = `reach.${follower}.on`;
  const target = part.inputs.find((input) => input.name === name)?.target;
  if (target?.type !== "link") return part;
  const bone = target.link as AutoMovieHumanoidBone;
  if (!armBone(bone, driver)) return part;
  return {
    ...part,
    inputs: part.inputs.filter((input) => input.name !== name),
    tracks: part.tracks.map((track) => {
      if (track.type !== "limb" || track.input !== name) return track;
      const { input: _input, ...local } = track;
      return { ...local, on: bone };
    }),
  };
}

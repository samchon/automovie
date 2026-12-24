import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import { FRAME } from "./FRAME";
import type { IFrameReader } from "./IFrameReader";
import type { IInfluenceLaw } from "./IInfluenceLaw";
import { addWrench } from "./addWrench";
import { listFrameSeconds } from "./listFrameSeconds";
import { readSize } from "./readSize";
import { turnVector } from "./turnVector";

/** Prepare a force at a frame of one body, in the axes of another. */
export function prepareForceLaw(
  { statement, during, size, force, moment, at, in: axes }: AutoMoviePhysicsInfluencePreparing.ILaw.IForce,
  body: number,
  link: number,
  readPlace: IFrameReader,
  readAxes: IFrameReader,
): IInfluenceLaw {
  const place: Float64Array = new Float64Array(FRAME);
  const frame: Float64Array = new Float64Array(FRAME);
  return {
    statement, during, links: [link], doubts: [0], even: false, signs: [], carry: null, inside: null, entry: null, parts: null,
    seconds: [size, at, axes].flatMap(listFrameSeconds),
    act: (second, links, out): void => {
      const share: number = readSize(size, second);
      readPlace(second, links, place);
      readAxes(second, links, frame);
      addWrench(links[body], link, place, turnVector(frame, force, share), out);
      if (!moment) return;
      for (const [k, value] of turnVector(frame, moment, share).entries()) out[6 * link + 3 + k] += value;
    },
  };
}

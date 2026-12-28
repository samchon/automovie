import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import { FRAME } from "./FRAME";
import type { IFrameLoad } from "./IFrameLoad";
import type { IFrameReader } from "./IFrameReader";
import type { IFrameShares } from "./IFrameShares";
import type { IInfluenceLaw } from "./IInfluenceLaw";
import { listFrameSeconds } from "./listFrameSeconds";
import { readSize } from "./readSize";
import { turnVector } from "./turnVector";

/** Prepare a force at a frame as it acts on one body, in the axes of another frame. */
export function prepareForceLaw(
  { statement, during, size, force, moment, at, in: axes }: AutoMoviePhysicsInfluencePreparing.ILaw.IForce,
  { links: reached, add }: IFrameLoad,
  readPlace: IFrameReader,
  readAxes: IFrameReader,
): IInfluenceLaw {
  const place: Float64Array = new Float64Array(FRAME);
  const frame: Float64Array = new Float64Array(FRAME);
  return {
    statement,
    during,
    links: reached,
    doubts: reached.map(() => 0),
    even: false,
    signs: null,

    inside: null,
    entry: null,
    parts: null,
    seconds: [size, at, axes].flatMap((curve) => listFrameSeconds(curve, during.start, during.end)),
    act: (second, links, out): void => {
      const share: number = readSize(size, second);
      const shares: IFrameShares | null = readPlace(second, links, place);
      readAxes(second, links, frame);
      add(
        shares,
        links,
        place,
        turnVector(frame, force, share),
        moment ? turnVector(frame, moment, share) : [0, 0, 0],
        out,
      );
    },
  };
}

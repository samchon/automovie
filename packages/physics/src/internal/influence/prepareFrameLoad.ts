import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import { FRAME } from "./FRAME";
import type { IFrameLoad } from "./IFrameLoad";
import { addWrench } from "./addWrench";
import { prepareMade } from "./prepareMade";

/** What no link of the body carries. */
const NONE: IFrameLoad = { links: [], add: (): void => undefined };

/**
 * Prepare to hand a push at a frame on to the links of one body that carry it.
 *
 * Each carrier of a frame that is made of others gets its share of the force at the
 * place of the push, and the same share of the moment. So the shares add up to the
 * push. A share of something else than this body is left out.
 *
 * @param body Place of the body in the request.
 */
export function prepareFrameLoad(
  frame: AutoMoviePhysicsInfluencePreparing.IFrame,
  bodies: readonly AutoMoviePhysicsInfluencePreparing.IBody[],
  body: number,
): IFrameLoad {
  if (frame.type === "link") {
    if (frame.body !== bodies[body].body) return NONE;
    const { link } = frame;
    return {
      links: [link],
      add: (_, links, place, force, moment, out): void => {
        addWrench(links[body], link, place, force, out);
        for (let axis: number = 0; axis < 3; ++axis)
          out[6 * link + 3 + axis] += moment[axis];
      },
    };
  }
  if (frame.type !== "made") return NONE;
  const made: ReturnType<typeof prepareMade> = prepareMade(frame, bodies);
  if (typeof made === "number") return NONE;
  const loads: readonly IFrameLoad[] = made.members.map(
    ({ frame: own, weight }) =>
      weight > 0 ? prepareFrameLoad(own, bodies, body) : NONE,
  );
  const own: Float64Array = new Float64Array(FRAME);
  return {
    links: [...new Set(loads.flatMap(({ links }) => links))],
    add: (second, links, place, force, moment, out): void => {
      const shares: readonly number[] = made.read(second, links, own);
      for (const [member, { links: reached, add }] of loads.entries()) {
        const share: number = shares[member];
        if (reached.length === 0 || share === 0) continue;
        add(
          second,
          links,
          place,
          [share * force[0], share * force[1], share * force[2]],
          [share * moment[0], share * moment[1], share * moment[2]],
          out,
        );
      }
    },
  };
}

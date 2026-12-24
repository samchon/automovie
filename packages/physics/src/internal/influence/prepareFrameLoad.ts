import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import { FRAME } from "./FRAME";
import type { IFrameLoad } from "./IFrameLoad";
import { addWrench } from "./addWrench";
import { prepareMean } from "./prepareMean";

/** What no link of the body carries. */
const NONE: IFrameLoad = { links: [], add: (): void => undefined };

/**
 * Prepare to hand a push at a frame on to the links of one body that carry it.
 *
 * What a frame is made of shares the push so that it does the same work on all of them as on the frame. The
 * shares add up to the push, and their moments too. A share of something else than this body is left out.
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
  const mean: ReturnType<typeof prepareMean> = prepareMean(frame, bodies);
  if (typeof mean === "number") return NONE;
  const loads: readonly IFrameLoad[] = mean.members.map((member) =>
    prepareFrameLoad(member.frame, bodies, body),
  );
  const made: Float64Array = new Float64Array(FRAME);
  return {
    links: [...new Set(loads.flatMap(({ links }) => links))],
    add: (second, links, place, force, moment, out): void => {
      const { frames, beside, shares } = mean.read(second, links, made);
      /** From the mean to the place of the push, which goes with the frame. */
      const [x, y, z]: readonly number[] = beside.map((value, axis) => value + place[axis] - made[axis]);
      const turns: readonly [number, number, number] = [y * force[2] - z * force[1], z * force[0] - x * force[2], x * force[1] - y * force[0]];
      const [u, v, w]: readonly number[] = turns.map((value, axis) => value + moment[axis]);
      for (const [member, { links: reached, add }] of loads.entries()) {
        if (reached.length === 0) continue;
        const { weight } = mean.members[member];
        const share: readonly number[] = shares[member];
        const [px, py, pz]: Float64Array = frames[member];
        // The force at the place of this member bears its own part of the turn already.
        add(second, links, [px + x, py + y, pz + z], [weight * force[0], weight * force[1], weight * force[2]],
          turns.map((value, axis) => share[axis] * u + share[3 + axis] * v + share[6 + axis] * w - weight * value), out);
      }
    },
  };
}

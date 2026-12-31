import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import type { ILooseEnd } from "./ILooseEnd";

/**
 * State the frame of a law by the movers that carry it, so that the bound of a stated frame holds for it.
 *
 * The number of a mover stands for that of a body with one link. Only how far the origin lies from what carries it counts for a
 * bound, so the attitude there is left out.
 *
 * @param frame The frame as the law states it.
 * @param end The same as it is read.
 * @returns The frame, or `null` where points of loose parts carry it, whose movement is what is asked.
 */
export function leadFrame(
  frame: AutoMoviePhysicsInfluencePreparing.IFrame,
  { mover, own, made }: ILooseEnd,
): AutoMoviePhysicsInfluencePreparing.IFrame | null {
  if (mover >= 0)
    return {
      type: "link",
      body: mover,
      link: 0,
      at: {
        position: { x: own?.[0] ?? 0, y: own?.[1] ?? 0, z: own?.[2] ?? 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
    };
  if (made === undefined || frame.type !== "made") return null;
  const members: AutoMoviePhysicsInfluencePreparing.IFrameMade.IMember[] = [];
  for (const [index, number] of made.rule.members.entries()) {
    const { frame: stated, weight } = frame.members[number]!;
    const led: AutoMoviePhysicsInfluencePreparing.IFrame | null = leadFrame(stated, made.members[index]!.end);
    if (led === null) return null;
    members.push({ frame: led, weight });
  }
  return { ...frame, members };
}

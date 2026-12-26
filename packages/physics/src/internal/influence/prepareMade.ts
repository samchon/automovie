import { AutoMovieGeometryFrameRuleOperations as Rule } from "@automovie/geometry";

import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import { FRAME } from "./FRAME";
import type { IFrameReader } from "./IFrameReader";
import type { IFrameRule } from "./IFrameRule";
import type { IFrameShares } from "./IFrameShares";
import { placeFrame } from "./placeFrame";
import { prepareFrameReader } from "./prepareFrameReader";
import { prepareFrameRule } from "./prepareFrameRule";
import { writeStillFrame } from "./writeStillFrame";

/**
 * Prepare the reading of a frame that a rule places from others.
 *
 * @returns The frame, or the number of a body that is not one of `bodies`.
 */
export function prepareMade(
  { rule, at, undecided, members: stated }: AutoMoviePhysicsInfluencePreparing.IFrameMade,
  bodies: readonly AutoMoviePhysicsInfluencePreparing.IBody[],
): IMade | number {
  const placing: IFrameRule = prepareFrameRule(
    rule,
    stated.map(({ weight }) => weight),
  );
  const members: readonly AutoMoviePhysicsInfluencePreparing.IFrameMade.IMember[] =
    placing.members.map((member) => stated[member]);
  const readers: IFrameReader[] = [];
  for (const { frame } of members) {
    const reader: IFrameReader | number = prepareFrameReader(frame, bodies);
    if (typeof reader === "number") return reader;
    readers.push(reader);
  }
  const own: Float64Array = new Float64Array(FRAME);
  return {
    members,
    read: (second, links, out) => {
      const inner: (IFrameShares | null)[] = [];
      const { value, shares, doubt }: Rule.IRuledFrame = placing.place(
        readers.map((read) => {
          inner.push(read(second, links, own));
          return placeFrame(own);
        }),
      );
      if (doubt !== null) undecided?.(second, doubt);
      const laid: Rule.IFramePlace = Rule.fixFrame(value, at);
      writeStillFrame(laid.at, out, 0);
      out.set(laid.given!, 12);
      return { shares, members: inner };
    },
  };
}

/** A frame that a rule places from others. */
interface IMade {
  /** The frames that count. */
  readonly members: readonly AutoMoviePhysicsInfluencePreparing.IFrameMade.IMember[];

  /** Write the frame in motion, and give the share by which each member carries it. */
  readonly read: (
    second: number,
    links: readonly Float64Array[],
    out: Float64Array,
  ) => IFrameShares;
}

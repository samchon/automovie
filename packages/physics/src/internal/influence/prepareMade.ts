import { AutoMovieGeometryFrameRuleOperations } from "@automovie/geometry";

import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import { FRAME } from "./FRAME";
import type { IFrameReader } from "./IFrameReader";
import type { IFrameRule } from "./IFrameRule";
import type { IFrameShares } from "./IFrameShares";
import { createFramePlace } from "./createFramePlace";
import { placeFrame } from "./placeFrame";
import { prepareFrameRule } from "./prepareFrameRule";
import { writeStillFrame } from "./writeStillFrame";

/**
 * Prepare the reading of a frame that a rule places from others.
 *
 * @returns The frame, or the number of a body that is not one of `bodies`.
 */
export function prepareMade(
  { rule, at, undecided, members: stated }: AutoMoviePhysicsInfluencePreparing.IFrameMade,
  prepare: (
    frame: AutoMoviePhysicsInfluencePreparing.IFrame,
  ) => IFrameReader | number,
): IMade | number {
  const placing: IFrameRule = prepareFrameRule(
    rule,
    stated.map(({ weight }) => weight),
  );
  const members: readonly AutoMoviePhysicsInfluencePreparing.IFrameMade.IMember[] =
    placing.members.map((member) => stated[member]);
  const readers: IFrameReader[] = [];
  for (const { frame } of members) {
    const reader: IFrameReader | number = prepare(frame);
    if (typeof reader === "number") return reader;
    readers.push(reader);
  }
  const own: Float64Array = new Float64Array(FRAME);
  // Each member needs its own place until the rule has consumed all of them.
  const places = readers.map(() => createFramePlace());
  const leaves = members.every(({ frame }) => frame.type !== "made")
    ? new Array<null>(readers.length).fill(null)
    : null;
  return {
    members,
    read: (second, links, out) => {
      // Nested shares can outlive the placement. Only the all-null leaf list is constant.
      const inner: (IFrameShares | null)[] = leaves ?? new Array(readers.length);
      for (let i = 0; i < readers.length; ++i) {
        const shares = readers[i]!(second, links, own);
        if (!leaves) inner[i] = shares;
        placeFrame(own, places[i]!);
      }
      const { value, shares, doubt }: AutoMovieGeometryFrameRuleOperations.IRuledFrame = placing.place(places);
      if (doubt !== null) undecided?.(second, doubt);
      const laid: AutoMovieGeometryFrameRuleOperations.IFramePlace = AutoMovieGeometryFrameRuleOperations.fixFrame(value, at);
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

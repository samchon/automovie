import {
  AutoMovieGeometryFrameRuleOperations as Rule,
  AutoMovieGeometrySurfaceLineOperations as Line,
} from "@automovie/geometry";

import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import { readFrameTurn } from "../loose-simulation/readFrameTurn";
import { FRAME } from "./FRAME";
import type { IFrameReader } from "./IFrameReader";
import { prepareFrameReader } from "./prepareFrameReader";
import { writeStillFrame } from "./writeStillFrame";

/**
 * Prepare the reading of a frame that a rule places from others.
 *
 * @returns The frame, or the number of a body that is not one of `bodies`.
 */
export function prepareMade(
  frame: AutoMoviePhysicsInfluencePreparing.IFrameMade,
  bodies: readonly AutoMoviePhysicsInfluencePreparing.IBody[],
): IMade | number {
  const { rule, at, undecided } = frame;
  /** The solids onto which the frame is laid, by the members behind the first. */
  const solids: readonly (Line.ISurfaceLineBody | null)[] =
    rule?.type === "projected"
      ? rule.onto.map((solid) => Line.prepareSurfaceLine(solid).value)
      : [];
  const members: readonly AutoMoviePhysicsInfluencePreparing.IFrameMade.IMember[] =
    frame.members.filter(({ weight }, index) => {
      if (rule?.type === "aimed") return true;
      if (rule?.type === "projected") return index === 0 || solids[index - 1];
      return weight > 0;
    });
  const readers: IFrameReader[] = [];
  for (const { frame: own } of members) {
    const reader: IFrameReader | number = prepareFrameReader(own, bodies);
    if (typeof reader === "number") return reader;
    readers.push(reader);
  }

  const weights: readonly number[] = members.map(({ weight }) => weight);
  const surfaces: readonly Omit<Rule.IFrameSurface, "link">[] =
    rule?.type === "projected"
      ? solids.flatMap((solid, index) =>
          solid
            ? [{ solid, inWorld: rule.onto[index].kind === "terrain" }]
            : [],
        )
      : [];
  const place = (places: readonly Rule.IFramePlace[]): Rule.IRuledFrame => {
    switch (rule?.type) {
      case "aimed":
        return Rule.placeAimed(places[0], places[1], rule.axis, rule.upright);
      case "projected":
        return Rule.placeProjected(
          places[0],
          surfaces.map((one, index) => ({ ...one, link: places[1 + index] })),
          rule.along,
          rule.sunk,
        );
      case "mass":
        return Rule.placeMass(places, weights);
      case undefined:
        return Rule.placeBetween(places, weights);
    }
  };
  const own: Float64Array = new Float64Array(FRAME);
  return {
    members,
    read: (second, links, out) => {
      const { value, shares, doubt }: Rule.IRuledFrame = place(
        readers.map((read) => {
          read(second, links, own);
          return placeOf(own);
        }),
      );
      if (doubt !== null) undecided?.(second, doubt);
      const laid: Rule.IFramePlace = Rule.fixFrame(value, at);
      writeStillFrame(laid.at, out, 0);
      out.set(laid.given!, 12);
      return shares;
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
  ) => readonly number[];
}

/** Write a frame in motion as one whose velocity is known and that no link moves. */
function placeOf(frame: Float64Array): Rule.IFramePlace {
  const [x, y, z, w] = readFrameTurn(frame);
  return {
    at: {
      position: { x: frame[0], y: frame[1], z: frame[2] },
      rotation: { x, y, z, w },
    },
    sources: [],
    given: frame.slice(12, 18),
  };
}

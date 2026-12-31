import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import { upperDiv } from "../clearance/upperDiv";
import { upperHypot3 } from "../clearance/upperHypot3";
import { upperProduct } from "../clearance/upperProduct";
import type { IFrameLoad } from "./IFrameLoad";
import { addWrench } from "./addWrench";
import { prepareFrameRule } from "./prepareFrameRule";

/** What no link of the body carries. */
const NONE: IFrameLoad = { links: [], ways: [], add: (): void => undefined };

/**
 * Prepare to hand a push at a frame on to the links of one body that carry it.
 *
 * Each carrier of a frame that is made of others gets its share of the force at the
 * place of the push, and the same share of the moment. So the shares add up to the
 * push. A share of something else than this body is left out.
 *
 * Validates and prepares nested `made` frames in a single bottom-up pass (`O(d)` in
 * nesting depth) without constructing throwaway `IFrameReader` closures.
 *
 * @param body Place of the body in the request.
 */
export function prepareFrameLoad(
  frame: AutoMoviePhysicsInfluencePreparing.IFrame,
  bodies: readonly AutoMoviePhysicsInfluencePreparing.IBody[],
  body: number,
): IFrameLoad {
  return buildLoad(frame, bodies, body) ?? NONE;
}

function buildLoad(
  frame: AutoMoviePhysicsInfluencePreparing.IFrame,
  bodies: readonly AutoMoviePhysicsInfluencePreparing.IBody[],
  body: number,
): IFrameLoad | null {
  if (frame.type === "moves" || frame.type === "told") return NONE;
  if (frame.type === "points") return null;
  if (frame.type === "link") {
    if (!bodies.some((one) => one.body === frame.body)) return null;
    if (frame.body !== bodies[body]!.body) return NONE;
    const { link, at: { position: { x, y, z } } } = frame;
    return {
      links: [link],
      ways: [{ link, share: 1, arm: upperHypot3(x, y, z) }],
      add: (_, links, place, force, moment, out): void => {
        addWrench(links[body]!, link, place, force, out);
        for (let axis: number = 0; axis < 3; ++axis)
          out[6 * link + 3 + axis]! += moment[axis]!;
      },
    };
  }
  const { rule, members: stated } = frame;
  const placing = prepareFrameRule(
    rule,
    stated.map(({ weight }) => weight),
  );
  const loads: IFrameLoad[] = [];
  for (const memberIndex of placing.members) {
    const { frame: own, weight } = stated[memberIndex]!;
    const child: IFrameLoad | null = buildLoad(own, bodies, body);
    if (child === null) return null;
    loads.push(weight > 0 ? child : NONE);
  }
  const shares: readonly number[] = mostShares(rule, placing.members.map((member) => stated[member]!.weight));
  return {
    links: [...new Set(loads.flatMap(({ links }) => links))],
    ways: loads.flatMap(({ ways }, member) =>
      ways.map(({ link, share }) => ({ link, share: upperProduct(share, shares[member]!), arm: null })),
    ).filter(({ share }) => share > 0),
    add: (read, links, place, force, moment, out): void => {
      for (const [member, { links: reached, add }] of loads.entries()) {
        const share: number = read!.shares[member]!;
        if (reached.length === 0 || share === 0) continue;
        add(
          read!.members[member],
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

/** Bound the share that each member of a rule can get of a push. */
function mostShares(
  rule: AutoMoviePhysicsInfluencePreparing.IFrameMade.Rule | undefined,
  weights: readonly number[],
): readonly number[] {
  // The solid that a line meets first carries the frame, and nobody knows which one that is.
  if (rule?.type === "projected") return weights.map(() => 1);
  if (rule !== undefined && rule.type !== "mass") {
    const bearer: number = rule.type === "carried" ? 2 : 0;
    return weights.map((_, member) => (member === bearer ? 1 : 0));
  }
  const total: number = weights.reduce((sum, weight) => sum + weight, 0);
  return weights.map((weight) => upperDiv(weight, total));
}

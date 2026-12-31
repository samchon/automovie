import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import { upperDiv } from "../clearance/upperDiv";
import type { IFrameBounder } from "./IFrameBounder";
import type { IFrameCalculus } from "./IFrameCalculus";

/**
 * Prepare the bound of a stated frame from those of what carries it.
 *
 * @returns The bound, or `null` where nothing tells how fast its origin goes. That is so for a frame that is told at each call,
 *   for one that is laid on a solid, which may jump to another one, and for one beside an origin whose
 *   turning has no bound.
 */
export function chainFrameBound<T>(
  frame: AutoMoviePhysicsInfluencePreparing.IFrame,
  bodies: readonly Pick<AutoMoviePhysicsInfluencePreparing.IBody, "body">[],
  calculus: IFrameCalculus<T>,
): IFrameBounder<T> | null {
  if (frame.type === "told" || frame.type === "points") return null;
  if (frame.type === "moves")
    return { turns: true, read: (from, to) => calculus.move(frame.move, from, to) };
  const { x, y, z } = frame.at.position;
  const beside: T = calculus.stay(frame.at.position);
  if (frame.type === "link") {
    const index: number = bodies.findIndex(({ body }) => body === frame.body);
    return index < 0
      ? null
      : { turns: true, read: (_from, _to, links) => calculus.carry(links(index, frame.link), beside) };
  }
  const placed: IFrameBounder<T> | null = chainRule(frame, bodies, calculus);
  if (placed === null) return null;
  const isBeside: boolean = x !== 0 || y !== 0 || z !== 0;
  if (isBeside && !placed.turns) return null;
  return {
    turns: placed.turns,
    read: (...asked) => (isBeside ? calculus.carry(placed.read(...asked), beside) : placed.read(...asked)),
  };
}

/** Bound a frame as its rule places it from others. */
function chainRule<T>(
  { rule, members }: AutoMoviePhysicsInfluencePreparing.IFrameMade,
  bodies: readonly Pick<AutoMoviePhysicsInfluencePreparing.IBody, "body">[],
  calculus: IFrameCalculus<T>,
): IFrameBounder<T> | null {
  if (rule?.type === "projected") return null;
  const isShared: boolean = rule === undefined || rule.type === "mass";
  // Only the origin of what is aimed counts, and a mean takes no notice of a member without a weight.
  const counted: readonly AutoMoviePhysicsInfluencePreparing.IFrameMade.IMember[] =
    rule?.type === "aimed"
      ? members.slice(0, 1)
      : isShared
        ? members.filter(({ weight }) => weight > 0)
        : members;
  const bounders: IFrameBounder<T>[] = [];
  for (const { frame } of counted) {
    const own: IFrameBounder<T> | null = chainFrameBound(frame, bodies, calculus);
    if (own === null) return null;
    bounders.push(own);
  }
  const [first, second, third] = bounders;
  if (rule?.type === "aimed")
    return { turns: false, read: (...asked) => calculus.align(first!.read(...asked), null) };
  if (rule?.type === "aligned")
    return {
      turns: second!.turns,
      read: (...asked) => calculus.align(first!.read(...asked), second!.read(...asked)),
    };
  if (rule?.type === "carried") {
    // The place swings about both carriers, so it has a bound only where these turn within one.
    if (!second!.turns || !third!.turns) return null;
    return {
      turns: first!.turns,
      read: (...asked) => calculus.carry(third!.read(...asked), calculus.relate(first!.read(...asked), second!.read(...asked))),
    };
  }
  const total: number = counted.reduce((sum, { weight }) => sum + weight, 0);
  const shares: readonly number[] = counted.map(({ weight }) => upperDiv(weight, total));
  // A mean of one member is that member. That of several has the attitude nearest to theirs, which may turn over at once.
  if (rule === undefined && bounders.length === 1) return first!;
  return {
    turns: rule?.type === "mass",
    read: (...asked) => {
      const mean: T = calculus.mean(bounders.map(({ read }) => read(...asked)), shares);
      return rule === undefined ? calculus.align(mean, null) : mean;
    },
  };
}

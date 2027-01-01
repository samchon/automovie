import type {
  IAutoMovieFrameReference,
  IAutoMovieInstantReference,
  IAutoMovieStagingInterval,
  IAutoMovieStagingRelation,
} from "@automovie/interface";

import type { IAutoMovieMotionJoin } from "../../primitives/act/IAutoMovieMotionJoin";
import { approached } from "./approached";
import { stated } from "./stated";

type Relation = Omit<IAutoMovieStagingRelation, "location">;

/** Two frames that stay together for a time, with whatever else is stated about it. */
export function joined(
  id: string,
  interval: IAutoMovieStagingInterval,
  a: IAutoMovieFrameReference,
  b: IAutoMovieFrameReference,
  { hold, begin, end, lead, load, friction, tolerance, closes, cord, except }: Omit<IAutoMovieMotionJoin, "a" | "b"> = {},
  meet: "frames" | "surfaces" = "frames",
  from?: IAutoMovieInstantReference,
): Relation {
  // Build the sparse relation in declaration order without enumerating all sixteen fields.
  const relation: { -readonly [Key in keyof Relation]: Relation[Key] } = {
    type: "relation", id, during: interval, a, b, meet,
  };
  if (hold !== undefined) relation.hold = hold;
  if (from !== undefined) relation.begin = approached(begin, from);
  else if (begin !== undefined) relation.begin = begin;
  if (end !== undefined) relation.end = end;
  if (lead !== undefined) relation.lead = lead;
  if (load !== undefined) relation.load = load;
  if (friction !== undefined) relation.friction = friction;
  if (tolerance !== undefined) relation.tolerance = tolerance;
  if (closes !== undefined) relation.closes = closes;
  if (cord !== undefined) relation.cord = cord;
  if (except !== undefined) relation.except = except;
  // Keep a missing frame absent for validation.
  return a === undefined || b === undefined ? stated(relation) : relation;
}

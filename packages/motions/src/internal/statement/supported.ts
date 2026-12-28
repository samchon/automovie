import type { IAutoMovieInstantNamed, IAutoMovieStagingInterval } from "@automovie/interface";

import type { AutoMovieMotionWhen } from "../../primitives/act/AutoMovieMotionWhen";
import type { IAutoMovieMotionCarrier } from "../../primitives/act/IAutoMovieMotionCarrier";
import type { IAutoMovieMotionJoin } from "../../primitives/act/IAutoMovieMotionJoin";
import type { IAutoMovieMotionPose } from "../../primitives/act/IAutoMovieMotionPose";
import type { IActParts } from "./IActParts";
import type { ILabelled } from "./ILabelled";
import type { StatementDraft } from "./StatementDraft";
import { balancing } from "./balancing";
import { carried } from "./carried";
import { during } from "./during";
import { facing } from "./facing";
import { joined } from "./joined";
import { stood } from "./stood";

/** The contacts, optional carrier path, common balance and pose of a supported body, in that order. */
export function supported(
  own: ILabelled,
  prefix: string,
  ends: readonly IAutoMovieMotionJoin[],
  { arrives, lasts, balanced, pose }: {
    readonly arrives?: AutoMovieMotionWhen;
    readonly lasts: AutoMovieMotionWhen | null;
    readonly balanced: readonly string[];
    readonly pose: IAutoMovieMotionPose;
  },
  carrier: IAutoMovieMotionCarrier | null = null,
): IActParts {
  const { moments, end } = own.meets("contact", arrives, lasts);
  const contact = own.at("contact");
  const interval: IAutoMovieStagingInterval = during(contact, end);
  const from: IAutoMovieInstantNamed | undefined = arrives === undefined ? undefined : own.at("begin");
  const way: StatementDraft[] = ends.map((join: IAutoMovieMotionJoin, index: number): StatementDraft =>
    joined(prefix + index, interval, join.a, facing(join.b), join, "frames", from));
  if (carrier !== null) way.push(carried(carrier, interval));
  way.push(...balancing(balanced, interval));
  for (const statement of stood(own.leading("contact", arrives, end), contact, pose))
    way.push(statement);
  return { moments, way };
}

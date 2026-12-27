import type { IAutoMovieInstantReference } from "@automovie/interface";

import type { IAutoMovieMotionBearing } from "../../primitives/act/IAutoMovieMotionBearing";
import type { IAutoMovieMotionStance } from "../../primitives/act/IAutoMovieMotionStance";
import type { IOwnNames } from "./IOwnNames";
import type { StatementDraft } from "./StatementDraft";
import { balancing } from "./balancing";
import { during } from "./during";
import { facing } from "./facing";
import { joined } from "./joined";
import { keptFrom } from "./keptFrom";

/**
 * What each end that bears the body stands on, and what stays in balance over it. An end
 * that is stated elsewhere or bears nothing gives no statement.
 *
 * @param end Until when an end that stays does so and the balance is kept, `null` to the end
 *   of the staging.
 */
export function borne(
  { bearings, balanced }: Pick<IAutoMovieMotionStance, "bearings" | "balanced">,
  end: IAutoMovieInstantReference | null,
  { at }: IOwnNames,
): readonly StatementDraft[] {
  return [
    ...bearings.flatMap((
      bearing: IAutoMovieMotionBearing,
      index: number,
    ): readonly StatementDraft[] => {
      const id: string = `bearing${index}`;
      if (bearing.type === "on")
        return [joined(id, during(bearing.since, bearing.until), bearing.on, facing(bearing.end), { hold: bearing.hold })];
      return bearing.type === "stays" ? [joined(id, during(at("begin"), end), bearing.on, facing(bearing.end), { hold: keptFrom(at("begin")) })] : [];
    }),
    ...balancing(balanced, during(at("begin"), end)),
  ];
}

import type { IAutoMovieStagingGroup } from "@automovie/interface";

import type { IAutoMovieMotionStart } from "../../primitives/act/IAutoMovieMotionStart";
import type { IActParts } from "./IActParts";
import { after } from "./after";
import { located } from "./located";
import { stated } from "./stated";

/**
 * The group of one act.
 *
 * Its moments and what outlasts the act stand directly in it. The rest stands in an
 * inner group `way`, which ends when the act is called off.
 *
 * @param write States the act. It gets what the author gave.
 * @param label Label of both groups, with which the act names what it states itself. A name
 *   without it is one that the author gave.
 */
export function act<Props extends IAutoMovieMotionStart>(
  props: Props,
  write: (
    given: Omit<Props, "id" | "location">,
  ) => IActParts & Pick<IAutoMovieStagingGroup, "bindings">,
  label: string,
): IAutoMovieStagingGroup {
  const { id, location, ...given } = props;
  const { moments, lasting = [], way, bindings }: ReturnType<typeof write> = write(
    given,
  );
  return stated({
    type: "group",
    id,
    location,
    label,
    statements: [
      ...located(location, [after("begin", props.from, 0), ...moments, ...lasting]),
      stated({
        type: "group" as const,
        id: "way",
        location,
        label,
        statements: located(location, way),
        bindings,
        until: props.until,
      }),
    ],
  });
}

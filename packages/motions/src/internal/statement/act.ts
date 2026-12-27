import type {
  IAutoMovieStagingGroup,
  IAutoMovieStagingStatement,
} from "@automovie/interface";

import type { IAutoMovieMotionStart } from "../../primitives/act/IAutoMovieMotionStart";
import type { IActParts } from "./IActParts";
import { after } from "./after";
import { idsOf } from "./idsOf";
import { located } from "./located";
import { outward } from "./outward";
import { stated } from "./stated";

/**
 * The group of one act.
 *
 * Its moments and what outlasts the act stand directly in it. The rest stands in an
 * inner group `way`, which ends when the act is called off.
 *
 * @param write States the act. It gets what the author gave, as it reads from inside
 *   the group, and names its own moments plainly.
 */
export function act<Props extends IAutoMovieMotionStart>(
  props: Props,
  write: (
    given: Omit<Props, "id" | "location">,
  ) => IActParts & Pick<IAutoMovieStagingGroup, "bindings">,
): IAutoMovieStagingGroup {
  const { id, location, ...rest } = props;
  const given: Omit<Props, "id" | "location"> = outward(rest);
  const { moments, lasting = [], way, bindings }: ReturnType<typeof write> = write(
    given,
  );
  const inner: readonly IAutoMovieStagingStatement[] = located(location, way);
  const scope: readonly ReadonlySet<string>[] = [idsOf(inner)];
  const { from, until } = given as Pick<IAutoMovieMotionStart, "from" | "until">;
  const called: IAutoMovieStagingGroup = {
    type: "group",
    id: "way",
    location,
    statements: outward.statements(inner, scope),
    ...(bindings === undefined ? {} : { bindings: outward(bindings, scope) }),
  };
  return stated({
    type: "group",
    id,
    location,
    statements: [
      ...located(location, [after("begin", from, 0), ...moments, ...lasting]),
      stated({
        ...called,
        until: until === undefined ? undefined : outward(until, scope),
      }),
    ],
  });
}

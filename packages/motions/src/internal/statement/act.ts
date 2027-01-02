import type { IAutoMovieStagingGroup, IAutoMovieStagingStatement } from "@automovie/interface";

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
 * @param label Label for the planned instants and lasting statements.
 * @param wayLabel Label for the cuttable group. A distinct label lets both groups refer
 *   to inputs owned by the outer group.
 */
export function act<Props extends IAutoMovieMotionStart>(
  props: Props,
  write: (
    given: Omit<Props, "id" | "location">,
  ) => IActParts & Pick<IAutoMovieStagingGroup, "bindings" | "phasePose">,
  label: string,
  wayLabel: string = label,
): IAutoMovieStagingGroup {
  const { id, location, ...given } = props;
  const { moments, lasting = [], way, bindings, phasePose }: ReturnType<typeof write> = write(
    given,
  );
  const statements: IAutoMovieStagingStatement[] = located(location, [
    after("begin", props.from, 0),
    ...moments,
    ...lasting,
  ]);
  const actions = located(location, way);
  const until = props.until;
  const source = location === undefined ? {} : { location };
  statements.push({
    type: "group",
    id: "way",
    ...source,
    label: wayLabel,
    statements: actions,
    ...(bindings === undefined ? {} : { bindings }),
    ...(until === undefined ? {} : { until }),
  });
  const group: IAutoMovieStagingGroup = {
    type: "group",
    id,
    ...source,
    label,
    statements,
    ...(phasePose === undefined ? {} : { phasePose }),
  };
  // An untyped caller can omit the id. Keep it absent for validation.
  return id === undefined ? stated(group) : group;
}

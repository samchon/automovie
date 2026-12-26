import type { IAutoMovieResolvedRig, IAutoMovieStagingBody, IAutoMovieStagingGroup } from "@automovie/interface";
import { AutoMovieKinematicsStagingReading } from "@automovie/kinematics";

import { STAGE_START } from "../staging/STAGE_START";

/** What is wrong with an act on these bodies as it is read: unknown names, missing values, times that no body has. Nothing is solved. */
export function readActErrors(props: {
  readonly bodies: readonly IAutoMovieStagingBody[];
  readonly rigs: Readonly<Record<string, IAutoMovieResolvedRig>>;
  readonly act: IAutoMovieStagingGroup;
}): readonly string[] {
  const { bodies, rigs, act } = props;
  const read = AutoMovieKinematicsStagingReading.read({
    rigs,
    staging: {
      type: "staging", id: "acts", tolerance: { distance: 0.001, angle: 0.5, time: 0.001 },
      gravity: { x: 0, y: -9.80665, z: 0 }, clearance: null, report: [], bodies,
      statements: [{ type: "instant", id: STAGE_START.id, at: { type: "second", second: 0 } }, act],
    },
  });
  return read.success ? [] : read.errors.map(({ reason }) => reason);
}

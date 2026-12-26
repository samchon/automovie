import type { IAutoMovieDeclaration, IAutoMovieResolvedRig, IAutoMovieStagingBody } from "@automovie/interface";
import { AutoMovieKinematicsRigAdmission } from "@automovie/kinematics";

import { assure } from "../staging/assure";
import { compileActs } from "../staging/compileActs";

/** A body with what gives its rig, unless it states the rig itself. */
export interface IStillBody {
  readonly body: IAutoMovieStagingBody;
  readonly declaration?: IAutoMovieDeclaration;
}

/**
 * The whole rig of each body by its id, as the public SDK makes it from the declaration.
 *
 * The staging ends as it begins, so it is one still pose and nothing is played.
 */
export function readStillRigs(bodies: readonly IStillBody[]): Readonly<Record<string, IAutoMovieResolvedRig>> {
  const still = compileActs({
    seconds: 0, bodies: bodies.map(({ body }) => body), statements: [],
    declarations: bodies.flatMap(({ declaration }) => declaration ?? []),
  });
  assure(still.value !== null, () => JSON.stringify(still));
  return Object.fromEntries(still.value.motion.bodies.map(({ id, rig: { rig, whole } }) => {
    const admitted = AutoMovieKinematicsRigAdmission.admit({ rig: whole?.rig ?? rig });
    assure(admitted.success, () => JSON.stringify(admitted));
    return [id, admitted.value];
  }));
}

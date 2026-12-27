import type { IAutoMovieRecoveryError } from "@automovie/interface";

import { recoveryAdmissionFinding } from "../operation-results/recoveryAdmissionFinding";

/** Lower a setting to another one that it cannot exceed, and tell it. */
export function capRecoverySetting<Name extends string, Cap extends string, Settings extends Record<Name | Cap, number>>(
  given: Settings,
  path: string,
  name: Name,
  cap: Cap,
  found: { push(finding: IAutoMovieRecoveryError.IAdmission): unknown },
): Settings {
  if (given[name] <= given[cap]) return given;
  found.push(
    recoveryAdmissionFinding(
      `${path}.${name}`,
      given[name],
      `At most ${cap}, ${given[cap]}.`,
      `The setting exceeds ${cap}. ${given[cap]} is taken.`,
      `Lower ${name}, or raise ${cap}.`,
    ),
  );
  return { ...given, [name]: given[cap] };
}

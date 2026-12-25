import type { IAutoMovieRecoveryPhotoSubject } from "@automovie/interface";

/** Known lengths by name. A bare number is the subject's preferred scale measure. */
export function readPhotoKnown<Field extends string>(
  subject: Pick<IAutoMovieRecoveryPhotoSubject<Field>, "scales">,
  known: number | undefined,
): Record<Field, number> {
  return (known === undefined
    ? {}
    : { [subject.scales[0]!]: known }) as Record<Field, number>;
}

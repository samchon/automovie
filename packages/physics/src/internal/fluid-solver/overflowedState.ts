/**
 * Identify the first tick whose derived velocity or depth overflowed binary64
 * and so cannot seed the next tick.
 */
export function overflowedState(domain: string, step: number): Error {
  return new Error(
    `fluid domain "${domain}" overflowed binary64 at step ${step}`,
  );
}

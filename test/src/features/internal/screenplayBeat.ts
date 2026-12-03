import { IAutoMovieBeat } from "@automovie/interface";

/**
 * Return a fresh named two-second beat with the original authored summary used
 * by screenplay and caption tests.
 */
export function screenplayBeat(id: string, name: string): IAutoMovieBeat {
  return {
    id,
    name,
    summary: `${name} summary`,
    durationHint: 2,
  };
}

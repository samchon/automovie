import type { IPlaygroundComposition } from "@automovie/gallery";

/**
 * Order bake or scene-check jobs for one resident SIEVE-bounded compiler:
 *
 * 1. Schedule structurally heavy compositions early (LPT ordering) — draped
 *    sewn-garment scenes first, then large mounted/gait ensembles — so long
 *    jobs never stall the tail of a budgeted CI queue.
 * 2. Group jobs within each tier by their sorted distinct performer body-set
 *    signature so consecutive jobs reuse compiled human bodies in the resident
 *    SIEVE memo cache, preserving original relative order within each bucket.
 */
export function orderBakeJobs<
  Job extends { readonly composition: IPlaygroundComposition },
>(jobs: readonly Job[]): Job[] {
  const indexed: {
    readonly job: Job;
    readonly tier: number;
    readonly bodies: string;
    readonly index: number;
  }[] = new Array(jobs.length);
  for (let index: number = 0; index < jobs.length; ++index) {
    const job: Job = jobs[index]!;
    indexed[index] = {
      job,
      tier: heavyTier(job.composition),
      bodies: bodySignature(job.composition),
      index,
    };
  }
  indexed.sort((a, b): number => {
    if (a.tier !== b.tier) return a.tier - b.tier;
    if (a.bodies !== b.bodies) return a.bodies < b.bodies ? -1 : 1;
    return a.index - b.index;
  });
  const ordered: Job[] = new Array<Job>(indexed.length);
  for (let i: number = 0; i < indexed.length; ++i) ordered[i] = indexed[i]!.job;
  return ordered;
}

/**
 * Structural LPT tier derived solely from composition contents:
 * - 0: compositions with draped sewn garments,
 * - 1: large ensembles with gait-driven mounts (>= 4 performers),
 * - 2: all other compositions.
 */
function heavyTier(composition: IPlaygroundComposition): number {
  if (composition.garments !== undefined && composition.garments.length > 0)
    return 0;
  if (
    composition.performers.length >= 4 &&
    composition.objects !== undefined &&
    composition.objects.some(
      (object: IPlaygroundComposition.IObject): boolean =>
        object.gait !== undefined,
    )
  )
    return 1;
  return 2;
}

/** Deterministic sorted distinct performer body-set key for SIEVE locality. */
function bodySignature(composition: IPlaygroundComposition): string {
  const performers = composition.performers;
  if (performers.length === 0) return "";
  if (performers.length === 1) return performers[0]!.body;
  const distinct: Set<string> = new Set();
  for (let i: number = 0; i < performers.length; ++i)
    distinct.add(performers[i]!.body);
  return [...distinct]
    .sort((a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0))
    .join(",");
}

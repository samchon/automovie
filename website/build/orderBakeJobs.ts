import type { IPlaygroundComposition } from "@automovie/gallery";

/**
 * Order bake or scene-check jobs for one resident SIEVE-bounded compiler:
 *
 * 1. Schedule heavy draped-garment and multi-mount scenes early (LPT ordering)
 *    so long jobs never stall the tail of a budgeted CI queue.
 * 2. Group jobs within each tier by their sorted distinct performer body-set
 *    signature so consecutive jobs reuse compiled human bodies in the resident
 *    SIEVE memo cache, preserving original relative order within each bucket.
 */
export function orderBakeJobs<
  Job extends { readonly id: string; readonly composition: IPlaygroundComposition },
>(
  jobs: readonly Job[],
  sceneIdOf: (job: Job) => string = defaultSceneId,
): Job[] {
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
      tier: heavyTier(job.composition, sceneIdOf(job)),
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

/** Extract the scene id from a bake (`scene <id>`) or scene-check (`<id> "<label>"`) job id. */
function defaultSceneId(job: { readonly id: string }): string {
  const trimmed: string = job.id.startsWith("scene ") ? job.id.slice(6) : job.id;
  const space: number = trimmed.indexOf(" ");
  return space === -1 ? trimmed : trimmed.slice(0, space);
}

/** Lower tier runs earlier: draped garments first, cavalry squadron next, then normal jobs. */
function heavyTier(composition: IPlaygroundComposition, sceneId: string): number {
  if (
    sceneId === "entity-trouser-bend" ||
    (composition.garments !== undefined && composition.garments.length > 0)
  )
    return 0;
  if (sceneId === "cavalry-charge") return 1;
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

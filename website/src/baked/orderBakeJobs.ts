import type { IPlaygroundComposition } from "@automovie/gallery";

/**
 * Order bake or scene-check jobs for the one process that computes them: jobs
 * with the same set of performer bodies follow each other, so its bounded
 * compiler compiles each body once instead of dropping and compiling it again.
 *
 * One process runs every job, so the order changes no other cost, and no job
 * is guessed to be long from what it holds.
 *
 * @param jobs The jobs.
 * @returns The jobs grouped by their bodies, each group in the given order.
 */
export function orderBakeJobs<
  Job extends { readonly composition: IPlaygroundComposition },
>(jobs: readonly Job[]): Job[] {
  const groups: Map<string, Job[]> = new Map();
  for (const job of jobs) {
    const bodies: string = bodySignature(job.composition);
    const group: Job[] | undefined = groups.get(bodies);
    if (group === undefined) groups.set(bodies, [job]);
    else group.push(job);
  }
  return [...groups]
    .sort(([a]: [string, Job[]], [b]: [string, Job[]]): number =>
      a < b ? -1 : a > b ? 1 : 0,
    )
    .flatMap(([, group]: [string, Job[]]): Job[] => group);
}

/** The distinct bodies of a composition's performers, sorted. */
function bodySignature(composition: IPlaygroundComposition): string {
  const distinct: Set<string> = new Set();
  for (const { body } of composition.performers) distinct.add(typeof body === "string" ? body : body.id);
  return [...distinct].sort().join(",");
}

import type { ITake } from "@automovie/gallery";

import type { IBakeJob } from "./IBakeJob";

/**
 * How long a take leads in to the act its job shows: the film second at which
 * the computed timeline starts that act.
 *
 * @param job The scene or the motion.
 * @param take The take computed from the job's composition.
 * @returns The second, zero for a scene.
 * @throws {Error} When the take does not place the act.
 */
export function bakeLeadIn(job: Pick<IBakeJob, "id" | "act">, take: Pick<ITake, "timeline">): number {
  if (job.act === null) return 0;
  const { subject, index }: { subject: string; index: number } = job.act;
  const start: number | undefined = take.timeline.tracks
    .find((track): boolean => track.subject === subject)
    ?.spans.filter((span): boolean => !span.overlay)[index]?.from;
  if (start === undefined)
    throw new Error(`The take of ${job.id} does not place action ${index} of ${subject}`);
  return start;
}

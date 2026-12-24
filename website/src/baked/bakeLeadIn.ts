import type { ITake } from "@automovie/gallery";

import type { IBakeJob } from "./IBakeJob";

/**
 * How long a take leads in to the act its job shows: the film second at which
 * the computed timeline starts that act.
 *
 * @param job The scene or the motion.
 * @param take The take computed from the job's composition.
 * @returns The second. Zero for a scene, and for a take whose own errors tell
 *   why it leaves the act out.
 * @throws {Error} When a take without an error does not place the act.
 */
export function bakeLeadIn(
  job: Pick<IBakeJob, "id" | "act">,
  take: Pick<ITake, "timeline" | "errors">,
): number {
  if (job.act === null) return 0;
  const { subject, index }: { subject: string; index: number } = job.act;
  const start: number | undefined = take.timeline.tracks
    .find((track): boolean => track.subject === subject)
    ?.spans.filter((span): boolean => !span.overlay)[index]?.from;
  if (start !== undefined) return start;
  if (take.errors !== undefined && take.errors.length !== 0) return 0;
  throw new Error(`The take of ${job.id} does not place action ${index} of ${subject}`);
}

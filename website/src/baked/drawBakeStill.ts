import type { AutoMovieCompiler } from "@automovie/compiler";
import type { ITake } from "@automovie/gallery";

import { FigurePoster } from "./FigurePoster";
import { bakeLeadIn } from "./bakeLeadIn";
import type { IBakeJob } from "./IBakeJob";
import { PropShapes } from "./PropShapes";

/**
 * Draw the still of a job from its computed take, as its card shows it.
 *
 * @param job The scene or the motion.
 * @param take The take computed from the job's composition.
 * @param compiler The session its props are built in.
 * @returns The SVG text.
 * @throws {Error} When a placed object of the job cannot be built, naming it,
 *   or the take does not place the act the job shows.
 */
export function drawBakeStill(
  job: IBakeJob,
  take: ITake,
  compiler: AutoMovieCompiler,
): string {
  return FigurePoster.draw(take, {
    view: job.view,
    from: bakeLeadIn(job, take),
    props: PropShapes.of(job.composition.objects ?? [], take, compiler),
  });
}

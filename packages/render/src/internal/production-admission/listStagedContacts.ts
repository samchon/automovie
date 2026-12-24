import type {
  IAutoMovieMotionInterval,
  IAutoMovieProductionReader,
  IAutoMovieStagedBody,
  IAutoMovieStagingCompilation,
} from "@automovie/interface";

import { DRAWN_CONTACT_DEPTH } from "./DRAWN_CONTACT_DEPTH";
import type { IStagedContact } from "./IStagedContact";

/**
 * List where the bodies of a staging touch or pass each other because its author said
 * so, on the clock of the film.
 *
 * The compiler has proven the solids against the statement that names them. Where they
 * lie deeper in each other than it asks for, the statement was not met, and the pair is
 * no contact. So is one that no statement speaks of. The depth of a listed one is
 * therefore never more than its author allows, and a stated passage allows any.
 *
 * @param project Where an interval of the staging is seen, `null` outside the cut.
 */
export function listStagedContacts(
  { motion, report }: Pick<IAutoMovieStagingCompilation, "motion" | "report">,
  project: (
    interval: IAutoMovieMotionInterval,
  ) => IAutoMovieProductionReader.IProjection | null,
): readonly IStagedContact[] {
  return report.pairs.flatMap((
    { a, b, meeting, least, answer: { interval, outcome } },
  ): readonly IStagedContact[] => {
    if (!meeting || outcome.type !== "met") return [];
    const seen: IAutoMovieProductionReader.IProjection | null = project(interval);
    if (!seen) return [];
    const { start, end, endInclusive }: IAutoMovieProductionReader.IProjection = seen;
    // The pair names no links, so the one that stands out most speaks for its body. That may
    // be another link than the one that touches, and then the estimate is the lesser wrong.
    const drawn: number = Math.min(DRAWN_CONTACT_DEPTH, standOut(motion.bodies, a) + standOut(motion.bodies, b));
    return [{ a, b, depth: -(least?.value ?? 0), drawn, start, end, endInclusive }];
  });
}

/** How far a body is drawn outside of its solids at most, or `Infinity` where a link with solids does not state it. */
function standOut(bodies: readonly IAutoMovieStagedBody[], id: string): number {
  const body: IAutoMovieStagedBody | undefined = bodies.find(
    (one): boolean => one.id === id,
  );
  return body
    ? Math.max(
        0,
        ...body.rig.rig.links.filter(({ solids }): boolean => solids.length > 0).map((
          { drawn },
        ): number => drawn ?? Infinity),
      )
    : Infinity;
}

import type {
  IAutoMovieMotionInterval,
  IAutoMovieProductionReader,
  IAutoMovieStagedBody,
  IAutoMovieStagingCompilation,
} from "@automovie/interface";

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
  const bodies: Map<string, IAutoMovieStagedBody> = new Map();
  const margins: Map<string, number> = new Map();
  let next: number = 0;
  function margin(id: string): number {
    const known: number | undefined = margins.get(id);
    if (known !== undefined) return known;
    while (!bodies.has(id) && next < motion.bodies.length) {
      const body: IAutoMovieStagedBody = motion.bodies[next++]!;
      if (!bodies.has(body.id)) bodies.set(body.id, body);
    }
    const value: number = standOut(bodies.get(id));
    margins.set(id, value);
    return value;
  }
  return report.pairs.flatMap((
    { a, b, meeting, least, answer: { interval, outcome } },
  ): readonly IStagedContact[] => {
    if (!meeting || outcome.type !== "met") return [];
    const seen: IAutoMovieProductionReader.IProjection | null = project(interval);
    if (!seen) return [];
    const { start, end, endInclusive }: IAutoMovieProductionReader.IProjection = seen;
    // The pair names no links, so the one that stands out most speaks for its body.
    const drawn: number = margin(a) + margin(b);
    return [{ a, b, depth: -(least?.value ?? 0), drawn, start, end, endInclusive }];
  });
}

/**
 * How far a body is drawn outside of its solids at most, metres. A link that does not
 * state it excuses nothing, so what is drawn too deep there stays a finding.
 */
function standOut(body: IAutoMovieStagedBody | undefined): number {
  return Math.max(
    0,
    ...(body?.rig.rig.links ?? []).map(({ solids, drawn }): number =>
      solids.length > 0 ? (drawn ?? 0) : 0),
  );
}

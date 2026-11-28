// List which shipped motion families the baked gallery exercises (#4327).
//
//   pnpm run inventory:motions
//
// Every grammar action and every lexicon family is mapped to the gallery takes
// that name one of its actions, so each family without a gallery consumer is
// named for the owning issue. It computes no take; the coverage is read from
// the compositions the bake would compute.
import { AutoMovieMotionHumanActions } from "@automovie/motions";

import { BakeJobs } from "../src/baked/BakeJobs";
import type { IBakeJob } from "../src/baked/IBakeJob";
import { MotionInventory } from "../src/motions/package/MotionInventory";
import type { IPlaygroundComposition } from "../src/playground/structures/IPlaygroundComposition";

/** Every action a composition names, overlays and mutual actions included. */
function named(composition: IPlaygroundComposition): Set<string> {
  const out: Set<string> = new Set();
  function visit(actions: readonly IPlaygroundComposition.IAction[]): void {
    for (const action of actions) {
      out.add(action.name);
      visit(action.over ?? []);
    }
  }
  for (const performer of composition.performers) visit(performer.actions);
  for (const mutual of composition.mutuals) out.add(mutual.name);
  return out;
}

function main(): void {
  const jobs: IBakeJob[] = BakeJobs.list();
  const consumers: Map<string, string[]> = new Map();
  for (const job of jobs)
    for (const name of named(job.composition)) {
      const list: string[] = consumers.get(name) ?? [];
      list.push(`${job.kind} ${job.id}`);
      consumers.set(name, list);
    }
  const families: [string, readonly string[]][] = [
    ["grammar", Object.keys(AutoMovieMotionHumanActions)],
    ...Object.entries(MotionInventory.lexicon()).map(
      ([family, laws]): [string, readonly string[]] => [
        family,
        laws.map(({ name }): string => name),
      ],
    ),
  ];
  const rows = families.map(([family, actions]) => {
    const covered: string[] = actions.filter((action: string): boolean =>
      consumers.has(action),
    );
    return {
      family,
      actions: actions.length,
      covered: covered.length,
      takes: [
        ...new Set(
          covered.flatMap((action: string): string[] => consumers.get(action)!),
        ),
      ].sort((a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0)),
      uncovered: actions.filter(
        (action: string): boolean => !consumers.has(action),
      ),
    };
  });
  for (const row of rows) console.log(JSON.stringify(row));
  console.log(
    JSON.stringify({
      takes: jobs.length,
      families: rows.length,
      withoutConsumer: rows
        .filter(({ covered }): boolean => covered === 0)
        .map(({ family }): string => family),
    }),
  );
}

main();

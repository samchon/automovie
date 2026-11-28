import { motionPrepared } from "../../compose/internal/motionPrepared";
import { humanPreparationReads } from "./humanPreparationReads";
import { prepareHumanPerformanceOrder } from "./prepareHumanPerformanceOrder";

/*
 * Prepare plans after placement and reprepare the dependent performers after
 * a stop or flight changes the display. Own the observed reads for this one
 * construction. Opaque callbacks use the full preparation on every pass.
 * Parameter tracked: Whether reads are recorded to limit re-preparation.
 * Parameter reuse: Whether a pass shares completed provisional values.
 *
 * A tracked pass reuses a performer's prepared plans only when a full pass
 * would solve them again to the same values: nothing they read has changed,
 * and every value they read was settled when they read it. A read of an action
 * still being solved (a back edge), or of an anchor whose performer this pass
 * has not finished solving, is unsettled, so its reader joins the next pass, as
 * every performer did before reads were tracked.
 */
export function prepareHumanPerformancePlans(
  self: IPreparationState,
  tracked: boolean,
  reuse: boolean,
): (changed?: ReadonlySet<string>) => void {
  const dependencies: Map<string, Set<string>> = new Map();
  let unsettled: ReadonlySet<string> = new Set();
  return (changed?: ReadonlySet<string>): void => {
    const sources: ReadonlySet<string> | undefined =
      tracked && changed !== undefined
        ? new Set([...changed, ...unsettled])
        : undefined;
    if (sources?.size === 0) return;
    const dirty: ReadonlySet<string> | undefined =
      sources === undefined ? undefined : affected(dependencies, sources);
    const next: Set<string> = new Set();
    // The actions of each performer this pass has yet to finish solving.
    const remaining: Map<string, number> = new Map();
    for (const person of self.people.values())
      if (dirty === undefined || dirty.has(person.performer.subject))
        remaining.set(
          person.performer.subject,
          person.segments.length + person.overlays.length,
        );
    let reader: string | undefined;
    let reads: Set<string> | undefined;
    // Solve one plan while recording what its performer reads.
    function trace(subject: string, segment: IPreparationAction): void {
      const outer: [string | undefined, Set<string> | undefined] = [
        reader,
        reads,
      ];
      reader = subject;
      reads = dependencies.get(subject)!;
      for (const source of humanPreparationReads.anchors(
        self,
        segment.context,
      ) ?? []) {
        reads.add(source);
        // An anchor's plan is read without its performer's readiness, so it
        // holds the value this pass replaces until that performer's solves
        // finish.
        if (source !== subject && (remaining.get(source) ?? 0) !== 0)
          next.add(subject);
      }
      try {
        segment.plan.prepare!();
      } finally {
        [reader, reads] = outer;
      }
    }
    function run(): void {
      return motionPrepared.evaluate(
        (): void =>
          prepareHumanPerformanceOrder(
            self.people.values(),
            (person: IPreparationPerson): readonly IPreparationAction[] =>
              remaining.has(person.performer.subject)
                ? [...person.segments, ...person.overlays]
                : [],
            (person: IPreparationPerson, segment: IPreparationAction): void => {
              const subject: string = person.performer.subject;
              try {
                if (segment.plan.prepare === undefined) return;
                try {
                  if (tracked) trace(subject, segment);
                  else segment.plan.prepare();
                } finally {
                  // A plan's own preparation can change what any provisional
                  // value read from the performance would build.
                  motionPrepared.invalidate();
                }
              } finally {
                remaining.set(subject, remaining.get(subject)! - 1);
              }
            },
            (segment: IPreparationAction, seconds: number): boolean =>
              motionPrepared.needed(
                segment.plan,
                Math.max(seconds, segment.entryTime),
              ),
            (): void => {
              if (reader !== undefined) next.add(reader);
            },
          ),
        reuse,
      );
    }
    if (!tracked) return run();
    for (const subject of dirty ?? self.people.keys())
      dependencies.set(subject, new Set());
    humanPreparationReads.watch(
      self,
      (subject: string): void => {
        reads?.add(subject);
      },
      run,
    );
    unsettled = next;
  };
}

/* The fixed cast and its preparation hooks after schedule placement. */
interface IPreparationState {
  people: ReadonlyMap<string, IPreparationPerson>;
}

interface IPreparationPerson extends prepareHumanPerformanceOrder.IPerson {
  performer: IPreparationPerson.IPerformer;
  segments: readonly IPreparationAction[];
  overlays: readonly IPreparationAction[];
}

/** Named shapes of `IPreparationPerson`. */
namespace IPreparationPerson {
  export interface IPerformer {
    subject: string;
  }
}

interface IPreparationAction extends prepareHumanPerformanceOrder.IAction {
  context: object;
  plan: IPreparationAction.IPlan;
}

/** Named shapes of `IPreparationAction`. */
namespace IPreparationAction {
  export interface IPlan {
    prepare?(): void;
  }
}

/* Walk the reverse performer dependencies, including cycles, once per pass. */
function affected(
  dependencies: ReadonlyMap<string, ReadonlySet<string>>,
  changed: ReadonlySet<string>,
): ReadonlySet<string> {
  const readers: Map<string, string[]> = new Map();
  for (const [reader, reads] of dependencies)
    for (const source of reads) {
      const rest: string[] = readers.get(source) ?? [];
      rest.push(reader);
      readers.set(source, rest);
    }
  const dirty: Set<string> = new Set(changed);
  for (const source of dirty)
    for (const reader of readers.get(source) ?? []) dirty.add(reader);
  return dirty;
}

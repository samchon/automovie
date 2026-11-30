import type {
  AutoMovieHumanLimb,
  IAutoMovieMotionHumanBody,
  IAutoMovieSwivelSeed,
} from "@automovie/interface";

/*
 * The seed held for a body's limb: inside a caller's scope for that body
 * (`within`), the scope's; elsewhere the seed the body's last fit of that limb
 * chose (`record`).
 * Parameter body: The body of a fit.
 * Parameter limb: Its limb.
 * Returns: The seed, or undefined where none is held.
 */
export function HumanLimbIncumbent(
  body: IAutoMovieMotionHumanBody,
  limb: AutoMovieHumanLimb,
): IAutoMovieSwivelSeed | undefined {
  if (current !== undefined && current.body === body)
    return current.seeds[limb] ?? undefined;
  return LAST.get(body)?.[limb];
}

/*
 * The seeds a body's swept limb fits read as the bounded sweep's incumbent
 * (`IAutoMovieFitChainToTargetProps.incumbent`), never as a continuation: the
 * answer is the swept fit's whether or not a seed is held, and a held seed
 * only stops the sweep's visit sooner when it lies near that answer.
 *
 * A caller that knows the nearby seeds holds them while its reads run
 * (`within`). Outside such a scope a fit reads the seed its limb's last fit on
 * the same body chose (`record`): a law reads its limbs at nearby instants, so
 * the last seed lies near the next answer. Which seed is held changes how many
 * swivels a sweep scores, never which it chooses, so the history of earlier
 * fits leaves every result as it was.
 */
export namespace HumanLimbIncumbent {
  /*
   * One body's held seeds.
   */
  export interface IScope {
    /*
     * The body whose limb fits read the seeds.
     */
    body: IAutoMovieMotionHumanBody;

    /*
     * Each limb's seed, in the frame its own fit chose it in.
     */
    seeds: Readonly<
      Partial<Record<AutoMovieHumanLimb, IAutoMovieSwivelSeed | null>>
    >;
  }

  /*
   * Run reads inside a scope, restoring the scope outside it on return or
   * throw.
   * Parameter scope: The held seeds.
   * Parameter read: The reads.
   * Returns: What `read` returns.
   */
  export function within<T>(scope: IScope, read: () => T): T {
    const outer: IScope | undefined = current;
    current = scope;
    try {
      return read();
    } finally {
      current = outer;
    }
  }

  /*
   * Keep the seed a fit of a body's limb chose, in the frame that fit chose
   * it in, as the seed the body's next fit of the limb reads outside a scope.
   * A fit that chose none leaves the last one held. One seed a limb a body,
   * released with the body.
   * Parameter body: The body of the fit.
   * Parameter limb: Its limb.
   * Parameter seed: The seed it chose, or null where it chose none.
   */
  export function record(
    body: IAutoMovieMotionHumanBody,
    limb: AutoMovieHumanLimb,
    seed: IAutoMovieSwivelSeed | null,
  ): void {
    if (seed === null) return;
    let seeds:
      | Partial<Record<AutoMovieHumanLimb, IAutoMovieSwivelSeed>>
      | undefined = LAST.get(body);
    if (seeds === undefined) {
      seeds = {};
      LAST.set(body, seeds);
    }
    seeds[limb] = { swivel: seed.swivel, branch: seed.branch };
  }
}

/*
 * The scope current while a caller's reads run (`HumanLimbIncumbent.within`).
 */
let current: HumanLimbIncumbent.IScope | undefined;

/*
 * Each body's last chosen seed a limb (`HumanLimbIncumbent.record`).
 */
const LAST: WeakMap<
  IAutoMovieMotionHumanBody,
  Partial<Record<AutoMovieHumanLimb, IAutoMovieSwivelSeed>>
> = new WeakMap();

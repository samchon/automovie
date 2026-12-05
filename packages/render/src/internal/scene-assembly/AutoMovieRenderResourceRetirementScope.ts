import { AutoMovieRenderSceneResource } from "../../scene/AutoMovieRenderSceneResource";

/**
 * Retain the actual pending and failed retirements of one resource owner.
 * Successful attempts leave the scope; failed attempts retain both the original
 * cause and their resource-closing function, keeping uncertain ownership alive.
 * Requests made while settlement is pending are included before it can finish.
 *
 * Tracking observes rejection immediately, without declaring it successful or
 * issuing a second attempt. Settlement reports the stored causes; it neither
 * retries failed physical retirement nor authorizes replacing a borrowed GPU
 * context. Preview preparation uses it before allocating another cache.
 */
export class AutoMovieRenderResourceRetirementScope {
  private closed: boolean = false;
  private closing: Promise<void> | undefined;
  private readonly owned: Map<object, () => Promise<void>> = new Map<
    object,
    () => Promise<void>
  >();
  private readonly entries: Map<
    () => Promise<void>,
    Promise<IRetirementOutcome>
  > = new Map<() => Promise<void>, Promise<IRetirementOutcome>>();

  /** Refuse preparation or publication after this resource owner was closed. */
  public requireOpen(): void {
    if (this.closed) throw new Error("This resource owner has been closed.");
  }

  /**
   * Admit new allocation only after prior retirement succeeded and ownership is
   * open.
   */
  public async ready(): Promise<void> {
    this.requireOpen();
    do {
      await this.settle();
    } while (this.entries.size !== 0);
    this.requireOpen();
  }

  /** Register a resource before asynchronous preparation can be interrupted. */
  public own(resource: object, retire: () => Promise<void>): void {
    this.requireOpen();
    if (this.owned.has(resource))
      throw new Error("This resource already has a retirement owner.");
    this.owned.set(resource, retire);
  }

  /** Withdraw one registered resource; repeat requests do not repeat retirement. */
  public release(resource: object): void {
    const retire: (() => Promise<void>) | undefined = this.owned.get(resource);
    if (retire !== undefined) {
      this.owned.delete(resource);
      this.track(retire);
    }
  }

  /**
   * Observe an idempotent retirement once while pending or failed. Successful
   * entries are removed; the supplied operation owns memoization if a caller
   * registers that completed operation again.
   */
  public track(retire: () => Promise<void>): void {
    if (this.entries.has(retire)) return;
    const outcome: Promise<IRetirementOutcome> = Promise.resolve()
      .then(retire)
      .then((): IRetirementSuccess => ({ success: true }))
      .catch(
        (error: unknown): IRetirementFailure => ({
          success: false,
          error,
        }),
      );
    this.entries.set(retire, outcome);
  }

  /**
   * Await all actual attempts, preserving failed entries for every later
   * caller.
   */
  public async settle(): Promise<void> {
    const failures: unknown[] = [];
    const observed: Set<() => Promise<void>> = new Set<() => Promise<void>>();
    while (true) {
      const next: [() => Promise<void>, Promise<IRetirementOutcome>][] = [
        ...this.entries,
      ].filter(
        ([retire]: [
          () => Promise<void>,
          Promise<IRetirementOutcome>,
        ]): boolean => !observed.has(retire),
      );
      if (next.length === 0) break;
      const outcomes: IRetirementOutcome[] = await Promise.all(
        next.map(
          ([, outcome]: [
            () => Promise<void>,
            Promise<IRetirementOutcome>,
          ]): Promise<IRetirementOutcome> => outcome,
        ),
      );
      for (const [index, [retire]] of next.entries()) {
        observed.add(retire);
        const outcome: IRetirementOutcome = outcomes[index]!;
        if (outcome.success) this.entries.delete(retire);
        else failures.push(outcome.error);
      }
    }
    AutoMovieRenderSceneResource.reportRetirement(
      failures.map(
        (error: unknown): (() => never) => (): never => {
          throw error;
        },
      ),
    );
  }

  /**
   * Close all owned resources, including pending preparation, with one
   * completion.
   */
  public close(): Promise<void> {
    if (this.closing === undefined) {
      this.closed = true;
      for (const resource of this.owned.keys()) this.release(resource);
      this.closing = this.settle();
    }
    return this.closing;
  }
}

/**
 * One retirement attempt's outcome: removed on success, kept with its cause on
 * failure.
 */
type IRetirementOutcome = IRetirementSuccess | IRetirementFailure;

/**
 * A retirement that completed.
 */
interface IRetirementSuccess {
  success: true;
}

/**
 * A retirement that failed, with its original cause.
 */
interface IRetirementFailure {
  success: false;
  error: unknown;
}

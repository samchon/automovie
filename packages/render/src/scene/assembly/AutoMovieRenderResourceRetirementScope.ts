import type { IResourceRetirementScope } from "../../internal/scene-assembly/IResourceRetirementScope";
import { closeResourceRetirementScope } from "../../internal/scene-assembly/closeResourceRetirementScope";
import { createResourceRetirementScope } from "../../internal/scene-assembly/createResourceRetirementScope";
import { ownScopedResource } from "../../internal/scene-assembly/ownScopedResource";
import { readyResourceRetirementScope } from "../../internal/scene-assembly/readyResourceRetirementScope";
import { releaseScopedResource } from "../../internal/scene-assembly/releaseScopedResource";
import { requireResourceRetirementScopeOpen } from "../../internal/scene-assembly/requireResourceRetirementScopeOpen";
import { settleResourceRetirementScope } from "../../internal/scene-assembly/settleResourceRetirementScope";
import { trackScopedRetirement } from "../../internal/scene-assembly/trackScopedRetirement";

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
  private readonly scope: IResourceRetirementScope =
    createResourceRetirementScope();

  /** Refuse preparation or publication after this resource owner was closed. */
  public requireOpen(): void {
    requireResourceRetirementScopeOpen(this.scope);
  }

  /**
   * Admit new allocation only after prior retirement succeeded and ownership is
   * open.
   */
  public ready(): Promise<void> {
    return readyResourceRetirementScope(this.scope);
  }

  /** Register a resource before asynchronous preparation can be interrupted. */
  public own(resource: object, retire: () => Promise<void>): void {
    ownScopedResource(this.scope, resource, retire);
  }

  /** Withdraw one registered resource; repeat requests do not repeat retirement. */
  public release(resource: object): void {
    releaseScopedResource(this.scope, resource);
  }

  /**
   * Observe an idempotent retirement once while pending or failed. Successful
   * entries are removed; the supplied operation owns memoization if a caller
   * registers that completed operation again.
   */
  public track(retire: () => Promise<void>): void {
    trackScopedRetirement(this.scope, retire);
  }

  /**
   * Await all actual attempts, preserving failed entries for every later
   * caller.
   */
  public settle(): Promise<void> {
    return settleResourceRetirementScope(this.scope);
  }

  /**
   * Close all owned resources, including pending preparation, with one
   * completion.
   */
  public close(): Promise<void> {
    return closeResourceRetirementScope(this.scope);
  }
}

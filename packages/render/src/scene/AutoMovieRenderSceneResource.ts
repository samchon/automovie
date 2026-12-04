import type * as THREE from "three";
import type { IReportResourceRetirementPrimary } from "../internal/scene-assembly/IReportResourceRetirementPrimary";
import { releaseSceneRenderer } from "../internal/scene-assembly/releaseSceneRenderer";
import { collectOwnedResources as collectOwnedResourcesInternal } from "../internal/scene-assembly/collectOwnedResources";
import { createSceneSubtreeRetirement } from "../internal/scene-assembly/createSceneSubtreeRetirement";
import { constructOwnedSceneResources } from "../internal/scene-assembly/constructOwnedSceneResources";
import { createRetirement as createRetirementInternal } from "../internal/scene-assembly/createRetirement";
import { reportSceneRetirement } from "../internal/scene-assembly/reportSceneRetirement";

/** Public operations for Auto Movie Scene Resource. */
export namespace AutoMovieRenderSceneResource {
  /** One GPU-backed resource whose owner retires it once. */
  export interface IOwnedResource {
    /** Release the resource. */
    dispose(): void;
  }

  /** The failure that started a retirement, reported before cleanup failures. */
  export interface IPrimaryFailure {
    /** The original thrown value. */
    error: unknown;
  }

  /**
   * Release the renderer and propagate disposal failures.
   *
   * Retire scene shadows and transition compositors through their respective
   * owners first.
   */
  export function releaseRenderer(renderer: THREE.WebGLRenderer): void {
    releaseSceneRenderer(renderer);
  }

  /**
   * Snapshot subtree resources before disposal callbacks can mutate the graph.
   *
   * Deduplicate by identity and collect skeletons last. Collect direct material
   * textures only when the subtree owns them. Leave cached and shader uniform
   * textures with their owners.
   */
  export const collectOwnedResources: typeof collectOwnedResourcesInternal = collectOwnedResourcesInternal;

  /**
   * Snapshot owned subtree resources for once-only retirement.
   *
   * Leave textures and later replacements with their owners. Attempt every
   * collected resource. Later calls rethrow the first retirement's failure.
   */
  export function createSubtreeRetirement(group: THREE.Object3D): () => void {
    return createSceneSubtreeRetirement(group);
  }

  /**
   * Track owned resources until their producer returns successfully.
   *
   * Register each at allocation. On refusal, attempt every registered resource
   * once and report the construction cause before cleanup failures. A nested
   * producer registers resources with its parent only after success.
   */
  export function constructOwnedResources<Value>(
    construct: (
      own: <Resource extends { dispose(): void }>(resource: Resource) => Resource,
    ) => Value,
  ): Value {
    return constructOwnedSceneResources(construct);
  }

  /** Shared implementation for the retirement overloads. */
  export const createRetirement: typeof createRetirementInternal = createRetirementInternal;
  /**
   * Report retirement causes synchronously in their settled order.
   *
   * Preserve a sole primary cause or an opaque empty aggregate. Describe other
   * aggregates for callers that display the error message.
   */
  export function reportRetirement(
    reporting: readonly (() => void)[],
    primary?: IReportResourceRetirementPrimary,
  ): void {
    reportSceneRetirement(reporting, primary);
  }
}

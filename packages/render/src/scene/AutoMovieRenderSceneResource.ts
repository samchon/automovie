import type * as THREE from "three";

import { collectOwnedResources as collectOwnedResourcesImplementation } from "./internal/collectOwnedResources";
import { constructOwnedResources as constructOwnedResourcesImplementation } from "./internal/constructOwnedResources";
import { createResourceRetirement as createRetirementImplementation } from "./internal/createResourceRetirement";
import { releaseViewerRenderer as releaseViewerRendererImplementation } from "./internal/releaseViewerRenderer";
import { reportResourceRetirement as reportRetirementImplementation } from "./internal/reportResourceRetirement";
import { restoreRenderModeOnce } from "./internal/restoreRenderModeOnce";
import { restoreRenderModeState } from "./internal/restoreRenderModeState";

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
   * Release the renderer, preserving its failure rather than reporting
   * successful cleanup. The fade and dissolve compositors belong to their owner
   * (`AutoMovieRenderTransitionDisplays`), which releases them in its own
   * `dispose`. Direct capture hosts retire their scene shadow targets before
   * this call; mounted hosts use releaseMountedViewer for that complete
   * lifecycle.
   */
  export function releaseRenderer(renderer: THREE.WebGLRenderer): void {
    releaseViewerRendererImplementation(renderer);
  }

  /**
   * Collect the resources a subtree owner may retire, before any disposal event
   * can mutate that subtree. Geometry, standard materials, custom shadow
   * materials and skinned meshes' skeletons are distinct by object identity,
   * including sharing across meshes. A skeleton is collected because its
   * disposal releases the bone texture the renderer allocates on first draw;
   * omitting it left that texture to the GPU until context loss. Skeletons come
   * last, after every geometry, material and texture.
   *
   * Textures are included only for a decoded subtree that owns them. A group
   * backed by a texture cache leaves those wrappers to the cache's independent
   * retirement. This collection does not acquire ownership of borrowed objects:
   * the caller must own the supplied subtree and its declared resource roles.
   * Texture collection covers direct material texture slots, as used by the
   * decoded standard-material previews. Shader uniform textures have their own
   * producer lifetime and are not acquired by this subtree collector.
   */
  export function collectOwnedResources(
    group: THREE.Object3D,
    ownTextures?: boolean,
  ): readonly IOwnedResource[] {
    return collectOwnedResourcesImplementation(group, ownTextures);
  }

  /**
   * Snapshot a built model subtree's owned resources and return its one-time
   * retirement.
   *
   * The snapshot is taken now, as {@link collectOwnedResources} without
   * textures, so shared asset and texture caches keep their own wrappers. Each
   * collected geometry, material, custom depth or distance material and
   * skeleton is disposed once even when meshes share it. A material swapped in
   * later, such as by inspection, belongs to whoever swapped it. Every resource
   * is attempted before failures are thrown together, and later calls rethrow
   * the first attempt's failure instead of retrying.
   *
   * @param group The subtree the caller built and owns.
   * @returns The idempotent retirement.
   */
  export function createSubtreeRetirement(group: THREE.Object3D): () => void {
    // The constructed model owns these resources even if an inspection later
    // substitutes a material or a disposal event changes the scene graph.
    const resources: readonly IOwnedResource[] =
      collectOwnedResourcesImplementation(group);
    return restoreRenderModeOnce((): void => {
      restoreRenderModeState(
        resources.map(
          (resource: IOwnedResource): (() => void) =>
            (): void =>
              resource.dispose(),
        ),
      );
    });
  }

  /**
   * Own resources from their first successful allocation until a synchronous
   * producer transfers its complete result. The producer registers each object
   * immediately, including objects not yet attached to its returned scene
   * graph. A refusal attempts every registered resource once by object identity
   * and reports the original construction cause before independent cleanup
   * failures.
   *
   * Only resources created by this producer belong here. Texture resolvers and
   * shared shader producers retain their own wrappers and tables. Completion of
   * a public disposal call does not certify physical GPU retirement. Nested
   * constructors register a child's resources only after that child succeeds;
   * the child owns its own refusal, preventing duplicate retirement by its
   * parent.
   */
  export function constructOwnedResources<Value>(
    construct: (
      own: <Resource extends IOwnedResource>(resource: Resource) => Resource,
    ) => Value,
  ): Value {
    return constructOwnedResourcesImplementation(construct);
  }

  /**
   * One owned retirement with one completion, shared by repeated and reentrant
   * requests. Every operation starts independently, so a synchronous failure or
   * a pending asynchronous owner cannot prevent another owner from being asked
   * to retire. Completion waits for all attempts before reporting their
   * results.
   *
   * The primary cause, when supplied, remains first. Original failure
   * identities, ordered nested aggregate causes and opaque empty aggregates
   * follow the same policy as render-state restoration. A fulfilled completion
   * means all public operations fulfilled; it is not proof that native
   * allocations were freed. The caller retains failed or indeterminate resource
   * ownership until its supported physical lifetime boundary ends.
   */
  export function createRetirement(
    operations: readonly ((() => void) | (() => Promise<void>))[],
    primary: IPrimaryFailure,
  ): () => Promise<never>;

  /** Create an idempotent retirement operation without a primary failure. */
  export function createRetirement(
    operations: readonly ((() => void) | (() => Promise<void>))[],
  ): () => Promise<void>;

  /** Shared implementation for the retirement overloads. */
  export function createRetirement(
    operations: readonly ((() => void) | (() => Promise<void>))[],
    primary?: IPrimaryFailure,
  ): () => Promise<void> {
    if (primary === undefined)
      return createRetirementImplementation(operations);
    return createRetirementImplementation(operations, primary);
  }
  /**
   * Report completed retirement causes synchronously, without opening another
   * settlement window. The existing restoration policy owns cause order and
   * identity; this reporter supplies aggregate descriptions to callers whose
   * status transport displays Error.message. Opaque empty aggregates and a sole
   * primary cause retain their original object. Description expects an Error's
   * message to be a string: an invalid runtime message with throwing string
   * coercion can still replace the aggregate during the final join.
   */
  export function reportRetirement(
    reporting: readonly (() => void)[],
    primary?: IPrimaryFailure,
  ): void {
    reportRetirementImplementation(reporting, primary);
  }
}

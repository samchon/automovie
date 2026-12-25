import type {
  IAutoMovieInspectionDiagnostics,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { Object3D } from "three";

import type { IAutoMovieRenderTrailChannel } from "./IAutoMovieRenderTrailChannel";

/**
 * What a subject knows of its objects beside where they are: the quantities
 * their owners read along a trail, and what holds one trail together.
 */
export interface IAutoMovieRenderMotionTrailSource {
  /**
   * The quantities to read, each by the declaration, the compiler or the check
   * that owns it. A trail refuses two of its path with one id.
   */
  readonly channels?: readonly IAutoMovieRenderTrailChannel[];

  /**
   * Tell what one trail describes at a sample. The sample borrows the placed
   * scene. Read it synchronously without placing another pose or changing its
   * objects.
   */
  continuity?(
    sample: IAutoMovieRenderMotionTrailSource.ISample,
  ): IAutoMovieRenderMotionTrailSource.IContinuity | undefined;
}

/** Data supplied across the shared placed trail provider. */
export namespace IAutoMovieRenderMotionTrailSource {
  /** One exact selected object at its settled film and shot clocks. */
  export interface ISample {
    /** Exact film second and the actual placed shot time when present. */
    readonly time: IAutoMovieInspectionDiagnostics.ITime;

    /** Played sequence entry, null when the scene has only a film clock. */
    readonly entry: number | null;

    /** Selected inspection path at that time. */
    readonly path: string;

    /** The actual attached node whose origin the sampler reads. */
    readonly object: Object3D;
  }

  /** Where one trail ends and the next begins. */
  export interface IContinuity {
    /**
     * What the object does while one trail lasts, such as the id of the path it
     * is on. Another value starts another trail.
     */
    readonly segment?: string;

    /**
     * Immutable identity shared by two placements of a role whose native
     * nodes may be replaced. Supply the same object on both sides only for an
     * authored handoff. The sampler also requires the same played occurrence,
     * measured support anchor and world origin.
     */
    readonly compatibleRemount?: ICompatibleRemount;

    /**
     * The placed socket, the support it rests on and its declared support-local
     * anchor. Another support starts another trail. The trail measures the
     * socket on it at every sample and carries four channels: `support` with the
     * support's path, `support.place`, `support.gap` and `support.slip`.
     */
    readonly support?: ISupport;
  }

  /** The placed socket and support objects and the expected anchor. */
  export interface ISupport {
    /** The object whose origin is measured. */
    readonly socket: Object3D;

    /** What it rests on, with local positive Y pointing outward. */
    readonly support: Object3D;

    /** Where the socket should be, in metres of the support's own axes. */
    readonly anchor: IAutoMovieVector3;
  }

  /** The source's identity for one intentionally continuous role handoff. */
  export interface ICompatibleRemount {
    /** The role whose owner reuses this same record across the handoff. */
    readonly role: string;
  }
}

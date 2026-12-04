import {
  AutoMovieEngineKinematics,
  AutoMovieEngineMotionSampling,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieExpression,
  IAutoMovieJointAxes,
  IAutoMovieMotion,
  IAutoMovieMotionSample,
  IAutoMoviePose,
  IAutoMovieRestFrame,
  IAutoMovieSkeleton,
} from "@automovie/interface";

import { AutoMovieRenderSceneMotion } from "./AutoMovieRenderSceneMotion";
import type { IAutoMovieRenderModelObject } from "./IAutoMovieRenderModelObject";
import { prepareApplyPose } from "../internal/skeletal-pose/prepareApplyPose";

/**
 * Drives a motion clip onto a built model: given an elapsed time it samples the
 * clip (via the engine's interpolation) and applies the resulting pose to the
 * model's bones.
 *
 * Call {@link AutoMovieRenderPlayer.update} with elapsed seconds. The host owns
 * rendering and the animation loop (see {@link mountViewer}). The pose depends
 * only on clip time.
 *
 * Expression output is sampled on the same frame clock and applied to morph
 * targets or imported-runtime expression sinks when the target provides them;
 * when the target's `lookAt` is `"bone"`, its gaze channels turn the eye bones
 * instead (`resolveLookAt`).
 */
export class AutoMovieRenderPlayer {
  private lastSample: IAutoMovieMotionSample | null = null;
  private lastUpdateSeconds: number | null = null;
  private sampleMotion: ReturnType<typeof AutoMovieEngineMotionSampling.prepareSampleMotion>;
  private readonly look: ReturnType<typeof AutoMovieEngineKinematics.prepareResolveLookAt>;
  private readonly clamp: ReturnType<typeof AutoMovieEngineKinematics.prepareClampPose> | undefined;
  private readonly place: ReturnType<typeof prepareApplyPose>;

  /**
   * Bind a clip to a built model and its rig.
   *
   * @param target The built model whose bones and expression sinks are posed.
   * @param skeleton The model's rig, whose ROM `clampToRom` applies.
   * @param motion The clip to play; `setMotion` swaps it.
   * @param jointAxes Optional clinical axes per bone, used to articulate the
   *   sampled joint angles.
   * @param clampToRom Whether each sampled pose is clamped into the skeleton's
   *   ROM before it is applied; false by default.
   * @param restFrames Optional per-bone rest frames that map clinical angles
   *   into the rig's rest-relative space; without them, angles are raw
   *   rig-space.
   */
  public constructor(
    private readonly target: IAutoMovieRenderModelObject,
    skeleton: IAutoMovieSkeleton,
    motion: IAutoMovieMotion,
    jointAxes?: Partial<
      Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>
    >,
    /*
     * When true, clamp each sampled pose into the skeleton's ROM before it is
     * applied, so joints can no longer exceed their anatomical limits.
     */
    clampToRom: boolean = false,
    /*
     * Per-bone rest frames: read each sampled joint angle as **clinical** and
     * map it into the rig's rest-relative space before articulating (e.g.
     * abduction 180 raises either arm overhead regardless of side). Omit to
     * treat angles as raw rig-space, the historical behaviour.
     */
    restFrames?: Partial<
      Record<AutoMovieHumanoidBone, IAutoMovieRestFrame>
    >,
  ) {
    this.sampleMotion = preparePlayerMotion(motion);
    this.look = AutoMovieEngineKinematics.prepareResolveLookAt(target.lookAt);
    this.clamp = clampToRom
      ? AutoMovieEngineKinematics.prepareClampPose(skeleton)
      : undefined;
    this.place = prepareApplyPose(target, skeleton, jointAxes, restFrames);
  }

  /** Swap the clip being played. */
  public setMotion(motion: IAutoMovieMotion): void {
    this.sampleMotion = preparePlayerMotion(motion);
  }

  /** Sample the clip at local seconds and apply pose and expression. */
  public update(t: number): void {
    const deltaSeconds: number =
      this.lastUpdateSeconds === null
        ? 0
        : Math.max(0, t - this.lastUpdateSeconds);
    this.lastUpdateSeconds = t;
    // A bone gaze moves the gaze channels from the expression onto the eye
    // joints before the ROM clamp sees the pose.
    const sample: IAutoMovieMotionSample = this.look(this.sampleMotion(t));
    this.lastSample = sample;
    const pose: IAutoMoviePose = this.clamp?.(sample.pose) ?? sample.pose;
    this.place(pose);
    AutoMovieRenderSceneMotion.applyExpression(this.target, sample.expression);
    this.target.afterAutoMovieFrame?.({
      seconds: t,
      deltaSeconds,
      pose,
      expression: sample.expression,
    });
  }

  /** The most recently sampled facial expression, or `null`. */
  public get lastExpression(): IAutoMovieExpression | null {
    return this.lastSample?.expression ?? null;
  }
}

function preparePlayerMotion(
  motion: IAutoMovieMotion,
): ReturnType<typeof AutoMovieEngineMotionSampling.prepareSampleMotion> {
  try {
    return AutoMovieEngineMotionSampling.prepareSampleMotion(motion);
  } catch (error) {
    // Assigning a clip does not sample it. Refuse it on the first update.
    return (): never => {
      throw error;
    };
  }
}

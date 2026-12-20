import type { IAutoMovieExpression } from "@automovie/interface";

import type { IAutoMovieRenderModelObject } from "../../scene/mesh/IAutoMovieRenderModelObject";
import type { IRebindableApplyPose } from "./IRebindableApplyPose";
import type { prepareDeferredMotionSampler } from "./prepareDeferredMotionSampler";

/**
 * A clip bound to a built model: the prepared sampler, expression joints,
 * gaze, ROM clamp and pose writer, and the last expression written.
 *
 * {@link createPlayer} binds one, {@link setPlayerMotion} swaps its clip,
 * {@link updatePlayer} samples and applies it, and
 * {@link readPlayerExpression} reads the last sampled expression.
 */
export interface IPlayer {
  /** The built model whose bones and expression sinks are posed. */
  readonly target: IAutoMovieRenderModelObject;

  /** The prepared sampler of the clip being played. */
  sampleMotion: ReturnType<typeof prepareDeferredMotionSampler>;

  /** Commit one complete rig sample to the bound Three objects. */
  readonly play: IRebindableApplyPose["play"];

  /** The last expression written, or null before the first update. */
  lastExpression: IAutoMovieExpression | null;

  /** The seconds of the last update, or null before the first. */
  lastUpdateSeconds: number | null;
}

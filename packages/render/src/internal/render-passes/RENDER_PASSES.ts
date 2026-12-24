import type { IAutoMovieRenderPass } from "../../scene/viewer/IAutoMovieRenderPass";
import { ALBEDO_PASS } from "./ALBEDO_PASS";
import { BEAUTY_PASS } from "./BEAUTY_PASS";
import { CLAY_PASS } from "./CLAY_PASS";
import { DEPTH_PASS } from "./DEPTH_PASS";
import { FACES_PASS } from "./FACES_PASS";
import { GRAPHICS_PASS } from "./GRAPHICS_PASS";
import { MASK_PASS } from "./MASK_PASS";
import { NORMAL_PASS } from "./NORMAL_PASS";
import { OUTLINE_PASS } from "./OUTLINE_PASS";
import { POSE_PASS } from "./POSE_PASS";
import { POSITION_PASS } from "./POSITION_PASS";

/**
 * Every built-in pass, in the order they are offered. The first is drawn when a
 * request names none.
 */
export const RENDER_PASSES: readonly IAutoMovieRenderPass[] = [
  BEAUTY_PASS,
  DEPTH_PASS,
  MASK_PASS,
  NORMAL_PASS,
  POSITION_PASS,
  OUTLINE_PASS,
  POSE_PASS,
  ALBEDO_PASS,
  GRAPHICS_PASS,
  CLAY_PASS,
  FACES_PASS,
];

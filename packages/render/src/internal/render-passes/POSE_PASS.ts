import type { IAutoMovieRenderPass } from "../../scene/viewer/IAutoMovieRenderPass";
import { createPosePass } from "./createPosePass";

/** The pose pass of a subject that supplies no landmark set of its own. */
export const POSE_PASS: IAutoMovieRenderPass = createPosePass();

import type {
  IAutoMovieCoordinateReference,
  IAutoMovieFrameReference,
} from "@automovie/interface";

import type { AutoMovieMotionReach } from "../../primitives/target/AutoMovieMotionReach";
import type { IAutoMovieMotionBody } from "../../templates/IAutoMovieMotionBody";
import type { AutoMovieMotionSocial } from "../../templates/interaction/social/AutoMovieMotionSocial";
import { AHEAD } from "../statement/AHEAD";
import { bodyOf } from "../statement/bodyOf";
import { onPart } from "../statement/onPart";

/** What of a body points at a place: the head and both eyes, for an act that takes looks as parts. */
export function attentionParts(
  body: IAutoMovieMotionBody,
  toward: IAutoMovieFrameReference,
): readonly [head: AutoMovieMotionSocial.IAttends, ...eyes: AutoMovieMotionSocial.IAttends[]] {
  const part = (name: attentionParts.Part): AutoMovieMotionSocial.IAttends => {
    const { id: _, ...points } = attentionParts.look(body, name, toward);
    return points;
  };
  return [part("head"), ...attentionParts.EYES.map(part)];
}
export namespace attentionParts {
  export type Part = "head" | "leftEye" | "rightEye";
  export const EYES = ["leftEye", "rightEye"] as const;

  /** One part that points. The head comes near enough for eyes that reach the place with ease. */
  export function look(
    body: IAutoMovieMotionBody,
    part: Part,
    toward: IAutoMovieFrameReference,
  ): Required<Pick<AutoMovieMotionReach.ILook, "id" | "frame" | "axis" | "toward" | "within" | "by">> {
    const by = (
      joints: readonly string[],
    ): readonly IAutoMovieCoordinateReference[] =>
      joints.flatMap((joint) =>
        ["twist", "flexion"].map((axis) => bodyOf.joint(body, joint, axis)),
      );
    const [within, joints] = part === "head"
      ? ([15, ["neck", "head"]] as const)
      : ([1, [part]] as const);
    return {
      id: part,
      frame: onPart(body, part),
      axis: AHEAD,
      toward,
      within,
      by: by(joints),
    };
  }
}

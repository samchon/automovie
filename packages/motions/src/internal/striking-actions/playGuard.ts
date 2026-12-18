import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanGuard,
} from "@automovie/interface";

import { AutoMovieMotionHumanGuard } from "../../primitives/human/authoring/gesture/AutoMovieMotionHumanGuard";
import { AutoMovieMotionHumanHand } from "../../primitives/human/authoring/hand/AutoMovieMotionHumanHand";
import { defineHumanCuts } from "../action-cuts/defineHumanCuts";
import { performLayered } from "../layered-action/performLayered";
import { strikeTarget } from "./strikeTarget";

const CUTS = defineHumanCuts({
  rows: [
    { target: "guard", window: "anytime", blend: 0.15 },
    { target: "punch", window: "anytime", blend: 0.1 },
    { target: "kick", window: "anytime", blend: 0.1 },
    { target: "defend", window: "anytime", blend: 0.1 },
    { target: "step", window: "anytime", blend: 0.1 },
    { target: "knee", window: "anytime", blend: 0.1 },
    { target: "closeStrike", window: "anytime", blend: 0.1 },
    { target: "footStrike", window: "anytime", blend: 0.1 },
    { target: "swordCut", window: "anytime", blend: 0.12, keep: ["grip"] },
    { target: "swordThrust", window: "anytime", blend: 0.12, keep: ["grip"] },
    { target: "swordParry", window: "anytime", blend: 0.12, keep: ["grip"] },
    { target: "swordGuard", window: "anytime", blend: 0.15, keep: ["grip"] },
  ],
});

/** Take the stance one foot at a time and hold the gloves at the guard. */
export function playGuard(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanGuard.IParams>,
): ReturnType<typeof performLayered> {
  const p: IAutoMovieMotionHumanGuard.IParams = context.params;
  const lead: { lead?: AutoMovieHumanSide } =
    p.stance === undefined
      ? {}
      : { lead: p.stance === "orthodox" ? "left" : "right" };
  return performLayered<"rear" | "lead" | "set" | "start" | "end">(context, {
    family: "guard",
    interrupts: CUTS,
    timing: {
      ...(p.manner === undefined ? {} : { manner: p.manner }),
      phases: [
        { name: "rear", length: 0.3, event: false },
        { name: "lead", length: 0.3, event: false },
        { name: "set", length: { type: "at", time: p.duration ?? 1 } },
      ],
    },
    body: AutoMovieMotionHumanGuard.take({
      ...lead,
      ...(p.facing === undefined ? {} : { facing: strikeTarget(p.facing) }),
      start: "start",
      time: "lead",
      end: "set",
      holdEnd: "end",
    }),
    limbs: [
      AutoMovieMotionHumanGuard.hold({
        ...lead,
        ...(p.style === undefined ? {} : { style: p.style }),
        start: "start",
        ready: "set",
        end: "end",
      }),
      AutoMovieMotionHumanHand.shape<"start">({
        side: "left",
        shape: "fist",
        start: "start",
      }),
      AutoMovieMotionHumanHand.shape<"start">({
        side: "right",
        shape: "fist",
        start: "start",
      }),
    ],
  });
}

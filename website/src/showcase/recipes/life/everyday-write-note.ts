import { AutoMovieArchetypePaper, AutoMovieArchetypePen } from "@automovie/archetypes";
import { AutoMovieMotionAttention, AutoMovieMotionHandling, AutoMovieMotionHeldTool, AutoMovieMotionReach } from "@automovie/motions";
import { grasp } from "../../catalog/grasp";
import { FREE, type ISceneRecipe, frame, mark, place } from "../../catalog/stage";
import { chair, desk, sit } from "./furniture";
import { against, onTable } from "./handheld";
import { actor, body, offset, open } from "./performer";

export function recipe(seed: number): ISceneRecipe {
  const paper = frame("note", "face");
  const nib = frame("pen", "face");
  const tip = against(nib);
  const first = { x: 0.061, z: 0.022, when: 0.72 };
  const station = offset(frame("desk", "stack"), 0.24, 0, -0.02);
  const radius = AutoMovieArchetypePen.REFERENCE.thickness / 2;
  const tilt = { type: "bounded", least: -40, most: 40 } as const;
  const hold = { turnX: tilt, turnY: open, turnZ: tilt };
  return {
    actors: [actor],
    props: [
      chair(seed), desk(seed),
      {
        model: AutoMovieArchetypePaper.create({
          id: "note", format: "sheet", ...AutoMovieArchetypePaper.REFERENCE.sheet,
        }, seed),
        start: place(-0.09, 0.74, 0.18), fixed: true,
      },
      {
        model: AutoMovieArchetypePen.create({ id: "pen", ...AutoMovieArchetypePen.REFERENCE }, seed),
        start: { in: station, place: place(0, radius, 0).place },
      },
    ],
    statements: [
      sit(0.14),
      onTable("penRest", station, offset(frame("pen"), 0, -radius, 0), mark("take/lifts")),
      AutoMovieMotionAttention.attend({
        id: "read", body, from: mark("sit/sits"), toward: paper,
        arrives: 0.26, follows: 0.4, lasts: mark("write/end"),
      }),
      AutoMovieMotionHandling.pickUp({
        id: "take", from: mark("sit/sits"),
        grip: { a: frame(body, "rightPalm"), b: frame("pen", "grip") },
        support: null, closes: grasp(body, "pen"), arrives: 0.87, loads: 0.26, holds: null,
        carry: null, stays: 0, stance: FREE,
      }),
      AutoMovieMotionReach.bring({
        id: "position", from: mark("take/lifts"), end: tip, stance: FREE,
        target: offset(paper, first.x, 0, first.z), hold, arrives: mark("write/vertex0"),
      }),
      AutoMovieMotionHeldTool.write({
        id: "write", from: mark("take/lifts"), stance: FREE, tip, surface: paper, hold, first,
        further: [
          { x: 0.046, z: 0.002, when: 0.2, corner: true },
          { x: 0.028, z: 0.036, when: 0.23 },
          { x: 0.015, z: 0, when: 0.19 },
          { x: -0.002, z: 0.018, when: 0.15 },
          { x: -0.021, z: 0.005, when: 0.19 },
          { x: -0.062, z: 0.012, when: 0.32 },
        ],
        lifts: { end: nib, target: offset(paper, -0.075, 0.041, 0.015), arrives: 0.35, stance: FREE },
      }),
    ],
    end: mark("write/end", 0.35),
    events: [
      { id: "sit/sits", label: "Sit at the desk" },
      { id: "take/lifts", label: "Take the pen" },
      { id: "write/vertex0", label: "Nib touches paper" },
      { id: "write/vertex2", label: "Upstroke" },
      { id: "write/end", label: "Lift the nib" },
    ],
    checks: [
      "Check that the chair supports the writer through the reach.",
      "Follow the pen tip across the page until the final lift.",
    ],
    camera: { eye: { x: -1.18, y: 1.63, z: 0.9 }, target: { x: -0.1, y: 0.93, z: 0 } },
  };
}

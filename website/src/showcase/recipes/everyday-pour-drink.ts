import { AutoMovieArchetypePourVessel, AutoMovieArchetypeTable } from "@automovie/archetypes";
import type { IAutoMovieFrameOffset } from "@automovie/interface";
import { AutoMovieMotionContact, AutoMovieMotionHandling, AutoMovieMotionPosture } from "@automovie/motions";
import { grasp } from "../catalog/grasp";
import { FREE, type ISceneRecipe, START, frame, mark, place, stand } from "../catalog/stage";

export function recipe(seed: number): ISceneRecipe {
  const palm = frame("server", "rightPalm");
  const spot = (x: number, z: number): IAutoMovieFrameOffset => ({
    type: "offset", from: frame("table", "top"), by: place(x, 0, z).place,
  });
  const base = (body: string): IAutoMovieFrameOffset => ({
    type: "offset", from: frame(body),
    by: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 1, w: 0 } },
  });
  const support = { a: spot(-0.14, -0.05), b: base("pitcher"), clear: 0.05 };
  const contents = { color: "#a06935", density: 1000 };
  const firm = { type: "bounded", least: -15, most: 15 } as const;
  const upright = { type: "held", value: 0 } as const;
  // A 120 ml serving. The stream rises and falls for a fifth of the second each.
  const flow = 1;
  const serving = 0.00012;
  const level = (body: string, share: number) => AutoMovieMotionPosture.play({
    id: body + "Level", body, from: mark("pour/tipped"), pace: { type: "eased" },
    keys: [
      { when: 0, values: [{ of: "filling", value: 0 }] },
      { when: mark("pour/rights"), values: [{ of: "filling", value: share }] },
      { when: mark("lower/end"), values: [{ of: "filling", value: share }] },
    ],
  });
  return {
    actors: [{ id: "server", x: 0, z: 0, facing: 0 }],
    props: [
      {
        model: AutoMovieArchetypeTable.create({
          id: "table", kind: "dining", height: 0.85, length: 1, depth: 0.4, mass: 20,
        }, seed),
        fixed: true, start: place(-0.15, 0, 0.45),
      },
      {
        model: AutoMovieArchetypePourVessel.create({
          id: "pitcher", kind: "pitcher", model: "taizeCruche",
          contents: { ...contents, share: 0.46, stream: { flow: serving / 0.8, speed: 0.3, falls: 0.1 } },
        }, seed),
        start: place(-0.29, 0.85, 0.4),
      },
      {
        model: AutoMovieArchetypePourVessel.create({
          id: "cup", kind: "cup", model: "smartStackable", contents: { ...contents, share: 0 },
        }, seed),
        start: place(-0.06, 0.85, 0.45),
      },
    ],
    statements: [
      stand("server"),
      AutoMovieMotionContact.rest({
        id: "cupSupport", from: START, a: spot(0.09, 0), b: base("cup"), stance: FREE, lasts: null,
      }),
      AutoMovieMotionHandling.pickUp({
        id: "lift", from: START, support,
        grip: {
          a: { type: "offset", from: frame("pitcher", "grip"), by: place(0, 0, 0, 180).place },
          b: {
            type: "offset", from: palm,
            by: { position: { x: 0, y: 0.006, z: 0 }, rotation: { x: 0, y: 0, z: 1, w: 0 } },
          },
          hold: { turnX: firm, turnY: firm, turnZ: firm },
        },
        arrives: 0.6, loads: 0.2, closes: grasp("server", "pitcher"), holds: mark("lower/leaves"),
        carry: {
          end: frame("pitcher"), target: { type: "offset", from: { type: "world" }, by: place(-0.26, 1, 0.35).place },
          arrives: 0.45, stance: FREE,
        },
        stays: 0, stance: FREE,
      }),
      AutoMovieMotionHandling.pour({
        id: "pour", from: mark("lift/end"), lip: frame("pitcher", "lip"),
        mouth: frame("cup", "mouth"), gap: 0.06, stance: FREE,
        upright: { turnX: upright, turnZ: upright },
        tipped: { turnX: { type: "held", value: 70 }, turnZ: upright },
        times: { approach: 0.8, tip: 0.5, flow, right: 0.5 },
      }),
      AutoMovieMotionPosture.play({
        id: "stream", body: "pitcher", from: mark("pour/tipped"), pace: { type: "eased" },
        keys: [
          { when: 0, values: [{ of: "pouring", value: 0 }] },
          { when: 0.2, values: [{ of: "pouring", value: 1 }] },
          { when: 0.6, values: [{ of: "pouring", value: 1 }] },
          { when: mark("pour/rights"), values: [{ of: "pouring", value: 0 }] },
        ],
      }),
      // Interior volumes of the selected pitcher and cup in cubic metres.
      level("pitcher", -serving / 0.00108),
      level("cup", serving / 0.000187),
      AutoMovieMotionHandling.putDown({
        id: "lower", from: mark("pour/end"), place: support, grip: null, arrives: 0.8,
        releases: 0.22, opens: null, stays: null, stance: FREE,
        returns: { end: palm, target: { type: "held", frame: palm, at: START }, arrives: 0.5, stance: FREE },
      }),
    ],
    end: mark("lower/end", 0.25),
    camera: { eye: { x: -1.55, y: 1.34, z: 2.1 }, target: { x: -0.1, y: 1, z: 0.26 } },
    events: [
      { id: "lift/contact", label: "Take the handle" },
      { id: "lift/lifts", label: "Lift from the table" },
      { id: "pour/over", label: "Align the lip" },
      { id: "pour/tipped", label: "Start pouring" },
      { id: "pour/rights", label: "End the stream" },
      { id: "lower/contact", label: "Set down" },
      { id: "lower/leaves", label: "Let go" },
    ],
    checks: ["Inspect the grip between pickup and release.", "Watch the lip above the cup and both fill levels.", "Check which surface supports the pitcher at each handoff."],
  };
}

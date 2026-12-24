import type { IAutoMovieDirections, IAutoMovieVector3 } from "@automovie/interface";
import { describe, test } from "vitest";

import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { STAGE_LOCATION as location } from "../../../internal/test/staging/STAGE_LOCATION";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { distanceOf } from "../../../internal/test/staging/distanceOf";
import { onPart } from "../../../internal/test/staging/onPart";
import { placeBox } from "../../../internal/test/staging/placeBox";
import { placeReacher } from "../../../internal/test/staging/placeReacher";
import { placeWalker } from "../../../internal/test/staging/placeWalker";
import { playActs } from "../../../internal/test/staging/playActs";
import { reacherTip } from "../../../internal/test/staging/reacherTip";
import { turnedBy } from "../../../internal/test/staging/turnedBy";
import { walkerSteps } from "../../../internal/test/staging/walkerSteps";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { AutoMovieMotionHostage } from "./AutoMovieMotionHostage";

const OPEN: IAutoMovieDirections = { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } };
const POSE = { turn: 20, lift: 40, bend: -80 } as const;
const ahead: IAutoMovieVector3 = reacherTip(0.45, POSE);
/** Where the one who is held has its end: its post stands 1.2 m ahead and faces back. */
const HELD: IAutoMovieVector3 = { x: -ahead.x, y: ahead.y, z: 1.2 - ahead.z };
const BACK: IAutoMovieVector3 = { x: -0.5, y: 0.8, z: 0.6 };
const tip = (id: string) => onPart(id, "tip");
const partner = placeReacher({ id: "partner", length: 0.45, at: { x: 0, y: 0, z: 1.2 }, facing: 180, values: POSE });
const taker = placeReacher({ id: "taker", length: 0.5, at: { x: 0, y: 0, z: 0 } });
const helper = placeReacher({ id: "helper", length: 0.5, at: { x: -0.95, y: 0, z: 0.55 }, facing: 90 });
const cube = placeBox({ id: "cube", half: { x: 0.04, y: 0.04, z: 0.04 }, mass: 0.3, at: { ...HELD, y: HELD.y - 0.04 } });
/** An end that follows what it holds. */
const holds = (id: string) => ({ grip: { a: tip(id), b: tip("partner"), hold: OPEN, lead: 0 }, closes: null });

describe("A thing that is fought over and a body that is led", (): void => {
  const fight = (outcome: AutoMovieMotionHostage.IDisarm["outcome"]) => playActs({
    seconds: 3.2, bodies: [partner, taker, helper, cube],
    statements: [AutoMovieMotionHostage.disarm({
      id: "fights", location, from: STAGE_START, arrives: 1, loads: 0.1, struggles: 0.5, stance: UNSTATED, outcome,
      holds: [{ ...holds("taker"), frees: true }, { ...holds("helper"), frees: false }],
      grip: { a: tip("partner"), b: onPart("cube", "top"), hold: OPEN, lead: 1 },
      returns: [{ end: tip("helper"), target: worldAt(BACK), arrives: 0.5, stance: UNSTATED }],
    })],
  });

  test("one end lets go of the arm, takes the thing and keeps it", (): void => {
    const played = fight({ type: "taken", grip: { a: tip("taker"), b: onPart("cube", "bottom"), hold: OPEN }, closes: null, reaches: 0.4, overlap: 0.2, keeps: null, stance: UNSTATED });
    for (const [name, second] of [["contact", 1], ["closed", 1.1], ["struggled", 1.6], ["parts", 2.2], ["end", 2.7]] as const) assertNear(played.second(`fights/${name}`), second, name);
    for (const second of [1, 1.3, 1.6]) assertNear(distanceOf(played.frame("taker", "tip", second, "left").position, played.frame("partner", "tip", second, "left").position), 0, `the first hold at ${second}`);
    for (const second of [1, 1.6, 2.2]) assertNear(distanceOf(played.frame("helper", "tip", second, "left").position, played.frame("partner", "tip", second, "left").position), 0, `the other hold at ${second}`);
    for (const second of [0, 1, 2, 2.2]) assertNear(distanceOf(played.frame("cube", "top", second, "left").position, played.frame("partner", "tip", second, "left").position), 0, `the thing is with the first holder at ${second}`);
    for (const second of [2, 2.2, 2.7, 3.2]) assertNear(distanceOf(played.frame("cube", "bottom", second).position, played.frame("taker", "tip", second).position), 0, `the thing is with the new holder at ${second}`);
    assertNear(distanceOf(played.frame("helper", "tip", 2.7).position, BACK), 0, "the other end comes back");
  });

  test("a thing that is not taken stays with its holder", (): void => {
    const played = fight({ type: "denied" });
    for (const [name, second] of [["struggled", 1.6], ["parts", 1.6], ["end", 2.1]] as const) assertNear(played.second(`fights/${name}`), second, name);
    for (const second of [0, 1, 1.6, 2.1, 3.2]) assertNear(distanceOf(played.frame("cube", "top", second).position, played.frame("partner", "tip", second).position), 0, `the thing at ${second}`);
  });

  test("a body is held where it stands while a thing follows its mark on it", (): void => {
    const mark: IAutoMovieVector3 = { x: -0.05, y: 0.1, z: 0 };
    const played = playActs({
      seconds: 3, bodies: [partner, taker, helper],
      statements: [AutoMovieMotionHostage.hold({
        id: "holds", location, from: STAGE_START, holds: [holds("taker")], arrives: 1, loads: 0.2, stance: UNSTATED, moves: { type: "stays", lasts: 0.8 },
        points: { end: tip("helper"), target: worldAt({ x: HELD.x + mark.x, y: HELD.y + mark.y, z: HELD.z + mark.z }), stance: UNSTATED },
        returns: [{ end: tip("taker"), target: worldAt({ x: 0, y: 0.8, z: 0.4 }), arrives: 0.5, stance: UNSTATED }],
      })],
    });
    for (const [name, second] of [["contact", 1], ["closed", 1.2], ["leaves", 2], ["end", 2.5]] as const) assertNear(played.second(`holds/${name}`), second, name);
    for (const second of [1, 1.2, 1.6, 2]) assertNear(distanceOf(played.frame("taker", "tip", second, "left").position, HELD), 0, `held at ${second}`);
    for (const second of [1.2, 1.6, 2]) {
      const { x, y, z } = played.frame("helper", "tip", second, "left").position;
      assertNear(distanceOf({ x: x - HELD.x, y: y - HELD.y, z: z - HELD.z }, mark), 0, `the thing points at ${second}`);
    }
  });

  test("a body that is held goes its steps and the hold goes along", (): void => {
    const [height, stride, legs] = [0.52, 0.18, 4];
    const { steps, seconds: last } = walkerSteps({ legs, height, stride, passes: 2 });
    const start: IAutoMovieVector3 = reacherTip(0.45, { turn: 0, lift: 40, bend: -80 });
    // The post stands 0.9 m beside the way and faces it, so its end is on the trunk from the begin on.
    const side: IAutoMovieVector3 = { x: 0.9 - start.z, y: start.y - height, z: 0 };
    const played = playActs({
      seconds: last,
      bodies: [
        placeBox({ id: "ground", half: { x: 3, y: 0.5, z: 5 }, mass: null, at: { x: 0, y: -0.5, z: 0 } }),
        placeWalker({ id: "walker", legs, height, speed: stride }), placeReacher({ id: "holder", length: 0.45, at: { x: 0.9, y: 0, z: 0 }, facing: -90 }),
      ],
      statements: [AutoMovieMotionHostage.hold({
        id: "leads", location, from: STAGE_START, arrives: 0, loads: 0, stance: UNSTATED, points: null, returns: [],
        holds: [{ grip: { a: tip("holder"), b: { type: "offset", from: onPart("walker"), by: { position: side, rotation: turnedBy("y", 0) } }, hold: OPEN, lead: 0 }, closes: null }],
        moves: { type: "walks", steps: [steps] },
      })],
    });
    assertNear(played.second("leads/leaves"), last, "it ends with the steps");
    for (const second of [0, 0.6, 1.2, 1.9]) {
      const { x, y, z } = played.frame("walker", null, second).position;
      assertNear(z, stride * second, `trunk at ${second}`, 0.003);
      assertNear(distanceOf(played.frame("holder", "tip", second).position, { x: x + side.x, y: y + side.y, z: z + side.z }), 0, `hold at ${second}`);
    }
  });
});

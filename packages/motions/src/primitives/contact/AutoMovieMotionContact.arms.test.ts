import type { IAutoMovieDirections, IAutoMovieFrameBody, IAutoMovieStagingBody, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { ORIGIN } from "../../internal/statement/ORIGIN";
import { UNSTATED } from "../../internal/statement/UNSTATED";
import type { IPlayedActs } from "../../internal/test/staging/IPlayedActs";
import { STAGE_START } from "../../internal/test/staging/STAGE_START";
import { assertNear } from "../../internal/test/staging/assertNear";
import { distanceOf } from "../../internal/test/staging/distanceOf";
import { drawActs } from "../../internal/test/staging/drawActs";
import { onPart } from "../../internal/statement/onPart";
import { placeBox } from "../../internal/test/staging/placeBox";
import { placeGesturer } from "../../internal/test/staging/placeGesturer";
import { playActs } from "../../internal/test/staging/playActs";
import { rotatedBy } from "../../internal/test/staging/rotatedBy";
import { traceContact } from "../../internal/test/staging/traceContact";
import { worldAt } from "../../internal/test/staging/worldAt";
import { AutoMovieMotionContact } from "./AutoMovieMotionContact";
import { useStageCompiler } from "../../internal/test/staging/useStageCompiler";

useStageCompiler();

const OPEN: IAutoMovieDirections = { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } };

/** Metres within which a hold is kept. */
const MET: number = 0.005;

describe("Palms on the ends of jointed arms", (): void => {
  test("a thing goes from hand to hand without a gap", (): void => {
    const a = { ...placeGesturer("a", 0.9), fixed: true };
    const height = a.start!.place!.position.y;
    const b = {
      ...placeGesturer("b", 1.1), fixed: true,
      start: { ...a.start!, place: { position: { x: 0, y: height, z: 1.1 * height }, rotation: rotatedBy("y", 180) } },
    };
    const giver = onPart("a", "rightPalm");
    const receiver = onPart("b", "rightPalm");
    const half = 0.04;
    const arrives = 1.2;
    const place = { x: 0, y: 1.25 * height, z: 0.5 * height };
    const thing: IAutoMovieStagingBody = {
      ...placeBox({ id: "thing", half: { x: half, y: half, z: half }, mass: 0.3, at: ORIGIN }),
      // Its top lies on the site of the giver, face to face.
      start: { in: giver, place: { position: { x: 0, y: half, z: 0 }, rotation: rotatedBy("z", 180) } },
    };
    const parts: number = arrives + 0.2;
    const kept = { type: "kept" as const, at: { type: "instant" as const, id: "gives/contact" } };
    const played = playActs({
      seconds: parts + 0.8, bodies: [a, b, thing],
      statements: [AutoMovieMotionContact.handOver({
        id: "gives", from: STAGE_START, arrives, overlap: 0.2, lasts: null, stance: UNSTATED,
        giver: { a: giver, b: { type: "offset", from: onPart("thing", "top"), by: { position: ORIGIN, rotation: { x: 0, y: 0, z: 1, w: 0 } } } },
        receiver: { a: receiver, b: onPart("thing", "bottom"), hold: { turnX: kept, turnY: kept, turnZ: kept } },
        place: { frame: onPart("thing", "middle"), target: worldAt(place) },
      })],
    }, (read) => {
      const times = [0, arrives / 2, arrives, arrives + 0.1, parts];
      const gaps = times.flatMap((second) => (["left", "right"] as const).map((side) => {
        const load = read.pose("thing", second, side);
        return {
          second, side,
          giver: distanceOf(read.frame("a", "rightPalm", second, side).position, load("top").position),
          receiver: distanceOf(read.frame("b", "rightPalm", second, side).position, load("bottom").position),
          target: distanceOf(load("middle").position, place),
        };
      }));
      return JSON.stringify({ gaps, poses: traceContact(read, times, {
        a: ["rightPalm"], b: ["rightPalm"], thing: ["top", "bottom"],
      }) });
    });
    assertNear(played.second("gives/contact"), arrives, "contact");
    assertNear(played.second("gives/parts"), parts, "parts");
    assertNear(distanceOf(played.frame("thing", "middle", arrives).position, place), 0, "place", MET);
    const gap = ({ body, frame = "" }: IAutoMovieFrameBody, side: string, second: number, edge?: "left"): number =>
      distanceOf(played.frame(body, frame, second, edge).position, played.frame("thing", side, second, edge).position);
    for (const share of [0, 0.5, 1]) assertNear(gap(giver, "top", share * parts, "left"), 0, `giver at ${share * parts}`, MET);
    for (const second of [arrives, arrives + 0.1, parts, parts + 0.4, parts + 0.8]) assertNear(gap(receiver, "bottom", second), 0, `receiver at ${second}`, MET);
    // The thing is at one place on both sides of each change.
    for (const second of [arrives, parts]) {
      assertNear(distanceOf(played.frame("thing", null, second, "left").position, played.frame("thing", null, second).position), 0, `change at ${second}`);
    }
  });

  test.each(["f-small", "m-tall"] as const)("bent elbows alone bring %s nearer to a wall", (person): void => {
    lean(person, false);
  });

  test.each(["f-small", "m-tall"] as const)("a vertical wall offers %s the same palm targets with a horizontal normal", (person): void => {
    lean(person, true);
  });

  function lean(person: "f-small" | "m-tall", vertical: boolean): void {
    const body = placeGesturer("person", person === "f-small" ? 0.9 : 1.1);
    // Two straight 0.42 m bars put the hip 0.9 m above the sole.
    const straight = { ...body, start: { in: { type: "world" as const }, place: { position: { ...ORIGIN, y: 0.9 }, rotation: rotatedBy("y", 0) } } };
    const rest: IPlayedActs = playActs({ seconds: 0.1, gravity: 0, bodies: [straight], statements: [] });
    const at = (part: string): IAutoMovieVector3 => rest.frame("person", part, 0).position;
    const upper: number = distanceOf(at("rightUpperArm"), at("rightLowerArm"));
    const lower: number = distanceOf(at("rightLowerArm"), at("rightHand"));
    const sides = ["left", "right"] as const;
    const deep = { type: "instant" as const, id: "leans/contact", offset: 1 };
    const [first, ...others] = sides.map((side) => {
      const shoulder: IAutoMovieVector3 = at(`${side}UpperArm`);
      const fixed = worldAt({ ...shoulder, y: shoulder.y - 0.05, z: shoulder.z + 0.95 * (upper + lower) });
      // The person faces +Z. A wall in front presents its outward normal along -Z.
      const a = vertical ? { ...fixed, by: { ...fixed.by, rotation: { x: -Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 } } } : fixed;
      return { a, b: onPart("person", `${side}Palm`), hold: OPEN };
    });
    if (first === undefined) throw new Error("A person has two palms.");
    const { played, errors } = drawActs({
      seconds: 2.2, bodies: [straight],
      statements: [
        AutoMovieMotionContact.bear({
          id: "stands", from: STAGE_START, lasts: null, balanced: [], pose: UNSTATED,
          ends: [{ a: worldAt(at("leftSole")), b: onPart("person", "leftSole") }, { a: worldAt(at("rightSole")), b: onPart("person", "rightSole") }],
        }),
        AutoMovieMotionContact.bear({
          id: "leans", from: STAGE_START, arrives: 1, lasts: null, balanced: [], ends: [first, ...others],
          pose: {
            ...UNSTATED,
            free: sides.map((side) => ({
              type: "goal" as const, id: `${side}Bends`, when: { type: "moment" as const, at: deep }, approach: { from: { type: "instant" as const, id: "leans/contact" } },
              aim: { type: "measure" as const, measure: { type: "coordinate" as const, coordinate: { body: "person", of: `${side}LowerArm`, axis: "flexion" } }, within: { least: 90, most: 90 }, tolerance: 0.5 },
            })),
          },
        }),
      ],
    });
    const readings = sides.map((side) => ({
      side,
      contact: played.second("leans/contact"),
      elbow: played.value("person", `${side}LowerArm`, 2, "flexion"),
      shoulder: played.frame("person", `${side}UpperArm`, 2).position,
      palm: played.frame("person", `${side}Palm`, 2).position,
      drift: distanceOf(played.frame("person", `${side}Palm`, 1).position, played.frame("person", `${side}Palm`, 2).position),
      hip: played.value("person", `${side}UpperLeg`, 2, "flexion"),
      knee: played.value("person", `${side}LowerLeg`, 2, "flexion"),
    }));
    const evidence: string = JSON.stringify({ person, vertical, readings });
    assert.deepEqual(errors.map(({ reason }) => reason), [], evidence);
    for (const side of sides) {
      const reach: number = distanceOf(played.frame("person", `${side}UpperArm`, 2).position, played.frame("person", `${side}Hand`, 2).position);
      // The law of cosines for a right angle between the two bones.
      assertNear(reach, Math.sqrt(upper * upper + lower * lower), `${side} arm ${evidence}`, MET);
      const palm = played.frame("person", `${side}Palm`, 1).position;
      assertNear(distanceOf(played.frame("person", `${side}Palm`, 2).position, palm), 0, `${side} palm stays`, MET);
      // No contact asks them to bend.
      for (const joint of ["UpperLeg", "LowerLeg"]) assertNear(played.value("person", `${side}${joint}`, 2, "flexion"), 0, `${side} ${joint}`, 1);
    }
  }
});

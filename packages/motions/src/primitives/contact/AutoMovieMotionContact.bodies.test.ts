import type { IAutoMovieDeclaration, IAutoMovieDirections, IAutoMovieFrameBody, IAutoMovieStagingBody, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { ORIGIN } from "../../internal/statement/ORIGIN";
import { UNSTATED } from "../../internal/statement/UNSTATED";
import type { IPlacedModel } from "../../internal/test/staging/IPlacedModel";
import type { IPlayedActs } from "../../internal/test/staging/IPlayedActs";
import { STAGE_START } from "../../internal/test/staging/STAGE_START";
import { assertNear } from "../../internal/test/staging/assertNear";
import { distanceOf } from "../../internal/test/staging/distanceOf";
import { drawActs } from "../../internal/test/staging/drawActs";
import { onPart } from "../../internal/statement/onPart";
import { placeBox } from "../../internal/test/staging/placeBox";
import { placeExcavator } from "../../internal/test/staging/placeExcavator";
import { placeHorse } from "../../internal/test/staging/placeHorse";
import { placePerson } from "../../internal/test/staging/placePerson";
import { playActs } from "../../internal/test/staging/playActs";
import { rotatedBy } from "../../internal/test/staging/rotatedBy";
import { worldAt } from "../../internal/test/staging/worldAt";
import { AutoMovieMotionContact } from "./AutoMovieMotionContact";
import { useStageCompiler } from "../../internal/test/staging/useStageCompiler";

useStageCompiler();

const OPEN: IAutoMovieDirections = { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } };

/** Metres within which a hold is kept. */
const MET: number = 0.005;

/** Two bodies whose roots stay, and where a thing goes from the first to the second. */
interface IPassing {
  readonly bodies: readonly IAutoMovieStagingBody[];
  readonly declarations: readonly IAutoMovieDeclaration[];
  readonly giver: IAutoMovieFrameBody;
  readonly receiver: IAutoMovieFrameBody;

  /** Half of the edge of the thing. */
  readonly half: number;

  readonly place: IAutoMovieVector3;

  /** Seconds until the receiver has it. */
  readonly arrives: number;
}

const firm = ({ body }: IPlacedModel): IAutoMovieStagingBody => ({ ...body, fixed: true });

const PASSINGS: Readonly<Record<string, () => IPassing>> = {
  "from hand to hand": () => {
    const a: IPlacedModel = placePerson({ id: "a", person: "f-small", at: ORIGIN });
    const b: IPlacedModel = placePerson({ id: "b", person: "m-tall", at: { x: 0, y: 0, z: 1.1 * a.height }, facing: 180 });
    return {
      bodies: [firm(a), firm(b)], declarations: [a.declaration, b.declaration],
      giver: onPart("a", "rightPalm"), receiver: onPart("b", "rightPalm"), half: 0.04, place: { x: 0, y: 1.25 * a.height, z: 0.5 * a.height }, arrives: 1.2,
    };
  },
  "from muzzle to hand": () => {
    const horse: IPlacedModel = placeHorse({ id: "horse", horse: "cob", at: ORIGIN });
    const muzzle: IAutoMovieVector3 = playActs({ seconds: 0.1, gravity: 0, bodies: [horse.body], declarations: [horse.declaration], statements: [] }).frame("horse", "muzzle", 0).position;
    const place: IAutoMovieVector3 = { ...muzzle, y: muzzle.y - 0.08 * horse.height, z: muzzle.z - 0.02 * horse.height };
    const groom: IPlacedModel = placePerson({ id: "groom", person: "m-average", at: { x: -0.15, y: 0, z: place.z + 0.5 }, facing: 180 });
    return {
      bodies: [firm(horse), firm(groom)], declarations: [horse.declaration, groom.declaration],
      giver: onPart("horse", "muzzle"), receiver: onPart("groom", "rightPalm"), half: 0.04, place, arrives: 1.2,
    };
  },
  "from hook to hook": () => ({
    bodies: [
      placeExcavator({ id: "one", at: ORIGIN, start: [6, 2.5, -40] }),
      placeExcavator({ id: "other", at: { x: 0, y: 0, z: 14 }, facing: 180, start: [5.5, 3, -40] }),
    ],
    declarations: [], giver: onPart("one", "hook"), receiver: onPart("other", "hook"), half: 0.3, place: { x: 0, y: 3, z: 7 }, arrives: 4,
  }),
};

describe("One contact on bodies of every kind", (): void => {
  test.each(Object.keys(PASSINGS))("a thing goes %s without a gap", (name): void => {
    const { bodies, declarations, giver, receiver, half, place, arrives } = PASSINGS[name]!();
    const thing: IAutoMovieStagingBody = {
      ...placeBox({ id: "thing", half: { x: half, y: half, z: half }, mass: 0.3, at: ORIGIN }),
      // Its top lies on the site of the giver, face to face.
      start: { in: giver, place: { position: { x: 0, y: half, z: 0 }, rotation: rotatedBy("z", 180) } },
    };
    const parts: number = arrives + 0.2;
    const kept = { type: "kept" as const, at: { type: "instant" as const, id: "gives/contact" } };
    const played = playActs({
      seconds: parts + 0.8, bodies: [...bodies, thing], declarations,
      statements: [AutoMovieMotionContact.handOver({
        id: "gives", from: STAGE_START, arrives, overlap: 0.2, lasts: null, stance: UNSTATED,
        giver: { a: giver, b: { type: "offset", from: onPart("thing", "top"), by: { position: ORIGIN, rotation: { x: 0, y: 0, z: 1, w: 0 } } } },
        receiver: { a: receiver, b: onPart("thing", "bottom"), hold: { turnX: kept, turnY: kept, turnZ: kept } },
        place: { frame: onPart("thing", "middle"), target: worldAt(place) },
      })],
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

  test.each([
    ["fixed", "kept", 1], ["fixed", "kept", 5], ["preferred", "kept", 5],
    ["fixed", "locked", 5], ["preferred", "locked", 5],
  ] as const)("a %s handoff with %s turns preserves its contact with %s seconds remaining", (clock, turns, after): void => {
    const { bodies, giver, receiver, half, place, arrives } = PASSINGS["from hook to hook"]!();
    const thing = {
      ...placeBox({ id: "load", half: { x: half, y: half, z: half }, mass: 0.3, at: ORIGIN }),
      start: { in: giver, place: { position: { x: 0, y: half, z: 0 }, rotation: { x: 0, y: 0, z: 1, w: 0 } } },
    };
    const kept = { type: "kept" as const, at: { type: "instant" as const, id: "pass/contact" } };
    const { played, errors } = drawActs({
      seconds: arrives + after, bodies: [...bodies, thing],
      statements: [AutoMovieMotionContact.handOver({
        id: "pass", from: STAGE_START, arrives: clock === "fixed" ? { ...STAGE_START, offset: arrives } : arrives,
        overlap: 0.2, lasts: null, stance: UNSTATED,
        giver: { a: giver, b: { type: "offset", from: onPart("load", "top"), by: { position: ORIGIN, rotation: { x: 0, y: 0, z: 1, w: 0 } } } },
        receiver: { a: receiver, b: onPart("load", "bottom"), ...(turns === "kept" ? { hold: { turnX: kept, turnY: kept, turnZ: kept } } : {}) },
        place: { frame: onPart("load", "middle"), target: worldAt(place) },
      })],
    });
    const contact = played.second("pass/contact");
    const parts = played.second("pass/parts");
    const readings = [contact, parts].flatMap((second) => (["left", "right"] as const).map((side) => {
      const gap = (who: IAutoMovieFrameBody, face: string) => distanceOf(
        played.frame(who.body, who.frame!, second, side).position, played.frame("load", face, second, side).position,
      );
      return {
        second, side, top: gap(giver, "top"), bottom: gap(receiver, "bottom"),
        position: played.frame("load", null, second, side).position,
      };
    }));
    const evidence: string = JSON.stringify({
      clock, turns, after, contact, parts, readings, errors: errors.map(({ reason }) => reason),
      durations: played.report.rounds.filter(({ work }) => work === "duration"), limits: played.report.limits,
    });
    assert.deepEqual(errors, [], evidence);
    assertNear(contact, arrives, evidence);
    assertNear(parts, arrives + 0.2, evidence);
    assertNear(distanceOf(played.frame("load", "middle", contact).position, place), 0, evidence, MET);
    for (const { top, bottom } of readings) {
      assertNear(top, 0, evidence, MET);
      assertNear(bottom, 0, evidence, MET);
    }
  });

  test.each(["f-small", "m-tall"] as const)("bent elbows alone bring %s nearer to a wall", (person): void => {
    lean(person, false);
  });

  test.each(["f-small", "m-tall"] as const)("a vertical wall offers %s the same palm targets with a horizontal normal", (person): void => {
    lean(person, true);
  });

  function lean(person: "f-small" | "m-tall", vertical: boolean): void {
    const placed: IPlacedModel = placePerson({ id: "person", person, at: ORIGIN });
    const rest: IPlayedActs = playActs({ seconds: 0.1, gravity: 0, bodies: [placed.body], declarations: [placed.declaration], statements: [] });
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
      seconds: 2.2, bodies: [placed.body], declarations: [placed.declaration],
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
    assert.deepEqual(errors, [], evidence);
    for (const side of sides) {
      const reach: number = distanceOf(played.frame("person", `${side}UpperArm`, 2).position, played.frame("person", `${side}Hand`, 2).position);
      // The law of cosines for a right angle between the two bones.
      assertNear(reach, Math.hypot(upper, lower), `${side} arm ${evidence}`, MET);
      const palm = played.frame("person", `${side}Palm`, 1).position;
      assertNear(distanceOf(played.frame("person", `${side}Palm`, 2).position, palm), 0, `${side} palm stays`, MET);
      // No contact asks them to bend.
      for (const joint of ["UpperLeg", "LowerLeg"]) assertNear(played.value("person", `${side}${joint}`, 2, "flexion"), 0, `${side} ${joint}`, 1);
    }
  }
});

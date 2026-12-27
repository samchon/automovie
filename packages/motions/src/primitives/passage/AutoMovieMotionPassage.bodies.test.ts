import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieDirections, IAutoMovieQuaternion, IAutoMovieStagingBody, IAutoMovieVector3 } from "@automovie/interface";
import { describe, test } from "vitest";

import { UNSTATED } from "../../internal/statement/UNSTATED";
import { onPart } from "../../internal/statement/onPart";
import type { IPlacedModel } from "../../internal/test/staging/IPlacedModel";
import type { IPlayedActs } from "../../internal/test/staging/IPlayedActs";
import { STAGE_START } from "../../internal/test/staging/STAGE_START";
import { assertNear } from "../../internal/test/staging/assertNear";
import { distanceOf } from "../../internal/test/staging/distanceOf";
import { placePerson } from "../../internal/test/staging/placePerson";
import { playActs } from "../../internal/test/staging/playActs";
import { rotatedBy } from "../../internal/test/staging/rotatedBy";
import { useStageCompiler } from "../../internal/test/staging/useStageCompiler";
import { worldAt } from "../../internal/test/staging/worldAt";
import { SIDES } from "../../internal/whole-body/SIDES";
import { AutoMovieMotionContact } from "../contact/AutoMovieMotionContact";
import { AutoMovieMotionPassage } from "./AutoMovieMotionPassage";

useStageCompiler();

const OPEN: IAutoMovieDirections = { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } };

/** Metres within which a hold is kept. */
const MET: number = 0.005;

describe("A body that repeats its stances on ends that stay", (): void => {
  test.each(["f-small", "m-tall"] as const)("push-ups of %s bend the elbows and nothing else", (person): void => {
    const placed: IPlacedModel = placePerson({ id: "person", person, at: { x: 0, y: 0, z: 0 } });
    const prone = (height: number, rotation: IAutoMovieQuaternion): IAutoMovieStagingBody => ({
      ...placed.body,
      start: {
        in: { type: "world" }, place: { position: { x: 0, y: height, z: 0 }, rotation },
        values: SIDES.flatMap((side) => [{ of: `${side}UpperArm`, axis: "x", value: 90 }, { of: `${side}LowerArm`, axis: "flexion", value: 0 }]),
      },
    });
    const read = (body: IAutoMovieStagingBody): IPlayedActs => playActs({ seconds: 0.1, gravity: 0, bodies: [body], declarations: [placed.declaration], statements: [] });
    // First level on its front, then tilted about its hips until palms and toes are at one height.
    const level: IPlayedActs = read(prone(1, rotatedBy("x", 90)));
    const [palm, toes] = ["leftPalm", "leftToePads"].map((part): IAutoMovieVector3 => level.frame("person", part, 0).position);
    if (palm === undefined || toes === undefined) throw new Error("A person has a palm and toes.");
    const tilt: number = (AutoMovieGeometryMath.atan2(palm.y - toes.y, palm.z - toes.z) * 180) / Math.PI;
    const tilted: IAutoMovieQuaternion = rotatedBy("x", 90 + tilt);
    const body: IAutoMovieStagingBody = prone(1 - read(prone(1, tilted)).frame("person", "leftPalm", 0).position.y, tilted);
    const start: IPlayedActs = read(body);
    const at = (part: string): IAutoMovieVector3 => start.frame("person", part, 0).position;
    const upper: number = distanceOf(at("rightUpperArm"), at("rightLowerArm"));
    const lower: number = distanceOf(at("rightLowerArm"), at("rightHand"));

    const bends = (value: number) => SIDES.map((side) => ({ coordinate: { body: "person", of: `${side}LowerArm`, axis: "flexion" }, value }));
    const [first, ...others] = SIDES.flatMap((side) => [`${side}Palm`, `${side}ToePads`]).map((part) => ({ a: worldAt(at(part)), b: onPart("person", part), hold: OPEN }));
    if (first === undefined) throw new Error("A person has four such ends.");
    const played = playActs({
      seconds: 6.5, bodies: [body], declarations: [placed.declaration],
      statements: [
        AutoMovieMotionContact.bear({ id: "bears", from: STAGE_START, lasts: null, balanced: [], pose: UNSTATED, ends: [first, ...others] }),
        AutoMovieMotionPassage.repeat({
          id: "presses", from: STAGE_START, period: { least: 2, most: 2 }, count: 3,
          parts: [{
            id: "body", phase: 0, contacts: [], joints: [],
            positions: [{ name: "low", share: 0.5, root: null, named: [], bends: bends(90) }, { name: "high", share: 1, root: null, named: [], bends: bends(0) }],
          }],
        }),
      ],
    });
    for (const pass of [0, 1, 2]) {
      // By the law of cosines, from the two bones and the angle between them.
      for (const [name, reach] of [["low", Math.sqrt(upper * upper + lower * lower)], ["high", upper + lower]] as const) {
        const second: number = played.second(`presses/way/${name}${pass}`);
        for (const side of SIDES) {
          const length: number = distanceOf(played.frame("person", `${side}UpperArm`, second).position, played.frame("person", `${side}Hand`, second).position);
          assertNear(length, reach, `${side} arm at ${name} ${pass}`, MET);
          for (const part of ["Palm", "ToePads"]) assertNear(distanceOf(played.frame("person", `${side}${part}`, second).position, at(`${side}${part}`)), 0, `${side} ${part} stays`, MET);
          // No contact asks them to bend.
          for (const joint of ["UpperLeg", "LowerLeg"]) assertNear(played.value("person", `${side}${joint}`, second, "flexion"), 0, `${side} ${joint} at ${name} ${pass}`, 1);
        }
      }
    }
  });
});

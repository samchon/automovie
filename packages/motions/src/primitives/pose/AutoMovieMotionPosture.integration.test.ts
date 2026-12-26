import type { IAutoMovieCoordinateReference, IAutoMovieEnvironmentCoupling, IAutoMovieQuaternion, IAutoMovieRig, IAutoMovieRigCouplingTable, IAutoMovieStagingAnswer, IAutoMovieStagingBody, IAutoMovieStagingReportStatement } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { ORIGIN } from "../../internal/statement/ORIGIN";
import { UNSTATED } from "../../internal/statement/UNSTATED";
import { onPart } from "../../internal/statement/onPart";
import { STAGE_START } from "../../internal/test/staging/STAGE_START";
import { assertNear } from "../../internal/test/staging/assertNear";
import { distanceOf } from "../../internal/test/staging/distanceOf";
import { drawActs } from "../../internal/test/staging/drawActs";
import { excavatorPose } from "../../internal/test/staging/excavatorPose";
import { placeBox } from "../../internal/test/staging/placeBox";
import { placeExcavator } from "../../internal/test/staging/placeExcavator";
import { placeReacher } from "../../internal/test/staging/placeReacher";
import { playActs } from "../../internal/test/staging/playActs";
import { AutoMovieMotionContact } from "../contact/AutoMovieMotionContact";
import { AutoMovieMotionPosture } from "./AutoMovieMotionPosture";
import { useStageCompiler } from "../../internal/test/staging/useStageCompiler";

useStageCompiler();

const bodies: readonly IAutoMovieStagingBody[] = [placeReacher({ id: "arm", length: 0.4, at: { x: 0, y: 0, z: 0 } })];
const lift: IAutoMovieCoordinateReference = { body: "arm", of: "lift" };
const bend: IAutoMovieCoordinateReference = { body: "arm", of: "bend" };

describe("Values of joints that are the act", (): void => {
  test("a posture is reached at its second and shown for its time", (): void => {
    const played: ReturnType<typeof playActs> = playActs({
      seconds: 2, bodies,
      statements: [AutoMovieMotionPosture.show({ id: "shows", from: STAGE_START, bends: [{ coordinate: lift, value: 70 }, { coordinate: bend, value: -30, spread: 0.2 }], arrives: 0.8, lasts: 0.7 })],
    });
    assertNear(played.second("shows/end"), 1.5, "end");
    for (const second of [0.8, 1.1, 1.5]) {
      assertNear(played.value("arm", "lift", second), 70, `lift at ${second}`, 0.51);
      assertNear(played.value("arm", "bend", second), -30, `bend at ${second}`, 0.21);
    }
    assert.ok(played.value("arm", "lift", 0.4) < 69, "it is on its way");
  });

  test("a run of postures passes each, and a joint that one does not name goes on across it", (): void => {
    const played: ReturnType<typeof playActs> = playActs({
      seconds: 2, bodies,
      statements: [AutoMovieMotionPosture.play({
        id: "plays", from: STAGE_START, body: "arm", pace: { type: "keyed" },
        keys: [
          { when: 0.5, values: [{ of: "lift", value: 50 }, { of: "bend", value: -60 }] },
          { when: 0.4, values: [{ of: "lift", value: 20 }] },
          { when: 0.6, values: [{ of: "lift", value: 60 }, { of: "bend", value: -120 }] },
        ],
      })],
    });
    for (const [index, second, value] of [[0, 0.5, 50], [1, 0.9, 20], [2, 1.5, 60]] as const) {
      assertNear(played.second(`plays/key${index}`), second, `key ${index}`);
      assertNear(played.value("arm", "lift", second), value, `lift at ${second}`, 0.51);
    }
    const across: number = played.value("arm", "bend", 0.9);
    assert.ok(across < -65 && across > -115, `the bend stands at ${across}`);
  });

  test("a rhythm repeats alike in every pass", (): void => {
    const played: ReturnType<typeof playActs> = playActs({
      seconds: 3, bodies,
      statements: [AutoMovieMotionPosture.groove({
        id: "sways", from: STAGE_START, period: { least: 0.8, most: 0.8 }, count: 3,
        voices: [{
          phase: 0, body: "arm", pace: { type: "keyed" },
          keys: [{ share: 0, values: [{ of: "lift", value: 40 }] }, { share: 0.5, values: [{ of: "lift", value: 60 }] }, { share: 1, values: [{ of: "lift", value: 40 }] }],
        }],
      })],
    });
    assertNear(played.second("sways/end"), 2.4, "end");
    for (const pass of [0, 1, 2]) {
      assertNear(played.value("arm", "lift", 0.8 * (pass + 0.5)), 60, `top of pass ${pass}`, 0.01);
      assertNear(played.value("arm", "lift", 0.8 * pass + 0.2), played.value("arm", "lift", 0.2), `pass ${pass} is like the first`, 0.5);
    }
  });

  test("a movement lies over what the joints do and leaves with its end", (): void => {
    const played: ReturnType<typeof playActs> = playActs({
      seconds: 3, bodies,
      statements: [AutoMovieMotionPosture.layOver({
        id: "shakes", from: STAGE_START, lasts: 2, ramp: 0.5, on: [{ type: "coordinate", coordinate: bend, factor: 1 }],
        law: { type: "wave", period: 1, sines: [{ amplitude: 5, phase: 0 }] },
      })],
    });
    // Over the rest value of -80 degrees, once the ramp has passed.
    assertNear(played.value("arm", "bend", 0.75), -85, "low", 0.05);
    assertNear(played.value("arm", "bend", 1.25), -75, "high", 0.05);
    for (const second of [2, 2.6, 3]) assertNear(played.value("arm", "bend", second), -80, `rest at ${second}`, 0.05);
  });

  test("joints follow those of another body by the couplings of their place", (): void => {
    const driver: (joint: string) => IAutoMovieEnvironmentCoupling.IJoint = (joint: string): IAutoMovieEnvironmentCoupling.IJoint => ({ thing: ["driver"], joint });
    const played: ReturnType<typeof playActs> = playActs({
      seconds: 2, bodies: [placeReacher({ id: "driver", length: 0.4, at: { x: 0, y: 0, z: 0 } }), placeReacher({ id: "arm", length: 0.4, at: { x: 2, y: 0, z: 0 } })],
      statements: [
        AutoMovieMotionPosture.play({
          id: "plays", from: STAGE_START, body: "driver", pace: { type: "keyed" },
          keys: [{ when: 0.5, values: [{ of: "turn", value: 30 }, { of: "lift", value: 40 }] }, { when: 0.5, values: [{ of: "turn", value: 30 }, { of: "lift", value: 50 }] }, { when: 0.5, values: [{ of: "turn", value: 30 }, { of: "lift", value: 60 }] }],
        }),
        AutoMovieMotionPosture.follow({
          id: "follows", from: STAGE_START, lasts: null,
          members: [
            { joint: driver("lift"), as: { type: "coordinate", coordinate: { body: "driver", of: "lift" } } },
            { joint: driver("turn"), as: { type: "coordinate", coordinate: { body: "driver", of: "turn" } } },
            { joint: { thing: ["arm"], joint: "lift" }, as: { type: "coordinate", coordinate: { body: "arm", of: "lift" } } },
            { joint: { thing: ["arm"], joint: "turn" }, as: { type: "coordinate", coordinate: { body: "arm", of: "turn" } } },
          ],
          couplings: [
            { type: "table", leader: driver("lift"), follower: { thing: ["arm"], joint: "lift" }, rows: [{ leader: 0, follower: 0 }, { leader: 90, follower: 90 }] },
            { type: "sum", range: { least: 0, most: 0 }, terms: [{ coordinate: { thing: ["arm"], joint: "turn" }, factor: 1 }, {
              coordinate: driver("lift"), factor: -1, table: { rows: [{ at: 40, value: 0 }, { at: 60, value: 1 }] }, times: driver("turn"),
            }] },
          ],
        }),
      ],
    });
    for (const [second, lift, turn] of [[0.5, 40, 0], [1, 50, 15], [1.5, 60, 30]] as const) {
      assertNear(played.value("arm", "lift", second), lift, `lift at ${second}`, 0.51);
      assertNear(played.value("arm", "turn", second), turn, `turn at ${second}`, 1.02);
    }
  });

  test("show covers approach, lasts: null, a second body kind, and out-of-range finding", (): void => {
    const start: readonly [number, number, number] = [6, 1, -60];
    const { stick }: ReturnType<typeof excavatorPose> = excavatorPose(...start);
    const secondBody: ReturnType<typeof playActs> = playActs({
      seconds: 3.5,
      bodies: [placeExcavator({ id: "machine", at: ORIGIN, start })],
      statements: [AutoMovieMotionPosture.show({
        id: "holds", from: STAGE_START,
        bends: [{ coordinate: { body: "machine", of: "stick" }, value: stick - 8 }],
        arrives: 2.5, lasts: null, approach: { pace: { type: "eased" } },
      })],
    });
    for (const second of [2.5, 3, 3.5]) assertNear(secondBody.value("machine", "stick", second), stick - 8, `stick at ${second}`, 0.51);

    const bad: ReturnType<typeof drawActs> = drawActs({
      seconds: 1.2, bodies,
      statements: [AutoMovieMotionPosture.show({ id: "tooFar", from: STAGE_START, bends: [{ coordinate: bend, value: 40 }], arrives: 0.5, lasts: 0.3 })],
    });
    assert.ok(
      bad.errors.length > 0 || bad.played.report.statements.some(({ answers }: IAutoMovieStagingReportStatement): boolean => answers.some(({ outcome }: IAutoMovieStagingAnswer): boolean => outcome.type !== "met")),
      "out-of-range show bend must report a finding",
    );
    assertNear(bad.played.value("arm", "bend", 0.65), -5, "bend clamps at limit", 0.51);
  });

  test("play covers symmetry, tolerance, rank, and out-of-range finding", (): void => {
    const still: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
    const twinRig: IAutoMovieRig = {
      type: "rig", id: "twin",
      links: [
        { id: "base", mass: null, solids: [] },
        { id: "leftBar", mass: { mass: 0.5, centre: ORIGIN, moments: { x: 0.01, y: 0.01, z: 0.01 }, products: ORIGIN }, solids: [] },
        { id: "rightBar", mass: { mass: 0.5, centre: ORIGIN, moments: { x: 0.01, y: 0.01, z: 0.01 }, products: ORIGIN }, solids: [] },
      ],
      joints: [
        { id: "left", parent: "base", child: "leftBar", frame: { position: ORIGIN, rotation: still }, motion: { type: "axes", axes: [{ id: "a", motion: "turn", direction: { x: 0, y: 1, z: 0 }, range: { least: -90, most: 90 }, rest: 0 }] } },
        { id: "right", parent: "base", child: "rightBar", frame: { position: ORIGIN, rotation: still }, motion: { type: "axes", axes: [{ id: "a", motion: "turn", direction: { x: 0, y: 1, z: 0 }, range: { least: -90, most: 90 }, rest: 0 }] } },
      ],
      symmetries: [{
        id: "mirror",
        map: { type: "mirror", point: ORIGIN, normal: { x: 1, y: 0, z: 0 } },
        parts: [{ from: "leftBar", to: "rightBar" }, { from: "rightBar", to: "leftBar" }, { from: "left", to: "right" }, { from: "right", to: "left" }],
        values: [{ coordinate: { of: "left" }, factor: -1, offset: 0 }, { coordinate: { of: "right" }, factor: -1, offset: 0 }],
      }],
    };
    const mirrored: ReturnType<typeof playActs> = playActs({
      seconds: 1.5,
      bodies: [{ id: "twin", rig: twinRig, fixed: true, start: { in: { type: "world" }, place: { position: ORIGIN, rotation: still } } }],
      statements: [
        AutoMovieMotionPosture.play({
          id: "low", from: STAGE_START, body: "twin", pace: { type: "keyed" }, symmetry: "mirror", rank: 1200, tolerance: { angle: 1 },
          keys: [{ when: 0.6, values: [{ of: "left", value: 30 }] }],
        }),
        AutoMovieMotionPosture.play({
          id: "high", from: STAGE_START, body: "twin", pace: { type: "keyed" }, rank: 900,
          keys: [{ when: 0.6, values: [{ of: "left", value: 15 }] }],
        }),
      ],
    });
    assertNear(mirrored.value("twin", "right", 0.6), -30, "symmetry maps left key to -right", 1.1);
    assertNear(mirrored.value("twin", "left", 0.6), 15, "stronger rank wins on left", 0.6);

    const outOfRange: ReturnType<typeof drawActs> = drawActs({
      seconds: 1, bodies,
      statements: [AutoMovieMotionPosture.play({ id: "bad", from: STAGE_START, body: "arm", pace: { type: "keyed" }, keys: [{ when: 0.5, values: [{ of: "bend", value: 40 }] }] })],
    });
    assert.ok(
      outOfRange.errors.length > 0 || outOfRange.played.report.statements.some(({ answers }: IAutoMovieStagingReportStatement): boolean => answers.some(({ outcome }: IAutoMovieStagingAnswer): boolean => outcome.type !== "met")),
      "out-of-range play value must report a finding",
    );
  });

  test("groove covers symmetries, phased multi-voice, mismatched seam finding, and contact precedence", (): void => {
    const still: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
    const twinRig: IAutoMovieRig = {
      type: "rig", id: "twin",
      links: [
        { id: "base", mass: null, solids: [] },
        { id: "leftBar", mass: { mass: 0.5, centre: ORIGIN, moments: { x: 0.01, y: 0.01, z: 0.01 }, products: ORIGIN }, solids: [] },
        { id: "rightBar", mass: { mass: 0.5, centre: ORIGIN, moments: { x: 0.01, y: 0.01, z: 0.01 }, products: ORIGIN }, solids: [] },
      ],
      joints: [
        { id: "left", parent: "base", child: "leftBar", frame: { position: ORIGIN, rotation: still }, motion: { type: "axes", axes: [{ id: "a", motion: "turn", direction: { x: 0, y: 1, z: 0 }, range: { least: -90, most: 90 }, rest: 0 }] } },
        { id: "right", parent: "base", child: "rightBar", frame: { position: ORIGIN, rotation: still }, motion: { type: "axes", axes: [{ id: "a", motion: "turn", direction: { x: 0, y: 1, z: 0 }, range: { least: -90, most: 90 }, rest: 0 }] } },
      ],
      symmetries: [{
        id: "mirror",
        map: { type: "mirror", point: ORIGIN, normal: { x: 1, y: 0, z: 0 } },
        parts: [{ from: "leftBar", to: "rightBar" }, { from: "rightBar", to: "leftBar" }, { from: "left", to: "right" }, { from: "right", to: "left" }],
        values: [{ coordinate: { of: "left" }, factor: -1, offset: 0 }, { coordinate: { of: "right" }, factor: -1, offset: 0 }],
      }],
    };
    const multi: ReturnType<typeof playActs> = playActs({
      seconds: 2,
      bodies: [{ id: "twin", rig: twinRig, fixed: true, start: { in: { type: "world" }, place: { position: ORIGIN, rotation: still } } }],
      statements: [AutoMovieMotionPosture.groove({
        id: "duo", from: STAGE_START, period: { least: 0.8, most: 0.8 }, count: 2,
        voices: [
          { phase: 0, body: "twin", pace: { type: "keyed" }, keys: [{ share: 0, values: [{ of: "left", value: 0 }] }, { share: 0.5, values: [{ of: "left", value: 20 }] }, { share: 1, values: [{ of: "left", value: 0 }] }] },
          { phase: 0.5, symmetries: [{ body: "twin", symmetry: "mirror" }], body: "twin", pace: { type: "keyed" }, keys: [{ share: 0, values: [{ of: "left", value: 0 }] }, { share: 0.5, values: [{ of: "left", value: 20 }] }, { share: 1, values: [{ of: "left", value: 0 }] }] },
        ],
      })],
    });
    assertNear(multi.value("twin", "left", 0.4), 20, "phase-0 voice peaks at 0.4", 0.6);
    assertNear(multi.value("twin", "right", 0.8), -20, "phase-0.5 mirrored voice peaks at 0.8", 0.6);

    // Contact wins over a groove rhythm on the same arm.
    const table: IAutoMovieStagingBody = placeBox({ id: "table", half: { x: 0.4, y: 0.3, z: 0.2 }, mass: null, at: { x: 0, y: 0.3, z: 0.65 } });
    const held: ReturnType<typeof playActs> = playActs({
      seconds: 2, bodies: [placeReacher({ id: "arm", length: 0.5, at: ORIGIN }), table],
      statements: [
        AutoMovieMotionContact.rest({
          id: "holds", from: STAGE_START, a: onPart("table", "top"), b: onPart("arm", "tip"),
          hold: { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } }, arrives: 0.4, lasts: null, stance: UNSTATED,
        }),
        AutoMovieMotionPosture.groove({
          id: "bobs", from: { ...STAGE_START, offset: 0.4 }, period: { least: 0.8, most: 0.8 }, count: 2,
          voices: [{ phase: 0, body: "arm", pace: { type: "keyed" }, keys: [{ share: 0, values: [{ of: "turn", value: 0 }] }, { share: 0.5, values: [{ of: "turn", value: 25 }] }, { share: 1, values: [{ of: "turn", value: 0 }] }] }],
        }),
      ],
    });
    for (const second of [0.8, 1.2, 1.6]) assertNear(distanceOf(held.frame("arm", "tip", second).position, { x: 0, y: 0.6, z: 0.65 }), 0, `contact wins at ${second}`);

    // Last key differing from first without ramp emits a seam finding.
    const seam: ReturnType<typeof drawActs> = drawActs({
      seconds: 2, bodies,
      statements: [AutoMovieMotionPosture.groove({
        id: "openSeam", from: STAGE_START, period: { least: 0.8, most: 0.8 }, count: 2,
        voices: [{ phase: 0, body: "arm", pace: { type: "keyed" }, keys: [{ share: 0, values: [{ of: "lift", value: 30 }] }, { share: 1, values: [{ of: "lift", value: 60 }] }] }],
      })],
    });
    assert.ok(seam.errors.length > 0 || seam.played.report.statements.some(({ answers }: IAutoMovieStagingReportStatement): boolean => answers.some(({ outcome }: IAutoMovieStagingAnswer): boolean => outcome.type !== "met")), "mismatched seam must report a finding");
  });

  test("layOver covers follows, frame targets, and preserves contacts", (): void => {
    const table: IAutoMovieStagingBody = placeBox({ id: "table", half: { x: 0.4, y: 0.3, z: 0.2 }, mass: null, at: { x: 0, y: 0.3, z: 0.65 } });
    const played: ReturnType<typeof playActs> = playActs({
      seconds: 2, bodies: [placeReacher({ id: "arm", length: 0.5, at: ORIGIN }), table],
      statements: [
        AutoMovieMotionPosture.play({ id: "drives", from: STAGE_START, body: "arm", pace: { type: "keyed" }, keys: [{ when: 0, values: [{ of: "turn", value: 0 }] }, { when: 1, values: [{ of: "turn", value: 20 }] }] }),
        AutoMovieMotionPosture.layOver({
          id: "followsTurn", from: STAGE_START, lasts: 1.5, ramp: 0,
          on: [{ type: "frame", frame: onPart("arm", "tip"), in: { type: "world" }, move: { x: 0, y: 0.03, z: 0 } }],
          law: { type: "keys", curve: { keys: [{ at: STAGE_START, value: 1 }] } },
          follows: { measure: { type: "coordinate", coordinate: { body: "arm", of: "turn" } }, factors: [{ at: 0, factor: 0 }, { at: 20, factor: 1 }] },
        }),
      ],
    });
    assert.ok(played.frame("arm", "tip", 1).position.y > played.frame("arm", "tip", 0).position.y + 0.015, "frame overlay scaled by follows");

    const held: ReturnType<typeof playActs> = playActs({
      seconds: 2, bodies: [placeReacher({ id: "arm", length: 0.5, at: ORIGIN }), table],
      statements: [
        AutoMovieMotionContact.rest({
          id: "holds", from: STAGE_START, a: onPart("table", "top"), b: onPart("arm", "tip"),
          hold: { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } }, arrives: 0.4, lasts: null, stance: UNSTATED,
        }),
        AutoMovieMotionPosture.layOver({
          id: "shakes", from: { ...STAGE_START, offset: 0.4 }, lasts: 1.2, ramp: 0.1,
          on: [{ type: "coordinate", coordinate: { body: "arm", of: "turn" }, factor: 15 }],
          law: { type: "wave", period: 0.6, sines: [{ amplitude: 1, phase: 0 }] },
        }),
      ],
    });
    for (const second of [0.6, 0.9, 1.2]) assertNear(distanceOf(held.frame("arm", "tip", second).position, { x: 0, y: 0.6, z: 0.65 }), 0, `overlay keeps contact at ${second}`);
  });

  test.each(["complete", "table", "coordinate", "times", "all"])("independent joints still follow with %s bindings to resolve", (kind: string): void => {
    const leader: IAutoMovieEnvironmentCoupling.IJoint = { thing: ["west", "drive"], joint: "lift" };
    const follower: IAutoMovieEnvironmentCoupling.IJoint = { thing: ["east", "drive"], joint: "lift" };
    const rows: readonly IAutoMovieRigCouplingTable.IRow[] = [{ leader: 0, follower: 0 }, { leader: 90, follower: 90 }];
    const ties: IAutoMovieEnvironmentCoupling[] = [];
    const missing: string[] = [];
    if (kind === "table" || kind === "all") {
      ties.push({ type: "table", leader, follower: { thing: ["north", "drive"], joint: "lift" }, rows });
      missing.push("north");
    }
    ties.push({ type: "table", leader, follower, rows });
    if (kind === "coordinate" || kind === "all") {
      ties.push({ type: "sum", terms: [{ coordinate: { thing: ["south", "drive"], joint: "lift" }, factor: 1 }], range: { least: 0, most: 0 } });
      missing.push("south");
    }
    if (kind === "times" || kind === "all") {
      ties.push({
        type: "sum",
        terms: [{ coordinate: leader, times: { thing: ["upper", "drive"], joint: "lift" }, factor: 1 }],
        range: { least: 0, most: 0 },
      });
      missing.push("upper");
    }
    const { errors, played }: ReturnType<typeof drawActs> = drawActs({
      seconds: 2,
      bodies: [placeReacher({ id: "driver", length: 0.4, at: ORIGIN }), placeReacher({ id: "other", length: 0.4, at: { x: 2, y: 0, z: 0 } })],
      statements: [
        AutoMovieMotionPosture.play({ id: "drives", from: STAGE_START, body: "driver", pace: { type: "keyed" }, keys: [{ when: 0.5, values: [{ of: "lift", value: 60 }] }] }),
        AutoMovieMotionPosture.follow({
          id: "tracks", from: STAGE_START, lasts: 1, couplings: ties,
          members: [
            { joint: follower, as: { type: "coordinate", coordinate: { body: "other", of: "lift" } } },
            { joint: leader, as: { type: "coordinate", coordinate: { body: "driver", of: "lift" } } },
          ],
        }),
      ],
    });
    assertNear(played.second("tracks/end"), 1, "the group still ends at one second");
    assertNear(played.value("other", "lift", 0.5), 60, "the independent tie still plays", 0.51);
    assertNear(played.value("driver", "lift", 0.5), 60, "the leader keeps its own key", 0.51);
    assert.deepEqual(played.report.statements
      .filter(({ statement }: IAutoMovieStagingReportStatement): boolean => statement.path[0] === "tracks" && statement.path[1] === "way")
      .map(({ statement }: IAutoMovieStagingReportStatement): string | undefined => statement.path[2]), [missing.includes("north") ? "follows1" : "follows0"]);
    assert.deepEqual(errors.map(({ kind, reason }: typeof errors[number]): string[] => [kind, reason]), missing.map((place: string): string[] => [
      "reference", `The coupling joint "${place}/drive.lift" is missing from members.`,
    ]));
    if (missing.length === 0) assert.deepEqual(errors, []);
    for (const path of missing)
      assert.ok(errors.some((error: typeof errors[number]): boolean => JSON.stringify(error).includes(path)), JSON.stringify(errors));
  });

  test("follow covers finite lasts, rejects omitted members, and reports an impossible follower", (): void => {
    const driver: (joint: string) => IAutoMovieEnvironmentCoupling.IJoint = (joint: string): IAutoMovieEnvironmentCoupling.IJoint => ({ thing: ["driver"], joint });
    const finite: ReturnType<typeof playActs> = playActs({
      seconds: 2,
      bodies: [placeReacher({ id: "driver", length: 0.4, at: ORIGIN }), placeReacher({ id: "arm", length: 0.4, at: { x: 2, y: 0, z: 0 } })],
      statements: [
        AutoMovieMotionPosture.play({ id: "plays", from: STAGE_START, body: "driver", pace: { type: "keyed" }, keys: [{ when: 0.5, values: [{ of: "lift", value: 60 }] }, { when: 0.5, values: [{ of: "lift", value: 60 }] }] }),
        AutoMovieMotionPosture.follow({
          id: "follows", from: STAGE_START, lasts: 1,
          members: [
            { joint: driver("lift"), as: { type: "coordinate", coordinate: { body: "driver", of: "lift" } } },
            { joint: { thing: ["arm"], joint: "lift" }, as: { type: "coordinate", coordinate: { body: "arm", of: "lift" } } },
          ],
          couplings: [{ type: "table", leader: driver("lift"), follower: { thing: ["arm"], joint: "lift" }, rows: [{ leader: 0, follower: 0 }, { leader: 90, follower: 90 }] }],
        }),
      ],
    });
    assertNear(finite.second("follows/end"), 1, "finite lasts end");
    assertNear(finite.value("arm", "lift", 0.5), 60, "follows during finite lasts", 0.51);

    const omitted: ReturnType<typeof drawActs> = drawActs({
      seconds: 2,
      bodies: [placeReacher({ id: "driver", length: 0.4, at: ORIGIN }), placeReacher({ id: "arm", length: 0.4, at: { x: 2, y: 0, z: 0 } })],
      statements: [
        AutoMovieMotionPosture.play({ id: "plays", from: STAGE_START, body: "driver", pace: { type: "keyed" }, keys: [{ when: 0.5, values: [{ of: "lift", value: 60 }] }] }),
        AutoMovieMotionPosture.follow({
          id: "missing", from: STAGE_START, lasts: null,
          members: [{ joint: driver("lift"), as: { type: "coordinate", coordinate: { body: "driver", of: "lift" } } }],
          couplings: [{ type: "table", leader: driver("lift"), follower: { thing: ["arm"], joint: "lift" }, rows: [{ leader: 0, follower: 0 }, { leader: 90, follower: 90 }] }],
        }),
      ],
    });
    assert.deepEqual(omitted.errors.map(({ kind, segments }: typeof omitted.errors[number]): [string, readonly (string | number)[]] => [kind, segments]), [
      ["reference", ["statements", 3, "statements", 1, "bindings", "couplings", 0, "follower"]],
    ]);
    assert.match(omitted.errors[0]!.reason, /arm\.lift" is missing from members/);
    assert.deepEqual(omitted.played.report.statements.filter(({ statement }: IAutoMovieStagingReportStatement): boolean =>
      statement.path[0] === "missing" && statement.path[1] === "way"), []);
    assertNear(omitted.played.value("driver", "lift", 0.5), 60, "an independent key still plays", 0.51);
    assertNear(omitted.played.value("arm", "lift", 0.5), 40, "the matching name supplies no binding", 0.51);

    // Table maps driver lift (60 deg) to arm bend (+30 deg), exceeding arm.bend upper limit (-5 deg).
    const impossible: ReturnType<typeof drawActs> = drawActs({
      seconds: 1.5,
      bodies: [placeReacher({ id: "driver", length: 0.4, at: ORIGIN }), placeReacher({ id: "arm", length: 0.4, at: { x: 2, y: 0, z: 0 } })],
      statements: [
        AutoMovieMotionPosture.play({ id: "plays", from: STAGE_START, body: "driver", pace: { type: "keyed" }, keys: [{ when: 0.5, values: [{ of: "lift", value: 60 }] }] }),
        AutoMovieMotionPosture.follow({
          id: "impossible", from: STAGE_START, lasts: 1,
          members: [
            { joint: driver("lift"), as: { type: "coordinate", coordinate: { body: "driver", of: "lift" } } },
            { joint: { thing: ["arm"], joint: "bend" }, as: { type: "coordinate", coordinate: { body: "arm", of: "bend" } } },
          ],
          couplings: [{ type: "table", leader: driver("lift"), follower: { thing: ["arm"], joint: "bend" }, rows: [{ leader: 40, follower: -80 }, { leader: 60, follower: 30 }] }],
        }),
      ],
    });
    assert.ok(
      impossible.errors.length > 0 || impossible.played.report.statements.some(({ answers }: IAutoMovieStagingReportStatement): boolean => answers.some(({ outcome }: IAutoMovieStagingAnswer): boolean => outcome.type !== "met")),
      "impossible follower must report a finding",
    );
  });
});

import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionEvent,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanGaze,
  IAutoMovieMotionHumanLook,
  IAutoMovieMotionHumanModifier,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanLook } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanLook";
import { AutoMovieMotionHumanPhases } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanVariation } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanVariation";
import { HumanSkill } from "../../../../../packages/motions/src/skill/internal/HumanSkill";
import { resolveHumanTrunk } from "../../../../../packages/motions/src/compose/internal/resolveHumanTrunk";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";

/**
 * A look turns the eyes, the head and the trunk onto a target as its recruit
 * allows, in the gaze split's shares, the head and the trunk on the head-turn
 * time of the gaze's amplitude, and leaves and returns to the posture before it
 * continuously.
 *
 * On a trained m-average performer standing facing +Z, over a reach's phases
 * from `start` to `end`, with targets 2 m from the eyes' midpoint at its
 * height, read at `contact` on the plateau:
 *
 * 1. A target 90 degrees to the left with the trunk recruited gives the trunk the
 *    yaw beyond the eyes' 15 and the head's 60, 15 degrees, as 9 to the chest
 *    and 6 to the lumbar spine.
 * 2. A target 90 degrees to the right mirrors it: -9 and -6.
 * 3. With the head recruited the trunk keeps its angles and the part writes the
 *    head channel only.
 * 4. With the eyes recruited the neck and the head keep their angles too, while
 *    the eyes turn.
 * 5. The shift's measure gives the direction (90 degrees yaw, level) and each
 *    part's turn time: the eyes a saccade of twice their 15-degree share, 2.2 x
 *    30 + 21 = 87 ms; the head a turn of its 60 degrees, 0.15 + 0.004 x 60 =
 *    0.39 s; the trunk a turn of its 15, 0.21 s.
 * 6. The window's opening returns the posture unchanged; at the midpoint of the
 *    trunk's own ramp the trunk holds half its turn.
 * 7. The part's `gazeOn` falls when the eyes arrive and its `settled` when the
 *    slowest part, the head, ends its turn.
 * 8. With `cue: "seen"`, a target the performer could not foresee, the head and
 *    the trunk start 0.0325 s after the eyes (the saccade leads the head by 25
 *    to 40 ms, Zangemeister and Stark 1982): the trunk holds half its turn that
 *    much later, `gazeOn` stays with the eyes and `settled` falls that much
 *    later.
 * 9. Hanging arms join the modifier's channels when the shift turns the trunk, and
 *    not when only the head may join.
 * 10. A look the head may join reports the defaults `gaze.eyeShare`,
 *     `gaze.headShare`, `gaze.headDown` and `gaze.headUp` and the timing
 *     (`gaze.saccadeBase`, `gaze.saccadeRate`, `gaze.turnBase`,
 *     `gaze.turnRate`); the eyes alone report their share and the timing.
 * 11. The part is one `aim`-stage modifier on the head and the trunk, its influence
 *     the window at the asked peak.
 * 12. After a 2 s wait (longer than an elite's 0.972 s quiet eye), an eyes look with a quiet eye serving the approach
 *     has its `gazeOn` at the approach less the performer's quiet-eye
 *     duration (`Variation.anticipation`), an elite's window opening earlier
 *     than a novice's, and reports that one reading.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the split, the mirror, each recruit, the ramps and the part's shape.
 * @evidence contracts/development/testing.md#behavioral-verification Builds look parts through the owner and reads their modifiers' postures.
 * @evidence contracts/development/testing.md#independent-expectations The trunk's share is 90 - 15 - 60 = 15 degrees split 0.6 and 0.4 by hand; the ramp's midpoint is half the head-turn time of a 90-degree amplitude, where the minimum-jerk weight is one half.
 */
export async function test_motions_authoring_look_at(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
  );
  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
  const phases: IAutoMovieMotionHumanPhases = AutoMovieMotionHumanPhases.of(
    context,
    { approach: 0.6, hold: 0.5, release: 0.4 },
  );
  const contact: number = phases.at("contact");
  const before: IAutoMovieMotionHumanPrimitive.Reader = () => entry;

  const bones = resolveHumanTrunk(
    body,
    entry,
    undefined,
    undefined,
    new Set<AutoMovieHumanoidBone>(["leftEye", "rightEye"]),
  );
  const eyes: IAutoMovieVector3 = AutoMovieEngineVector3.lerp(
    bones.get("leftEye")!.worldPosition,
    bones.get("rightEye")!.worldPosition,
    0.5,
  );
  // At yaw 0 the performer's left is +X and its facing +Z.
  const side = (sign: number): IAutoMovieVector3 =>
    AutoMovieEngineVector3.add(eyes, { x: 2 * sign, y: 0, z: 0 });

  function world(point: IAutoMovieVector3): IAutoMovieMotionFrameTarget {
    return {
      type: "world",
      transform: { position: point, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    };
  }
  function look(
    point: IAutoMovieVector3,
    recruit?: IAutoMovieMotionHumanGaze.Recruit,
    peak?: number,
    hanging?: readonly AutoMovieHumanSide[],
    cue?: "seen" | "signal",
  ): {
    part: IAutoMovieMotionHumanAuthoring.IPart;
    at: (seconds: number) => IAutoMovieMotionHumanPosture;
  } {
    const part: IAutoMovieMotionHumanAuthoring.IPart =
      AutoMovieMotionHumanLook.at(context, {
        phases,
        from: "start",
        to: "end",
        target: world(point),
        recruit,
        peak,
        hanging,
        cue,
      });
    const modifier: IAutoMovieMotionHumanModifier = part.modifiers[0]!;
    modifier.prepare?.({ before });
    return {
      part,
      at: (seconds: number): IAutoMovieMotionHumanPosture =>
        modifier.write({ posture: entry, seconds, before }),
    };
  }
  function twist(
    posture: IAutoMovieMotionHumanPosture,
    bone: AutoMovieHumanoidBone,
  ): number {
    return (posture.joints[bone]?.[2] ?? 0) - (entry.joints[bone]?.[2] ?? 0);
  }
  function same(
    posture: IAutoMovieMotionHumanPosture,
    bone: AutoMovieHumanoidBone,
  ): boolean {
    return (
      JSON.stringify(posture.joints[bone] ?? null) ===
      JSON.stringify(entry.joints[bone] ?? null)
    );
  }

  const left: IAutoMovieMotionHumanPosture = look(side(1), "trunk").at(contact);
  TestValidator.predicate(
    "the trunk takes the 15 degrees beyond the eyes and the head, 9 to the chest and 6 to the spine",
    nclose(twist(left, "chest"), 9, 1e-6) &&
      nclose(twist(left, "spine"), 6, 1e-6),
  );

  const right: IAutoMovieMotionHumanPosture = look(side(-1), "trunk").at(
    contact,
  );
  TestValidator.predicate(
    "the other side mirrors the trunk's turn",
    nclose(twist(right, "chest"), -9, 1e-6) &&
      nclose(twist(right, "spine"), -6, 1e-6),
  );

  const headed = look(side(1), "head");
  const headOnly: IAutoMovieMotionHumanPosture = headed.at(contact);
  TestValidator.predicate(
    "with the head recruited the trunk stays and the part writes the head only",
    same(headOnly, "chest") &&
      same(headOnly, "spine") &&
      !same(headOnly, "neck") &&
      JSON.stringify(headed.part.modifiers[0]!.channels) ===
        JSON.stringify(["head"]),
  );

  const eyed: IAutoMovieMotionHumanPosture = look(side(1), "eyes").at(contact);
  TestValidator.predicate(
    "with the eyes recruited the neck and the head stay while the eyes turn",
    same(eyed, "neck") &&
      same(eyed, "head") &&
      same(eyed, "chest") &&
      !same(eyed, "leftEye") &&
      !same(eyed, "rightEye"),
  );

  // The shift's parts at 90 degrees: the eyes a saccade of twice their 15
  // degree share, the head a turn of its 60, the trunk a turn of its 15.
  const eyeTime: number = (2.2 * 30 + 21) / 1000;
  const headTime: number = 0.15 + 0.004 * 60;
  const trunkTime: number = 0.15 + 0.004 * 15;
  const measured: IAutoMovieMotionHumanLook.IMeasured =
    AutoMovieMotionHumanLook.measure(context, {
      target: world(side(1)),
      recruit: "trunk",
      seconds: 0,
    });
  TestValidator.predicate(
    "the measure gives the direction and each part's turn time",
    nclose(measured.yaw, 90, 1e-6) &&
      nclose(measured.pitch, 0, 1e-6) &&
      nclose(measured.eyes, eyeTime, 1e-9) &&
      nclose(measured.head, headTime, 1e-9) &&
      nclose(measured.trunk, trunkTime, 1e-9),
  );

  const timed = look(side(1), "trunk");
  TestValidator.predicate(
    "the look starts from the posture and holds half the trunk's turn at its own ramp's midpoint",
    JSON.stringify(timed.at(0)) === JSON.stringify(entry) &&
      nclose(twist(timed.at(trunkTime / 2), "chest"), 4.5, 1e-6),
  );
  const event = (name: string): number =>
    timed.part.events.find(
      (e: IAutoMovieMotionEvent): boolean => e.name === name,
    )!.share * phases.duration;
  TestValidator.predicate(
    "the eyes arrive at gazeOn and the slowest part ends at settled",
    nclose(event("gazeOn"), eyeTime, 1e-9) &&
      nclose(event("settled"), headTime, 1e-9),
  );

  // A target the performer could not foresee: the head and the trunk start
  // 0.0325 s after the eyes.
  const lag: number = 0.0325;
  const cued = look(side(1), "trunk", undefined, undefined, "seen");
  const cuedEvent = (name: string): number =>
    cued.part.events.find(
      (e: IAutoMovieMotionEvent): boolean => e.name === name,
    )!.share * phases.duration;
  TestValidator.predicate(
    "a cued look starts the head and the trunk after the eyes",
    nclose(twist(cued.at(lag + trunkTime / 2), "chest"), 4.5, 1e-6) &&
      twist(cued.at(trunkTime / 2), "chest") < 4.5 - 0.5 &&
      nclose(cuedEvent("gazeOn"), eyeTime, 1e-9) &&
      nclose(cuedEvent("settled"), lag + headTime, 1e-9),
  );

  const hung = look(side(1), "trunk", undefined, ["left", "right"]);
  const unhung = look(side(1), "head", undefined, ["left", "right"]);
  TestValidator.predicate(
    "hanging arms join the channels only when the shift turns the trunk",
    JSON.stringify(hung.part.modifiers[0]!.channels) ===
      JSON.stringify(["head", "trunk", "leftArm", "rightArm"]) &&
      JSON.stringify(unhung.part.modifiers[0]!.channels) ===
        JSON.stringify(["head"]),
  );

  const reported = (part: IAutoMovieMotionHumanAuthoring.IPart): string[] =>
    part.defaults.map(
      (use: IAutoMovieMotionHumanDefault.IUse): string => use.key,
    );
  const timing: readonly string[] = [
    "gaze.saccadeBase",
    "gaze.saccadeRate",
    "gaze.turnBase",
    "gaze.turnRate",
  ];
  TestValidator.equals(
    "a look the head may join reports the eyes', the head's shares and the timing",
    reported(headed.part),
    [
      "gaze.eyeShare",
      "gaze.headShare",
      "gaze.headDown",
      "gaze.headUp",
      ...timing,
    ],
  );
  TestValidator.equals(
    "the eyes alone report their share and the timing only",
    reported(look(side(1), "eyes").part),
    ["gaze.eyeShare", ...timing],
  );

  const halved = look(side(1), undefined, 0.5);
  const modifier: IAutoMovieMotionHumanModifier = halved.part.modifiers[0]!;
  TestValidator.predicate(
    "the part is one aim-stage head-and-trunk modifier at the asked peak",
    halved.part.primitives.length === 0 &&
      halved.part.modifiers.length === 1 &&
      modifier.stage === "aim" &&
      JSON.stringify(modifier.channels) === JSON.stringify(["head", "trunk"]) &&
      modifier.influence.peak === 0.5 &&
      modifier.influence.from === 0 &&
      nclose(modifier.influence.to, phases.duration),
  );

  // A quiet eye rests the gaze on the target its duration before the aimed
  // movement opens, an elite's longer, and reports that one reading.
  const aimed: IAutoMovieMotionHumanPhases = AutoMovieMotionHumanPhases.of(
    context,
    { wait: 2, approach: 0.6, hold: 0.5, release: 0.4 },
  );
  const quiet = (level: "novice" | "elite") => {
    const skilled: IAutoMovieMotionHumanActionContext = {
      ...context,
      skill: HumanSkill.resolve({ type: "level", level }, "unit"),
    };
    const part: IAutoMovieMotionHumanAuthoring.IPart =
      AutoMovieMotionHumanLook.at(skilled, {
        phases: aimed,
        from: "approach",
        to: "end",
        target: world(side(1)),
        recruit: "eyes",
        quiet: { opens: "approach", decisive: "contact" },
      });
    return {
      gaze: AutoMovieMotionHumanVariation.anticipation(skilled, {}).gaze,
      from: part.modifiers[0]!.influence.from,
      on:
        part.events.find((event: IAutoMovieMotionEvent) => event.name === "gazeOn")!
          .share * aimed.duration,
      variations: part.variations ?? [],
    };
  };
  const novice = quiet("novice");
  const elite = quiet("elite");
  const opens: number = aimed.at("approach");
  TestValidator.predicate(
    "a quiet eye is on the target its duration before the movement opens, an elite's longer",
    nclose(novice.on, opens - novice.gaze, 1e-9) &&
      nclose(elite.on, opens - elite.gaze, 1e-9) &&
      elite.from < novice.from &&
      novice.from < opens &&
      novice.variations.length === 1 &&
      novice.variations[0]!.value === novice.gaze,
  );
}

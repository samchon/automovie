import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionClock,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanBowViolinParams,
  IAutoMovieProficiency,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { motionClock } from "../../../../../packages/motions/src/compose/internal/motionClock";
import { bowViolin } from "../../../../../packages/motions/src/music/internal/bowViolin";
import { bowViolinGrip } from "../../../../../packages/motions/src/music/internal/bowViolinGrip";
import { bowViolinHairAxis } from "../../../../../packages/motions/src/music/internal/bowViolinHairAxis";
import { bowViolinStroke } from "../../../../../packages/motions/src/music/internal/bowViolinStroke";
import { HumanHand } from "../../../../../packages/motions/src/posture/internal/HumanHand";
import { poseBones } from "../../../../../packages/motions/src/posture/internal/poseBones";
import { resolveHumanPosture } from "../../../../../packages/motions/src/posture/internal/resolveHumanPosture";
import { HumanSkill } from "../../../../../packages/motions/src/skill/internal/HumanSkill";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";
import { vclose } from "../../internal/vclose";

/** The clearance off the string before and after the stroke, metres. */
const CLEARANCE: number = 0.035;

/** A half turn about +Z: (x, y, z) goes to (-x, -y, z). */
const HALF: IAutoMovieQuaternion = { x: 0, y: 0, z: 1, w: 0 };

/**
 * Check bow timing, hair orientation and displayed grip position.
 *
 * Scenarios:
 *
 * 1. Read down-bow and up-bow shares through approach, contact and lift in the
 *    specified 2.4 s phrase.
 * 2. Compare opposite hair tilts for strings one and four. Given the stated frog
 *    offset and half a revolution, place the grip for the centre of the hair.
 * 3. Fit the hand on a reachable fixed string. Read contact endpoints and an
 *    interior sample in shuffled order.
 * 4. At the same fixed stroke a novice's bowing elbow wanders by more than 5 mm
 *    from an elite's while both hands keep the same grip within 2 mm.
 * 5. Both performers arrive and leave at the same scored instants. The
 *    lower-skilled performer takes longer to lift the bow after the stroke.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The cases specify phases, string axes, held bow geometry and actual playback samples.
 * @evidence contracts/development/testing.md#behavioral-verification The schedule, string-side projection and grip solving are tested directly, including a fitted arm with a fixed instrument.
 * @evidence contracts/development/testing.md#independent-expectations The phase shares are given by the authored progression. The cross product, specified tilt and turned frog offset give the orientation and grip expectations.
 */
export async function test_motions_music_bow_violin(): Promise<void> {
  // 1. The stroke.
  const clock: IAutoMovieMotionClock = motionClock.sequence([
    { name: "approach", seconds: 1 },
    { name: "ready", seconds: 0.2 },
    { name: "contact", seconds: 1 },
    { name: "lift", seconds: 0.2 },
  ]);
  const down: (seconds: number) => bowViolinStroke.IStroke = bowViolinStroke(
    clock,
    undefined,
    CLEARANCE,
  );
  const up: (seconds: number) => bowViolinStroke.IStroke = bowViolinStroke(
    clock,
    "up",
    CLEARANCE,
  );
  function at(
    stroke: bowViolinStroke.IStroke,
    share: number,
    lift: number,
  ): boolean {
    return (
      nclose(stroke.share, share, 1e-12) && nclose(stroke.lift, lift, 1e-12)
    );
  }
  TestValidator.predicate(
    "the down- and up-bow",
    at(down(0.5), 0.18, CLEARANCE) &&
      at(down(1.7), 0.3, 0) &&
      at(down(2.4), 0.42, CLEARANCE) &&
      at(up(0.5), 0.42, CLEARANCE) &&
      at(up(2.4), 0.18, CLEARANCE),
  );

  // 2. The hair's axis.
  const tilt: number = Math.PI / 15;
  const along: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
  const outward: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  TestValidator.predicate(
    "tilted toward each string's outside",
    vclose(
      bowViolinHairAxis(along, outward, "string1"),
      { x: 0, y: Math.sin(tilt), z: Math.cos(tilt) },
      1e-12,
    ) &&
      vclose(
        bowViolinHairAxis(along, outward, "string4"),
        { x: 0, y: -Math.sin(tilt), z: Math.cos(tilt) },
        1e-12,
      ),
  );

  // 3. The grip.
  const grip: (share: number, lift: number) => IAutoMovieVector3 =
    bowViolinGrip(
      { x: 1, y: 1, z: 0 },
      outward,
      HALF,
      { x: 0, y: -0.1, z: 0 },
      { x: -0.6, y: 0, z: 0 },
    );
  TestValidator.predicate(
    "the grip that lays the hair on the string",
    vclose(grip(0.5, 0), { x: 0.7, y: 0.9, z: 0 }, 1e-12),
  );
  await activeHair();
}

/** Place a small playable hair line on a staged string using a real arm. */
async function activeHair(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const params: IAutoMovieMotionHumanBowViolinParams = {
    violin: "violin",
    bow: "bow",
    string: "string1",
    duration: 1.3,
  };
  const entry: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanBowViolinParams> =
    motionActionContext(body, params);
  const before: ReturnType<typeof poseBones> = poseBones(
    body,
    entry.entry.pose,
  );
  const initial: IAutoMovieResolvedBone = before.get("rightHand")!;
  const grip: IAutoMovieVector3 = HumanHand.frame(
    body,
    before,
    "right",
    "grip",
  ).point;
  // Stage the whole stroke within reach and clear of the right thigh.
  const outwardX: number = Math.sign(
    before.get("rightUpperArm")!.worldPosition.x -
      before.get("hips")!.worldPosition.x,
  );
  const sounding: IAutoMovieVector3 = {
    x: grip.x + 0.12 * outwardX,
    y: grip.y + 0.16,
    z: grip.z + 0.06,
  };
  const along: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
  const outward: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  const hair: IAutoMovieVector3 = bowViolinHairAxis(along, outward, "string1");
  const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    initial.worldRotation,
  );
  const localHair: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    inverse,
    AutoMovieEngineVector3.scale(hair, 0.16),
  );
  const transverse: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.subtract(
      AutoMovieEngineVector3.scale(outward, -1),
      AutoMovieEngineVector3.scale(
        hair,
        -AutoMovieEngineVector3.dot(outward, hair),
      ),
    ),
  );
  const hairRotation: IAutoMovieQuaternion = HumanHand.align(
    { normal: outward, forward: along },
    {
      normal: AutoMovieEngineQuaternion.rotateVector(inverse, transverse),
      forward: AutoMovieEngineQuaternion.rotateVector(inverse, hair),
    },
  );
  const frog: IAutoMovieVector3 = AutoMovieEngineVector3.scale(localHair, -0.3);
  const tip: IAutoMovieVector3 = AutoMovieEngineVector3.add(frog, localHair);
  function frame(
    translation: IAutoMovieVector3,
    rotation: IAutoMovieQuaternion,
  ): IAutoMovieAffordance["frame"] {
    return {
      translation,
      rotation,
      scale: { x: 1, y: 1, z: 1 },
    };
  }
  const string: IAutoMovieAffordance = {
    id: "string1",
    kind: "bar",
    length: 0.25,
    extent: null,
    frame: frame({ x: 0.1, y: 0, z: 0 }, AutoMovieEngineQuaternion.identity()),
  };
  const staged: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanBowViolinParams> =
    motionActionContext(body, params, {
      holds: { right: "bow" },
      carried: {
        right: {
          position: HumanHand.offset(body, "right", "grip").point,
          rotation: AutoMovieEngineQuaternion.identity(),
        },
      },
      props: [
        {
          subject: "violin",
          fixed: true,
          frame: {
            position: sounding,
            rotation: AutoMovieEngineQuaternion.identity(),
          },
          points: {},
          affordances: [string],
        },
        {
          subject: "bow",
          frame: { position: grip, rotation: initial.worldRotation },
          points: {},
          affordances: [
            {
              id: "hairFrog",
              kind: "socket",
              extent: null,
              frame: frame(frog, hairRotation),
            },
            {
              id: "hairTip",
              kind: "socket",
              extent: null,
              frame: frame(tip, hairRotation),
            },
          ],
        },
      ],
    });
  const plan: IAutoMovieMotionHumanActionPlan = bowViolin.plan(staged);
  function instant(
    read: IAutoMovieMotionHumanActionPlan,
    name: string,
  ): number {
    return (
      read.events.find(
        (event: IAutoMovieMotionEvent): boolean => event.name === name,
      )!.share * read.duration
    );
  }
  const touch: number = instant(plan, "contact");
  const release: number = instant(plan, "lift");
  const ending = JSON.stringify(plan.posture(release));
  for (const u of [1, 0.37, 0, 1]) {
    const seconds: number = touch + u * (release - touch);
    const bones: ReturnType<typeof poseBones> = poseBones(
      body,
      resolveHumanPosture(body, plan.posture(seconds)),
    );
    const hand: IAutoMovieResolvedBone = bones.get("rightHand")!;
    const handGrip: IAutoMovieVector3 = HumanHand.frame(
      body,
      bones,
      "right",
      "grip",
    ).point;
    const share: number = 0.18 + 0.24 * u ** 3 * (10 + u * (-15 + 6 * u));
    const placed: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      handGrip,
      AutoMovieEngineQuaternion.rotateVector(
        hand.worldRotation,
        AutoMovieEngineVector3.add(
          frog,
          AutoMovieEngineVector3.scale(localHair, share),
        ),
      ),
    );
    TestValidator.predicate(
      `displayed hair on the string at ${u}`,
      vclose(placed, sounding, 0.002),
    );
  }
  TestValidator.predicate(
    "the release pose repeats exactly after shuffled reads",
    JSON.stringify(plan.posture(release)) === ending,
  );

  // 4. Skill steadies the bowing elbow while the hand keeps its contact.
  function played(
    level: IAutoMovieProficiency.Level,
  ): IAutoMovieMotionHumanActionPlan {
    return bowViolin.plan({
      ...staged,
      skill: HumanSkill.resolve({ level }, "unit"),
    });
  }
  const novice: IAutoMovieMotionHumanActionPlan = played("novice");
  const elite: IAutoMovieMotionHumanActionPlan = played("elite");
  let apart: number = 0;
  let slip: number = 0;
  for (let k: number = 0; k <= 8; ++k) {
    const seconds: number = touch + ((release - touch) * k) / 8;
    const a: ReturnType<typeof poseBones> = poseBones(
      body,
      resolveHumanPosture(body, novice.posture(seconds)),
    );
    const b: ReturnType<typeof poseBones> = poseBones(
      body,
      resolveHumanPosture(body, elite.posture(seconds)),
    );
    apart = Math.max(
      apart,
      AutoMovieEngineVector3.distance(
        a.get("rightLowerArm")!.worldPosition,
        b.get("rightLowerArm")!.worldPosition,
      ),
    );
    slip = Math.max(
      slip,
      AutoMovieEngineVector3.distance(
        HumanHand.frame(body, a, "right", "grip").point,
        HumanHand.frame(body, b, "right", "grip").point,
      ),
    );
  }
  TestValidator.predicate(
    "the novice's elbow wanders where the elite's holds, on the same contact",
    apart > 0.005 && slip < 0.002,
  );
  TestValidator.predicate(
    "proficiency times the lift after an unchanged 1.3 s scored stroke",
    nclose(release - touch, 1.3, 1e-12) &&
      [novice, elite].every(
        (read: IAutoMovieMotionHumanActionPlan): boolean =>
          nclose(instant(read, "contact"), touch, 1e-12) &&
          nclose(instant(read, "lift"), release, 1e-12),
      ) &&
      novice.duration > elite.duration &&
      elite.duration > release,
  );
}

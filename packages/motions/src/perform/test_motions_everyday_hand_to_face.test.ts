import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanInterruptRow,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanProp,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanFace,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { assertTakeClean } from "../../../../tooling/test-runner/src/support/motions/assertTakeClean";
import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { testAffordance } from "../../../../tooling/test-runner/src/support/motions/testAffordance";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { qclose } from "../../../../tooling/test-runner/src/support/numeric/qclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * Check self-contact, held props and mimed acts in hand-to-face plans.
 *
 * Scenarios:
 *
 * 1. Hand-to-face rows preserve their cues, dwell and displayed contact.
 * 2. Drinking and phone acts keep prop custody and their authored clocks.
 * 3. Unusable hands and contact intervals are refused.
 * 4. A standing performer approaches, touches their nose and returns in a complete take.
 * 5. Mimed cup and phone acts preserve the cues without creating prop custody.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The cases distinguish self-contact, held and mimed acts, refusals and complete playback.
 * @evidence contracts/development/testing.md#behavioral-verification The cases use the public hand-to-face template and audit the fingertip touch through the motions SDK.
 * @evidence contracts/development/testing.md#independent-expectations The specified dwell, contact sites and custody boundaries constrain the cues and displayed poses.
 */
export async function test_motions_everyday_hand_to_face(): Promise<void> {
  await checkSelfContact();
  await checkHeldActs();
  await checkRefusals();
  await checkTake();
  await checkMimedActs();
}

/** One bare-hand row and its expected contact and action times in seconds. */
interface IHandCase {
  contact: AutoMovieMotionHumanFace.IHandContact;
  hand?: AutoMovieHumanSide;
  hold?: number;
  release: number;
  end: number;
}

/**
 * Check the hand-to-face rows' cues, self-contact and outgoing cuts.
 *
 * Scenarios:
 * 1. The default right index finger touches the nose for one second.
 * 2. A left palm covers its cheek for the staging dwell.
 * 3. A wipe uses its staging dwell or the caller's dwell without moving
 *    its arrival cue.
 * 4. The default touch cue survives a seed change and its pose replays after
 *    the evaluator reads forward to release and then backward to entry.
 */
async function checkSelfContact(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const cases: readonly IHandCase[] = [
    { contact: { type: "touch", region: "nose" }, release: 1.625, end: 2.125 },
    {
      contact: { type: "cover", region: "cheekLeft" },
      hand: "left",
      release: 1.825,
      end: 2.325,
    },
    {
      contact: { type: "wipe", region: "mouth" },
      release: 1.225,
      end: 1.725,
    },
    {
      contact: { type: "wipe", region: "mouth" },
      hold: 0.8,
      release: 1.425,
      end: 1.925,
    },
  ];
  for (const { contact, hand, hold, release, end } of cases) {
    const context: IAutoMovieMotionHumanActionContext<
      AutoMovieMotionHumanFace.IHandToFace
    > = motionActionContext(body, {
      contact,
      ...(hand === undefined ? {} : { hand }),
      ...(hold === undefined ? {} : { hold }),
    });
    const plan: IAutoMovieMotionHumanPrepared =
      AutoMovieMotionHumanFace.handToFace(context);
    checkClock(contact.type, plan, 0.625, release, end);
    const windows: readonly IAutoMovieMotionHumanPreparedContact[] =
      plan.contacts.filter(
        (window: IAutoMovieMotionHumanPreparedContact): boolean =>
          window.part === "leftHand" || window.part === "rightHand",
      );
    TestValidator.equals(`${contact.type} uses one hand`, windows.length, 1);
    const window: IAutoMovieMotionHumanPreparedContact = windows[0]!;
    TestValidator.equals(
      `${contact.type} at its anatomical site`,
      [window.part, window.support],
      [
        `${hand ?? "right"}Hand`,
        { kind: "person", subject: context.subject, region: contact.region },
      ],
    );
    TestValidator.predicate(
      `${contact.type} advertises its whole contact window`,
      nclose(window.start * plan.end, 0.625) &&
        nclose(window.end * plan.end, release),
    );
    TestValidator.equals(
      `${contact.type} leaves its hands free`,
      plan.holds.length,
      0,
    );
  }

  const touch: AutoMovieMotionHumanFace.IHandToFace = {
    contact: { type: "touch", region: "nose" },
  };
  const context: IAutoMovieMotionHumanActionContext<
    AutoMovieMotionHumanFace.IHandToFace
  > = motionActionContext(body, touch, { seed: "touch-replay" });
  const plan: IAutoMovieMotionHumanPrepared =
    AutoMovieMotionHumanFace.handToFace(context);
  checkClock(
    "alternate seed",
    AutoMovieMotionHumanFace.handToFace(
      motionActionContext(body, touch, { seed: "touch-other" }),
    ),
    0.625,
    1.625,
    2.125,
  );
  const read: ReturnType<typeof AutoMovieMotionHumanEvaluator.prepareRead> =
    AutoMovieMotionHumanEvaluator.prepareRead(body, plan);
  const display: ReturnType<typeof motionActionContext.prepareDisplay> =
    motionActionContext.prepareDisplay(body);
  function handAt(time: number): IAutoMovieResolvedBone {
    return display(read(time, [], undefined, context.entry.posture)).bones[
      AutoMovieEngineBoneIndex.rightHand
    ]!;
  }
  const arrived: IAutoMovieResolvedBone = handAt(0.625);
  handAt(1.625);
  handAt(0);
  const replayed: IAutoMovieResolvedBone = handAt(0.625);
  TestValidator.predicate(
    "the same contact pose replays after a reverse-order sample",
    vclose(replayed.worldPosition, arrived.worldPosition) &&
      qclose(replayed.worldRotation, arrived.worldRotation),
  );
}

/**
 * Check the clocks and unbroken custody of a cup and a phone.
 *
 * Scenarios:
 * 1. A vessel held for drinking uses the measured transport and drink times.
 * 2. A phone with a screen site uses the hand holding it and a three-second dwell.
 */
async function checkHeldActs(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const palm: IAutoMovieVector3 = body.surfaces.sockets.palmRight.point;
  const grip: IAutoMovieVector3 = body.surfaces.sockets.gripRight.point;
  const rimHeight: number = 0.055;
  const radius: number = 0.035;
  const yaw: number = 20;
  const radians: number = (yaw * Math.PI) / 180;
  const cupGrip: IAutoMovieRigidTransform = {
    position: {
      x: grip.x + Math.sin(radians) * rimHeight,
      y: grip.y - 0.2 * body.measure.hand + radius,
      z: grip.z + 0.4 * body.measure.hand - Math.cos(radians) * rimHeight,
    },
    rotation: AutoMovieEngineQuaternion.multiply(
      AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(-yaw),
      AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(90),
    ),
  };
  const cup: IAutoMovieMotionHumanPrepared =
    AutoMovieMotionHumanFace.handToFace(
      motionActionContext<AutoMovieMotionHumanFace.IHandToFace>(
        body,
        { contact: { type: "drink", prop: "cup" } },
        {
          props: [
            heldProp(
              "cup",
              "lip",
              { x: 0, y: rimHeight, z: radius },
              IDENTITY.rotation,
            ),
          ],
          holds: { right: "cup" },
          carried: { right: cupGrip },
          uses: { right: { tip: "lip", at: "mouth", line: "square" } },
        },
      ),
    );
  // Alt Murphy et al. (2006), Table 2: https://doi.org/10.1186/1743-0003-3-18.
  checkClock("drink", cup, 1.15, 2.86, 4.63);
  checkCustody(cup, "cup");
  const phone: IAutoMovieMotionHumanPrepared =
    AutoMovieMotionHumanFace.handToFace(
      motionActionContext<AutoMovieMotionHumanFace.IHandToFace>(
        body,
        { contact: { type: "phone", prop: "phone" } },
        {
          props: [
            heldProp(
              "phone",
              "screen",
              { x: palm.x, y: palm.y - 0.025, z: palm.z + 0.006 },
              AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(
                180,
              ),
            ),
          ],
          holds: { right: "phone" },
          carried: { right: IDENTITY },
        },
      ),
    );
  checkClock("phone", phone, 1, 4, 5);
  checkCustody(phone, "phone");
}

/**
 * Refuse unusable hands and contact intervals at the template's public entry.
 *
 * Scenarios:
 * 1. A hand holding a bag cannot cover the face.
 * 2. A phone must already be in the chosen hand.
 * 3. A wipe cannot collapse to an instantaneous touch.
 */
async function checkRefusals(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  function refuse(
    params: AutoMovieMotionHumanFace.IHandToFace,
    options?: motionActionContext.IOptions,
  ): AutoMovieMotionHumanRefusal | null {
    return captureRefusal(AutoMovieMotionHumanRefusal, () =>
      AutoMovieMotionHumanFace.handToFace(
        motionActionContext(body, params, options),
      ),
    );
  }
  const busy: AutoMovieMotionHumanRefusal | null = refuse(
    { contact: { type: "cover", region: "cheekRight" } },
    { holds: { right: "bag" } },
  );
  TestValidator.equals(
    "the occupied bare hand refuses",
    [busy?.kind, busy?.axis, busy?.value],
    ["affordance", "hand", "bag"],
  );
  const wrongHand: AutoMovieMotionHumanRefusal | null = refuse(
    { contact: { type: "phone", prop: "phone" }, hand: "left" },
    { holds: { right: "phone" } },
  );
  TestValidator.equals(
    "the phone must be in the selected hand",
    [wrongHand?.kind, wrongHand?.axis],
    ["affordance", "prop"],
  );
  const zero: AutoMovieMotionHumanRefusal | null = refuse({
    contact: { type: "wipe", region: "mouth" },
    hold: 0,
  });
  TestValidator.equals(
    "a wipe needs a positive window",
    [zero?.kind, zero?.axis],
    ["parameter", "end"],
  );
}

/**
 * Audit the fingertip face touch as a complete take through the motions SDK.
 *
 * Scenarios:
 * 1. A standing performer approaches, touches their nose and returns.
 */
async function checkTake(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const take: AutoMovieMotionHumanPerformance =
    new AutoMovieMotionHumanPerformance({
      seed: "hand-to-face",
      performers: [
        {
          subject: "actor",
          body,
          at: { x: 0, y: 0, z: 0 },
          yaw: 0,
          proficiency: { type: "level", level: "trained" },
        },
      ],
      props: [],
      composition: AutoMovieMotionHumanChain.subject("actor").play({
        name: "handToFace",
        template: AutoMovieMotionHumanFace.handToFace,
        params: { contact: { type: "touch", region: "nose" } },
      }).node,
    });
  assertTakeClean("fingertip face touch", take);
}

const IDENTITY: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

/** Declare the one material site the acquired prop presents. */
function heldProp(
  subject: string,
  site: string,
  translation: IAutoMovieVector3,
  rotation: IAutoMovieQuaternion,
): IAutoMovieMotionHumanProp {
  return {
    subject,
    frame: IDENTITY,
    points: {},
    affordances: [testAffordance(site, "surface", translation, rotation)],
  };
}

/** Read the template's cues, duration and declared release cuts. */
function checkClock(
  name: string,
  plan: IAutoMovieMotionHumanPrepared,
  contact: number,
  release: number,
  end: number,
): void {
  TestValidator.equals(`${name} decisive cue`, plan.decisive, "contact");
  for (const [cue, time] of [
    ["contact", contact],
    ["release", release],
  ] as const) {
    const events: readonly IAutoMovieMotionEvent[] = plan.events.filter(
      (event: IAutoMovieMotionEvent): boolean => event.name === cue,
    );
    TestValidator.predicate(
      `${name} emits ${cue} once at ${time} s`,
      events.length === 1 && nclose(events[0]!.time, time),
    );
  }
  TestValidator.predicate(`${name} returns by ${end} s`, nclose(plan.end, end));
  for (const target of ["stand", "walk", "gesture", "putDown"] as const) {
    const cut: IAutoMovieMotionHumanInterruptRow | undefined =
      plan.interrupts[target]?.[0];
    TestValidator.equals(
      `${name} cuts to ${target} from release`,
      cut?.window,
      {
        start: "release",
        end: 1,
      },
    );
  }
}

/** Read the grip window and the plan's continuing prop hold. */
function checkCustody(plan: IAutoMovieMotionHumanPrepared, prop: string): void {
  TestValidator.predicate(
    `${prop} stays gripped by the right hand throughout the act`,
    plan.contacts.some(
      (window: IAutoMovieMotionHumanPreparedContact): boolean =>
        window.part === "rightHand" &&
        window.kind === "grip" &&
        window.support.kind === "prop" &&
        window.support.subject === prop &&
        nclose(window.start, 0) &&
        nclose(window.end, 1),
    ),
  );
  TestValidator.predicate(
    `${prop} continues the right hand's entry hold`,
    plan.holds.length === 1 &&
      plan.holds[0]!.side === "right" &&
      plan.holds[0]!.prop === prop &&
      nclose(plan.holds[0]!.start, 0),
  );
}

/**
 * Keep the face-act timing when the acting hand mimes a cup or phone.
 *
 * Scenarios:
 * 1. Both mimed acts use the same arrival and release cues as the held act.
 * 2. The mime creates no prop custody and refuses when its hand is occupied.
 */
async function checkMimedActs(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  for (const [type, contact, release, end] of [
    ["drink", 1.15, 2.86, 4.63],
    ["phone", 1, 4, 5],
  ] as const) {
    const params: AutoMovieMotionHumanFace.IHandToFace = { contact: { type } };
    const plan: IAutoMovieMotionHumanPrepared = AutoMovieMotionHumanFace.handToFace(
      motionActionContext(body, params),
    );
    checkClock(type, plan, contact, release, end);
    TestValidator.equals(`${type} transfers no prop`, plan.holds, []);
    const busy: AutoMovieMotionHumanRefusal | null = captureRefusal(
      AutoMovieMotionHumanRefusal,
      () =>
        AutoMovieMotionHumanFace.handToFace(
          motionActionContext(body, params, { holds: { right: "bag" } }),
        ),
    );
    TestValidator.equals(
      `${type} needs a free hand`,
      [busy?.kind, busy?.axis],
      ["affordance", "hand"],
    );
  }
}

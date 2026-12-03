import { AutoMovieArchetypeBook } from "@automovie/archetypes";
import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineMath,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionEvent,
  IAutoMovieMotionFrameTargetWorld,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanPropReader,
  IAutoMoviePose,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanFingerActs,
  AutoMovieMotionHumanHandFrame,
  AutoMovieMotionHumanObject,
  AutoMovieMotionHumanPosture,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { captureRefusal } from "../../internal/captureRefusal";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { testAffordance } from "../../internal/fixtures/testAffordance";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";
import { vclose } from "../../internal/vclose";

/**
 * Plan keyed thumb taps and a page swing through the handling entry.
 *
 * The text alternates thumbs and repeats the first, with exact independent
 * tap and release times. The pad is on its named prop site during each dwell,
 * reads in reverse order, and cannot hold a screen that moves. The page claims
 * only the leaf edge and drives only the page hinge, with release at the
 * declared cut. The book hinge admits 180 degrees and rejects a greater angle.
 */
export async function test_motions_handling_finger_acts_plan(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  verifyText(body);
  verifyPageTurn(body);
}

/** Check alternating contacts, recovery, fixed cues and refusal. */
function verifyText(body: IAutoMovieMotionHumanBody): void {
  const display: ReturnType<typeof AutoMovieMotionHumanPosture.prepareDisplay> =
    AutoMovieMotionHumanPosture.prepareDisplay(body);
  const left: ReturnType<typeof AutoMovieMotionHumanHandFrame.prepareOfPose> =
    AutoMovieMotionHumanHandFrame.prepareOfPose(body, "left", "thumbPad");
  const right: ReturnType<typeof AutoMovieMotionHumanHandFrame.prepareOfPose> =
    AutoMovieMotionHumanHandFrame.prepareOfPose(body, "right", "thumbPad");
  const rest: IAutoMoviePose = display(REST);
  const leftKey: IAutoMovieMotionHumanHand.IFrame = left(display({
    ...REST,
    joints: { leftThumbDistal: [8, 0, 0] },
  }));
  const rightKey: IAutoMovieMotionHumanHand.IFrame = right(display({
    ...REST,
    joints: { rightThumbDistal: [8, 0, 0] },
  }));
  const screen: IAutoMovieMotionHumanProp = {
    subject: "screen",
    frame: {
      position: { x: 0, y: 0, z: 0 },
      rotation: AutoMovieEngineQuaternion.identity(),
    },
    points: {},
    affordances: [
      testAffordance("left", "surface", leftKey.point, hover(leftKey).transform.rotation),
      testAffordance("right", "surface", rightKey.point, hover(rightKey).transform.rotation),
    ],
  };
  const tap = (
    side: AutoMovieHumanSide,
    pad: IAutoMovieMotionHumanHand.IFrame,
  ): AutoMovieMotionHumanFingerActs.IThumbTap => ({
    side,
    key: { type: "site", entity: screen.subject, site: side },
    hover: hover(pad),
    approach: 0.125,
    dwell: 0.0625,
    lift: 0.0625,
  });
  const leftTap: AutoMovieMotionHumanFingerActs.IThumbTap = tap("left", left(rest));
  const rightTap: AutoMovieMotionHumanFingerActs.IThumbTap = tap("right", right(rest));
  const text: AutoMovieMotionHumanFingerActs.IText = {
    taps: [leftTap, rightTap, leftTap],
    settle: 0.25,
  };
  const context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanFingerActs.IText> =
    motionActionContext(body, text, { posture: REST, props: [screen] });
  function stationary(subject: string): IAutoMovieMotionHumanPropReader {
    return { ...context.prop(subject), restsThrough: (): boolean => true };
  }
  const motion: IAutoMovieMotionHumanPrepared = AutoMovieMotionHumanFingerActs.text({
    ...context,
    prop: stationary,
  });

  TestValidator.equals("three serialized taps, their releases, and their lifts",
    namedEvents(motion), [
      ["tap1", 0.125], ["tap1Released", 0.1875], ["tap1Lifted", 0.25],
      ["tap2", 0.375], ["tap2Released", 0.4375], ["tap2Lifted", 0.5],
      ["tap3", 0.625], ["tap3Released", 0.6875], ["tap3Lifted", 0.75],
    ],
  );
  TestValidator.equals("last key is decisive", motion.decisive, "tap3");
  TestValidator.equals("the last lift opens both cuts", cutStarts(motion), ["tap3Lifted", "tap3Lifted"]);
  const holds = motion.contacts.filter((contact) => contact.support.kind === "prop");
  TestValidator.equals("each thumb holds only its own screen keys",
    holds.map((contact) => [
      contact.region,
      contact.support.kind === "prop" ? contact.support.subject : undefined,
      contact.start * motion.end,
      contact.end * motion.end,
    ]), [
      ["thumbPadLeft", "screen", 0.125, 0.1875],
      ["thumbPadLeft", "screen", 0.625, 0.6875],
      ["thumbPadRight", "screen", 0.375, 0.4375],
    ],
  );
  const read: ReturnType<typeof AutoMovieMotionHumanEvaluator.prepareRead> =
    AutoMovieMotionHumanEvaluator.prepareRead(body, motion);
  for (const [time, frame, target] of [
    [0.65625, left, leftKey], [0.40625, right, rightKey],
    [0.15625, left, leftKey], [0.65625, left, leftKey],
  ] as const)
    TestValidator.predicate(`the thumb lies on its own authored screen key at ${time} s`,
      vclose(frame(display(read(time, [], undefined, REST))).point, target.point, AutoMovieEngineFilmTolerance.SITE),
    );
  const returned: IAutoMoviePose = display(read(1, [], undefined, REST));
  TestValidator.predicate("both thumbs return to their entry pose",
    vclose(left(returned).point, left(rest).point, 1e-9) &&
    vclose(right(returned).point, right(rest).point, 1e-9),
  );
  const other: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanFingerActs.IText> =
    motionActionContext(body, text, { posture: REST, props: [screen], seed: "another" });
  TestValidator.equals("a different seed keeps both exact finger plans",
    AutoMovieMotionHumanFingerActs.text({ ...other, prop: stationary }), motion,
  );
  TestValidator.equals("a screen without a stationary material window refuses",
    captureRefusal(AutoMovieMotionHumanRefusal, () => AutoMovieMotionHumanFingerActs.text(context))?.kind,
    "reach",
  );
}

/** Check the hinge and edge named by the book template. */
function verifyPageTurn(body: IAutoMovieMotionHumanBody): void {
  const book: IAutoMovieMotionHumanProp = AutoMovieMotionHumanObject.prop(
    "book", AutoMovieArchetypeBook.create(),
    { at: { x: -0.28, y: 1.02, z: 0.30 }, yaw: 0 },
  );
  const params: AutoMovieMotionHumanFingerActs.ITurnPage = {
    book: "book", side: "right", angle: 180, approach: 0.5, turn: 0.625, recover: 0.375,
  };
  const context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanFingerActs.ITurnPage> =
    motionActionContext(body, params, { props: [book] });
  function opened(subject: string): IAutoMovieMotionHumanPropReader {
    return { ...context.prop(subject), state: () => ({ hinge: 180 }) };
  }
  const motion: IAutoMovieMotionHumanPrepared = AutoMovieMotionHumanFingerActs.turnPage({
    ...context, prop: opened,
  });
  TestValidator.equals("the page closes and releases at the authored boundaries",
    namedEvents(motion), [
      ["pageHeld", 0.5], ["pageTurned", 1.125],
      ["drive", 0.5], ["driven", 1.125],
    ],
  );
  TestValidator.predicate("the book keeps its new page while the hand recovers",
    nclose(motion.end, 1.5, 1e-12) && motion.decisive === "pageTurned" &&
    motion.drives.length === 1 && motion.drives[0]!.prop === "book" &&
    motion.drives[0]!.articulation === "page" && motion.holds.length === 0,
  );
  TestValidator.equals("the right hand claims the moving page edge through the swing",
    motion.claims.map((claim) => [claim.entity, claim.site, claim.holder.effector, claim.start, claim.end]),
    [["book", "page-edge", "rightHand", 0.5, 1.125]],
  );
  TestValidator.equals("the finished swing opens both cuts", cutStarts(motion), ["pageTurned", "pageTurned"]);
  const refusal: AutoMovieMotionHumanRefusal | null = captureRefusal(
    AutoMovieMotionHumanRefusal,
    () => AutoMovieMotionHumanFingerActs.turnPage({
      ...context, prop: opened, params: { ...params, angle: 181 },
    }),
  );
  TestValidator.equals("a swing beyond the book hinge refuses", refusal?.axis, "mechanism");
}

/** A hover point independently placed at the thumb's entry frame. */
function hover(pad: IAutoMovieMotionHumanHand.IFrame): IAutoMovieMotionFrameTargetWorld {
  return {
    type: "world",
    transform: {
      position: pad.point,
      rotation: AutoMovieEngineMath.rotationBetween(
        { x: 0, y: 1, z: 0 }, AutoMovieEngineVector3.scale(pad.normal, -1),
      ),
    },
  };
}

/** The cuts' openings, in the stand and walk order. */
function cutStarts(motion: IAutoMovieMotionHumanPrepared): readonly (string | number | undefined)[] {
  return [motion.interrupts.stand?.[0]?.window.start, motion.interrupts.walk?.[0]?.window.start];
}

/** Prepared events in their supplied order, with local seconds. */
function namedEvents(motion: IAutoMovieMotionHumanPrepared): readonly (readonly [string, number])[] {
  return motion.events.map((event: IAutoMovieMotionEvent) => [event.name, event.time]);
}

const REST: IAutoMovieMotionHumanPosture = {
  root: { x: 0, y: 0, z: 0 }, yaw: 0, pitch: 0, roll: 0, joints: {}, limbs: {},
};

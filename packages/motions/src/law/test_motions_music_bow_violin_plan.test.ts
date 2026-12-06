import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanBowViolinParams,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieMotionHumanProp,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanMusic,
  AutoMovieMotionHumanObject,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { testAffordance } from "../../../../tooling/test-runner/src/support/motions/testAffordance";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";

/**
 * Time the chosen string's stroke and reverse its travel for the up-bow.
 *
 * Scenarios:
 *
 * 1. Down- and up-bows on E reverse the frog's travel. An up-bow on G
 *    follows G's frame.
 * 2. Both keep the scored duration on the string and use a separate lift
 *    key. The right grip stays closed through and past the lift.
 * 3. An unstaged violin and a stroke of zero seconds refuse.
 */
export async function test_motions_music_bow_violin_plan(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const entry: IAutoMovieMotionHumanPosture = motionActionContext(
    body,
    {},
  ).entry.posture;
  const posture: IAutoMovieMotionHumanPosture = {
    ...entry,
    joints: {
      ...entry.joints,
      rightUpperArm: [35, 22, 0],
      rightLowerArm: [75, 0, 0],
    },
  };
  const posed: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    { posture },
  );
  const wrist: IAutoMovieResolvedBone =
    body.poseResolution.prepareBones(["rightHand"]).map(posed.entry.pose)[
      AutoMovieEngineBoneIndex.rightHand
    ]!;
  const halfTurn: IAutoMovieQuaternion = AutoMovieEngineQuaternion.prepareAxisAngle(
    { x: 0, y: 0, z: 1 },
  )(180);
  const bow: IAutoMovieMotionHumanProp = AutoMovieMotionHumanObject.prop(
    "bow",
    {
      affordances: [
        site("hairFrog", { x: 0, y: 0, z: 0 }),
        site("hairTip", { x: 0, y: 0, z: 0.24 }),
      ],
    },
    { position: wrist.worldPosition, rotation: halfTurn },
  );
  const violin: IAutoMovieMotionHumanProp = AutoMovieMotionHumanObject.prop(
    "violin",
    {
      affordances: [
        site("string1", { x: 0, y: 0, z: -0.012 }, 0.3),
        site("string4", { x: 0, y: 0, z: 0.012 }, 0.3),
      ],
    },
    {
      position: AutoMovieEngineVector3.add(wrist.worldPosition, {
        x: 0.12,
        y: -0.025,
        z: 0.09,
      }),
      rotation: AutoMovieEngineQuaternion.identity(),
      fixed: true,
    },
  );
  const params: IAutoMovieMotionHumanBowViolinParams = {
    bow: bow.subject,
    violin: violin.subject,
    string: "string1",
    duration: 0.625,
  };
  const options: motionActionContext.IOptions = {
    posture,
    holds: { right: bow.subject },
    carried: {
      right: {
        position: { x: 0, y: 0, z: 0 },
        rotation: AutoMovieEngineQuaternion.multiply(
          AutoMovieEngineQuaternion.inverse(wrist.worldRotation),
          halfTurn,
        ),
      },
    },
    props: [bow, violin],
  };
  for (const [string, direction, sign] of [
    ["string1", "down", -1],
    ["string1", "up", 1],
    ["string4", "up", 1],
  ] as const) {
    const plan: IAutoMovieMotionHumanPrepared = AutoMovieMotionHumanMusic.bowViolin(
      motionActionContext(body, { ...params, string, direction }, options),
    );
    const trace: IAutoMovieMotionHumanPreparedLimb | undefined = plan.tracks.find(
      (track): track is IAutoMovieMotionHumanPreparedLimb =>
        track.type === "limb" && track.input === "trace.right",
    );
    const time = (name: string): number =>
      plan.events.find((event) => event.name === name)!.time;
    const eps: number = 1e-9;
    TestValidator.equals("first sound is decisive", plan.decisive, "contact");
    TestValidator.equals(
      "trace follows the selected string",
      plan.inputs.find(({ name }) => name === trace?.input)?.target,
      { type: "site", entity: violin.subject, site: string },
    );
    TestValidator.predicate(
      "stroke and lift use different spans",
      trace !== undefined &&
        nclose(time("lift") - time("contact"), 0.625, eps) &&
        nclose(trace.start, time("contact"), eps) &&
        nclose(trace.position.times[1] ?? -1, time("lift"), eps) &&
        nclose(trace.end, plan.end, eps) &&
        plan.end > time("lift"),
    );
    const width: number = (trace?.position.degree ?? 0) + 1;
    TestValidator.predicate(
      "frog travel reverses with the stroke direction",
      sign * (trace?.position.coefficients[2 * width + 1] ?? 0) > 0,
    );
    TestValidator.equals(
      "right grip persists",
      plan.holds.map(({ prop, side, start }) => [prop, side, start]),
      [["bow", "right", 0]],
    );
  }
  const portable: IAutoMovieMotionHumanProp = { ...violin, fixed: false };
  for (const [changes, props, axis] of [
    [{ duration: 0 }, [bow, violin], "duration"],
    [{}, [bow, portable], "violin"],
  ] as const) {
    const refusal: AutoMovieMotionHumanRefusal | null = captureRefusal(
      AutoMovieMotionHumanRefusal,
      () =>
        AutoMovieMotionHumanMusic.bowViolin(
          motionActionContext(
            body,
            { ...params, ...changes },
            { ...options, props },
          ),
        ),
    );
    TestValidator.equals(`refusal for ${axis}`, refusal?.axis, axis);
  }
}

/** A fixture site with +Z along the hair or +X along the string. */
function site(
  id: string,
  translation: IAutoMovieVector3,
  length?: number,
): IAutoMovieAffordance {
  return testAffordance(
    id,
    length === undefined ? "surface" : "bar",
    translation,
    AutoMovieEngineQuaternion.identity(),
    length === undefined ? {} : { length },
  );
}

import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineMath,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieResolvedBones,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanPosture,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { strict as assert } from "node:assert";

import { captureRefusal } from "../../internal/captureRefusal";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";

/**
 * Verify a half-kneel rise and its admission from the displayed descent.
 *
 * Scenarios:
 * 1. An entered left knee bears through the authored release, then both feet
 *    stand by the authored settling instant.
 * 2. The standing entry, wrong knee, a moving carrier and a kneel without a
 *    prepared predecessor refuse.
 */
export async function test_motions_authoring_base_kneel_rise(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const standing: IAutoMovieMotionHumanActionContext = {
    ...motionActionContext(body, {}),
    settled: true,
  };
  const down = AutoMovieMotionHumanPhases.sequence(standing, {
    phases: [
      { name: "approach", length: 1.75, fixed: true, event: false },
      { name: "landed", length: 0.5, fixed: true, event: false },
    ],
  });
  const descent = AutoMovieMotionHumanAuthoring.prepare(standing, {
    phases: down,
    base: AutoMovieMotionHumanBase.kneelDown(standing, {
      phases: down,
      times: { contact: "landed", settled: "landed" },
      knees: "one",
      lead: "left",
    }),
    parts: [],
  });
  const readDescent = AutoMovieMotionHumanEvaluator.prepareRead(body, descent);
  // Read the held kneel within its half-open playback window.
  const landed: IAutoMovieMotionHumanPosture = readDescent(
    AutoMovieEngineMath.adjacentFloat64(descent.end, false),
    [],
  );
  const staged: IAutoMovieMotionHumanActionContext = motionActionContext(body, {}, {
    posture: landed,
    base: { kind: "kneeling" },
    supports: descent.contacts.filter(({ end }): boolean => end === 1),
    offset: descent.end,
  });
  const from: IAutoMovieMotionHumanEntryState["from"] = {
    name: "test-half-kneel",
    family: "test-half-kneel",
    params: {},
    motion: descent,
    offset: 0,
    share: 1,
  };
  const kneeling: IAutoMovieMotionHumanActionContext = {
    ...staged,
    settled: true,
    entry: { ...staged.entry, from },
  };
  const up = AutoMovieMotionHumanPhases.sequence(kneeling, {
    phases: [
      { name: "hold", length: 0.5, fixed: true, event: false },
      { name: "release", length: 1.75, fixed: true, event: false },
      { name: "stood", length: 0.5, fixed: true, event: false },
    ],
  });
  const props: IAutoMovieMotionHumanBase.IKneelDown<"hold" | "release" | "stood"> = {
    phases: up,
    times: { contact: "release", settled: "stood" },
    knees: "one",
    lead: "left",
    rise: true,
  };
  const rising = AutoMovieMotionHumanAuthoring.prepare(kneeling, {
    phases: up,
    base: AutoMovieMotionHumanBase.kneelDown(kneeling, props),
    parts: [],
  });
  assert.equal(rising.ends?.kind, "standing");
  assert.equal(rising.events.find(({ name }) => name === "kneeOff")?.time, 0.5);
  assert.equal(rising.events.find(({ name }) => name === "settled")?.time, 2.25);
  const bearing: IAutoMovieMotionHumanPreparedContact | undefined =
    rising.contacts.find(({ part, kind }) => part === "leftLowerLeg" && kind === "bear");
  assert.ok(bearing?.material);
  assert.equal(bearing.start, 0);
  assert.ok(nclose(bearing.end * rising.end, 0.5));
  assert.equal(bearing.support.kind, "ground");
  for (const part of ["leftFoot", "rightFoot"] as const)
    assert.ok(rising.contacts.some((window) =>
      window.part === part && window.kind === "plant" &&
      window.start * rising.end <= 2.25 && window.end === 1));

  const readRise = AutoMovieMotionHumanEvaluator.prepareRead(body, rising);
  const display = AutoMovieMotionHumanPosture.prepareDisplay(body);
  const bones = body.poseResolution.prepareBones(["hips", "leftFoot", "rightFoot"]);
  const opening: IAutoMovieResolvedBones = bones.map(kneeling.entry.pose);
  const held: IAutoMovieResolvedBones = bones.map(display(readRise(0.25, [])));
  const closing: IAutoMovieResolvedBones = bones.map(display(readRise(2.25, [])));
  const stance: IAutoMovieResolvedBones = bones.map(standing.entry.pose);
  for (const bone of ["hips", "leftFoot", "rightFoot"] as const) {
    const i: number = AutoMovieEngineBoneIndex[bone];
    assert.ok(AutoMovieEngineVector3.distance(held[i]!.worldPosition, opening[i]!.worldPosition) <=
      AutoMovieEngineFilmTolerance.SITE);
    assert.ok(AutoMovieEngineVector3.distance(closing[i]!.worldPosition, stance[i]!.worldPosition) <=
      AutoMovieEngineFilmTolerance.SITE);
  }
  const hips: number = AutoMovieEngineBoneIndex.hips;
  const risingHips: IAutoMovieResolvedBones = bones.map(display(readRise(1.5, [])));
  assert.ok(risingHips[hips]!.worldPosition.y > held[hips]!.worldPosition.y);

  const wrongBase = captureRefusal(AutoMovieMotionHumanRefusal, () =>
    AutoMovieMotionHumanBase.kneelDown(standing, props));
  assert.equal(wrongBase?.kind, "base");
  assert.equal(wrongBase?.axis, "base");
  for (const prepare of [
    () => AutoMovieMotionHumanBase.kneelDown(staged, props),
    () => AutoMovieMotionHumanBase.kneelDown(kneeling, { ...props, lead: "right" }),
    () => AutoMovieMotionHumanBase.kneelDown({
      ...kneeling,
      carrier: {
        name: "moving-deck",
        support: { kind: "prop", subject: "deck" },
        posture: () => landed,
        frame: () => { throw new Error("refuse before reading the carrier"); },
      },
    }, props),
  ]) {
    const refusal = captureRefusal(AutoMovieMotionHumanRefusal, prepare);
    assert.equal(refusal?.kind, "affordance");
    assert.equal(refusal?.axis, "rise");
  }
}

import { AutoMovieArchetypeZipperPouch } from "@automovie/archetypes";
import { AutoMovieEngineKinematics } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanZip,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanObject,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { zip } from "../../../../../packages/motions/src/handling/internal/zip";
import { poseBones } from "../../../../../packages/motions/src/posture/internal/poseBones";
import { resolveHumanPosture } from "../../../../../packages/motions/src/posture/internal/resolveHumanPosture";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";
import { vclose } from "../../internal/vclose";

/**
 * A zip pinches the pouch's tab and pulls it along the zipper by the authored
 * travel while the other index braces the pouch, and refuses a pouch or a
 * travel the closure cannot take.
 *
 * Scenarios:
 *
 * 1. The plan drives the zipper slider once: from the slider's rest, half way
 *    at the stroke's middle, to the travel at its end.
 * 2. The other index bears on the pouch, with no load, over exactly the drive's
 *    window.
 * 3. At the stroke's middle the thumb's pad is on the tab's top face where the
 *    slider has carried it, and the bracing index tip on the brace.
 * 4. The same zip planned twice samples identically.
 * 5. A zero travel, a brace that is a tab site, and a travel past the zipper's
 *    far stop are each refused by their typed cause.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the drive, the brace window, the pad and tip placement, determinism and each refusal.
 * @evidence contracts/development/testing.md#behavioral-verification Plans the law on the zipper pouch archetype, reads its drive and contact windows, resolves the displayed pad and tip at the stroke's middle and submits each refused input.
 * @evidence contracts/development/testing.md#independent-expectations The slider's minimum-jerk drive is 0 at its start, half the travel at its middle and the travel at its end. The pouch's tab rides its slider along the pouch's +X, so at the middle the thumb site lies half the travel along world +X from where it starts, the pouch staged unturned. The zipper's declared travel is 0.18 m, so 0.19 m passes its stop.
 */
export async function test_motions_handling_zip(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const pouch: IAutoMovieMotionHumanProp = AutoMovieMotionHumanObject.prop(
    "pouch",
    AutoMovieArchetypeZipperPouch.create(),
    { at: { x: 0.1, y: 0.85, z: 0.38 }, yaw: 0, fixed: true },
  );
  const motion: IAutoMovieMotionHumanZip = {
    pouch: "pouch",
    thumb: "thumb",
    index: "index",
    brace: "brace",
    travel: 0.12,
    duration: 0.9,
    // The unturned pouch's tab travels along world +X, the performer's left:
    // the left hand pulls it away from the brace the right index holds.
    hand: "left",
  };
  const context = motionActionContext(body, motion, { props: [pouch] });
  const plan = zip.plan(context);

  // 1. One drive of the zipper by the travel.
  TestValidator.equals("one drive", plan.drives?.length, 1);
  const drive = plan.drives![0]!;
  TestValidator.equals("the zipper slider", drive.articulation, "zipper");
  const start = drive.from * plan.duration;
  const end = drive.to * plan.duration;
  const middle = (start + end) / 2;
  TestValidator.predicate(
    "the drive runs from rest to the travel, half way at its middle",
    nclose(drive.travel(start), 0, 1e-12) &&
      nclose(drive.travel(middle), motion.travel / 2, 1e-12) &&
      nclose(drive.travel(end), motion.travel, 1e-12),
  );

  // 2. The brace spans the drive.
  TestValidator.predicate(
    "the right index bears on the pouch over the drive",
    plan.contacts.some(
      (contact) =>
        contact.kind === "bear" &&
        contact.part === "rightHand" &&
        contact.region === "indexTipRight" &&
        contact.load === 0 &&
        contact.support.kind === "prop" &&
        contact.support.subject === "pouch" &&
        contact.from === drive.from &&
        contact.to === drive.to,
    ),
  );

  // 3. The pad rides the tab and the tip holds the brace.
  const site = (id: string): IAutoMovieVector3 => {
    const frame = pouch.frame;
    const local = pouch.affordances!.find((a) => a.id === id)!.frame
      .translation;
    return {
      x: frame.position.x + local.x,
      y: frame.position.y + local.y,
      z: frame.position.z + local.z,
    };
  };
  const thumb = site("thumb");
  const played = poseBones(
    body,
    resolveHumanPosture(body, plan.posture(middle)),
  );
  const at = (region: "thumbPadLeft" | "indexTipRight"): IAutoMovieVector3 => {
    const surface = body.surfaces.regions[region];
    return AutoMovieEngineKinematics.resolveAutoMovieHumanoidSurfacePointNormal(
      surface,
      played.get(surface.bone)!,
    ).point;
  };
  // 5 mm: the arm planner's contact tolerance on a wrist goal plus the
  // relaxed hand's pad offset, against a 3 mm tab.
  TestValidator.predicate(
    "the thumb pad is on the tab half way along the zipper",
    vclose(
      at("thumbPadLeft"),
      { ...thumb, x: thumb.x + motion.travel / 2 },
      0.005,
    ),
  );
  TestValidator.predicate(
    "the bracing index tip is on the brace",
    vclose(at("indexTipRight"), site("brace"), 0.005),
  );

  // 4. Determinism.
  const samples = (p: typeof plan): string =>
    JSON.stringify(
      Array.from({ length: 9 }, (_, i) => p.posture((i / 8) * p.duration)),
    );
  TestValidator.equals(
    "the zip is deterministic",
    samples(zip.plan(context)),
    samples(plan),
  );

  // 5. Refusals by cause.
  for (const [label, params, kind, axis] of [
    ["a zero travel", { ...motion, travel: 0 }, "affordance", "pouch"],
    ["a brace on the tab", { ...motion, brace: "thumb" }, "affordance", "pouch"],
    ["a travel past the stop", { ...motion, travel: 0.19 }, "parameter", "mechanism"],
  ] as const)
    TestValidator.predicate(`${label} is refused`, () => {
      try {
        zip.plan({ ...context, params });
      } catch (error: unknown) {
        return (
          error instanceof AutoMovieMotionHumanRefusal &&
          error.kind === kind &&
          error.axis === axis
        );
      }
      return false;
    });
}

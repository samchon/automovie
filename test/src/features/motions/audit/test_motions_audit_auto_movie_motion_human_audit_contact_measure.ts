import type {
  IAutoMovieMotionHumanAuditContact,
  IAutoMovieMotionHumanBody,
  IAutoMovieVector3,
  AutoMovieHumanoidBone,
  IAutoMovieResolvedBone,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";
import { AutoMovieMotionHumanAuditContact } from "../../../../../packages/motions/src/audit/internal/AutoMovieMotionHumanAuditContact";
import { AutoMovieMotionHumanAuditGround } from "../../../../../packages/motions/src/audit/internal/AutoMovieMotionHumanAuditGround";
import { poseBones } from "../../../../../packages/motions/src/posture/internal/poseBones";
import { resolveHumanPosture } from "../../../../../packages/motions/src/posture/internal/resolveHumanPosture";
import { auditStanceMotion } from "../../internal/auditStanceMotion";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { nclose } from "../../internal/nclose";
import { standPosture } from "../../../../../packages/motions/src/compose/locomotion/stand";

/** Rounding of a few quotients, metres and metres per second. */
const ROUNDING: number = 1e-9;

/** How fast the body slides, metres per second: four times the rest speed. */
const SLIDE: number = 0.2;

/**
 * `AutoMovieMotionHumanAuditContact.measure` infers floor contact from the
 * displayed feet the way gait analysis does: a sole socket within `HEIGHT` of
 * the floor is on it, and at rest while its horizontal speed is under `SPEED`,
 * 50 mm/s (Ghoussayni et al. 2004). Outside every declared window a socket on
 * the floor that travels skates; inside a plant window the held contact's
 * horizontal speed is `loose` and its height `afloat`.
 *
 * Scenarios, the average man's quiet stance for 1 s at 4 Hz:
 *
 * 1. Sliding along +X at 0.2 m/s with no window declared, the feet skate at 0.2
 *    m/s in every step: share 1; nothing is loose. In water, which carries the
 *    body and puts no floor under the feet, the same sweep skates nothing. A
 *    right foot riding an escalator tread at 0.5 m/s past its plant window on
 *    it skates nothing on the tread, read in the tread's frame, and 0.5 m/s
 *    read in the world.
 * 2. The same slide with both feet planted is loose at 0.2 m/s and skates not.
 *    Both feet slide alike in every step, so the tie names the earliest step,
 *    0.25 s, and the left foot.
 * 3. Still and planted, raised 0.02 m, nothing skates or slips and the contact
 *    floats its quiet-stance height plus 0.02 m.
 *
 * The body is built whole (`humanFixtureBody`): the sole sockets are placed on
 * the body's displayed foot bones.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names unsupported floor sliding, swimming, absolute and tread-relative travel, planted looseness and lifted contact.
 * @evidence contracts/development/testing.md#behavioral-verification Calls AuditContact.measure on stored-foot motion readers with an explicit 4 Hz grid, ground or water, and prepared moving-support frames.
 * @evidence contracts/development/testing.md#independent-expectations The 0.2 m/s floor-relative slide fills every interval when undeclared and becomes looseness when planted; the stated tie order names its first 4 Hz step and the left foot. Subtracting a 0.5 m/s tread motion leaves zero relative travel. A uniform 0.02 m lift adds that amount to quiet contact height.
 */
export async function test_motions_audit_auto_movie_motion_human_audit_contact_measure(): Promise<void> {
  // Reads the body's foot sole geometry (`HumanFoot.sockets`); the parameter is the whole body record, which has no stored or partial typed form without a cast.
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  function slide(t: number): IAutoMovieVector3 {
    return {
      x: SLIDE * t,
      y: 0,
      z: 0,
    };
  }
  const skated: IAutoMovieMotionHumanAuditContact.IResult =
    AutoMovieMotionHumanAuditContact.measure(
      auditStanceMotion(body, { shift: slide }),
      "a",
      body,
      4,
    );
  TestValidator.predicate(
    "an undeclared slide",
    nclose(skated.skate.value, SLIDE, ROUNDING) &&
      skated.share === 1 &&
      skated.loose.value === 0,
  );
  // In water no floor lies under the feet, so the same sweep skates nothing.
  TestValidator.equals(
    "in water",
    AutoMovieMotionHumanAuditContact.measure(
      auditStanceMotion(body, { shift: slide, water: () => true }),
      "a",
      body,
      4,
    ).skate.value,
    0,
  );
  // A foot riding an escalator tread past its plant window: the tread carries
  // the body at 0.5 m/s, the right foot planted on it to 0.5 s and the left on
  // the ground throughout.
  function riding(framed: boolean): IAutoMovieMotionHumanAuditContact.IResult {
    return AutoMovieMotionHumanAuditContact.measure(
      auditStanceMotion(body, {
        shift: (t: number) => ({ x: 0, y: 0, z: 0.5 * t }),
        contacts: [
          {
            part: "rightFoot",
            kind: "plant",
            from: 0,
            to: 0.5,
            support: { kind: "prop", subject: "tread" },
          },
          {
            part: "leftFoot",
            kind: "plant",
            from: 0,
            to: 1,
            support: { kind: "ground" },
          },
        ],
        ...(framed
          ? {
              support: (_support, t: number) => ({
                position: { x: 0, y: 0, z: 0.5 * t },
                rotation: { x: 0, y: 0, z: 0, w: 1 },
              }),
            }
          : {}),
      }),
      "a",
      body,
      4,
    );
  }
  TestValidator.predicate(
    "riding a tread",
    nclose(riding(true).skate.value, 0, ROUNDING) &&
      nclose(riding(false).skate.value, 0.5, ROUNDING),
  );
  const loose: IAutoMovieMotionHumanAuditContact.IResult =
    AutoMovieMotionHumanAuditContact.measure(
      auditStanceMotion(body, {
        shift: slide,
        contacts: auditStanceMotion.plants(),
      }),
      "a",
      body,
      4,
    );
  TestValidator.predicate(
    "a planted slide",
    nclose(loose.loose.value, SLIDE, ROUNDING) &&
      loose.loose.where === "stand leftFoot" &&
      nclose(loose.loose.seconds, 0.25, ROUNDING) &&
      loose.skate.value === 0 &&
      loose.share === 0,
  );
  const still: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> = poseBones(
    body,
    resolveHumanPosture(body, standPosture(body, { x: 0, y: 0, z: 0 }, 0)).pose,
  );
  const heldNamed = AutoMovieMotionHumanAuditGround.held(body, still, "left", {
    type: "named",
    name: "heel",
  });
  TestValidator.equals(
    "the named heel checks the same sole point as the saved heel",
    heldNamed,
    AutoMovieMotionHumanAuditGround.held(body, still, "left", "heel"),
  );
  const ankle: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const heldPoint = AutoMovieMotionHumanAuditGround.held(body, still, "left", {
    type: "point",
    point: ankle,
  });
  TestValidator.equals(
    "a local ankle point follows the displayed joint",
    heldPoint,
    {
      key: "contact",
      point: still.get("leftFoot")!.worldPosition,
    },
  );
  TestValidator.equals(
    "the saved local vector holds the same material point",
    AutoMovieMotionHumanAuditGround.held(body, still, "left", ankle),
    heldPoint,
  );
  const quiet: number = Math.max(
    ...(["left", "right"] as const).map(
      (side: "left" | "right"): number =>
        AutoMovieMotionHumanAuditGround.held(body, still, side, undefined).point
          .y,
    ),
  );
  const raised: IAutoMovieMotionHumanAuditContact.IResult =
    AutoMovieMotionHumanAuditContact.measure(
      auditStanceMotion(body, {
        shift: () => ({ x: 0, y: 0.02, z: 0 }),
        contacts: auditStanceMotion.plants(),
      }),
      "a",
      body,
      4,
    );
  TestValidator.predicate(
    "raised and planted",
    raised.skate.value === 0 &&
      raised.loose.value === 0 &&
      nclose(raised.afloat.value, quiet + 0.02, 1e-6),
  );
}

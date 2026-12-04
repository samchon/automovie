import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanAuditMeasure,
  IAutoMovieMotionHumanBody,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { measureHumanAuditPlantedTravel } from "../../../../../packages/motions/src/internal/floor-contact-audit/measureHumanAuditPlantedTravel";
import { auditStanceMotion } from "../../internal/auditStanceMotion";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { nclose } from "../../internal/nclose";

/**
 * `measureHumanAuditPlantedTravel` reads the largest horizontal distance
 * a planted foot's contact travels from where it was first the contact in its
 * plant window, held in the frame of the window's support.
 *
 * Scenarios, the average man's quiet stance, both feet planted for 1 s:
 *
 * 1. Still, nothing slips.
 * 2. Sliding along +X at 0.2 m/s and sinking, each foot slips 0.2 m by 1 s; the
 *    left foot, read first, holds the worst; the sinking is not slip.
 * 3. Planted on a deck travelling 1 m/s along +Z under a quarter-turned heading,
 *    and carried with it, nothing slips: only travel on the support counts; the
 *    same motion read without the deck's frame slips the deck's 1 m; feet
 *    travelling 10 % faster than the deck slip its 0.1 m.
 *
 * The body is built whole (`humanFixtureBody`): the contact is the foot's
 * lowest sole socket on the displayed bones.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names stationary and sliding plants, exclusion of vertical motion and three moving-deck relative speeds.
 * @evidence contracts/development/testing.md#behavioral-verification Calls AuditGround.slip on stored foot bones and authored ground or prop windows, giving framed and unframed readings of the same deck motion.
 * @evidence contracts/development/testing.md#independent-expectations In one second the 0.2 m/s horizontal slide moves 0.2 m irrespective of sinking. Matching a 1 m/s deck yields zero relative slip, omitting the frame yields 1 m and exceeding its motion by 10 percent yields 0.1 m.
 */
export async function test_motions_audit_auto_movie_motion_human_audit_ground_slip(): Promise<void> {
  // Reads the body's foot sole geometry (`HumanFoot.sockets`); the parameter is the whole body record, which has no stored or partial typed form without a cast.
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  function along(t: number): IAutoMovieVector3 {
    return {
      x: SLIDE * t,
      y: -0.01 * t,
      z: 0,
    };
  }
  TestValidator.predicate(
    "still",
    measureHumanAuditPlantedTravel(
      "slip",
      auditStanceMotion(body, { contacts: auditStanceMotion.plants() }),
      "a",
      body,
      4,
    ).value === 0,
  );
  const slid: IAutoMovieMotionHumanAuditMeasure =
    measureHumanAuditPlantedTravel(
      "slip",
      auditStanceMotion(body, {
        shift: along,
        contacts: auditStanceMotion.plants(),
      }),
      "a",
      body,
      4,
    );
  TestValidator.predicate(
    "sliding",
    nclose(slid.value, SLIDE, ROUNDING) &&
      slid.time === 1 &&
      slid.where === "stand leftFoot",
  );
  // A deck travelling 1 m/s along +Z under a quarter-turned heading, so a
  // reading that left the support's rotation out would not hold the foot.
  const rotation = AutoMovieEngineQuaternion.prepareAxisAngle({
    x: 0,
    y: 1,
    z: 0,
  })(90);
  function deck(t: number) {
    return { position: { x: 0, y: 0, z: t }, rotation };
  }
  function onDeck(speed: number): number {
    return measureHumanAuditPlantedTravel(
      "slip",
      auditStanceMotion(body, {
        shift: (t: number) => ({ x: 0, y: 0, z: speed * t }),
        contacts: auditStanceMotion.plants({ kind: "prop", subject: "deck" }),
        support: (_support, t: number) => deck(t),
      }),
      "a",
      body,
      4,
    ).value;
  }
  const unframed: number = measureHumanAuditPlantedTravel(
    "slip",
    auditStanceMotion(body, {
      shift: (t: number) => ({ x: 0, y: 0, z: t }),
      contacts: auditStanceMotion.plants({ kind: "prop", subject: "deck" }),
    }),
    "a",
    body,
    4,
  ).value;
  TestValidator.predicate(
    "carried on a deck",
    nclose(onDeck(1), 0, ROUNDING) &&
      nclose(unframed, 1, ROUNDING) &&
      nclose(onDeck(1.1), 0.1, ROUNDING),
  );
}

/** Rounding of a few sums, metres. */
const ROUNDING: number = 1e-9;

/** How fast the body slides, metres per second. */
const SLIDE: number = 0.2;

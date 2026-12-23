import { SceneBuild } from "@automovie/gallery";
import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionFrameTargetWorld,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanSocial as Social } from "@automovie/motions";

import { PROFILE_SPECIMENS } from "../profileSpecimens";
import { inHand, pose, stage, stock, type HumanCases } from "./stage";

/** Seconds to the touch, of the touch and back from it. */
const TIMING = { approach: 0.7, hold: 1.2, withdraw: 0.6 } as const;

/** Seconds a bystander stands: longer than the longest of these acts. */
const STAND: number = 8;

function siteOf(entity: string, site: string): IAutoMovieMotionFrameTargetSite {
  return { type: "site", entity, site };
}

/** A place turned `degrees` about one axis. */
function turned(
  x: number, y: number, z: number, axis: IAutoMovieVector3, degrees: number,
): IAutoMovieRigidTransform {
  return {
    position: { x, y, z },
    rotation: AutoMovieGeometryQuaternion.prepareAxisAngle(axis)(degrees),
  };
}

function world(transform: IAutoMovieRigidTransform): IAutoMovieMotionFrameTargetWorld {
  return { type: "world", transform };
}

/** Stage affection, an infant in arms, a crowd, a glance and covert watching. */
export function social(cases: HumanCases): void {
  const { act, person }: typeof SceneBuild = SceneBuild;
  const X: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
  const Y: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  const Z: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
  const face: IAutoMovieMotionFrameTargetSite = siteOf("b", "face");
  /** A second person who stands through the act. */
  function bystander(x: number, z: number, yaw: number, id: string = "b"): SceneBuild.Performer {
    return person(id, "f1", x, z, yaw, [act("stand", { hold: STAND })]);
  }

  // One kiss shows both sides of it: the giver's and the receiver's act.
  stage(cases, act("lipKiss", {
    ...TIMING, partner: "b", style: Social.KISSES.tender,
  }), () => [], [], [person("b", "f1", 0, 0.45, 180, [act("receiveKiss", {
    ...TIMING, blinkLeadSeconds: Social.KISSES.tender.blinkLeadSeconds,
    chinDegrees: Social.KISSED_CHIN_DEGREES,
  })])]);
  stage(cases, act("whisperListen", {
    ...TIMING, toward: face, angle: 8, tilt: { toward: "right", degrees: 8 },
  }), () => [], [], [bystander(-0.45, 0, 0)]);
  stage(cases, act("backRub", {
    approach: TIMING.approach, withdraw: TIMING.withdraw, side: "right",
    target: siteOf("b", "upperBack"), rub: Social.BACK_RUBS.circular, leanDegrees: 10,
  }), () => [], [], [bystander(0, 0.5, 0)]);
  // The partner offers the right palm up between them.
  stage(cases, act("handSqueeze", {
    ...TIMING, side: "right", partner: "b", hand: "right", on: "palm",
    accent: { ...Social.HAND_ACCENTS.squeeze, count: 2 }, nodDegrees: 8,
  }), () => [], [act("stand", { hold: 0.6 })], [person("b", "f1", 0, 0.85, 180, [act("presentHand", {
    side: "right", target: world(turned(0.02, 1.05, 0.45, Y, 180)),
    approach: 0.5, hold: 5, recover: 0.5,
  })])]);
  stage(cases, act("offerArm", {
    ...TIMING, side: "right", toward: face, nodDegrees: 8,
  }), () => [], [], [bystander(-0.45, 0, 0)]);

  const infant = (): ReturnType<typeof inHand>[] =>
    [inHand("infant", "createInfant", "seat", "left", PROFILE_SPECIMENS.infant)];
  stage(cases, act("burpInfant", {
    approach: TIMING.approach, withdraw: TIMING.withdraw, infant: "infant", shoulder: "left",
    pats: { count: 4, cycleSeconds: Social.BURP_PAT_SECONDS, liftMetres: 0.04 },
  }), infant);
  stage(cases, act("rockToSleep", {
    ...TIMING, hold: 3, infant: "infant", crook: "left", sway: { amplitude: 0.04, period: 1.6 },
  }), infant);

  // Two people talk across the way, 0.9 m from one's middle to the other's.
  stage(cases, act("crowdNavigate", {
    ...TIMING, hold: 3,
    route: { target: world(pose(0, 0, 1.8)), facing: { type: "yaw", yaw: -70 }, elbows: 0 },
    way: { mode: "squeezeThrough", lead: "left", nods: { count: 2, degrees: 8 } },
  }), () => [], [], [bystander(-0.45, 0.9, 90), bystander(0.45, 0.9, -90, "c")]);
  stage(cases, act("turnToSpeaker", {
    hold: 1, withdraw: 0.6, leadSeconds: 0.25, shutSeconds: 0.1, turnSeconds: 0.7, body: "pivot",
    attitude: Social.ATTITUDES.attentive, speaker: face,
  }), () => [], [], [bystander(1.2, 0.2, -90)]);
  stage(cases, act("doubleTake", {
    ...Social.DOUBLE_TAKE_SECONDS, target: face, awayTarget: siteOf("b", "soleRight"),
    face: Social.DOUBLE_TAKE_FACES.surprise, holdSeconds: 0.8, overshootDegrees: 8, recoilDegrees: 5,
  }), () => [], [], [bystander(0.5, 1.6, 180)]);

  // The partition's back is 0.29 m ahead and its +X end 0.15 m to the performer's left.
  stage(cases, act("peek", {
    approach: TIMING.approach, hold: Social.COVERT_SECONDS.peek, withdraw: Social.COVERT_SECONDS.duckBack,
    edge: world(pose(0.15, 1.6, 0.2)), target: face, side: "left",
    hand: { side: "right", on: world(turned(-0.15, 1.35, 0.29, X, -90)) },
    exposureMetres: Social.PEEK_EXPOSURES.halfHead,
  }), () => [{
    ...stock("partition", "createWall", pose(-0.45, 0, 0.35), PROFILE_SPECIMENS.partition), fixed: true,
  }], [], [bystander(0, 2.5, 180)]);
  // The partition's face is 0.29 m to the performer's left.
  stage(cases, act("eavesdrop", {
    approach: TIMING.approach, hold: Social.COVERT_SECONDS.eavesdrop, withdraw: TIMING.withdraw,
    ear: "left", surface: world(turned(0.29, 1.6, 0, Z, 90)),
    palm: { side: "left", on: world(turned(0.29, 1.4, 0.3, Z, 90)) },
  }), () => [{
    ...stock("partition", "createWall", turned(0.35, 0, 0.2, Y, -90), PROFILE_SPECIMENS.partition), fixed: true,
  }]);

  // Leaning, perching and passing on what a place offers.
  stage(cases, act("braceAndPassTightSpace", {
    approach: 0.6, hold: 3, withdraw: 0.6, armTuck: "handsAtChest",
    route: {
      target: world(pose(0, 0, 1.6)),
      between: { first: world(turned(0.18, 1.2, 0.8, Z, 90)), second: world(turned(-0.18, 1.2, 0.8, Z, -90)), lead: "right" },
    },
  }), () => []);
  stage(cases, act("perchAndPropOnSurface", {
    style: "edgePerch", seat: siteOf("ledge", "perchEdge"), handPose: "armsCrossed",
    lowerSeconds: 0.5, settleSeconds: 0.3, holdSeconds: 2, dismountSeconds: 1,
  }), () => [{
    ...stock("ledge", "createWall", pose(0, 0, -0.3), PROFILE_SPECIMENS.lowWall), fixed: true,
  }]);
  stage(cases, act("footPropAndStepRest", {
    approach: 0.7, hold: 2, withdraw: 0.6, foot: "right",
    support: world(pose(-0.1, 0.3, 0.35)), forearmOnThigh: true,
  }), () => [{
    ...stock("step", "createPlyoBox", pose(0, 0, 0.5), { ...PROFILE_SPECIMENS.plyoBox, height: 0.3 }), fixed: true,
  }]);
}

import { AutoMovieCoreFilmTolerance } from "@automovie/core";
import { AutoMovieGeometryBoneIndex, AutoMovieGeometryQuaternion } from "@automovie/geometry";
import { AutoMovieArchetypeWheelService } from "@automovie/archetypes";

import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidRegion,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { beforeAll, describe, test } from "vitest";

import {
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanFrame,
  AutoMovieMotionHumanGrip,
  AutoMovieMotionHumanHandling,
  AutoMovieMotionHumanObject,
  AutoMovieMotionHumanPosture,
} from "../../../../index";
import type { IMotionFeatureCase } from "../../../../executable/cases/feature/IMotionFeatureCase";
import type { IMotionFeaturePromise } from "../../../../executable/cases/feature/IMotionFeaturePromise";
import { drivenCarrierFixture } from "../../../../internal/test/motions/authoring/drivenCarrierFixture";
import { compileHumanOperand } from "../../../../internal/test/motions/compileHumanOperand";
import { humanFixtureBody } from "../../../../internal/test/motions/humanFixtureBody";
import { motionActionContext } from "../../../../internal/test/motions/motionActionContext";
import { playHumanOperand } from "../../../../internal/test/motions/playHumanOperand";
import { requireMotionValue } from "../../../../internal/test/motions/requireMotionValue";

/** The bodies every case plays on, by their fixture names. */
const BODIES = ["m-average", "f-small"] as const;

describe("AutoMovieMotionHumanGrip", () => {
  const bodies: Partial<Record<(typeof BODIES)[number], IAutoMovieMotionHumanBody>> = {};
  beforeAll(async (): Promise<void> => {
    for (const name of BODIES) bodies[name] = await humanFixtureBody(name);
  });
  const bodyOf = (name: (typeof BODIES)[number]): IAutoMovieMotionHumanBody => bodies[name]!;

  test("on closes either hand on the named handle from the closure to the opening, for any body, and refuses a site the prop does not declare or custody with a release", (): void => {
    const body = bodyOf("m-average");
    const context = motionActionContext(body, {}, { props: [drivenCarrierFixture(body)] });
    const refused = (props: Parameters<typeof AutoMovieMotionHumanGrip.on<string>>[0]): readonly string[] =>
      refusal(compileHumanOperand(context, "gripOn", AutoMovieMotionHumanGrip.on<string>(props), GRASP));

    keeps({
      undeclared: [
        refused({ target: { type: "site", entity: "carrier", site: "middle" }, side: "right", time: "hold", release: "open", back: "end" }),
        ["affordance", "operands[0].props.target.site"],
      ],
      released: [
        refused({ target: { type: "site", entity: "carrier", site: "right" }, side: "right", time: "hold", release: "open", take: true }),
        ["parameter", "operands[0].props.take"],
      ],
    }, BODIES.flatMap((name) => SIDES.map((side): playHumanOperand.IProps => ({
      name: `grip-on-${name}-${side}`,
      performers: [{ subject: "a", body: name }],
      props: [drivenCarrierFixture(bodyOf(name))],
      phases: GRASP,
      declare: () => [
        AutoMovieMotionHumanGrip.on<string>({
          target: { type: "site", entity: "carrier", site: side },
          side,
          time: "hold",
          release: "open",
          back: "end",
        }),
      ],
      promises: [
        {
          type: "meet",
          a: { type: "site", prop: "carrier", site: side },
          b: { type: "socket", socket: side === "left" ? "gripLeft" : "gripRight" },
          during: { type: "between", from: "grip", to: "release" },
        },
        { type: "contact", part: `${side}Hand`, kind: "grip", with: "carrier", open: true, during: { type: "between", from: "grip", to: "release" } },
        { type: "contact", part: `${side}Hand`, kind: "grip", with: "carrier", open: false, during: { type: "at", instants: [{ type: "film", bound: "end" }] } },
      ],
    }))));
  });

  test("handBack lays the back of either open hand on the named own region from its arrival to its leaving, turns it on the site by the stated angle and refuses a leaving before the arrival", (): void => {
    const body = bodyOf("m-average");
    const context = motionActionContext(body, {}, {});
    const compiled = (contact: string, release: string, turn: number) => compileHumanOperand(
      context,
      "handBack",
      AutoMovieMotionHumanGrip.handBack<string>({ side: "right", site: "lowerBack", contact, release, back: "end", turn }),
      GRASP,
    );
    // Turned on the site, the resting hand turns with it by the same angle.
    const rested = (turn: number): IAutoMovieQuaternion | null => {
      const result = compiled("hold", "open", turn);
      return result.success ? handAt(context, result.value, "rightHand")(1.1).rotation : null;
    };
    const turned = (turn: number): number | null => {
      const [straight, rotated] = [rested(0), rested(turn)];
      return straight === null || rotated === null ? null : between(straight, rotated);
    };

    keeps({
      leaving: [refusal(compiled("open", "hold", 0)), ["parameter", "operands[0].props.release"]],
      ...Object.fromEntries([30, -45].map((turn) => {
        const angle = turned(turn);
        return [
          `turn ${turn}`,
          [angle !== null && Math.abs(angle - Math.abs(turn)) <= AutoMovieCoreFilmTolerance.SITE_ATTITUDE ? "turned" : angle, "turned"],
        ];
      })),
    }, BODIES.flatMap((name) => ([["right", "lowerBack"], ["left", "hipLeft"]] as const).map(([side, site]): playHumanOperand.IProps => ({
      name: `grip-hand-back-${name}-${side}-${site}`,
      performers: [{ subject: "a", body: name }],
      phases: GRASP,
      declare: () => [
        AutoMovieMotionHumanGrip.handBack<string>({ side, site, contact: "hold", release: "open", back: "end", turn: 0 }),
      ],
      promises: [
        {
          type: "meet",
          a: { type: "region", region: site },
          b: { type: "region", region: side === "left" ? "handBackLeft" : "handBackRight" },
          during: { type: "between", from: "grip", to: "release" },
          flat: true,
        },
      ],
    }))));
  });

  test("drive moves the gripping hand or the fingertip with the mechanism by the stated travel between drive and driven, for any body, and refuses a stop on a frame no joint carries", (): void => {
    const stop = refusal(compileHumanOperand(
      motionActionContext(bodyOf("m-average"), {}, {}),
      "gripDrive",
      AutoMovieMotionHumanGrip.drive<string>({
        target: { type: "world", transform: { position: { x: -0.2, y: 1.1, z: 0.35 }, rotation: AutoMovieGeometryQuaternion.identity() } },
        effector: { type: "hand", side: "right", surface: "grip" },
        mechanism: { type: "slide", travel: "forwardStop" },
        time: "hold",
        holdEnd: "open",
        end: "end",
      }),
      GRASP,
    ));

    keeps({ stop: [stop, ["affordance", "operands[0].props.mechanism.travel"]] }, BODIES.flatMap((name) => SIDES.flatMap((side): playHumanOperand.IProps[] => {
      const body = bodyOf(name);
      const lateral = side === "left" ? 1 : -1;
      // A slider before the shoulder at mid-chest, slid along its +X.
      const slider: IAutoMovieRigidTransform = {
        position: { x: lateral * body.measure.shoulderHalfWidth, y: (body.measure.waistHeight + body.measure.shoulderHeight) / 2, z: 0.35 },
        rotation: AutoMovieGeometryQuaternion.identity(),
      };
      // A button above it facing the performer, pressed along its -Y.
      const button: IAutoMovieRigidTransform = {
        position: { ...slider.position, y: slider.position.y + 0.1 },
        rotation: AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(-90),
      };
      const socket = side === "left" ? "gripLeft" : "gripRight";
      const tip: AutoMovieHumanoidRegion = side === "left" ? "indexTipLeft" : "indexTipRight";
      return ([
        ["slide-short", slider, "grip", { type: "slide", travel: 0.1 }, 0.1, { type: "socket", socket }],
        ["slide-long", slider, "grip", { type: "slide", travel: 0.2 }, 0.2, { type: "socket", socket }],
        ["press", button, "indexTip", { type: "press", travel: 0.02 }, 0.02, { type: "region", region: tip }],
      ] as const).map(([label, target, surface, mechanism, travel, point]) => ({
        name: `grip-drive-${name}-${side}-${label}`,
        performers: [{ subject: "a", body: name }],
        phases: GRASP,
        declare: () => [
          AutoMovieMotionHumanGrip.drive<string>({
            target: { type: "world", transform: target },
            effector: { type: "hand", side, surface },
            mechanism,
            time: "hold",
            holdEnd: "open",
            end: "end",
          }),
        ],
        promises: [
          { type: "meet", a: point, b: { type: "world", point: target.position }, during: { type: "at", instants: ["drive"] } },
          {
            type: "travel",
            point,
            from: "drive",
            to: "driven",
            minimum: travel - AutoMovieCoreFilmTolerance.SITE,
            maximum: travel + AutoMovieCoreFilmTolerance.SITE,
          },
        ] satisfies IMotionFeaturePromise[],
      }));
    })));
  });

  test("driveTool seats the held tool's site on the jointed site, keeps them mated through the turn either way, keeps the tool in hand, and refuses a tool driving itself, misordered instants, a negative clearance or a tool not in hand", (): void => {
    const body = bodyOf("m-average");
    const held = motionActionContext(body, {}, { props: [WRENCH, FASTENER], holds: { right: "wrench" } });
    const turned = (props: Partial<Parameters<typeof AutoMovieMotionHumanGrip.driveTool<string>>[0]>, context = held): readonly string[] =>
      refusal(compileHumanOperand(context, "gripDriveTool", AutoMovieMotionHumanGrip.driveTool<string>({ ...LOOSEN, ...props }), TURN));
    const engaged: IMotionFeatureCase.Instant = { type: "event", subject: "a", event: "turn", action: "act" };
    const withdrawn: IMotionFeatureCase.Instant = { type: "event", subject: "a", event: "withdraw", action: "act" };

    keeps({
      itself: [turned({ target: { type: "site", entity: "wrench", site: "drive" } }), ["parameter", "operands[0].props.target.entity"]],
      misordered: [turned({ holdEnd: "turn", time: "withdraw" }), ["parameter", "operands[0].props.holdEnd"]],
      clearance: [turned({ clearance: -0.01 }), ["parameter", "operands[0].props.clearance"]],
      empty: [turned({}, motionActionContext(body, {}, { props: [WRENCH, FASTENER] })), ["affordance", "operands[0].props.tool.prop"]],
    }, BODIES.flatMap((name) => [-90, 90].map((angle): playHumanOperand.IProps => ({
      name: `grip-drive-tool-${name}-${angle}`,
      performers: [{ subject: "a", body: name }],
      props: [WRENCH, FASTENER],
      before: (chain) => chain.play({
        name: "pickUp",
        template: AutoMovieMotionHumanHandling.pickUp,
        params: { prop: "wrench", hand: "right", handle: "grip", lift: 0.08 },
      }),
      phases: TURN,
      declare: () => [AutoMovieMotionHumanGrip.driveTool<string>({ ...LOOSEN, angle })],
      promises: [
        {
          type: "meet",
          a: { type: "site", prop: "wrench", site: "drive" },
          b: { type: "site", prop: "fastener", site: "drive" },
          during: { type: "between", from: engaged, to: withdrawn },
        },
        { type: "contact", part: "rightHand", kind: "grip", with: "wrench", open: true, during: { type: "at", instants: [engaged, withdrawn, { type: "film", bound: "end" }] } },
      ],
    }))));
  });
});

/** A socket wrench lying before the right hip, its grip uppermost. */
const WRENCH = AutoMovieMotionHumanObject.prop(
  "wrench",
  AutoMovieArchetypeWheelService.createWrench(),
  { position: { x: -0.3, y: 0.95, z: 0.3 }, rotation: AutoMovieGeometryQuaternion.identity() },
);

/**
 * A hex fastener at chest height before the right shoulder, its axle (model
 * +X) turned to face the performer.
 */
const FASTENER = AutoMovieMotionHumanObject.prop(
  "fastener",
  AutoMovieArchetypeWheelService.createFastener(),
  { position: { x: -0.15, y: 1.15, z: 0.45 }, rotation: AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(90) },
);

/** The wrench loosens the fastener by a quarter turn, seating along 45 mm. */
const LOOSEN: Parameters<typeof AutoMovieMotionHumanGrip.driveTool<string>>[0] = {
  target: { type: "site", entity: "fastener", site: "drive" },
  tool: { prop: "wrench", site: "drive" },
  side: "right",
  time: "turn",
  holdEnd: "withdraw",
  end: "end",
  angle: -90,
  clearance: 0.045,
};

/** Seat for 0.6 s, turn for a second, then withdraw over 0.6 s. */
const TURN: readonly playHumanOperand.IPhase[] = [
  { name: "seat", length: 0.6 },
  { name: "turn", length: 1, event: true },
  { name: "withdraw", length: 0.6, event: true },
];

/** Both hands. */
const SIDES: readonly AutoMovieHumanSide[] = ["right", "left"];

/** Reach for 0.6 s, hold for a second, then open and go back over 0.6 s. */
const GRASP: readonly playHumanOperand.IPhase[] = [
  { name: "reach", length: 0.6 },
  { name: "hold", length: 1 },
  { name: "open", length: 0.6 },
];

/**
 * Require each stated outcome to be as expected and each played case to keep
 * its promises, judging all of them together so one failure hides no other.
 */
function keeps(
  stated: Readonly<Record<string, readonly [actual: unknown, expected: unknown]>>,
  cases: readonly playHumanOperand.IProps[],
): void {
  assert.deepEqual(
    {
      stated: Object.fromEntries(Object.entries(stated).map(([name, [actual]]) => [name, actual])),
      played: Object.fromEntries(cases.map((props) => [props.name, playHumanOperand(props)])),
    },
    {
      stated: Object.fromEntries(Object.entries(stated).map(([name, [, expected]]) => [name, expected])),
      played: Object.fromEntries(cases.map(({ name }) => [name, []])),
    },
  );
}

/** The first finding's kind and axis, or `compiled` when there is none. */
function refusal(result: ReturnType<typeof compileHumanOperand>): readonly string[] {
  return result.success ? ["compiled"] : [result.errors[0]!.kind, result.errors[0]!.axis];
}

/** The degrees between two attitudes. */
function between(a: IAutoMovieQuaternion, b: IAutoMovieQuaternion): number {
  return (2 * Math.acos(Math.min(1, Math.abs(AutoMovieGeometryQuaternion.dot(a, b)))) * 180) / Math.PI;
}

/** A bone's displayed world frame at a second of a compiled motion. */
function handAt(
  context: IAutoMovieMotionHumanActionContext,
  motion: IAutoMovieMotionHumanPrepared,
  link: "leftHand" | "rightHand",
): (time: number) => IAutoMovieRigidTransform {
  const inputs = motion.inputs.map(({ target }) => AutoMovieMotionHumanFrame.prepareSample(context, { target }));
  const read = AutoMovieMotionHumanEvaluator.prepareRead(context.body, motion);
  const display = AutoMovieMotionHumanPosture.prepareDisplay(context.body);
  const bones = context.body.poseResolution.prepareBones([link]);
  return (time: number): IAutoMovieRigidTransform => {
    const bone = bones.map(
      display(read(time, inputs.map((input) => requireMotionValue(input(time))), undefined, context.entry.posture)),
    )[AutoMovieGeometryBoneIndex[link]]!;
    return { position: bone.worldPosition, rotation: bone.worldRotation };
  };
}

import assert from "node:assert/strict";
import { describe, test } from "vitest";
import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreMath,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanReach,
  IAutoMovieMotionHumanReachGoalStage,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { preparedCurve } from "../test/motions/preparedCurve";
import { preparedMotion } from "../test/motions/preparedMotion";
import { AutoMovieMotionHumanAuthoring } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanFoot } from "../../primitives/human/authoring/foot/AutoMovieMotionHumanFoot";
import { AutoMovieMotionHumanPhases } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanReach } from "../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanEvaluator } from "../../primitives/human/perform/AutoMovieMotionHumanEvaluator";
import { AutoMovieMotionHumanPosture } from "../../primitives/human/posture/AutoMovieMotionHumanPosture";
import { prepareFrame } from "../hand-placement/human-hand/prepareFrame";
import { prepareFrameRead } from "../hand-placement/human-hand/prepareFrameRead";
import { prepareHumanFrameLimbPlacePosture } from "../reference-frames/prepareHumanFrameLimbPlacePosture";
import { reachArm } from "./reachArm";
import { readMotionFinding } from "../test/motions/readMotionFinding";
import { requireMotionValue } from "../test/motions/requireMotionValue";

/** How near the palm lands and the wrist returns, metres. */
const NEAR: number = 0.01;

/** A world target at a point, unturned. */
function world(point: IAutoMovieVector3): IAutoMovieMotionFrameTarget {
  return {
    type: "world",
    transform: { position: point, rotation: AutoMovieCoreQuaternion.identity() },
  };
}

describe("reachArm", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(body, {});
  const phases: IAutoMovieMotionHumanPhases = requireMotionValue(AutoMovieMotionHumanPhases.of(context, {
    approach: 0.6,
    hold: 0.5,
    release: 0.6,
  }));
  const demand = body.poseResolution.prepareBones(["rightUpperArm", "rightHand"]);
  const bones = demand.map(context.entry.pose);
  const shoulder: IAutoMovieVector3 =
    bones[AutoMovieCoreBoneIndex.rightUpperArm]!.worldPosition;
  // 0.3 m below and 0.45 m ahead of the right shoulder.
  const point: IAutoMovieVector3 = {
    x: shoulder.x,
    y: shoulder.y - 0.3,
    z: shoulder.z + 0.45,
  };
  const goal: IAutoMovieMotionHumanEffectorGoal = {
    effector: { type: "hand", side: "right" },
    target: world(point),
    align: "contact",
  };
  const props: IAutoMovieMotionHumanReach.IArm<string> = {
    phases,
    side: "right",
    stages: [{ type: "goal", goal, start: "contact", end: "release" }],
    start: "start",
    back: "end",
  };
  const base = AutoMovieMotionHumanBase.entered(context, { phases });
  const display = AutoMovieMotionHumanPosture.prepareDisplay(body);
  const last: number = phases.end * (1 - Number.EPSILON);

  /** The posture a composed act of the part reads at a second. */
  function sampled(part: IAutoMovieMotionHumanPreparedPart): (time: number) => IAutoMovieMotionHumanPosture {
    const read = AutoMovieMotionHumanEvaluator.prepareRead(
      body,
      requireMotionValue(AutoMovieMotionHumanAuthoring.prepareResult(context, { phases, base, parts: [part] })),
    );
    return (time: number) => read(time, [], undefined, context.entry.posture);
  }

  /** The goal 1.3 reaches ahead of the shoulder. */
  function far(): IAutoMovieMotionHumanEffectorGoal {
    const reach: number = requireMotionValue(AutoMovieMotionHumanReach.prepareMeasure(context, {
      limb: "rightArm",
      side: "right",
      target: world(point),
    })(0)).reach;
    return {
      ...goal,
      target: world({ x: shoulder.x, y: shoulder.y, z: shoulder.z + 1.3 * reach }),
    };
  }

  test("writes the arm alone and reports its margin, scatter and shape", () => {
    const part: IAutoMovieMotionHumanPreparedPart = requireMotionValue(reachArm(context, props));
    assert.equal(part.tracks.length, 1);
    const track = part.tracks[0]!;
    assert.ok(track.type === "limb" && track.limb === "rightArm");
    assert.ok(part.defaults.some((use) => use.key === "reach.margin"));
    // A goal with no positional tolerance draws no endpoint scatter.
    assert.ok(!(part.variations ?? []).some((use) => use.key.includes("scatter")));
    const toleranced: IAutoMovieMotionHumanPreparedPart = requireMotionValue(reachArm(context, {
      ...props,
      stages: [
        {
          type: "goal",
          goal: { ...goal, tolerance: { position: { type: "ball", radius: 0.01 } } },
          start: "contact",
          end: "release",
        },
      ],
    }));
    assert.ok(
      (toleranced.variations ?? []).some((use) => use.key.startsWith("reach.hand.scatter")),
    );
    // A named shape adds the right hand's fingers and nothing of the left.
    const shaped: IAutoMovieMotionHumanPreparedPart = requireMotionValue(reachArm(context, { ...props, shape: "flat" }));
    assert.ok(
      shaped.tracks.some((t) => t.type === "joint" && t.bone.startsWith("rightIndex")),
    );
    assert.ok(shaped.tracks.every((t) => t.type !== "joint" || t.bone.startsWith("right")));
  });

  test("lays the palm on the point at the contact and hangs the arm again by the end", () => {
    const read: ReturnType<typeof sampled> = sampled(requireMotionValue(reachArm(context, props)));
    // The palm is read off the displayed pose, never off the part's own goal.
    const surface = prepareFrame(body, "right", "palm", "relaxed");
    const palm: IAutoMovieVector3 = surface(demand.map(display(read(phases.time("contact"))))).point;
    assert.ok(AutoMovieCoreVector3.distance(palm, point) < NEAR);
    const wrist: IAutoMovieVector3 =
      demand.map(display(read(last)))[AutoMovieCoreBoneIndex.rightHand]!.worldPosition;
    const hung: IAutoMovieVector3 = bones[AutoMovieCoreBoneIndex.rightHand]!.worldPosition;
    assert.ok(AutoMovieCoreVector3.distance(wrist, hung) < NEAR);
  });

  test("leans over a stage beyond reach and refuses it without the recourse", () => {
    const beyond: IAutoMovieMotionHumanEffectorGoal = far();
    const leaned = sampled(
      requireMotionValue(reachArm(context, {
        ...props,
        stages: [{ type: "goal", goal: beyond, start: "contact", end: "release" }],
        recourse: ["lean"],
      })),
    );
    const advanced = (time: number): number =>
      demand.map(display(leaned(time)))[AutoMovieCoreBoneIndex.rightUpperArm]!.worldPosition.z;
    // The lean brings the shoulder toward the goal over the hold and back by the end.
    assert.ok(advanced(phases.time("contact")) > shoulder.z);
    assert.ok(advanced(phases.time("release")) > shoulder.z);
    assert.ok(Math.abs(advanced(last) - shoulder.z) < NEAR);

    const refusal: ReturnType<typeof readMotionFinding> = readMotionFinding(
      reachArm(context, {
          ...props,
          stages: [{ type: "goal", goal: beyond, start: "contact", end: "release" }],
          recourse: [],
        }),
    );
    assert.equal(refusal.kind, "reach");
    assert.equal(refusal.axis, "stages[0].goal.target");
  });

  test("a frozen shoulder offset stays in the world while the shoulder leans towards it", (): void => {
    const target: IAutoMovieMotionFrameTarget = {
      type: "offset",
      of: { type: "link", link: "rightUpperArm" },
      axes: "world",
      transform: {
        position: { x: 0, y: -0.3, z: 0.6 },
        rotation: AutoMovieCoreQuaternion.identity(),
      },
    };
    const frozen: IAutoMovieMotionHumanEffectorGoal = {
      ...goal,
      target,
      track: "frozen",
    };
    const stage: IAutoMovieMotionHumanReachGoalStage<string> = {
      type: "goal",
      goal: frozen,
      start: "contact",
      end: "release",
      touch: true,
    };
    const live: ReturnType<typeof reachArm> = reachArm(context, {
      ...props,
      stages: [{ ...stage, goal: { ...frozen, track: "live" } }],
      recourse: ["lean"],
    });
    assert.equal(readMotionFinding(live).kind, "reach");
    const read: ReturnType<typeof sampled> = sampled(requireMotionValue(reachArm(context, {
      ...props,
      stages: [stage],
      recourse: ["lean"],
    })));
    const expected: IAutoMovieVector3 = AutoMovieCoreVector3.add(shoulder, target.transform.position);
    const palm: ReturnType<typeof prepareFrame> = prepareFrame(body, "right", "palm", "relaxed");
    for (const time of [phases.time("release"), phases.time("contact"), phases.time("release")]) {
      const shown: ReturnType<typeof demand.map> = demand.map(display(read(time)));
      assert.ok(shown[AutoMovieCoreBoneIndex.rightUpperArm]!.worldPosition.z > shoulder.z);
      const gap: number = AutoMovieCoreVector3.distance(palm(shown).point, expected);
      assert.ok(gap <= AutoMovieCoreFilmTolerance.SITE, `palm missed the fixed frame by ${gap} m`);
    }
  });

  test("recruits recourse for a between-stroke whose turning endpoint lies beyond reach", () => {
    const beyond: IAutoMovieMotionHumanEffectorGoal = far();
    const strokeStage: IAutoMovieMotionHumanReach.IStage<string> = {
      type: "stroke",
      stroke: { type: "between", from: goal, to: beyond },
      effector: goal.effector,
      count: 2,
      start: "contact",
      end: "release",
    };
    const leaned = sampled(
      requireMotionValue(reachArm(context, {
        ...props,
        stages: [strokeStage],
        recourse: ["rise", "lean"],
      })),
    );
    const advanced = (time: number): number =>
      demand.map(display(leaned(time)))[AutoMovieCoreBoneIndex.rightUpperArm]!.worldPosition.z;
    assert.ok(advanced(phases.time("contact")) > shoulder.z);
    assert.ok(advanced(phases.time("release")) > shoulder.z);
    assert.ok(Math.abs(advanced(last) - shoulder.z) < NEAR);

    const refusal: ReturnType<typeof readMotionFinding> = readMotionFinding(
      reachArm(context, {
          ...props,
          stages: [strokeStage],
          recourse: [],
        }),
    );
    assert.equal(refusal.kind, "reach");
    assert.equal(refusal.axis, "stages[0].stroke.to.target");
  });

  test("refuses no stages and stages out of clock order", () => {
    for (const stages of [
      [],
      [
        { type: "goal", goal, start: "release" },
        { type: "goal", goal, start: "contact" },
      ],
    ] as IAutoMovieMotionHumanReach.IArm<string>["stages"][]) {
      const refusal: ReturnType<typeof readMotionFinding> = readMotionFinding(
        reachArm(context, { ...props, stages }),
      );
      assert.equal(refusal.kind, "parameter");
      assert.equal(refusal.axis, "stages");
    }
  });

  test("passes a lowering deeper than the planted legs allow to the next rung, and names it when none is left", () => {
    // 0.45 m ahead of the shoulder, low enough that only a 25 cm upright
    // crouch would bring it within reach: that crouch takes the shanks past
    // the loaded ankles' dorsiflexion over flat feet, tipping the toes into
    // the floor.
    const reach: number = requireMotionValue(AutoMovieMotionHumanReach.prepareMeasure(context, {
      limb: "rightArm",
      side: "right",
      target: world(point),
      effector: goal.effector,
    })(0)).reach;
    const low: IAutoMovieVector3 = {
      x: shoulder.x,
      y: shoulder.y - 0.25 - Math.sqrt(reach * reach - 0.45 * 0.45),
      z: shoulder.z + 0.45,
    };
    function arm(recourse: IAutoMovieMotionHumanReach.IArm<string>["recourse"]): ReturnType<typeof reachArm> {
      return reachArm(context, {
        ...props,
        stages: [{ type: "goal", goal: { ...goal, target: world(low) }, start: "contact", end: "release" }],
        recourse,
      });
    }
    const refusal: ReturnType<typeof readMotionFinding> = readMotionFinding(arm(["lower"]));
    assert.equal(refusal.kind, "reach");
    assert.equal(refusal.axis, "stages[0].goal.target");
    assert.match(refusal.reason, /a crouch would sink the hips 250 mm, past the \d+ mm the planted (left|right) ankle allows/);
    // With lowering and leaning available, the palm reaches the target while
    // both feet stay planted at contact.
    const bones: IAutoMovieResolvedBones = body.poseResolution.resolveMap(
      display(sampled(requireMotionValue(arm(["lower", "lean"])))(phases.time("contact"))),
    );
    const palm: number = AutoMovieCoreVector3.distance(prepareFrame(body, "right", "palm", "relaxed")(bones).point, low);
    assert.ok(palm < NEAR, `the palm missed by ${palm} m`);
    const standing: IAutoMovieResolvedBones = body.poseResolution.resolveMap(context.entry.pose);
    for (const side of ["left", "right"] as const) {
      const soles: ReturnType<typeof AutoMovieMotionHumanFoot.prepareDisplayedSockets> =
        AutoMovieMotionHumanFoot.prepareDisplayedSockets(body, side);
      const before: ReturnType<typeof soles> = soles(standing);
      for (const [i, socket] of soles(bones).entries()) {
        const moved: number = AutoMovieCoreVector3.distance(socket.point, before[i]!.point);
        assert.ok(moved <= AutoMovieCoreFilmTolerance.REFINEMENT, `the ${side} ${socket.socket} moved ${moved} m`);
      }
    }
  });

  /** A point 0.45 m ahead of the shoulder that an upright crouch `drop` deep brings within reach. */
  function below(drop: number): IAutoMovieVector3 {
    const reach: number = requireMotionValue(AutoMovieMotionHumanReach.prepareMeasure(context, {
      limb: "rightArm",
      side: "right",
      target: world(point),
      effector: goal.effector,
    })(0)).reach;
    return {
      x: shoulder.x,
      y: shoulder.y - drop - Math.sqrt(reach * reach - 0.45 * 0.45),
      z: shoulder.z + 0.45,
    };
  }

  test("holds a lowering two goals share through the later one, keeping each within reach", () => {
    // Each crouch fits over the planted feet; the later goal needs the deeper
    // one, and the crouch the earlier goal recruited stays down until it.
    const first: IAutoMovieVector3 = below(0.05);
    const second: IAutoMovieVector3 = below(0.12);
    const read = sampled(requireMotionValue(reachArm(context, {
      ...props,
      stages: [
        { type: "goal", goal: { ...goal, target: world(first) }, start: "contact" },
        { type: "goal", goal: { ...goal, target: world(second) }, start: "release" },
      ],
      recourse: ["lower"],
    })));
    for (const [instant, target] of [["contact", first], ["release", second]] as const) {
      const bones: IAutoMovieResolvedBones = body.poseResolution.resolveMap(
        display(read(phases.time(instant))),
      );
      const palm: number = AutoMovieCoreVector3.distance(
        prepareFrame(body, "right", "palm", "relaxed")(bones).point,
        target,
      );
      assert.ok(palm < NEAR, `the palm missed the ${instant} goal by ${palm} m`);
    }
  });

  test("keeps the same inclined crouch through two identical low contacts", () => {
    const low = below(0.25);
    const read = sampled(requireMotionValue(reachArm(context, {
      ...props,
      stages: [
        { type: "goal", goal: { ...goal, target: world(low) }, start: "contact" },
        { type: "goal", goal: { ...goal, target: world(low) }, start: "release" },
      ],
      recourse: ["lower", "lean"],
    })));
    const first = read(phases.time("contact"));
    const second = read(phases.time("release"));
    assert.ok(first.root.y < context.entry.posture.root.y);
    assert.ok(AutoMovieCoreVector3.distance(first.root, second.root) <= AutoMovieCoreFilmTolerance.REFINEMENT);
    for (const at of [first, second]) {
      const shown = body.poseResolution.resolveMap(display(at));
      const palm = prepareFrame(body, "right", "palm", "relaxed")(shown);
      assert.ok(AutoMovieCoreVector3.distance(palm.point, low) < NEAR);
    }
  });

  test("checks a high contact on the recovering body even when standing would reach", () => {
    const reach = requireMotionValue(AutoMovieMotionHumanReach.prepareMeasure(context, {
      limb: "rightArm", side: "right", target: world(point), effector: goal.effector,
    })(0)).reach;
    const high = { ...shoulder, z: shoulder.z + reach - 0.0001 };
    const refused = readMotionFinding(reachArm(context, {
      ...props,
      stages: [
        { type: "goal", goal: { ...goal, target: world(below(0.12)) }, start: "contact" },
        { type: "goal", goal: { ...goal, target: world(high) }, start: "release" },
      ],
      recourse: ["lower"],
    }));
    assert.equal(refused.axis, "stages[1].goal.target");
  });

  test("passes a later goal that no crouch shared with an earlier one keeps within reach to the next rung", () => {
    // The later goal lies the arm's reach ahead and 5 cm below the shoulder:
    // a 5 cm crouch alone brings it within reach, and the earlier goal's
    // 12 cm crouch carries the shoulder 7 cm below it, out of reach again.
    const reach: number = requireMotionValue(AutoMovieMotionHumanReach.prepareMeasure(context, {
      limb: "rightArm",
      side: "right",
      target: world(point),
      effector: goal.effector,
    })(0)).reach;
    const level: IAutoMovieVector3 = {
      x: shoulder.x,
      y: shoulder.y - 0.05,
      z: shoulder.z + reach,
    };
    const refusal: ReturnType<typeof readMotionFinding> = readMotionFinding(reachArm(context, {
      ...props,
      stages: [
        { type: "goal", goal: { ...goal, target: world(below(0.12)) }, start: "contact" },
        { type: "goal", goal: { ...goal, target: world(level) }, start: "release" },
      ],
      recourse: ["lower"],
    }));
    assert.equal(refusal.kind, "reach");
    assert.equal(refusal.axis, "stages[1].goal.target");
  });

  /**
   * The entered grip's frame, its normal on +Y and the forward across it on
   * +Z, as a framed goal aligns the hand: a target the arm meets with its own
   * entered hand, a few millimetres beyond its default margin.
   */
  function enteredGrip(): IAutoMovieRigidTransform {
    const frame = prepareFrame(body, "right", "grip", "relaxed")(
      body.poseResolution.resolveMap(context.entry.pose),
    );
    const across: IAutoMovieVector3 = AutoMovieCoreVector3.normalize(
      AutoMovieCoreVector3.subtract(
        frame.forward,
        AutoMovieCoreVector3.scale(frame.normal, AutoMovieCoreVector3.dot(frame.normal, frame.forward)),
      ),
    );
    return {
      position: frame.point,
      rotation: AutoMovieCoreMath.quaternionFromBasis(
        AutoMovieCoreVector3.cross(frame.normal, across),
        frame.normal,
        across,
      ),
    };
  }

  /** A grip goal at a frame at the upright instant, with a ladder of lower alone. */
  function returned(goal: IAutoMovieMotionHumanEffectorGoal): ReturnType<typeof reachArm> {
    return reachArm(context, {
      ...props,
      stages: [{ type: "goal", goal, start: "release" }],
      upright: "release",
      recourse: ["lower"],
    });
  }

  test("meets the entered grip's frame on the risen body with its own entered hand", () => {
    const entered: IAutoMovieRigidTransform = enteredGrip();
    const grip: IAutoMovieMotionHumanEffectorGoal = {
      effector: { type: "hand", side: "right", surface: "grip" },
      target: { type: "world", transform: entered },
    };
    const reach: number = requireMotionValue(AutoMovieMotionHumanReach.prepareMeasure(context, {
      limb: "rightArm",
      side: "right",
      target: grip.target,
      effector: grip.effector,
    })(0)).reach;
    assert.ok(AutoMovieCoreVector3.distance(shoulder, entered.position) > reach, "the entered grip lies beyond the default margin");
    const read = sampled(requireMotionValue(returned(grip)));
    for (let t: number = 0; t <= phases.time("release"); t += 0.1)
      assert.ok(
        Math.abs(read(t).root.y - context.entry.posture.root.y) < 0.001,
        `the body stays upright at ${t} s`,
      );
    const shown = prepareFrame(body, "right", "grip", "relaxed")(
      body.poseResolution.resolveMap(display(read(phases.time("release")))),
    );
    const off: number = AutoMovieCoreVector3.distance(shown.point, entered.position);
    assert.ok(off <= AutoMovieCoreFilmTolerance.REFINEMENT, `the grip lies ${off} m off the entered grip`);
    const turned: number = (AutoMovieCoreVector3.angleBetween(
      shown.normal,
      AutoMovieCoreQuaternion.rotateVector(entered.rotation, { x: 0, y: 1, z: 0 }),
    ) * 180) / Math.PI;
    assert.ok(turned <= AutoMovieCoreFilmTolerance.REFINEMENT_ANGLE, `the grip turns ${turned} degrees off the entered grip`);
  });

  test("meets its own hang place on the risen body with the hand hung as the place holds it", () => {
    // The hang place is the grip socket of the arm hung straight, which no
    // bend of the default margin reaches; the arm hung there already meets
    // it, so the body stays upright and the hand is shown placed and turned
    // as the hung hand.
    const read = sampled(requireMotionValue(returned({
      effector: { type: "hand", side: "right", surface: "grip" },
      target: { type: "place", name: "hang", side: "right" },
    })));
    const root: IAutoMovieVector3 = context.entry.posture.root;
    for (let t: number = 0; t <= phases.time("release"); t += 0.1) {
      const moved: number = AutoMovieCoreVector3.distance(read(t).root, root);
      assert.ok(moved < 0.001, `the root moves ${moved} m at ${t} s`);
    }
    const hung = demand.map(display(
      prepareHumanFrameLimbPlacePosture(context, "hang", "right", "arm", 0)(context.entry.posture),
    ))[AutoMovieCoreBoneIndex.rightHand]!;
    const shown = demand.map(display(read(phases.time("release"))))[AutoMovieCoreBoneIndex.rightHand]!;
    const off: number = AutoMovieCoreVector3.distance(shown.worldPosition, hung.worldPosition);
    assert.ok(off <= AutoMovieCoreFilmTolerance.REFINEMENT, `the hand lies ${off} m off the hung hand`);
    const turned: number =
      (AutoMovieCoreQuaternion.angle(shown.worldRotation, hung.worldRotation) * 180) / Math.PI;
    assert.ok(turned <= AutoMovieCoreFilmTolerance.REFINEMENT_ANGLE, `the hand turns ${turned} degrees off the hung hand`);
  });

  test("refuses the entered grip's point on the risen body with the hand framed otherwise", () => {
    // A world target unturned frames the hand palm-up, a turn the entered hand
    // does not hold: its wrist would lie elsewhere, so the arm does not
    // already meet it, and on the risen body no lowering serves it.
    const refusal: ReturnType<typeof readMotionFinding> = readMotionFinding(returned({
      effector: { type: "hand", side: "right", surface: "grip" },
      target: world(enteredGrip().position),
    }));
    assert.equal(refusal.kind, "reach");
    assert.equal(refusal.axis, "stages[0].goal.target");
  });

  test("refuses the entered grip's frame on the risen body when the goal authors its margin", () => {
    // An authored margin, even the default's own 30 degrees, is the goal's
    // to keep, though the arm already holds the target.
    const refusal: ReturnType<typeof readMotionFinding> = readMotionFinding(returned({
      effector: { type: "hand", side: "right", surface: "grip" },
      target: { type: "world", transform: enteredGrip() },
      margin: { type: "bend", least: 30 },
    }));
    assert.equal(refusal.kind, "reach");
    assert.equal(refusal.axis, "stages[0].goal.target");
  });

  test("refuses a held prop the other hand holds, even at that prop's own frame", () => {
    const resolved: IAutoMovieResolvedBones = body.poseResolution.resolveMap(context.entry.pose);
    const frame: IAutoMovieRigidTransform = {
      position: prepareFrame(body, "left", "grip", "relaxed")(resolved).point,
      rotation: resolved[AutoMovieCoreBoneIndex.leftHand]!.worldRotation,
    };
    const prop: IAutoMovieMotionHumanProp = {
      subject: "load",
      frame,
      points: {},
      shapes: [],
      affordances: [],
    };
    const holding: IAutoMovieMotionHumanActionContext = motionActionContext(body, {}, {
      props: [prop],
      holds: { left: prop.subject },
    });
    const refusal: ReturnType<typeof readMotionFinding> = readMotionFinding(reachArm(holding, {
      ...props,
      stages: [{
        type: "goal",
        goal: {
          effector: { type: "held", prop: prop.subject },
          target: { type: "world", transform: frame },
          align: "frame",
        },
        start: "release",
      }],
      upright: "release",
      recourse: ["lower"],
    }));
    assert.equal(refusal.kind, "affordance");
  });

  describe("a touching stage", () => {
    const tolerant: IAutoMovieMotionHumanEffectorGoal = {
      ...goal,
      tolerance: { position: { type: "ball", radius: 0.01 } },
    };
    const surface = prepareFrameRead(body, "right", "palm", "relaxed");
    const palmDemand = body.poseResolution.prepareBones(surface.requiredBones());

    /** The arm part of one toleranced stage, touching or not. */
    function arm(touch: boolean): IAutoMovieMotionHumanPreparedPart {
      return requireMotionValue(reachArm(context, {
        ...props,
        stages: [
          {
            type: "goal",
            goal: tolerant,
            start: "contact",
            end: "release",
            ...(touch ? { touch: true as const } : {}),
          },
        ],
      }));
    }

    test("is met exactly where a plain goal draws its scatter", () => {
      const plain: IAutoMovieMotionHumanPreparedPart = arm(false);
      const touching: IAutoMovieMotionHumanPreparedPart = arm(true);
      const scatters = (part: IAutoMovieMotionHumanPreparedPart): boolean =>
        (part.variations ?? []).some((use) => use.key.startsWith("reach.hand.scatter"));
      assert.ok(scatters(plain));
      assert.ok(!scatters(touching));
      assert.ok(touching.defaults.some((use) => use.key === "contact.touch"));
      // Within 1 mm, far inside the 1 cm ball the plain goal may use.
      const palm = surface.read(
        palmDemand.map(display(sampled(touching)(phases.time("contact")))),
      );
      assert.ok(AutoMovieCoreVector3.distance(palm.point, point) < 0.001);
    });

    test("reaches a fixed last-key contact from the outgoing translated trunk", () => {
      const contact = surface.read(
        palmDemand.map(display(sampled(arm(true))(phases.time("contact")))),
      );
      // The trunk slides 1 m along +X over the act.
      const outbound: IAutoMovieMotionHumanPreparedPart = preparedMotion.part({
        tracks: [
          {
            type: "root",
            blend: "add",
            start: 0,
            end: phases.end,
            position: preparedCurve.line(phases.end, [0, 0, 0], [1, 0, 0]),
            rotation: preparedCurve.yaw(phases.end, 0),
          },
        ],
      });
      const terminal: IAutoMovieVector3 = AutoMovieCoreVector3.add(contact.point, {
        x: 1,
        y: 0,
        z: 0,
      });
      const stage: IAutoMovieMotionHumanReachGoalStage = {
        type: "goal",
        start: "end",
        touch: true,
        fixedWrist: true,
        goal: {
          effector: { type: "hand", side: "right", surface: "palm" },
          target: {
            type: "world",
            transform: {
              position: terminal,
              rotation: AutoMovieCoreMath.quaternionFromBasis(
                AutoMovieCoreVector3.cross(contact.normal, contact.forward),
                contact.normal,
                contact.forward,
              ),
            },
          },
          freedom: { type: "fixed" },
          margin: { type: "share", share: 1 },
        },
      };
      const staged: IAutoMovieMotionHumanActionContext =
        AutoMovieMotionHumanAuthoring.over(context, [outbound]);
      for (const [base, beneath] of [
        [staged, undefined],
        [context, outbound],
        [staged, outbound],
      ] as const) {
        const fixed: IAutoMovieMotionHumanPreparedPart = requireMotionValue(reachArm(
          base,
          {
            phases, side: "right", start: "start", recourse: [], stages: [stage],
            ...(beneath === undefined ? {} : { beneath }),
          },
        ));
        const read = AutoMovieMotionHumanEvaluator.prepareRead(
          body,
          requireMotionValue(AutoMovieMotionHumanAuthoring.prepareResult(context, { phases, base: outbound, parts: [fixed] })),
        );
        const palm = surface.read(
          palmDemand.map(
            display(
              read(
                AutoMovieCoreMath.adjacentFloat64(phases.end, false),
                [],
                undefined,
                context.entry.posture,
              ),
            ),
          ),
        );
        const limit: number = AutoMovieCoreFilmTolerance.REFINEMENT;
        assert.ok(AutoMovieCoreVector3.distance(palm.point, terminal) <= limit);
        assert.ok(AutoMovieCoreVector3.distance(palm.normal, contact.normal) <= limit);
        assert.ok(AutoMovieCoreVector3.distance(palm.forward, contact.forward) <= limit);
      }

      // A fixed contact cannot replace the continuous entry pose at its own start.
      const coincident: ReturnType<typeof readMotionFinding> = readMotionFinding(
        reachArm(context, {
            phases,
            side: "right",
            start: "start",
            recourse: [],
            stages: [{ ...stage, start: "start" }],
          }),
      );
      assert.equal(coincident.kind, "parameter");
      assert.equal(coincident.axis, "stages");
    });
  });
});

import assert from "node:assert/strict";
import { describe, test } from "vitest";
import {
  AutoMovieArchetypeCannon,
  AutoMovieArchetypeStageCartridgeProp,
  AutoMovieArchetypeStagePrimingWire,
  AutoMovieArchetypeStageRoundProp,
  AutoMovieArchetypeStageSpongeRammer,
} from "@automovie/archetypes";
import { nclose } from "@automovie/config";
import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreEntity,
  AutoMovieCoreQuaternion,
} from "@automovie/core";
import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanMutual,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanSegment,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanAffordance } from "../../primitives/affordance/AutoMovieMotionHumanAffordance";
import { AutoMovieMotionHumanChain } from "../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanHandling } from "../interaction/handling/AutoMovieMotionHumanHandling";
import { AutoMovieMotionHumanObject } from "../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanPerformance } from "../../primitives/human/perform/AutoMovieMotionHumanPerformance";
import { AutoMovieMotionHumanTouch } from "../interaction/touch/AutoMovieMotionHumanTouch";
import { CANNON_FRICTION_PRIMER_WIRE_TRAVEL } from "../../internal/cannon-drill/CANNON_FRICTION_PRIMER_WIRE_TRAVEL";
import { CANNON_VENT_DEPTH } from "../../internal/cannon-drill/CANNON_VENT_DEPTH";
import { humanFixtureBody } from "../../internal/test/motions/humanFixtureBody";
import { motionActionContext } from "../../internal/test/motions/motionActionContext";
import { readMotionFinding } from "../../internal/test/motions/readMotionFinding";
import { requireMotionValue } from "../../internal/test/motions/requireMotionValue";
import { requireArchetypeFixture } from "../../internal/test/requireArchetypeFixture";
import { AutoMovieMotionCannon } from "./AutoMovieMotionCannon";
import { AutoMovieMotionHumanCannon } from "./AutoMovieMotionHumanCannon";

const SECONDS: number = 1e-6;

function outline(
  plan: IAutoMovieMotionHumanPrepared,
): Pick<IAutoMovieMotionHumanPrepared, "end" | "decisive" | "events"> {
  return {
    end: plan.end,
    decisive: plan.decisive,
    events: plan.events.map(({ name, time }) => ({ name, time })),
  };
}

function fieldGunModel() {
  return requireArchetypeFixture(
    AutoMovieArchetypeCannon.create({ kind: "fieldGun" }, 3),
  );
}

function fieldGunProp(
  model = fieldGunModel(),
): IAutoMovieMotionHumanProp {
  return AutoMovieMotionHumanObject.prop("gun", model, {
    at: { x: 0, y: 0, z: 0 },
    yaw: 0,
    fixed: true,
  });
}

function heldProp<P extends object>(
  body: IAutoMovieMotionHumanBody,
  params: P,
  options: {
    gun: IAutoMovieMotionHumanProp;
    held?: IAutoMovieMotionHumanProp;
    carried?: IAutoMovieRigidTransform;
    at: IAutoMovieVector3;
    yaw: number;
  },
): IAutoMovieMotionHumanActionContext<P> {
  return motionActionContext(body, params, {
    at: options.at,
    yaw: options.yaw,
    props: options.held === undefined ? [options.gun] : [options.gun, options.held],
    ...(options.held === undefined
      ? {}
      : {
          holds: { right: options.held.subject },
          carried: {
            right: options.carried ?? {
              position: { x: 0, y: 0, z: 0 },
              rotation: { x: 0, y: 0, z: 0, w: 1 },
            },
          },
        }),
  });
}

describe("AutoMovieMotionHumanCannon template plans", () => {
  test("sponge and ram compose operate insert with withdraw and share exact timing with operate", async () => {
    const body = await humanFixtureBody("m-average");
    const gunModel = fieldGunModel();
    const gun = fieldGunProp(gunModel);
    const muzzlePoint = gunModel.affordance("muzzle").frame.translation;
    const rammerModel = requireArchetypeFixture(
      AutoMovieArchetypeStageSpongeRammer.create(),
    );
    const spongeTipY: number = rammerModel.affordance("sponge").frame.translation.y;
    const rammer = AutoMovieMotionHumanObject.prop("rammer", rammerModel, {
      at: { x: 0.45, y: 1.0, z: muzzlePoint.z + 0.35 },
      yaw: 0,
      fixed: false,
    });
    const boreDepth: number = 0.25;
    const gripOffset: number = 0.35;
    const n1At: IAutoMovieVector3 = { x: 0.45, y: 0, z: muzzlePoint.z + gripOffset };
    const spongeCtx = heldProp(
      body,
      { gun: "gun", rammer: "rammer", depth: boreDepth },
      {
        gun,
        held: rammer,
        carried: {
          position: { x: 0, y: -(spongeTipY - gripOffset), z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
        },
        at: n1At,
        yaw: -90,
      },
    );
    const spongePlan = requireMotionValue(
      AutoMovieMotionHumanCannon.sponge(spongeCtx),
    );
    const expectedSponge = requireMotionValue(
      AutoMovieMotionHumanAffordance.operate({
        ...spongeCtx,
        params: {
          kind: {
            kind: "insert",
            prop: "rammer",
            tip: "sponge",
            into: { kind: "prop", subject: "gun", point: "muzzle" },
            depth: boreDepth,
            withdraw: true,
          },
        },
      }),
    );
    assert.deepStrictEqual(outline(spongePlan), outline(expectedSponge));
    assert.equal(spongePlan.decisive, "strokeEnd");

    const ramCtx = heldProp(
      body,
      { gun: "gun", rammer: "rammer", depth: boreDepth },
      {
        gun,
        held: rammer,
        carried: {
          position: { x: 0, y: -gripOffset, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
        },
        at: n1At,
        yaw: -90,
      },
    );
    const ramPlan = requireMotionValue(AutoMovieMotionHumanCannon.ram(ramCtx));
    const expectedRam = requireMotionValue(
      AutoMovieMotionHumanAffordance.operate({
        ...ramCtx,
        params: {
          kind: {
            kind: "insert",
            prop: "rammer",
            tip: "rammer",
            into: { kind: "prop", subject: "gun", point: "muzzle" },
            depth: boreDepth,
            withdraw: true,
          },
        },
      }),
    );
    assert.deepStrictEqual(outline(ramPlan), outline(expectedRam));
  });

  test("load delegates to putDown socket on muzzle", async () => {
    const body = await humanFixtureBody("m-average");
    const gunModel = fieldGunModel();
    const gun = fieldGunProp(gunModel);
    const muzzleFrame = gunModel.affordance("muzzle").frame;
    const charge = AutoMovieMotionHumanObject.prop(
      "charge",
      requireArchetypeFixture(AutoMovieArchetypeStageCartridgeProp.create()),
      { at: { x: -0.45, y: 1.0, z: muzzleFrame.translation.z }, yaw: 0, fixed: false },
    );
    const loadAt: IAutoMovieVector3 = {
      x: -0.45,
      y: 0,
      z: muzzleFrame.translation.z - 0.16,
    };
    const entryHandRot: IAutoMovieQuaternion = body.poseResolution.resolveMap(
      motionActionContext(body, {}, { at: loadAt, yaw: 90 }).entry.pose,
    )[AutoMovieCoreBoneIndex.rightHand]!.worldRotation;
    const carriedRot: IAutoMovieQuaternion = AutoMovieCoreQuaternion.normalize(
      AutoMovieCoreQuaternion.multiply(
        AutoMovieCoreQuaternion.inverse(entryHandRot),
        muzzleFrame.rotation,
      ),
    );
    const loadCtx = heldProp(
      body,
      { gun: "gun", charge: "charge", hand: "right" as const },
      {
        gun,
        held: charge,
        carried: { position: { x: 0, y: 0, z: 0 }, rotation: carriedRot },
        at: loadAt,
        yaw: 90,
      },
    );
    const loadPlan = requireMotionValue(AutoMovieMotionHumanCannon.load(loadCtx));
    const expectedLoad = requireMotionValue(
      AutoMovieMotionHumanHandling.putDown({
        ...loadCtx,
        params: {
          type: "socket",
          prop: "charge",
          hand: "right",
          onto: { prop: "gun", point: "muzzle" },
        },
      }),
    );
    assert.deepStrictEqual(outline(loadPlan), outline(expectedLoad));
    assert.equal(loadPlan.decisive, "placed");
  });

  test("prime covers, pricks with priming wire, and seats primer on vent", async () => {
    const body = await humanFixtureBody("m-average");
    const gun = fieldGunProp();
    const wire = AutoMovieMotionHumanObject.prop(
      "wire",
      requireArchetypeFixture(AutoMovieArchetypeStagePrimingWire.create()),
      { at: { x: 0.45, y: 1.1, z: -0.6 }, yaw: 0, fixed: false },
    );
    const breechAt: IAutoMovieVector3 = { x: 0.5, y: 0, z: -0.6 };

    // Prick vent
    const prickCtx = heldProp(
      body,
      { kind: "prick" as const, gun: "gun", wire: "wire" },
      { gun, held: wire, at: breechAt, yaw: -90 },
    );
    const prickPlan = requireMotionValue(AutoMovieMotionHumanCannon.prime(prickCtx));
    const expectedPrick = requireMotionValue(
      AutoMovieMotionHumanAffordance.operate({
        ...prickCtx,
        params: {
          kind: {
            kind: "insert",
            prop: "wire",
            tip: "face",
            into: { kind: "prop", subject: "gun", point: "vent" },
            depth: CANNON_VENT_DEPTH,
            withdraw: true,
          },
        },
      }),
    );
    assert.deepStrictEqual(outline(prickPlan), outline(expectedPrick));

    // Cover vent
    const coverCtx = heldProp(
      body,
      { kind: "cover" as const, gun: "gun", hold: 0.6 },
      { gun, at: breechAt, yaw: -90 },
    );
    const coverPlan = requireMotionValue(AutoMovieMotionHumanCannon.prime(coverCtx));
    const expectedCover = requireMotionValue(
      AutoMovieMotionHumanTouch.touch({
        ...coverCtx,
        params: {
          target: { kind: "prop", subject: "gun", point: "vent" },
          kind: "hold",
          effector: "fingertips",
          hold: 0.6,
        },
      }),
    );
    assert.deepStrictEqual(outline(coverPlan), outline(expectedCover));
  });

  test("point elevates via screw knob and traverses via trail handspike", async () => {
    const body = await humanFixtureBody("m-average");
    const model = fieldGunModel();
    const gun = fieldGunProp(model);
    const screwPoint = model.affordance("screw").frame.translation;
    const elevateCtx = heldProp(
      body,
      { kind: "elevate" as const, gun: "gun", turn: 90 },
      {
        gun,
        at: { x: screwPoint.x + 0.35, y: 0, z: screwPoint.z - 0.35 },
        yaw: -45,
      },
    );
    const elevatePlan = requireMotionValue(
      AutoMovieMotionHumanCannon.point(elevateCtx),
    );
    const expectedElevate = requireMotionValue(
      AutoMovieMotionHumanAffordance.operate({
        ...elevateCtx,
        params: {
          kind: {
            kind: "knob",
            at: { kind: "prop", subject: "gun", point: "screw" },
            turn: 90,
          },
        },
      }),
    );
    assert.deepStrictEqual(outline(elevatePlan), outline(expectedElevate));

    const handspikePoint = model.affordance("handspike").frame.translation;
    const traverseCtx = heldProp(
      body,
      { kind: "traverse" as const, gun: "gun", hold: 0.5 },
      {
        gun,
        at: { x: handspikePoint.x + 0.4, y: 0, z: handspikePoint.z - 0.2 },
        yaw: -60,
      },
    );
    const traversePlan = requireMotionValue(
      AutoMovieMotionHumanCannon.point(traverseCtx),
    );
    const expectedTraverse = requireMotionValue(
      AutoMovieMotionHumanTouch.touch({
        ...traverseCtx,
        params: {
          target: { kind: "prop", subject: "gun", point: "handspike" },
          kind: "hold",
          hold: 0.5,
        },
      }),
    );
    assert.deepStrictEqual(outline(traversePlan), outline(expectedTraverse));
  });

  test("pullLanyard draws lanyard slider by friction primer wire travel", async () => {
    const body = await humanFixtureBody("m-average");
    const model = fieldGunModel();
    const gun = fieldGunProp(model);
    const lanyardPoint = model.affordance("lanyard").frame.translation;
    const fireCtx = heldProp(
      body,
      { gun: "gun" },
      {
        gun,
        at: { x: lanyardPoint.x + 0.35, y: 0, z: lanyardPoint.z - 0.35 },
        yaw: -45,
      },
    );
    const firePlan = requireMotionValue(
      AutoMovieMotionHumanCannon.pullLanyard(fireCtx),
    );
    const expectedFire = requireMotionValue(
      AutoMovieMotionHumanAffordance.operate({
        ...fireCtx,
        params: {
          kind: {
            kind: "slider",
            at: { kind: "prop", subject: "gun", point: "lanyard" },
            travel: CANNON_FRICTION_PRIMER_WIRE_TRAVEL,
          },
        },
      }),
    );
    assert.deepStrictEqual(outline(firePlan), outline(expectedFire));
    assert.equal(firePlan.decisive, "strokeEnd");
  });

  test("refuses invalid depth, zero turn, negative hold, and nonpositive lanyard travel", async () => {
    const body = await humanFixtureBody("m-average");
    const gun = fieldGunProp();

    const badDepth = readMotionFinding(
      AutoMovieMotionHumanCannon.sponge(
        heldProp(
          body,
          { gun: "gun", rammer: "rammer", depth: 0 },
          { gun, at: { x: 0.5, y: 0, z: 1.15 }, yaw: -90 },
        ),
      ),
    );
    assert.deepStrictEqual([badDepth.kind, badDepth.axis], ["parameter", "depth"]);

    const badVentDepth = readMotionFinding(
      AutoMovieMotionHumanCannon.prime(
        heldProp(
          body,
          { kind: "prick", gun: "gun", wire: "wire", depth: -0.05 },
          { gun, at: { x: 0.5, y: 0, z: -0.6 }, yaw: -90 },
        ),
      ),
    );
    assert.deepStrictEqual(
      [badVentDepth.kind, badVentDepth.axis],
      ["parameter", "depth"],
    );

    const badCoverHold = readMotionFinding(
      AutoMovieMotionHumanCannon.prime(
        heldProp(
          body,
          { kind: "cover", gun: "gun", hold: -1 },
          { gun, at: { x: 0.5, y: 0, z: -0.6 }, yaw: -90 },
        ),
      ),
    );
    assert.deepStrictEqual(
      [badCoverHold.kind, badCoverHold.axis],
      ["parameter", "hold"],
    );

    const zeroTurn = readMotionFinding(
      AutoMovieMotionHumanCannon.point(
        heldProp(
          body,
          { kind: "elevate", gun: "gun", turn: 0 },
          { gun, at: { x: 0.35, y: 0, z: -1.0 }, yaw: -45 },
        ),
      ),
    );
    assert.deepStrictEqual([zeroTurn.kind, zeroTurn.axis], ["parameter", "turn"]);

    const badTravel = readMotionFinding(
      AutoMovieMotionHumanCannon.pullLanyard(
        heldProp(
          body,
          { gun: "gun", travel: 0 },
          { gun, at: { x: 0.35, y: 0, z: -4.6 }, yaw: -45 },
        ),
      ),
    );
    assert.deepStrictEqual(
      [badTravel.kind, badTravel.axis],
      ["parameter", "travel"],
    );
  });

  test("crew mutual maps all five stations and composeDrill interlocks cues with carriage recoil and shot", async () => {
    const crew: IAutoMovieMotionHumanMutual<
      AutoMovieMotionHumanCannon.ICrewParams,
      AutoMovieMotionHumanCannon.CrewRole
    > = AutoMovieMotionHumanCannon.crew();
    assert.deepStrictEqual(crew.roles, [
      "n1",
      "n2",
      "n3",
      "gunner",
      "n4",
    ]);
    const cast = {
      n1: "c1",
      n2: "c2",
      n3: "c3",
      gunner: "cg",
      n4: "c4",
    } as const;
    assert.equal(
      crew.act(
        "n1",
        { gun: "gun", rammer: "rammer", charge: "charge", wire: "wire", boreAct: "ram" },
        cast,
      ).name,
      "ram",
    );
    assert.equal(
      crew.act(
        "n4",
        { gun: "gun", rammer: "rammer", charge: "charge", wire: "wire" },
        cast,
      ).name,
      "pullLanyard",
    );

    assert.throws(() =>
      AutoMovieMotionHumanCannon.composeDrill({
        chains: {
          n1: AutoMovieMotionHumanChain.subject("dup"),
          n2: AutoMovieMotionHumanChain.subject("dup"),
          n3: AutoMovieMotionHumanChain.subject("c3"),
          gunner: AutoMovieMotionHumanChain.subject("cg"),
          n4: AutoMovieMotionHumanChain.subject("c4"),
        },
        scene: { gun: "gun", rammer: "rammer", charge: "charge", wire: "wire" },
      }),
    );

    // Full cued 5-man drill against fieldGun, verifying shared event cue ordering and recoil/shot handoff.
    const body = await humanFixtureBody("m-average");
    const gunModel = fieldGunModel();
    const gun = fieldGunProp(gunModel);
    const muzzlePoint = gunModel.affordance("muzzle").frame.translation;
    const ventPoint = gunModel.affordance("vent").frame.translation;
    const screwPoint = gunModel.affordance("screw").frame.translation;
    const lanyardPoint = gunModel.affordance("lanyard").frame.translation;
    const rammerModel = requireArchetypeFixture(
      AutoMovieArchetypeStageSpongeRammer.create(),
    );
    const shaftMidY: number = rammerModel.affordance("shaft").frame.translation.y;
    const rammer: IAutoMovieMotionHumanProp = {
      ...AutoMovieMotionHumanObject.prop("rammer", rammerModel, {
        at: { x: 0.45, y: 1.0, z: muzzlePoint.z + shaftMidY },
        yaw: 0,
        fixed: false,
      }),
      held: { subject: "n1", side: "right", site: "shaft" },
    };
    const charge: IAutoMovieMotionHumanProp = {
      ...AutoMovieMotionHumanObject.prop(
        "charge",
        requireArchetypeFixture(AutoMovieArchetypeStageCartridgeProp.create()),
        { at: { x: -0.45, y: 1.0, z: muzzlePoint.z }, yaw: 0, fixed: false },
      ),
      held: { subject: "n2", side: "right", site: "grip" },
    };
    const wire: IAutoMovieMotionHumanProp = {
      ...AutoMovieMotionHumanObject.prop(
        "wire",
        requireArchetypeFixture(AutoMovieArchetypeStagePrimingWire.create()),
        { at: { x: 0.45, y: 1.1, z: ventPoint.z }, yaw: 0, fixed: false },
      ),
      held: { subject: "n3", side: "right", site: "grip" },
    };

    const drill = AutoMovieMotionHumanCannon.composeDrill({
      chains: {
        n1: AutoMovieMotionHumanChain.subject("n1"),
        n2: AutoMovieMotionHumanChain.subject("n2"),
        n3: AutoMovieMotionHumanChain.subject("n3"),
        gunner: AutoMovieMotionHumanChain.subject("gunner"),
        n4: AutoMovieMotionHumanChain.subject("n4"),
      },
      scene: {
        gun: "gun",
        rammer: "rammer",
        charge: "charge",
        wire: "wire",
        boreDepth: 0.25,
        layTurn: 90,
      },
    });

    const performance = new AutoMovieMotionHumanPerformance({
      seed: "cannon-crew-unit",
      props: [gun, rammer, charge, wire],
      performers: [
        {
          subject: "n1",
          body,
          at: { x: 0.45, y: 0, z: muzzlePoint.z + shaftMidY + 0.12 },
          yaw: -90,
          proficiency: { type: "level", level: "trained" },
        },
        {
          subject: "n2",
          body,
          at: { x: -0.45, y: 0, z: muzzlePoint.z - 0.16 },
          yaw: 90,
          proficiency: { type: "level", level: "trained" },
        },
        {
          subject: "n3",
          body,
          at: { x: 0.45, y: 0, z: ventPoint.z + 0.16 },
          yaw: -90,
          proficiency: { type: "level", level: "trained" },
        },
        {
          subject: "gunner",
          body,
          at: { x: screwPoint.x + 0.35, y: 0, z: screwPoint.z - 0.35 },
          yaw: -45,
          proficiency: { type: "level", level: "trained" },
        },
        {
          subject: "n4",
          body,
          at: { x: lanyardPoint.x + 0.35, y: 0, z: lanyardPoint.z - 0.35 },
          yaw: -45,
          proficiency: { type: "level", level: "trained" },
        },
      ],
      composition: drill.node,
    });

    assert.deepStrictEqual(performance.errors, []);

    const byAnchor = (
      subject: string,
      anchor: string,
    ): IAutoMovieMotionHumanSegment => {
      const found: IAutoMovieMotionHumanSegment | undefined = performance
        .segments(subject)
        .find((segment: IAutoMovieMotionHumanSegment): boolean => segment.id === anchor);
      assert.ok(found !== undefined, `missing segment ${anchor} on ${subject}`);
      return found;
    };
    const eventTime = (
      subject: string,
      anchor: string,
      event: string,
    ): number => {
      const seg: IAutoMovieMotionHumanSegment = byAnchor(subject, anchor);
      const ev: IAutoMovieMotionEvent | undefined = seg.motion.events.find(
        (e: IAutoMovieMotionEvent): boolean => e.name === event,
      );
      assert.ok(ev !== undefined, `missing event ${event} on ${anchor}`);
      return seg.offset + ev.time;
    };

    const spongeRelax: number = eventTime("n1", "cannon-sponge", "relax");
    const loadStart: number = byAnchor("n2", "cannon-load").offset;
    const loadEnd: number = byAnchor("n2", "cannon-load").end;
    const ramStart: number = byAnchor("n1", "cannon-ram").offset;
    const ramRelax: number = eventTime("n1", "cannon-ram", "relax");
    const primeStart: number = byAnchor("n3", "cannon-prime").offset;
    const primeRelax: number = eventTime("n3", "cannon-prime", "relax");
    const pointStart: number = byAnchor("gunner", "cannon-point").offset;
    const pointRelax: number = eventTime("gunner", "cannon-point", "relax");
    const fireStart: number = byAnchor("n4", "cannon-fire").offset;
    const fireIgnition: number = eventTime("n4", "cannon-fire", "strokeEnd");

    assert.ok(nclose(loadStart, spongeRelax, SECONDS));
    assert.ok(nclose(ramStart, loadEnd, SECONDS));
    assert.ok(nclose(primeStart, ramRelax, SECONDS));
    assert.ok(nclose(pointStart, primeRelax, SECONDS));
    assert.ok(nclose(fireStart, pointRelax, SECONDS));
    assert.ok(fireIgnition > fireStart);

    // Handoff ignition instant directly to carriage recoil and bouncing round shot.
    const recoilPlan = AutoMovieMotionCannon.recoil({
      entity: AutoMovieCoreEntity.fromModel(gunModel),
      placement: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      recoil: AutoMovieArchetypeCannon.recoil(gunModel, fireIgnition),
    });
    assert.equal(recoilPlan.success, true);
    assert.ok(nclose(recoilPlan.value.start, fireIgnition, 1e-12));

    const round = AutoMovieCoreEntity.fromModel(
      requireArchetypeFixture(
        AutoMovieArchetypeStageRoundProp.create({ model: "sixPounder" }),
      ),
    );
    const shotPlan = AutoMovieMotionCannon.shot({
      entity: round,
      placement: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      launch: requireArchetypeFixture(AutoMovieArchetypeCannon.launch(gunModel)),
      start: fireIgnition,
      duration: 2.0,
      ground: { height: 0, restitution: 0.5 },
    });
    assert.equal(shotPlan.success, true);
    assert.ok(nclose(shotPlan.value.start, fireIgnition, 1e-12));
    assert.ok(shotPlan.value.bounces.length >= 1);
  });
});

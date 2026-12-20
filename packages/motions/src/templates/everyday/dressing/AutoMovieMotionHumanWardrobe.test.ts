import { AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import assert from "node:assert/strict";
import {
  AutoMovieArchetypeFingerRing,
  AutoMovieArchetypeHandcuffs,
  AutoMovieArchetypeStageJacket,
} from "@automovie/archetypes";
import { nclose } from "@automovie/config";

import type {
  AutoMovieHumanoidBone,
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDress,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanPropReader,
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { describe, test } from "vitest";

import {
  AutoMovieMotionHumanFrame,
  AutoMovieMotionHumanObject,
  AutoMovieMotionHumanWardrobe,
} from "../../../index";
import { ZERO } from "../../../internal/reference-frames/ZERO";
import { humanFixtureBody } from "../../../internal/test/motions/humanFixtureBody";
import { motionActionContext } from "../../../internal/test/motions/motionActionContext";
import { readMotionFinding } from "../../../internal/test/motions/readMotionFinding";
import { requireMotionValue } from "../../../internal/test/motions/requireMotionValue";
import { syntheticHumanPlan } from "../../../internal/test/motions/synthetic/syntheticHumanPlan";
import { requireArchetypeFixture } from "../../../internal/test/requireArchetypeFixture";

const ONE = { x: 1, y: 1, z: 1 };
const IDENTITY = { x: 0, y: 0, z: 0, w: 1 };

function eventTime(motion: IAutoMovieMotionHumanPrepared, name: string): number {
  const event = motion.events.find((candidate) => candidate.name === name);
  assert.ok(event, `missing event ${name}`);
  return event.time;
}

describe("AutoMovieMotionHumanWardrobe", () => {
  test("prepareJacketSeat declares a collar placement on the chosen hand and instants", () => {
    const seat = AutoMovieMotionHumanWardrobe.prepareJacketSeat({
      prop: "jacket",
      hand: "left",
      start: "ready",
      worn: "on",
      end: "recovered",
    });
    assert.ok(seat.type === "custodyPlace");
    assert.equal(seat.props.prop, "jacket");
    assert.equal(seat.props.side, "left");
    assert.equal(seat.props.start, "ready");
    assert.equal(seat.props.time, "on");
    assert.equal(seat.props.end, "recovered");
    assert.equal(seat.props.via, "wear");
    assert.equal(seat.props.target.type, "wear");
    assert.deepEqual(seat.props.target.on, { type: "link", link: "chest" });
    assert.equal(seat.props.target.seat?.type, "offset");
    const defaultHand = AutoMovieMotionHumanWardrobe.prepareJacketSeat({
      prop: "coat",
      start: "a",
      worn: "b",
      end: "c",
    });
    assert.ok(defaultHand.type === "sided");
    assert.deepEqual(defaultHand.by, { type: "holder", prop: "coat" });
    assert.ok(defaultHand.right.type === "custodyPlace");
    assert.equal(defaultHand.right.props.time, "b");
    assert.notDeepEqual(defaultHand, seat, "prop, hand and instants change the placement");
  });

  test("dressHat and dressGlasses transfer a held prop to the head at stroke", async () => {
    const body = await humanFixtureBody("m-average");

    function headwear(
      item: IAutoMovieMotionHumanDress.Item,
      side: AutoMovieHumanSide,
    ): IAutoMovieMotionHumanProp {
      const context = motionActionContext(body, {});
      const link: AutoMovieHumanoidBone = `${side}Hand`;
      const hand: IAutoMovieRigidTransform = requireMotionValue(
        AutoMovieMotionHumanFrame.prepareAt(context, {
          target: { type: "link", link },
        })(0),
      );
      const hat: boolean = item === "hat";
      const wear: IAutoMovieAffordance = {
        id: "wear",
        kind: "socket",
        frame: {
          translation: hat ? { x: 0, y: 0.1, z: 0 } : ZERO,
          rotation: hat
            ? { x: 1, y: 0, z: 0, w: 0 }
            : { x: -Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 },
          scale: ONE,
        },
        extent: null,
      };
      return {
        subject: item,
        frame: {
          position: {
            x: hand.position.x + (side === "right" ? 0.12 : -0.02),
            y: hand.position.y + 0.14,
            z: hand.position.z + 0.1,
          },
          rotation: IDENTITY,
        },
        points: {},
        affordances: [wear],
        shapes: hat
          ? [
              {
                id: "brim",
                material: "felt",
                kind: "box",
                transform: { position: ZERO, rotation: IDENTITY },
                halfExtents: { x: 0.14, y: 0.002, z: 0.14 },
              },
            ]
          : [],
      };
    }

    for (const [item, hand, region] of [
      ["hat", "right", "crown"],
      ["glasses", "left", "noseBridge"],
    ] as const) {
      const prop = headwear(item, hand);
      const options = {
        props: [prop],
        holds: { [hand]: prop.subject },
        seed: "headwear",
      };
      const params = { prop: prop.subject };
      const prepare =
        item === "hat"
          ? AutoMovieMotionHumanWardrobe.dressHat
          : AutoMovieMotionHumanWardrobe.dressGlasses;
      const motion: IAutoMovieMotionHumanPrepared = requireMotionValue(
        prepare(motionActionContext(body, params, options)),
      );
      assert.equal(motion.family, "dress");
      assert.equal(motion.decisive, "stroke");
      const ready = eventTime(motion, "ready");
      const stroke = eventTime(motion, "stroke");
      const relax = eventTime(motion, "relax");
      assert.ok(0 < ready && ready <= stroke && stroke < relax && relax < motion.end);
      assert.equal(
        eventTime(motion, "strokeStart"),
        ready,
        "strokeStart and ready share the held-up cue",
      );
      const grip = motion.contacts.find(
        (contact) =>
          contact.kind === "grip" &&
          contact.part === `${hand}Hand` &&
          contact.support.kind === "prop" &&
          contact.support.subject === prop.subject,
      );
      assert.ok(grip, "the carrying hand holds the prop before transfer");
      assert.ok(nclose(grip.end * motion.end, stroke, 1e-6));
      assert.ok(nclose(grip.start, 0, 1e-6));
      assert.equal(motion.wears.length, 1);
      const wear = motion.wears[0]!;
      assert.equal(wear.prop, prop.subject);
      assert.equal(wear.bone, body.surfaces.regions[region]?.bone);
      assert.ok(nclose(wear.start * motion.end, stroke, 1e-6));
      for (const family of ["stand", "walk"] as const)
        assert.equal(motion.interrupts[family]?.[0]?.window.start, "relax");
      const unheld = readMotionFinding(
        prepare(
          motionActionContext(body, params, { ...options, holds: {} }),
        ),
      );
      assert.equal(unheld.kind, "participant");
    }
  });

  test("wardrobe drives the zip both ways and refuses an occupied or undeclared hand", async () => {
    const body = await humanFixtureBody("m-average");

    function zipContext(
      kind: AutoMovieMotionHumanWardrobe.IZip["kind"],
      side: AutoMovieHumanSide,
    ): IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanWardrobe.IZip> {
      const position: IAutoMovieVector3 = {
        x: side === "left" ? 0.3 : -0.3,
        y: 1.1,
        z: 0.35,
      };
      const slider: IAutoMovieAffordance = {
        id: "zip",
        kind: "slider",
        extent: null,
        parts: ["pull"],
        travel: 0.12,
        frame: { translation: position, rotation: IDENTITY, scale: ONE },
      };
      const pull: IAutoMoviePhysicalShape = {
        id: "pull",
        kind: "box",
        material: "steel",
        transform: { position, rotation: IDENTITY },
        halfExtents: { x: 0.008, y: 0.012, z: 0.002 },
      };
      const prop: IAutoMovieMotionHumanProp = {
        subject: "jacket",
        frame: { position: ZERO, rotation: IDENTITY },
        points: {
          zip: {
            point: { ...position, y: position.y + 0.05 },
            normal: { x: 0, y: 1, z: 0 },
          },
        },
        affordances: [slider],
        shapes: [pull],
        articulate: ({ zip = 0 } = {}) => {
          const translation = { ...position, y: position.y + zip };
          return {
            affordances: [{ ...slider, frame: { ...slider.frame, translation } }],
            shapes: [
              { ...pull, transform: { ...pull.transform, position: translation } },
            ],
          };
        },
      };
      const neutral = motionActionContext<
        AutoMovieMotionHumanWardrobe.IZip
      >(
        body,
        { kind, prop: prop.subject, side },
        { props: [prop] },
      );
      const reader: IAutoMovieMotionHumanPropReader = {
        ...neutral.prop(prop.subject),
        state: () => ({ zip: 0.05 }),
      };
      return {
        ...neutral,
        prop: (subject: string) =>
          subject === prop.subject ? reader : neutral.prop(subject),
      };
    }

    function curveValue(
      curve: { coefficients: readonly number[] },
      elapsed: number,
    ): number {
      return curve.coefficients.reduce(
        (sum, coefficient, power) => sum + coefficient * elapsed ** power,
        0,
      );
    }

    for (const [kind, side, endpoint] of [
      ["openZip", "left", 0],
      ["closeZip", "right", 0.12],
    ] as const) {
      const context = zipContext(kind, side);
      const motion: IAutoMovieMotionHumanPrepared = requireMotionValue(
        AutoMovieMotionHumanWardrobe.wardrobe(context),
      );
      assert.equal(motion.family, "wardrobe");
      assert.equal(motion.decisive, "strokeEnd");
      const grip = eventTime(motion, "zipHeld");
      const release = eventTime(motion, "strokeEnd");
      assert.ok(0 < grip && grip < release && release < motion.end);
      assert.ok(nclose(eventTime(motion, "drive"), grip, 1e-6));
      assert.ok(nclose(eventTime(motion, "driven"), release, 1e-6));
      assert.ok(nclose(eventTime(motion, "relax"), motion.end, 1e-6));
      assert.equal(motion.drives.length, 1);
      const drive = motion.drives[0]!;
      assert.equal(drive.prop, "jacket");
      assert.equal(drive.articulation, "zip");
      assert.ok(nclose(curveValue(drive.travel, 0), 0.05, 1e-6));
      assert.ok(
        nclose(
          curveValue(drive.travel, release - grip),
          endpoint,
          1e-6,
        ),
        `${kind} reaches ${endpoint} at strokeEnd`,
      );
      const claim = motion.claims.find((candidate) => candidate.site === "zip");
      assert.ok(claim);
      assert.equal(claim.holder.effector, `${side}Hand`);
      assert.equal(claim.role, "grip");
    }
  });

  test("wardrobe refuses an occupied hand, a supporting hand and an undeclared zip", async () => {
    const body = await humanFixtureBody("m-average");

    function zipContext(
      kind: AutoMovieMotionHumanWardrobe.IZip["kind"],
      side: AutoMovieHumanSide,
    ): IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanWardrobe.IZip> {
      const position: IAutoMovieVector3 = {
        x: side === "left" ? 0.3 : -0.3,
        y: 1.1,
        z: 0.35,
      };
      const slider: IAutoMovieAffordance = {
        id: "zip",
        kind: "slider",
        extent: null,
        parts: ["pull"],
        travel: 0.12,
        frame: { translation: position, rotation: IDENTITY, scale: ONE },
      };
      const pull: IAutoMoviePhysicalShape = {
        id: "pull",
        kind: "box",
        material: "steel",
        transform: { position, rotation: IDENTITY },
        halfExtents: { x: 0.008, y: 0.012, z: 0.002 },
      };
      const prop: IAutoMovieMotionHumanProp = {
        subject: "jacket",
        frame: { position: ZERO, rotation: IDENTITY },
        points: {
          zip: {
            point: { ...position, y: position.y + 0.05 },
            normal: { x: 0, y: 1, z: 0 },
          },
        },
        affordances: [slider],
        shapes: [pull],
        articulate: ({ zip = 0 } = {}) => {
          const translation = { ...position, y: position.y + zip };
          return {
            affordances: [
              { ...slider, frame: { ...slider.frame, translation } },
            ],
            shapes: [
              {
                ...pull,
                transform: { ...pull.transform, position: translation },
              },
            ],
          };
        },
      };
      return motionActionContext<AutoMovieMotionHumanWardrobe.IZip>(
        body,
        { kind, prop: prop.subject, side },
        { props: [prop] },
      );
    }

    const context = zipContext("closeZip", "right");
    const missing = readMotionFinding(
      AutoMovieMotionHumanWardrobe.wardrobe({
        ...context,
        prop: (subject: string) => {
          const reader = context.prop(subject);
          return { ...reader, prop: { ...reader.prop, affordances: [] } };
        },
      }),
    );
    assert.equal(missing.kind, "affordance");
    assert.equal(missing.path, "operands[0].props.mechanism.travel");
    const supporting = readMotionFinding(
      AutoMovieMotionHumanWardrobe.wardrobe({
        ...context,
        entry: {
          ...context.entry,
          supports: [
            ...context.entry.supports,
            {
              part: "rightHand",
              kind: "bear",
              support: { kind: "ground" },
            },
          ],
        },
      }),
    );
    assert.equal(supporting.kind, "affordance");
    assert.equal(supporting.path, "require.free[0]");
    const occupied = readMotionFinding(
      AutoMovieMotionHumanWardrobe.wardrobe({
        ...context,
        entry: { ...context.entry, holds: { right: "other" } },
      }),
    );
    assert.equal(occupied.kind, "affordance");
    assert.equal(occupied.path, "require.free[0]");
  });

  test("dressPartner, bindPartner and coatPartner reach the partner region and transfer on their cue", async () => {
    const body = await humanFixtureBody("m-average");
    const recipient = await humanFixtureBody("m-average");
    function partnerAt(z: number, yaw: number = 0) {
      const partnerEntry = motionActionContext(recipient, {}, {
        subject: "b",
        at: { x: 0, y: 0, z },
        yaw,
      });
      return {
        subject: "b",
        body: recipient,
        plan: syntheticHumanPlan({
          duration: 3,
          posture: partnerEntry.entry.posture,
        }),
      };
    }
    const partner = partnerAt(0.4);
    function partnerOptions(
      prop: IAutoMovieMotionHumanProp,
      other: typeof partner = partner,
      carried: IAutoMovieRigidTransform = {
        position: ZERO,
        rotation: IDENTITY,
      },
    ) {
      return {
        props: [prop],
        holds: { right: prop.subject },
        carried: { right: carried },
        partners: [other],
      };
    }

    const ring = AutoMovieMotionHumanObject.prop(
      "ring",
      requireArchetypeFixture(AutoMovieArchetypeFingerRing.create()),
      { at: { x: 0, y: 1, z: 0 }, yaw: 910 },
    );
    const dressed = requireMotionValue(
      AutoMovieMotionHumanWardrobe.dressPartner(
        motionActionContext<
          MapMotionDressPartner
        >(
          body,
          {
            prop: ring.subject,
            partner: "b",
            region: "handBackRight",
            point: "wear",
            hold: "beat",
            side: "right",
          },
          partnerOptions(ring),
        ),
      ),
    );
    assert.equal(dressed.decisive, "stroke");
    assert.ok(eventTime(dressed, "stroke") < eventTime(dressed, "relax"));
    assert.ok(dressed.wears.some(({ prop }) => prop === ring.subject));
    assert.ok(
      dressed.contacts.some(
        ({ part, kind, support, start, end }) =>
          part === "rightHand" &&
          kind === "grip" &&
          support.kind === "prop" &&
          support.subject === ring.subject &&
          start < end,
      ),
      "the dressing hand carries the ring before its wear",
    );
    const unheldRing = readMotionFinding(
      AutoMovieMotionHumanWardrobe.dressPartner(
        motionActionContext<MapMotionDressPartner>(
          body,
          {
            prop: ring.subject,
            partner: "b",
            region: "handBackRight",
            point: "wear",
          },
          { props: [ring], partners: [partner] },
        ),
      ),
    );
    assert.equal(unheldRing.kind, "affordance");

    const cuffs = AutoMovieMotionHumanObject.prop(
      "cuffs",
      requireArchetypeFixture(AutoMovieArchetypeHandcuffs.create()),
      { at: { x: 0, y: 1, z: 0 }, yaw: 0 },
    );
    const bound = requireMotionValue(
      AutoMovieMotionHumanWardrobe.bindPartner(
        motionActionContext<MapMotionBindPartner>(
          body,
          {
            prop: cuffs.subject,
            partner: "b",
            region: "wristRight",
            point: "wear",
            side: "right",
            link: { type: "region", region: "wristLeft", slack: 0.12 },
          },
          partnerOptions(cuffs),
        ),
      ),
    );
    assert.equal(bound.decisive, "stroke");
    assert.ok(bound.wears.some(({ prop }) => prop === cuffs.subject));
    assert.ok(
      bound.contacts.length > 0,
      "the binding plan carries contacts for the restraint and the bound regions",
    );
    const missingPartner = motionActionContext<MapMotionBindPartner>(
      body,
      {
        prop: cuffs.subject,
        partner: "missing",
        region: "wristRight",
        point: "wear",
        link: { type: "region", region: "wristLeft", slack: 0.12 },
      },
      partnerOptions(cuffs),
    );
    assert.ok(
      !AutoMovieMotionHumanWardrobe.bindPartner(missingPartner).success,
      "a binding to an absent partner is refused",
    );

    const stock = AutoMovieMotionHumanObject.prop(
      "jacket",
      requireArchetypeFixture(
        AutoMovieArchetypeStageJacket.create({
          id: "jacket",
          width: 0.39,
          depth: 0.3,
          length: 0.48,
          sleeveWidth: 0.19,
          sleeveLength: 0.04,
          zipTravel: 0.15,
        }),
      ),
      { at: { x: 0, y: 1, z: 0 }, yaw: 0 },
    );
    const jacket = stock;
    const coatPartner = partnerAt(0.5);
    const backCollar = jacket.affordances!.find(
      ({ id }) => id === "backCollar",
    )!;
    const jacketCarried = AutoMovieGeometryRigidTransform.prepareParent({
      position: backCollar.frame.translation,
      rotation: backCollar.frame.rotation,
    })({ position: ZERO, rotation: IDENTITY });
    const coated = requireMotionValue(
      AutoMovieMotionHumanWardrobe.coatPartner(
        motionActionContext<MapMotionCoatPartner>(
          body,
          {
            prop: jacket.subject,
            partner: "b",
            hand: "right",
            hold: 0.5,
          },
          partnerOptions(jacket, coatPartner, jacketCarried),
        ),
      ),
    );
    assert.equal(coated.decisive, "jacketWorn");
    const collarReady = eventTime(coated, "collarReady");
    const worn = eventTime(coated, "jacketWorn");
    const relax = eventTime(coated, "relax");
    assert.ok(collarReady < worn && worn < relax);
    const jacketWear = coated.wears.find(
      ({ prop }) => prop === jacket.subject,
    );
    assert.ok(jacketWear);
    assert.ok(nclose(jacketWear.start * coated.end, worn, 1e-6));
    const unheldJacket = readMotionFinding(
      AutoMovieMotionHumanWardrobe.coatPartner(
        motionActionContext<MapMotionCoatPartner>(
          body,
          { prop: jacket.subject, partner: "b", hand: "right", hold: 0.5 },
          { props: [jacket], partners: [coatPartner] },
        ),
      ),
    );
    assert.equal(unheldJacket.kind, "affordance");
  });
});

type MapMotionDressPartner = Parameters<
  typeof AutoMovieMotionHumanWardrobe.dressPartner
>[0]["params"];
type MapMotionBindPartner = Parameters<
  typeof AutoMovieMotionHumanWardrobe.bindPartner
>[0]["params"];
type MapMotionCoatPartner = Parameters<
  typeof AutoMovieMotionHumanWardrobe.coatPartner
>[0]["params"];

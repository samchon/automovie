import { AutoMovieArchetypeCannon, AutoMovieArchetypeStageCartridgeProp, AutoMovieArchetypeStagePrimingWire, AutoMovieArchetypeStageSpongeRammer } from "@automovie/archetypes";
import type { IAutoMovieMotionHumanProp } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { requireArchetypeFixture } from "../../internal/object-affordances/requireArchetypeFixture";
import { checkMotionFeatureCase } from "../../executable/cases/feature/checkMotionFeatureCase";
import type { IMotionFeatureCase } from "../../executable/cases/feature/IMotionFeatureCase";
import { AutoMovieMotionHumanChain } from "../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanObject } from "../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanEveryday } from "../everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanHandling } from "../interaction/handling/AutoMovieMotionHumanHandling";
import { AutoMovieMotionHumanCannon } from "./AutoMovieMotionHumanCannon";

const GUN = requireArchetypeFixture(
  AutoMovieArchetypeCannon.create({ kind: "fieldGun", id: "gun" }),
);
const GUN_AT_ORIGIN: IAutoMovieMotionHumanProp = AutoMovieMotionHumanObject.prop(
  "gun",
  GUN,
  { at: { x: 0, y: 0, z: 0 }, yaw: 0 },
);

/** World metres of one of the gun's affordances at the origin. */
function site(id: AutoMovieArchetypeCannon.Affordance): {
  x: number;
  y: number;
  z: number;
} {
  return { ...GUN.affordance(id).frame.translation };
}

/** A performer standing `distance` from a point on the given side, facing it. */
function facing(
  point: { x: number; y: number; z: number },
  dx: number,
  dz: number,
): { at: { x: number; y: number; z: number }; yaw: number } {
  return {
    at: { x: point.x + dx, y: 0, z: point.z + dz },
    yaw: (Math.atan2(-dx, -dz) * 180) / Math.PI,
  };
}

/** A prop held at a performer's working height in front of them. */
function inReach(
  subject: string,
  model: Parameters<typeof AutoMovieMotionHumanObject.prop>[1],
  stand: { at: { x: number; y: number; z: number }; yaw: number },
  side: number = 0.25,
): IAutoMovieMotionHumanProp {
  const yaw: number = (stand.yaw * Math.PI) / 180;
  return AutoMovieMotionHumanObject.prop(subject, model, {
    at: {
      x: stand.at.x + Math.sin(yaw) * 0.35 - Math.cos(yaw) * side,
      y: 0.9,
      z: stand.at.z + Math.cos(yaw) * 0.35 + Math.sin(yaw) * side,
    },
    yaw: stand.yaw,
  });
}

/** Events of a template in order; every one must exist. */
function at(
  action: string,
  ...events: string[]
): IMotionFeatureCase.IEvent[] {
  return events.map((event) => ({
    type: "event",
    subject: "a",
    event,
    action,
  }));
}

/** The grip of a held implement in the right hand during a window. */
function held(prop: string, from: string, to: string, action: string): IMotionFeatureCase["promises"][number] {
  return {
    type: "contact",
    part: "rightHand",
    kind: "grip",
    with: prop,
    open: true,
    during: { type: "between", from: at(action, from)[0]!, to: at(action, to)[0]! },
  };
}

const STAND = {
  name: "stand",
  template: AutoMovieMotionHumanEveryday.stand,
  params: { hold: 0.3 },
} as const;

/** One bore action: the held staff enters the muzzle on the clock and stays held. */
function bore(kind: "sponge" | "ram"): IMotionFeatureCase {
  const muzzle = site("muzzle");
  const stand = facing(muzzle, 0.25, 0.25);
  const rammer = requireArchetypeFixture(
    AutoMovieArchetypeStageSpongeRammer.create({ id: "rammer" }),
  );
  const action = kind;
  const tip = kind === "sponge" ? "sponge" : "rammer";
  return {
    name: `cannon-${kind}`,
    performers: [{ subject: "a", body: "m-average", ...stand }],
    props: [
      GUN_AT_ORIGIN,
      inReach("rammer", rammer, stand, 0),
    ],
    composition: AutoMovieMotionHumanChain.subject("a")
      .play(STAND)
      .play({
        name: "take",
        template: AutoMovieMotionHumanHandling.pickUp,
        params: { prop: "rammer", handle: "shaft", hand: "right", lift: 0 },
      })
      .play({
        name: "steady",
        template: AutoMovieMotionHumanHandling.pickUp,
        params: { prop: "rammer", handle: "shaft", hand: "left", lift: 0 },
      })
      .play({
        name: action,
        template: AutoMovieMotionHumanCannon[kind],
        params: { gun: "gun", rammer: "rammer", hand: "right" },
      }).node,
    promises: [
      { type: "order", instants: at(action, "ready", "strokeStart", "stroke", "strokeEnd", "relax") },
      held("rammer", "strokeStart", "relax", action),
      {
        type: "meet",
        a: { type: "site", prop: "rammer", site: tip },
        b: { type: "site", prop: "gun", site: "muzzle" },
        during: { type: "at", instants: at(action, "strokeStart") },
      },
    ],
  };
}

/** The load: the cartridge leaves the hand into the muzzle. */
function load(): IMotionFeatureCase {
  const muzzle = site("muzzle");
  const stand = facing(muzzle, -0.45, 0.45);
  const charge = requireArchetypeFixture(
    AutoMovieArchetypeStageCartridgeProp.create({ id: "charge" }),
  );
  return {
    name: "cannon-load",
    performers: [{ subject: "a", body: "m-average", ...stand }],
    props: [GUN_AT_ORIGIN, inReach("charge", charge, stand)],
    composition: AutoMovieMotionHumanChain.subject("a")
      .play(STAND)
      .play({
        name: "take",
        template: AutoMovieMotionHumanHandling.pickUp,
        params: { prop: "charge", handle: "grip", hand: "right", lift: 0 },
      })
      .play({
        name: "load",
        template: AutoMovieMotionHumanCannon.load,
        params: { gun: "gun", charge: "charge" },
      }).node,
    promises: [
      { type: "order", instants: at("load", "placed", "release") },
      held("charge", "placed", "placed", "load"),
      {
        type: "contact",
        part: "rightHand",
        kind: "grip",
        with: "charge",
        open: false,
        during: { type: "at", instants: [{ type: "film", bound: "end" }] },
      },
    ],
  };
}

/** The three vent duties: prick, seat and cover. */
function prime(kind: "prick" | "seat" | "cover"): IMotionFeatureCase {
  const vent = site("vent");
  const stand = facing(vent, 0.28, -0.28);
  if (kind === "cover") {
    return {
      name: "cannon-prime-cover",
      performers: [{ subject: "a", body: "m-average", ...stand }],
      props: [GUN_AT_ORIGIN],
      composition: AutoMovieMotionHumanChain.subject("a")
        .play(STAND)
        .play({
          name: "prime",
          template: AutoMovieMotionHumanCannon.prime,
          params: { kind: "cover", gun: "gun", hold: 0.3 },
        }).node,
      promises: [
        { type: "order", instants: at("prime", "ready", "strokeEnd", "relax") },
        {
          type: "meet",
          a: { type: "region", subject: "a", region: "indexTipRight" },
          b: { type: "site", prop: "gun", site: "vent" },
          during: {
            type: "between",
            from: at("prime", "ready")[0]!,
            to: at("prime", "strokeEnd")[0]!,
          },
        },
      ],
    };
  }
  if (kind === "seat") {
    const primer = requireArchetypeFixture(
      AutoMovieArchetypeStageCartridgeProp.create({ id: "primer" }),
    );
    return {
      name: "cannon-prime-seat",
      performers: [{ subject: "a", body: "m-average", ...stand }],
      props: [GUN_AT_ORIGIN, inReach("primer", primer, stand)],
      composition: AutoMovieMotionHumanChain.subject("a")
        .play(STAND)
        .play({
          name: "take",
          template: AutoMovieMotionHumanHandling.pickUp,
          params: { prop: "primer", handle: "grip", hand: "right", lift: 0 },
        })
        .play({
          name: "prime",
          template: AutoMovieMotionHumanCannon.prime,
          params: { kind: "seat", gun: "gun", primer: "primer" },
        }).node,
      promises: [
        { type: "order", instants: at("prime", "placed", "release") },
        {
          type: "contact",
          part: "rightHand",
          kind: "grip",
          with: "primer",
          open: false,
          during: { type: "at", instants: [{ type: "film", bound: "end" }] },
        },
      ],
    };
  }
  const wire = requireArchetypeFixture(
    AutoMovieArchetypeStagePrimingWire.create({ id: "wire" }),
  );
  return {
    name: "cannon-prime-prick",
    performers: [{ subject: "a", body: "m-average", ...stand }],
    props: [GUN_AT_ORIGIN, inReach("wire", wire, stand)],
    composition: AutoMovieMotionHumanChain.subject("a")
      .play(STAND)
      .play({
        name: "take",
        template: AutoMovieMotionHumanHandling.pickUp,
        params: { prop: "wire", handle: "grip", hand: "right", lift: 0 },
      })
      .play({
        name: "prime",
        template: AutoMovieMotionHumanCannon.prime,
        params: { kind: "prick", gun: "gun", wire: "wire" },
      }).node,
    promises: [
      { type: "order", instants: at("prime", "ready", "strokeStart", "stroke", "strokeEnd", "relax") },
      {
        type: "meet",
        a: { type: "site", prop: "wire", site: "face" },
        b: { type: "site", prop: "gun", site: "vent" },
        during: { type: "at", instants: at("prime", "strokeStart") },
      },
    ],
  };
}

/** Lay the piece by its screw or trail handspike. */
function point(kind: "elevate" | "traverse"): IMotionFeatureCase {
  const socket = kind === "elevate" ? site("screw") : site("handspike");
  const stand =
    kind === "elevate" ? facing(socket, 0.45, 0) : facing(socket, 0, -0.49);
  return {
    name: `cannon-point-${kind}`,
    performers: [{ subject: "a", body: "m-average", ...stand }],
    props: [GUN_AT_ORIGIN],
    composition: AutoMovieMotionHumanChain.subject("a")
      .play(STAND)
      .play({
        name: "point",
        template: AutoMovieMotionHumanCannon.point,
        params:
          kind === "elevate"
            ? { kind: "elevate", gun: "gun", turn: 30 }
            : { kind: "traverse", gun: "gun", hold: 0.3 },
      }).node,
    promises: [
      {
        type: "order",
        instants: at("point", "ready", "strokeEnd", "relax"),
      },
      {
        type: "contact",
        part: "rightHand",
        with: "gun",
        open: true,
        during: {
          type: "between",
          from: at("point", "ready")[0]!,
          to: at("point", "strokeEnd")[0]!,
        },
      },
    ],
  };
}

/** Draw the lanyard from its toggle. */
function pullLanyard(): IMotionFeatureCase {
  const lanyard = site("lanyard");
  const stand = facing(lanyard, 0, -0.55);
  return {
    name: "cannon-pull-lanyard",
    performers: [{ subject: "a", body: "m-average", ...stand }],
    props: [GUN_AT_ORIGIN],
    composition: AutoMovieMotionHumanChain.subject("a")
      .play(STAND)
      .play({
        name: "fire",
        template: AutoMovieMotionHumanCannon.pullLanyard,
        params: { gun: "gun" },
      }).node,
    promises: [
      { type: "order", instants: at("fire", "ready", "strokeEnd", "relax") },
      {
        type: "contact",
        part: "rightHand",
        with: "gun",
        open: true,
        during: {
          type: "between",
          from: at("fire", "ready")[0]!,
          to: at("fire", "strokeEnd")[0]!,
        },
      },
    ],
  };
}

/** Five stations around the gun, each a performer's chain from standing. */
const STATIONS: readonly {
  subject: string;
  role: AutoMovieMotionHumanCannon.CrewRole;
  at: { x: number; y: number; z: number };
  yaw: number;
}[] = [
  { subject: "n1", role: "n1", ...facing(site("muzzle"), 0.3, 0.3) },
  { subject: "n2", role: "n2", ...facing(site("muzzle"), -0.55, 0.35) },
  { subject: "n3", role: "n3", ...facing(site("vent"), 0.4, -0.4) },
  { subject: "gunner", role: "gunner", ...facing(site("handspike"), 0, -0.49) },
  { subject: "n4", role: "n4", ...facing(site("lanyard"), 0, -0.5) },
];

/** Props of the five-station drill, each implement at its station's hand. */
function drillProps(): IAutoMovieMotionHumanProp[] {
  const n1 = STATIONS.find((station) => station.subject === "n1")!;
  const n2 = STATIONS.find((station) => station.subject === "n2")!;
  const n3 = STATIONS.find((station) => station.subject === "n3")!;
  return [
    GUN_AT_ORIGIN,
    inReach(
      "rammer",
      requireArchetypeFixture(
        AutoMovieArchetypeStageSpongeRammer.create({ id: "rammer" }),
      ),
      n1,
      0,
    ),
    inReach(
      "charge",
      requireArchetypeFixture(
        AutoMovieArchetypeStageCartridgeProp.create({ id: "charge" }),
      ),
      n2,
    ),
    inReach(
      "wire",
      requireArchetypeFixture(
        AutoMovieArchetypeStagePrimingWire.create({ id: "wire" }),
      ),
      n3,
    ),
  ];
}

/** One station's chain: stand and take up the implements its duty holds. */
function stationChain(role: AutoMovieMotionHumanCannon.CrewRole): AutoMovieMotionHumanChain {
  const chain = AutoMovieMotionHumanChain.subject(
    STATIONS.find((station) => station.role === role)!.subject,
  ).play(STAND);
  if (role === "n1")
    return chain
      .play({
        name: "take",
        template: AutoMovieMotionHumanHandling.pickUp,
        params: { prop: "rammer", handle: "shaft", hand: "right", lift: 0 },
      })
      .play({
        name: "steady",
        template: AutoMovieMotionHumanHandling.pickUp,
        params: { prop: "rammer", handle: "shaft", hand: "left", lift: 0 },
      });
  if (role === "n2")
    return chain.play({
      name: "take",
      template: AutoMovieMotionHumanHandling.pickUp,
      params: { prop: "charge", handle: "grip", hand: "right", lift: 0 },
    });
  if (role === "n3")
    return chain.play({
      name: "take",
      template: AutoMovieMotionHumanHandling.pickUp,
      params: { prop: "wire", handle: "grip", hand: "right", lift: 0 },
    });
  return chain;
}

/** The crew cast by `crew()` and played through the public chain. */
function crew(): IMotionFeatureCase {
  const cast = AutoMovieMotionHumanCannon.crew();
  const subjects: Record<AutoMovieMotionHumanCannon.CrewRole, string> = {
    n1: "n1",
    n2: "n2",
    n3: "n3",
    gunner: "gunner",
    n4: "n4",
  };
  const templates: Record<string, unknown> = {
    sponge: AutoMovieMotionHumanCannon.sponge,
    load: AutoMovieMotionHumanCannon.load,
    ram: AutoMovieMotionHumanCannon.ram,
    prime: AutoMovieMotionHumanCannon.prime,
    point: AutoMovieMotionHumanCannon.point,
    pullLanyard: AutoMovieMotionHumanCannon.pullLanyard,
  };
  const params: AutoMovieMotionHumanCannon.ICrewParams = {
    gun: "gun",
    rammer: "rammer",
    charge: "charge",
    wire: "wire",
    hands: { n1: "right", n2: "right", n3: "right", gunner: "right", n4: "right" },
  };
  return {
    name: "cannon-crew",
    performers: STATIONS.map(({ subject, at, yaw }) => ({
      subject,
      body: "m-average",
      at,
      yaw,
    })),
    props: drillProps(),
    composition: AutoMovieMotionHumanChain.together(
      STATIONS.map(({ role }) => {
        const act = cast.act(role, params, subjects);
        return {
          chain: stationChain(role),
          playing: {
            name: act.name,
            template: templates[act.name]!,
            params: act.params,
          } as never,
        };
      }),
    ).node,
    promises: STATIONS.map(({ subject, role }) => {
      const action: string =
        role === "n1"
          ? "sponge"
          : role === "n2"
            ? "load"
            : role === "n3"
              ? "prime"
              : role === "gunner"
                ? "point"
                : "pullLanyard";
      return {
        type: "order",
        instants: [
          { type: "event", subject, event: "ready", action },
          { type: "event", subject, event: "relax", action },
        ],
      };
    }),
  };
}

/** The interlocked five-station drill built by `composeDrill`. */
function composeDrill(): IMotionFeatureCase {
  const chains = Object.fromEntries(
    STATIONS.map(({ subject, role }) => [subject, stationChain(role)]),
  ) as unknown as AutoMovieMotionHumanCannon.IDrillChains;
  return {
    name: "cannon-compose-drill",
    performers: STATIONS.map(({ subject, at, yaw }) => ({
      subject,
      body: "m-average",
      at,
      yaw,
    })),
    props: drillProps(),
    composition: AutoMovieMotionHumanCannon.composeDrill({
      chains,
      scene: {
        gun: "gun",
        rammer: "rammer",
        charge: "charge",
        wire: "wire",
        hands: { n1: "right", n2: "right", n3: "right", gunner: "right", n4: "right" },
      },
    }).node,
    promises: [
      {
        type: "order",
        instants: [
          { type: "event", subject: "n1", event: "ready", action: "sponge" },
          { type: "event", subject: "n1", event: "relax", action: "sponge" },
          { type: "event", subject: "n2", event: "placed", action: "load" },
          { type: "event", subject: "n1", event: "ready", action: "ram" },
          { type: "event", subject: "n3", event: "ready", action: "prime" },
          { type: "event", subject: "gunner", event: "ready", action: "point" },
          { type: "event", subject: "n4", event: "ready", action: "pullLanyard" },
        ],
      },
      {
        type: "contact",
        subject: "n4",
        part: "rightHand",
        kind: "grip",
        with: "gun",
        open: true,
        during: {
          type: "at",
          instants: [{ type: "event", subject: "n4", event: "ready", action: "pullLanyard" }],
        },
      },
    ],
  };
}

const CASES: readonly IMotionFeatureCase[] = [
  bore("sponge"),
  bore("ram"),
  load(),
  prime("prick"),
  prime("seat"),
  prime("cover"),
  point("elevate"),
  point("traverse"),
  pullLanyard(),
  crew(),
  composeDrill(),
];

describe("AutoMovieMotionHumanCannon", () => {
  for (const feature of CASES)
    test(feature.name, () => {
      const capture = checkMotionFeatureCase(feature);
      assert.deepEqual(
        [
          ...(capture.diagnostics ?? [])
            .filter(({ severity }): boolean => severity === "error")
            .map((error): string => ("axis" in error ? `${error.axis}: ${error.reason}` : error.path)),
          ...(capture.verdicts ?? [])
            .filter(({ passed }): boolean => !passed)
            .map((verdict): string => `${verdict.name}: ${verdict.detail}`),
        ],
        [],
      );
    });

  test("refuses one performer taking two crew stations", () => {
    const chains = Object.fromEntries(
      STATIONS.map(({ subject }) => [
        subject,
        AutoMovieMotionHumanChain.subject(subject === "n2" ? "n1" : subject).play(STAND),
      ]),
    ) as unknown as AutoMovieMotionHumanCannon.IDrillChains;
    assert.throws(
      () =>
        AutoMovieMotionHumanCannon.composeDrill({
          chains,
          scene: { gun: "gun", rammer: "rammer", charge: "charge", wire: "wire" },
        }),
      /one performer takes two cannon crew stations: n1/,
    );
  });
});

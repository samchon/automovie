import {
  AutoMovieGeometryFilmToleranceOperations,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieAffordance,
  IAutoMovieCompilerLocation,
  IAutoMovieMotionPerformance,
  IAutoMoviePerformanceReader,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { analyticHuman } from "../../internal/test/motions/analyticHuman";
import { movementModel } from "../../internal/test/motions/entity/playMovement";
import {
  heldPose,
  humanPerformer,
  motionSession,
  readPerformance,
} from "../../internal/test/motions/humanPerformance";
import { movementRig } from "../../internal/test/motions/movementRig";
import { AutoMovieMotionHumanChain } from "../../primitives/human/chain/AutoMovieMotionHumanChain";
import type { AutoMovieMotionHumanChainCore } from "../../primitives/human/chain/AutoMovieMotionHumanChainCore";
import { AutoMovieMotionHumanObject } from "../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanCannon as Cannon } from "./AutoMovieMotionHumanCannon";

const location: IAutoMovieCompilerLocation = {
  file: "packages/motions/src/templates/cannon/AutoMovieMotionHumanCannon.test.ts",
  line: 30,
  column: 7,
};
const ONE: IAutoMovieVector3 = { x: 1, y: 1, z: 1 };
const { position: ZERO, rotation: IDENTITY } = movementRig.ORIGIN;
const SITE_TOL: number = AutoMovieGeometryFilmToleranceOperations.FILM_SITE;
type Prop = IAutoMovieMotionPerformance.IProp;

/** Site positions on the field-gun fixture at the world origin, metres. */
const GUN_SITES = {
  muzzle: { x: 0, y: 1.02, z: 0.75 },
  vent: { x: 0, y: 1.06, z: -0.45 },
  screw: { x: 0, y: 0.88, z: -0.62 },
  handspike: { x: 0, y: 0.9, z: -1.45 },
  lanyard: { x: 0, y: 0.95, z: -1.9 },
} as const;

/** A field-gun fixture with the five crew affordances and driven screw and lanyard joints. */
function gunProp(): Prop {
  const forward = AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(90);
  const back = AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(-90);
  const screw: IAutoMovieAffordance = {
    id: "screw",
    kind: "knob",
    extent: null,
    aperture: 0.04,
    travel: 360,
    reverse: 360,
    frame: { translation: ZERO, rotation: IDENTITY, scale: ONE },
  };
  const lanyard: IAutoMovieAffordance = {
    id: "lanyard",
    kind: "slider",
    extent: null,
    aperture: 0.025,
    travel: 0.15,
    frame: { translation: ZERO, rotation: back, scale: ONE },
  };
  const sites: readonly { id: string; link: string; affordance: IAutoMovieAffordance }[] = [
    {
      id: "muzzle",
      link: "frame",
      affordance: {
        id: "muzzle",
        kind: "socket",
        direction: "along",
        depth: 0.35,
        extent: null,
        frame: { translation: GUN_SITES.muzzle, rotation: forward, scale: ONE },
      },
    },
    {
      id: "vent",
      link: "frame",
      affordance: {
        id: "vent",
        kind: "socket",
        direction: "along",
        depth: 0.08,
        extent: null,
        frame: { translation: GUN_SITES.vent, rotation: IDENTITY, scale: ONE },
      },
    },
    { id: "screw", link: "screw", affordance: screw },
    {
      id: "handspike",
      link: "frame",
      affordance: {
        id: "handspike",
        kind: "handle",
        symmetry: "round",
        extent: null,
        frame: { translation: GUN_SITES.handspike, rotation: IDENTITY, scale: ONE },
      },
    },
    { id: "lanyard", link: "lanyard", affordance: lanyard },
  ];
  const model = movementModel(movementRig.entity("gun-model", [
    movementRig.bone("frame", null, ZERO, { type: "fixed" }),
    movementRig.bone("screw", "frame", GUN_SITES.screw, movementRig.revolute({ x: 0, y: 1, z: 0 }, -360, 360)),
    movementRig.bone("lanyard", "frame", GUN_SITES.lanyard, movementRig.prismatic({ x: 0, y: 0, z: -1 }, 0, 0.15)),
  ], { sites: [...sites] }));
  return AutoMovieMotionHumanObject.prop({
    id: "gun",
    location,
    frame: movementRig.ORIGIN,
    subject: model.declaration,
    fixed: true,
  });
}

/** A performer standing beside a site and facing it. */
function facing(point: IAutoMovieVector3, dx: number, dz: number): IAutoMovieRigidTransform {
  const yaw: number = Math.atan2(-dx, -dz) * (180 / Math.PI);
  return {
    position: { x: point.x + dx, y: 0, z: point.z + dz },
    rotation: AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(yaw),
  };
}

/** A held sponge-rammer with shaft grip and sponge and rammer working ends. */
function rammerProp(holder: string, frame: IAutoMovieRigidTransform): Prop {
  const down = AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(180);
  const model = movementModel(movementRig.entity("rammer-model", [
    movementRig.bone("staff", null, ZERO, { type: "fixed" }),
  ], {
    sites: [
      {
        id: "shaft",
        link: "staff",
        affordance: {
          id: "shaft",
          kind: "bar",
          symmetry: "round",
          extent: null,
          frame: { translation: { x: 0, y: 0.45, z: 0 }, rotation: IDENTITY, scale: ONE },
        },
      },
      {
        id: "sponge",
        link: "staff",
        affordance: {
          id: "sponge",
          kind: "surface",
          direction: "along",
          extent: null,
          frame: { translation: { x: 0, y: 0.9, z: 0 }, rotation: IDENTITY, scale: ONE },
        },
      },
      {
        id: "rammer",
        link: "staff",
        affordance: {
          id: "rammer",
          kind: "surface",
          direction: "along",
          extent: null,
          frame: { translation: ZERO, rotation: down, scale: ONE },
        },
      },
    ],
  }));
  return AutoMovieMotionHumanObject.prop({
    id: "rammer",
    location,
    frame,
    subject: model.declaration,
    held: { subject: holder, side: "right", site: "shaft" },
  });
}

/** A held cartridge or friction primer staged at the holder's right hand. */
function cartridgeProp(id: string, holder: string, frame: IAutoMovieRigidTransform): Prop {
  const model = movementModel(movementRig.entity(`${id}-model`, [
    movementRig.bone("body", null, ZERO, { type: "fixed" }),
  ], {
    sites: [
      {
        id: "grip",
        link: "body",
        affordance: {
          id: "grip",
          kind: "handle",
          symmetry: "round",
          extent: null,
          frame: { translation: ZERO, rotation: IDENTITY, scale: ONE },
        },
      },
      {
        id: "end",
        link: "body",
        affordance: {
          id: "end",
          kind: "surface",
          direction: "along",
          extent: null,
          frame: { translation: { x: 0, y: 0.08, z: 0 }, rotation: IDENTITY, scale: ONE },
        },
      },
    ],
  }));
  return AutoMovieMotionHumanObject.prop({
    id,
    location,
    frame,
    subject: model.declaration,
    held: { subject: holder, side: "right", site: "grip" },
  });
}

/** A held priming wire with ring grip and downward working face. */
function wireProp(holder: string, frame: IAutoMovieRigidTransform): Prop {
  const down = AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(180);
  const model = movementModel(movementRig.entity("wire-model", [
    movementRig.bone("stem", null, ZERO, { type: "fixed" }),
  ], {
    sites: [
      {
        id: "grip",
        link: "stem",
        affordance: {
          id: "grip",
          kind: "handle",
          symmetry: "half",
          extent: null,
          frame: { translation: ZERO, rotation: IDENTITY, scale: ONE },
        },
      },
      {
        id: "face",
        link: "stem",
        affordance: {
          id: "face",
          kind: "surface",
          direction: "along",
          extent: null,
          frame: { translation: { x: 0, y: -0.25, z: 0 }, rotation: down, scale: ONE },
        },
      },
    ],
  }));
  return AutoMovieMotionHumanObject.prop({
    id: "wire",
    location,
    frame,
    subject: model.declaration,
    held: { subject: holder, side: "right", site: "grip" },
  });
}

/** Wrap a chain track into a spawned performer placement. */
function performerOf(
  track: AutoMovieMotionHumanChainCore,
  frame: IAutoMovieRigidTransform,
): IAutoMovieMotionPerformance.IPerformer {
  return {
    id: track.subject,
    location,
    source: {
      type: "spawn",
      subject: analyticHuman({ id: `${track.subject}-body`, location }),
      frame,
    },
    actions: track.actions,
  };
}

/** Find a named event on a performer's action and return its film second. */
function cue(
  reader: IAutoMoviePerformanceReader,
  performer: string,
  actionName: string,
  eventName: string,
): number {
  const action = reader.actions.find((row) => row.performer === performer && row.action === actionName);
  assert.ok(action, `missing action ${performer}.${actionName}`);
  const found = action.events.find((event) => event.name === eventName);
  assert.ok(found, `missing event ${performer}.${actionName}.${eventName}`);
  return found.filmSecond;
}

/** Require a non-decreasing list of film seconds. */
function assertOrdered(times: readonly number[], label: string): void {
  for (let i = 1; i < times.length; ++i)
    assert.ok(times[i - 1]! <= times[i]!, `${label}: ${times.join(" <= ")}`);
}

/** Require a successful prop site read at a film second. */
function propSite(
  reader: IAutoMoviePerformanceReader,
  id: string,
  site: string,
  filmSecond: number,
): IAutoMovieVector3 {
  const read = reader.prop(id, { filmSecond }, site);
  if (!read.success) assert.fail(JSON.stringify(read.errors));
  return read.value.position;
}

/** Compile a single-performer cannon duty from standing entry. */
function runSolo(
  id: string,
  play: ReturnType<typeof Cannon.sponge>,
  frame: IAutoMovieRigidTransform,
  props: readonly Prop[],
  frames: readonly IAutoMoviePerformanceReader.IFrameRequest[] = [],
): IAutoMoviePerformanceReader {
  const result = motionSession().motion.author.prepare({
    type: "performance",
    id,
    location,
    props,
    performers: [humanPerformer(location, "a", [heldPose("stand", 0.3), play], frame)],
  }, { frames });
  if (!result.success) assert.fail(JSON.stringify(result.errors));
  return result.value;
}

/** Bore-crew station beside the muzzle stroke so the right shoulder spans both mouth and bottom of bore. */
const BORE_STATION: IAutoMovieRigidTransform = {
  position: { x: 0.26, y: 0, z: 1.2 },
  rotation: AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(-90),
};

/** Five crew stations around the field gun. */
const STATIONS: Readonly<Record<Cannon.CrewRole, IAutoMovieRigidTransform>> = {
  n1: BORE_STATION,
  n2: facing(GUN_SITES.muzzle, -0.5, 0.35),
  n3: facing(GUN_SITES.vent, 0.35, -0.3),
  gunner: { position: { x: 0.19, y: 0, z: -1.55 }, rotation: IDENTITY },
  n4: facing(GUN_SITES.lanyard, 0, -0.45),
};

function crewProps(): readonly Prop[] {
  return [
    gunProp(),
    rammerProp("n1", STATIONS.n1),
    cartridgeProp("charge", "n2", STATIONS.n2),
    wireProp("n3", STATIONS.n3),
  ];
}

function crewChains(): Cannon.IDrillChains {
  const stand = heldPose("stand", 0.3);
  return {
    n1: AutoMovieMotionHumanChain.subject("n1").play({ id: "stand", location, ...stand }),
    n2: AutoMovieMotionHumanChain.subject("n2").play({ id: "stand", location, ...stand }),
    n3: AutoMovieMotionHumanChain.subject("n3").play({ id: "stand", location, ...stand }),
    gunner: AutoMovieMotionHumanChain.subject("gunner").play({ id: "stand", location, ...stand }),
    n4: AutoMovieMotionHumanChain.subject("n4").play({ id: "stand", location, ...stand }),
  };
}

/** Authored phase durations for the cannon drill test fixtures, seconds. */
const BORE_TIMING = { reach: 0.35, stroke: 0.7, relax: 0.35 } as const;
const LOAD_TIMING = {
  carry: 0.4, releaseSeconds: 0.18, release: 0.35, setback: 0.04, retreat: 0.04,
} as const;
const PRICK_TIMING = { reach: 0.3, stroke: 0.4, relax: 0.3 } as const;
const HOLD_TIMING = { reach: 0.35, relax: 0.35 } as const;
const DRIVE_TIMING = { reach: 0.35, gripClosed: 0.14, stroke: 0.45, relax: 0.35 } as const;

function crewParams(chains: Cannon.IDrillChains): Cannon.ICrew {
  return {
    chains,
    location,
    bore: { gun: "gun", rammer: "rammer", hand: "right", ...BORE_TIMING },
    charge: { gun: "gun", charge: "charge", hand: "right", ...LOAD_TIMING },
    vent: { kind: "prick", gun: "gun", wire: "wire", hand: "right", ...PRICK_TIMING },
    aim: { kind: "traverse", gun: "gun", hand: "right", hold: 0.3, ...HOLD_TIMING },
    lanyard: { gun: "gun", hand: "right", ...DRIVE_TIMING },
  };
}

describe("AutoMovieMotionHumanCannon", () => {
  for (const kind of ["sponge", "ram"] as const) {
    test(`cannon-${kind}`, () => {
      const stand = BORE_STATION;
      const reader = runSolo(
        `cannon-${kind}`,
        Cannon[kind]({ gun: "gun", rammer: "rammer", hand: "right", ...BORE_TIMING }),
        stand,
        [gunProp(), rammerProp("a", stand)],
      );
      const [ready, strokeStart, stroke, strokeEnd, relax] = [
        "ready", "strokeStart", "stroke", "strokeEnd", "relax",
      ].map((name) => cue(reader, "a", kind, name));
      assertOrdered([ready!, strokeStart!, stroke!, strokeEnd!, relax!], kind);
      assert.ok(
        reader.contacts.some((contact) =>
          contact.performer === "a" && contact.part === "rightHand" && contact.kind === "grip" &&
          contact.support.kind === "prop" && contact.support.subject === "rammer" &&
          contact.start <= strokeStart! && contact.end >= relax!,
        ),
      );
      const tip = propSite(reader, "rammer", kind === "sponge" ? "sponge" : "rammer", strokeStart!);
      const mouth = propSite(reader, "gun", "muzzle", strokeStart!);
      assert.ok(AutoMovieGeometryVector3.distance(tip, mouth) <= SITE_TOL);
    });
  }

  test("cannon-load", () => {
    const stand = facing(GUN_SITES.muzzle, -0.4, 0.4);
    const reader = runSolo(
      "cannon-load",
      Cannon.load({ gun: "gun", charge: "charge", hand: "right", ...LOAD_TIMING }),
      stand,
      [gunProp(), cartridgeProp("charge", "a", stand)],
    );
    const placed = cue(reader, "a", "load", "placed");
    const release = cue(reader, "a", "load", "release");
    assert.ok(placed < release);
    assert.equal(cue(reader, "a", "load", "ready"), placed);
    assert.equal(cue(reader, "a", "load", "relax"), release);
    assert.ok(
      reader.contacts.some((contact) =>
        contact.performer === "a" && contact.part === "rightHand" && contact.kind === "grip" &&
        contact.support.kind === "prop" && contact.support.subject === "charge" &&
        contact.start <= placed && contact.end >= placed,
      ),
    );
    assert.ok(
      !reader.contacts.some((contact) =>
        contact.performer === "a" && contact.part === "rightHand" && contact.kind === "grip" &&
        contact.support.kind === "prop" && contact.support.subject === "charge" &&
        contact.end >= reader.interval.end,
      ),
    );
  });

  test("cannon-prime-prick", () => {
    const stand = facing(GUN_SITES.vent, 0.3, -0.3);
    const reader = runSolo(
      "cannon-prime-prick",
      Cannon.prime({ kind: "prick", gun: "gun", wire: "wire", hand: "right", ...PRICK_TIMING }),
      stand,
      [gunProp(), wireProp("a", stand)],
    );
    const [ready, strokeStart, stroke, strokeEnd, relax] = [
      "ready", "strokeStart", "stroke", "strokeEnd", "relax",
    ].map((name) => cue(reader, "a", "prime", name));
    assertOrdered([ready!, strokeStart!, stroke!, strokeEnd!, relax!], "prime-prick");
    const tip = propSite(reader, "wire", "face", strokeStart!);
    const vent = propSite(reader, "gun", "vent", strokeStart!);
    assert.ok(AutoMovieGeometryVector3.distance(tip, vent) <= SITE_TOL);
  });

  test("cannon-prime-seat", () => {
    const stand = facing(GUN_SITES.vent, 0.3, -0.3);
    const reader = runSolo(
      "cannon-prime-seat",
      Cannon.prime({ kind: "seat", gun: "gun", primer: "primer", hand: "right", ...LOAD_TIMING }),
      stand,
      [gunProp(), cartridgeProp("primer", "a", stand)],
    );
    const placed = cue(reader, "a", "prime", "placed");
    const release = cue(reader, "a", "prime", "release");
    assert.ok(placed < release);
    assert.ok(
      !reader.contacts.some((contact) =>
        contact.performer === "a" && contact.part === "rightHand" && contact.kind === "grip" &&
        contact.support.kind === "prop" && contact.support.subject === "primer" &&
        contact.end >= reader.interval.end,
      ),
    );
  });

  test("cannon-prime-cover", () => {
    const stand = facing(GUN_SITES.vent, 0.3, -0.3);
    const reader = runSolo(
      "cannon-prime-cover",
      Cannon.prime({ kind: "cover", gun: "gun", hand: "right", hold: 0.3, ...HOLD_TIMING }),
      stand,
      [gunProp()],
      [{ type: "site", performer: "a", path: ["indexTipRight"] }],
    );
    const ready = cue(reader, "a", "prime", "ready");
    const strokeEnd = cue(reader, "a", "prime", "strokeEnd");
    const relax = cue(reader, "a", "prime", "relax");
    assertOrdered([ready, strokeEnd, relax], "prime-cover");
    assert.ok(strokeEnd > ready);
    for (const filmSecond of [ready, (ready + strokeEnd) / 2, strokeEnd]) {
      const tip = readPerformance(reader, filmSecond).performers[0]!.frames[0]!.world.translation;
      const vent = propSite(reader, "gun", "vent", filmSecond);
      assert.ok(AutoMovieGeometryVector3.distance(tip, vent) <= SITE_TOL);
    }
  });

  test("cannon-point-elevate", () => {
    const stand = facing(GUN_SITES.screw, 0.4, 0);
    const reader = runSolo(
      "cannon-point-elevate",
      Cannon.point({ kind: "elevate", gun: "gun", hand: "right", turn: 30, ...DRIVE_TIMING }),
      stand,
      [gunProp()],
    );
    const ready = cue(reader, "a", "point", "ready");
    const strokeEnd = cue(reader, "a", "point", "strokeEnd");
    const relax = cue(reader, "a", "point", "relax");
    assertOrdered([ready, strokeEnd, relax], "point-elevate");
    assert.ok(
      reader.contacts.some((contact) =>
        contact.performer === "a" && contact.part === "rightHand" &&
        contact.support.kind === "prop" && contact.support.subject === "gun" &&
        contact.start <= ready && contact.end >= strokeEnd,
      ),
    );
  });

  test("cannon-point-traverse", () => {
    const stand = facing(GUN_SITES.handspike, 0, -0.45);
    const reader = runSolo(
      "cannon-point-traverse",
      Cannon.point({ kind: "traverse", gun: "gun", hand: "right", hold: 0.3, ...HOLD_TIMING }),
      stand,
      [gunProp()],
    );
    const ready = cue(reader, "a", "point", "ready");
    const strokeEnd = cue(reader, "a", "point", "strokeEnd");
    const relax = cue(reader, "a", "point", "relax");
    assertOrdered([ready, strokeEnd, relax], "point-traverse");
    assert.ok(
      reader.contacts.some((contact) =>
        contact.performer === "a" && contact.part === "rightHand" &&
        contact.support.kind === "prop" && contact.support.subject === "gun" &&
        contact.start <= ready && contact.end >= strokeEnd,
      ),
    );
  });

  test("cannon-pull-lanyard", () => {
    const stand = facing(GUN_SITES.lanyard, 0, -0.45);
    const reader = runSolo(
      "cannon-pull-lanyard",
      Cannon.pullLanyard({ gun: "gun", hand: "right", ...DRIVE_TIMING }),
      stand,
      [gunProp()],
    );
    const ready = cue(reader, "a", "pullLanyard", "ready");
    const strokeEnd = cue(reader, "a", "pullLanyard", "strokeEnd");
    const relax = cue(reader, "a", "pullLanyard", "relax");
    assertOrdered([ready, strokeEnd, relax], "pull-lanyard");
    assert.ok(
      reader.contacts.some((contact) =>
        contact.performer === "a" && contact.part === "rightHand" &&
        contact.support.kind === "prop" && contact.support.subject === "gun" &&
        contact.start <= ready && contact.end >= strokeEnd,
      ),
    );
  });

  test("cannon entry reach resolves explicitly paced transport and refuses omitted timing", () => {
    const stand = facing(GUN_SITES.lanyard, 0, -0.45);
    const paced = motionSession().motion.author.prepare({
      type: "performance",
      id: "cannon-pull-lanyard-paced",
      location,
      props: [gunProp()],
      performers: [humanPerformer(location, "a", [
        Cannon.pullLanyard({
          gun: "gun", hand: "right",
          reach: { amount: 1, seconds: 1 }, gripClosed: 0.14, stroke: 0.45,
        }),
      ], stand)],
    });
    if (!paced.success) assert.fail(JSON.stringify(paced.errors));
    const ready = cue(paced.value, "a", "pullLanyard", "ready");
    const strokeStart = cue(paced.value, "a", "pullLanyard", "strokeStart");
    const strokeEnd = cue(paced.value, "a", "pullLanyard", "strokeEnd");
    assert.ok(ready > 0 && strokeStart > ready && strokeEnd > strokeStart);

    const omitted = motionSession().motion.author.prepare({
      type: "performance",
      id: "cannon-pull-lanyard-no-timing",
      location,
      props: [gunProp()],
      performers: [humanPerformer(location, "a", [
        Cannon.pullLanyard({ gun: "gun", hand: "right", gripClosed: 0.14 }),
      ], stand)],
    });
    assert.equal(omitted.success, false);
    assert.ok(
      omitted.errors.some((finding) => "producer" in finding && finding.producer === "motion.phase"),
      JSON.stringify(omitted.errors),
    );
  });

  test("cannon-crew", () => {
    const tracks = Cannon.crew({ ...crewParams(crewChains()), duty: "sponge" });
    const result = motionSession().motion.author.prepare({
      type: "performance",
      id: "cannon-crew",
      location,
      props: crewProps(),
      performers: tracks.map((track) => performerOf(track, STATIONS[track.subject as Cannon.CrewRole])),
    });
    if (!result.success) assert.fail(JSON.stringify(result.errors));
    const reader = result.value;
    for (const [performer, action] of [
      ["n1", "sponge"],
      ["n2", "load"],
      ["n3", "prime"],
      ["gunner", "point"],
      ["n4", "pullLanyard"],
    ] as const) {
      const ready = cue(reader, performer, action, "ready");
      const relax = cue(reader, performer, action, "relax");
      assert.ok(ready < relax, `${performer}.${action}`);
    }
  });

  test("cannon-compose-drill", () => {
    const tracks = Cannon.composeDrill(crewParams(crewChains()));
    const result = motionSession().motion.author.prepare({
      type: "performance",
      id: "cannon-compose-drill",
      location,
      props: crewProps(),
      performers: tracks.map((track) => performerOf(track, STATIONS[track.subject as Cannon.CrewRole])),
    });
    if (!result.success) assert.fail(JSON.stringify(result.errors));
    const reader = result.value;
    const order = [
      cue(reader, "n1", "sponge", "ready"),
      cue(reader, "n1", "sponge", "relax"),
      cue(reader, "n2", "load", "placed"),
      cue(reader, "n1", "ram", "ready"),
      cue(reader, "n3", "prime", "ready"),
      cue(reader, "gunner", "point", "ready"),
      cue(reader, "n4", "pullLanyard", "ready"),
    ];
    assertOrdered(order, "compose-drill");
    const fireReady = order[6]!;
    assert.ok(
      reader.contacts.some((contact) =>
        contact.performer === "n4" && contact.part === "rightHand" && contact.kind === "grip" &&
        contact.support.kind === "prop" && contact.support.subject === "gun" &&
        contact.start <= fireReady && contact.end >= fireReady,
      ),
    );
  });

  test("the compiler refuses one performer taking two crew stations", () => {
    const chains = crewChains();
    const duplicated: Cannon.IDrillChains = { ...chains, n2: chains.n1 };
    for (const tracks of [
      Cannon.composeDrill(crewParams(duplicated)),
      Cannon.crew({ ...crewParams(duplicated), duty: "sponge" }),
    ]) {
      const result = motionSession().motion.author.prepare({
        type: "performance",
        id: "cannon-doubled-station",
        location,
        props: crewProps(),
        performers: tracks.map((track) => performerOf(track, STATIONS[track.subject as Cannon.CrewRole])),
      });
      assert.ok(!result.success);
      assert.ok(
        result.errors.some((finding) => finding.kind === "duplicate" && JSON.stringify(finding).includes("n1")),
        JSON.stringify(result.errors),
      );
    }
  });
});

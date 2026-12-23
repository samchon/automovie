import {
  AutoMovieArchetypeDog,
  AutoMovieArchetypeEquine,
  AutoMovieArchetypeHorse,
  AutoMovieArchetypeOx,
} from "@automovie/archetypes";
import type {
  IAutoMovieMotionFrameTargetWorld,
  IAutoMovieMotionLeggedFigure,
  IAutoMovieMotionMovement,
  IAutoMovieMotionMovementLegged,
  IAutoMovieMotionTrajectory,
  IAutoMovieSuppliedModel,
} from "@automovie/interface";
import {
  AutoMovieMotionEquine,
  AutoMovieMotionEquineFace,
  AutoMovieMotionEquineGait,
  AutoMovieMotionEquineRide,
  AutoMovieMotionLegged,
  AutoMovieMotionQuadruped,
  AutoMovieMotionQuadrupedGait,
} from "@automovie/motions";

import {
  compileMovement,
  modelRef,
  origin,
  posed,
  profileEntityLocation,
  rest,
  type ProfileEntityFactory,
} from "./plan";

const HORSE_BASE = {
  body: AutoMovieArchetypeHorse.BODY,
  tack: "bare",
  tempo: 0,
  withersHeight: AutoMovieArchetypeEquine.JENSEN.withers,
  girth: AutoMovieArchetypeEquine.JENSEN.girth,
  mass: AutoMovieArchetypeEquine.JENSEN.mass,
  saddleBehind: 0.45,
} as const;

const HORSE_SPECS = {
  horse: HORSE_BASE,
  mare: { ...HORSE_BASE, udder: { station: 0.3, drop: 0.15 } },
  foal: { ...HORSE_BASE, age: 0, withersHeight: 0.9235, girth: 0.7504, mass: 34.31 },
  harness: {
    body: AutoMovieArchetypeHorse.BODY,
    tack: "harness",
    tempo: 0,
    withersHeight: 1.72,
    girth: 2.04,
    mass: 640,
    saddleBehind: 0.45,
    breechingDrop: 0.0762,
    strap: 0.012,
    segments: 6,
    pad: { width: 0.24, thickness: 0.04, length: 0.3 },
    terret: { x: 0.08, rise: 0.06 },
    ring: 0.02,
    blinker: { height: 0.08, length: 0.1, along: 0.3 },
  },
} as const;

const GROUND = { type: "plane" as const, height: 0 };

const PINNED = {
  leftEar: { x: 0, y: 0, z: -1 },
  rightEar: { x: 0, y: 0, z: -1 },
} as const;

const TARGET: IAutoMovieMotionFrameTargetWorld = {
  type: "world",
  transform: {
    position: { x: 0.4, y: 0.6, z: 0.8 },
    rotation: origin.rotation,
  },
};

function walkingTable(
  kind: keyof typeof AutoMovieMotionQuadrupedGait.WALK | "horse",
): AutoMovieMotionQuadrupedGait.ITable {
  const reference = { horse: 1.6, dog: 0.55, cat: 0.25, camel: 1.85, ox: 1.2 };
  const lag = {
    horse: 0.25,
    dog: 0.15,
    cat: 0.206,
    camel: 0.14293928555816957,
    ox: 0.22450064886615764,
  };
  return AutoMovieMotionQuadrupedGait.walk({
    reference: reference[kind],
    scaling: "absolute",
    rows: kind === "horse" ? AutoMovieMotionEquineGait.WALK : AutoMovieMotionQuadrupedGait.WALK[kind],
    phases: {
      leftFore: 0,
      rightFore: 0.5,
      leftHind: 1 - lag[kind],
      rightHind: 0.5 - lag[kind],
    },
    bob: 0,
    nod: { range: 0, timing: "support" },
    lift: { fore: 0.04, hind: 0.04 },
    fold: { fore: 45, hind: 30 },
    follow: { fore: 0.3, hind: 0.3 },
  });
}

function horseModel(id: string = "horse", kind: keyof typeof HORSE_SPECS = "horse") {
  return AutoMovieArchetypeHorse.create(
    { ...HORSE_SPECS[kind], id, location: profileEntityLocation },
    3,
  );
}

function horseWalk(id: string = "horse", kind: keyof typeof HORSE_SPECS = "horse", length: number = 12) {
  const model = horseModel(id, kind);
  const table = walkingTable("horse");
  const speed: number = table.gaits.walk!.rows[0]!.speed;
  const route: IAutoMovieMotionTrajectory.ITrajectory = {
    start: { x: 0, z: 0, heading: 0 },
    legs: [{ kind: "straight", length }],
    cruise: speed,
    startSpeed: speed,
    endSpeed: speed,
  };
  return {
    model,
    route,
    subject: {
      model: modelRef(id, "model"),
      table,
      ground: GROUND,
    },
  };
}

function horseAct(build: (subject: ReturnType<typeof horseWalk>["subject"]) => IAutoMovieMotionMovement): ProfileEntityFactory {
  return () => {
    const horse = horseWalk("horse");
    return posed(build(horse.subject), [horse.model]);
  };
}

function horsePhases(subject: ReturnType<typeof horseWalk>["subject"]) {
  return { ...subject, start: 0, entry: 0.5, hold: 1, exit: 0.5 };
}

const RIDE_WINDOW = { start: 1, end: 3, entry: 0.2, exit: 0.2 } as const;

function riddenFigure(figure: IAutoMovieMotionLeggedFigure): ProfileEntityFactory {
  return () => {
    const horse = horseWalk("horse");
    return posed(
      {
        ...AutoMovieMotionLegged.move({
          ...horse.subject,
          trajectory: horse.route,
        }),
        figures: [figure],
      },
      [horse.model],
    );
  };
}

function suppliedPlough(): IAutoMovieSuppliedModel {
  const hook = (id: string) => ({
    id,
    link: "base",
    affordance: {
      id,
      kind: "hook" as const,
      frame: rest(),
      extent: null,
    },
  });
  return {
    type: "supplied-model",
    id: "plough",
    location: profileEntityLocation,
    source: {
      type: "rig",
      entity: {
        profile: null,
        rig: {
          id: "plough",
          bones: [{ bone: "base", parent: null, rest: rest(), joint: { type: "fixed" } }],
        },
        bodies: [],
        sites: [hook("coupling"), hook("share"), hook("rightHandle")],
        slots: [],
        effectors: [],
      },
    },
  };
}

/** Equine acts, facial expressions, ridden figures, and quadruped/legged studies. */
export const equineFixtures: Record<string, ProfileEntityFactory> = {
  // Equine acts
  "AutoMovieMotionEquine.air": horseAct((s) =>
    AutoMovieMotionEquine.air({
      ...horsePhases(s), gather: 0.06, pitch: AutoMovieMotionEquine.AIR_PITCH.pesade.min, tuck: { up: 0.9, back: 0.1 },
    }),
  ),
  "AutoMovieMotionEquine.baulk": horseAct((s) =>
    AutoMovieMotionEquine.baulk({ ...horsePhases(s), pitch: 8, drop: 0.02, back: 0.12 }),
  ),
  "AutoMovieMotionEquine.bow": horseAct((s) =>
    AutoMovieMotionEquine.bow({ ...horsePhases(s), side: "left", stretch: 0.3 }),
  ),
  "AutoMovieMotionEquine.buck": horseAct((s) =>
    AutoMovieMotionEquine.buck({ ...horsePhases(s), gather: 0.06, pitch: 12, count: 2 }),
  ),
  "AutoMovieMotionEquine.campOut": horseAct((s) =>
    AutoMovieMotionEquine.campOut({ ...horsePhases(s), back: 0.2, tail: 40 }),
  ),
  "AutoMovieMotionEquine.capriole": horseAct((s) =>
    AutoMovieMotionEquine.capriole({
      ...horsePhases(s),
      gather: 0.06,
      tuckFore: [20, 50, 110, 20],
      kick: [-40, -30, -30, 0],
    }),
  ),
  "AutoMovieMotionEquine.carry": horseAct((s) =>
    AutoMovieMotionEquine.carry({ ...horsePhases(s), neck: -25, head: -10 }),
  ),
  "AutoMovieMotionEquine.courbette": horseAct((s) =>
    AutoMovieMotionEquine.courbette({
      ...horsePhases(s),
      leaps: 2,
      length: 0.35,
      pitch: AutoMovieMotionEquine.AIR_PITCH.levade.min,
      gather: 0.06,
      tuckHind: [-20, 55, 35, 0],
    }),
  ),
  "AutoMovieMotionEquine.cowKick": horseAct((s) =>
    AutoMovieMotionEquine.cowKick({
      ...horsePhases(s), side: "left", goal: { point: { x: 0, y: 0.4, z: 0.4 }, frame: "rest" },
    }),
  ),
  "AutoMovieMotionEquine.fall": () => {
    const horse = horseWalk("horse", "horse", 6);
    return posed(
      AutoMovieMotionEquine.fall({
        ...horse.subject,
        trajectory: horse.route,
        side: "left",
        start: 0,
        drop: 0.5,
        still: 0.5,
        rise: 1,
        chest: 0.5,
      }),
      [horse.model],
    );
  },
  "AutoMovieMotionEquine.hop": horseAct((s) =>
    AutoMovieMotionEquine.hop({ ...horsePhases(s), lift: 0.08, pitch: 6, count: 2, length: 0.2, hind: "left" }),
  ),
  "AutoMovieMotionEquine.idle": horseAct((s) =>
    AutoMovieMotionEquine.idle({
      seed: "idle",
      start: 0,
      end: 4,
      acts: [
        {
          forms: [AutoMovieMotionEquine.rest({ ...horsePhases(s), side: "left", forward: 0.05 })],
          often: { type: "rate", rate: 20 },
        },
      ],
    }),
  ),
  "AutoMovieMotionEquine.kick": horseAct((s) =>
    AutoMovieMotionEquine.kick({
      ...horsePhases(s),
      pitch: 15,
      points: { left: { x: -0.2, y: 0.9, z: -0.8 }, right: { x: 0.2, y: 0.9, z: -0.8 } },
    }),
  ),
  "AutoMovieMotionEquine.kneel": horseAct((s) => AutoMovieMotionEquine.kneel(horsePhases(s))),
  "AutoMovieMotionEquine.lie": horseAct((s) =>
    AutoMovieMotionEquine.lie({ ...horsePhases(s), side: "left", rolled: { from: 0.4, to: 0.6 } }),
  ),
  "AutoMovieMotionEquine.lift": horseAct((s) =>
    AutoMovieMotionEquine.lift({
      ...horsePhases(s), limb: "leftFore", goal: { point: { x: 0, y: 0.35, z: -0.2 }, frame: "rest" },
    }),
  ),
  "AutoMovieMotionEquine.paw": horseAct((s) =>
    AutoMovieMotionEquine.paw({ ...horsePhases(s), side: "left", strokes: 2, ahead: 0.12, behind: 0.08 }),
  ),
  "AutoMovieMotionEquine.rear": horseAct((s) =>
    AutoMovieMotionEquine.rear({ ...horsePhases(s), gather: 0.06, pitch: 30 }),
  ),
  "AutoMovieMotionEquine.rest": horseAct((s) =>
    AutoMovieMotionEquine.rest({ ...horsePhases(s), side: "left", forward: 0.05 }),
  ),
  "AutoMovieMotionEquine.rise": horseAct((s) =>
    AutoMovieMotionEquine.rise({ ...s, start: 0, rise: 1, side: "left", chest: 0.5 }),
  ),
  "AutoMovieMotionEquine.setBack": horseAct((s) =>
    AutoMovieMotionEquine.setBack({ ...horsePhases(s), pitch: 20 }),
  ),
  "AutoMovieMotionEquine.shake": horseAct((s) =>
    AutoMovieMotionEquine.shake({ ...horsePhases(s), neck: 25, trunk: 6, rate: 3 }),
  ),
  "AutoMovieMotionEquine.shift": horseAct((s) =>
    AutoMovieMotionEquine.shift({ ...horsePhases(s), shift: { x: 0.1, y: 0, z: 0.05 } }),
  ),
  "AutoMovieMotionEquine.spin": horseAct((s) =>
    AutoMovieMotionEquine.spin({
      ...horsePhases(s), round: 15, degrees: 30, about: "haunches",
      order: ["rightFore", "leftFore", "rightHind", "leftHind"],
    }),
  ),
  "AutoMovieMotionEquine.stamp": horseAct((s) =>
    AutoMovieMotionEquine.stamp({ ...horsePhases(s), limb: "leftFore", height: 0.12 }),
  ),
  "AutoMovieMotionEquine.startle": horseAct((s) =>
    AutoMovieMotionEquine.startle({ ...horsePhases(s), drop: 0.05, back: 0.06 }),
  ),
  "AutoMovieMotionEquine.stepAside": horseAct((s) =>
    AutoMovieMotionEquine.stepAside({
      ...horsePhases(s), side: "left", lift: 0.08, width: 0.4,
      order: ["leftFore", "leftHind", "rightFore", "rightHind"],
    }),
  ),
  "AutoMovieMotionEquine.strike": horseAct((s) =>
    AutoMovieMotionEquine.strike({ ...horsePhases(s), side: "left", pitch: 30, point: { x: 0, y: 1, z: 1 } }),
  ),
  "AutoMovieMotionEquine.tail": horseAct((s) =>
    AutoMovieMotionEquine.tail({ ...horsePhases(s), carriage: "swish", amplitude: 30, rate: 1 }),
  ),
  "AutoMovieMotionEquine.tie": () => {
    const moved = compileMovement(
      AutoMovieMotionEquine.tie({
        id: "lead",
        radius: 0.008,
        length: 4,
        from: TARGET,
        to: { type: "world", transform: { position: { x: 0.4, y: 0.6, z: 1.5 }, rotation: origin.rotation } },
        between: 0.7,
        start: 0,
        crossings: AutoMovieMotionEquine.HALTER_HITCH.locked,
        pass: 1,
      }),
    );
    const line = moved.line;
    if (line === undefined) throw new Error("Missing halter hitch line");
    return { duration: 5, read: (t: number) => line.points(t) };
  },
  "AutoMovieMotionEquine.twitch": () => {
    const horse = horseWalk("horse");
    const moved = compileMovement(
      AutoMovieMotionEquine.twitch({
        ...horse.subject, ...AutoMovieMotionEquine.TWITCH, at: TARGET, start: 0, end: 1, rise: 0.2, duration: 1, amplitude: 0.01,
      }),
      [horse.model],
    );
    const body = moved.bodies.at(-1)!;
    return {
      duration: body.end,
      read: (t: number) => ({
        root: body.pose(t).root,
        slide: body.skin?.(t).twitches[0]?.slide ?? 0,
      }),
    };
  },

  // Equine facial acts
  "AutoMovieMotionEquineFace.ears": horseAct((s) =>
    AutoMovieMotionEquineFace.ears({
      ...horsePhases(s),
      ears: { leftEar: { x: 0, y: 0, z: 1 }, rightEar: PINNED.rightEar },
    }),
  ),
  "AutoMovieMotionEquineFace.jaw": horseAct((s) =>
    AutoMovieMotionEquineFace.jaw({ ...horsePhases(s), action: "chew", degrees: 6, perMinute: 47.1 }),
  ),
  "AutoMovieMotionEquineFace.lip": horseAct((s) =>
    AutoMovieMotionEquineFace.lip({ ...horsePhases(s), action: "curl", degrees: 45 }),
  ),
  "AutoMovieMotionEquineFace.muzzle": horseAct((s) =>
    AutoMovieMotionEquineFace.muzzle({ ...horsePhases(s), point: { x: 0.12, y: 1.5, z: 1.42 } }),
  ),
  "AutoMovieMotionEquineFace.threaten": horseAct((s) =>
    AutoMovieMotionEquineFace.threaten({
      ...horsePhases(s),
      pinned: PINNED,
      watch: {
        target: { type: "world", transform: { position: { x: 1, y: 1.6, z: 3 }, rotation: origin.rotation } },
        start: 0, end: 2, ease: 0.5,
      },
    }),
  ),

  // Multi-gait equine table
  "AutoMovieMotionEquineGait.gaits": () => {
    const horse = horseWalk("horse", "horse", 10);
    const pose = {
      bob: 0,
      nod: { range: 0, timing: "support" as const },
      lift: { fore: 0.04, hind: 0.04 },
      fold: { fore: 45, hind: 30 },
    };
    const table = AutoMovieMotionEquineGait.gaits({
      reference: 1.6,
      scaling: "absolute",
      follow: { fore: 0.3, hind: 0.3 },
      hysteresis: 0.1,
      pose: { walk: pose, trot: pose, canter: pose, gallop: pose },
      gallopHind: 0.42,
      changes: {
        trot: { type: "speed", speed: 2.5 },
        canter: { type: "speed", speed: 5 },
        gallop: { type: "speed", speed: 6.5 },
      },
    });
    return posed(
      AutoMovieMotionLegged.move({ ...horse.subject, table, trajectory: horse.route }),
      [horse.model],
    );
  },

  // Equine ride figures & modifiers
  "AutoMovieMotionEquineRide.bankSlide": riddenFigure(
    AutoMovieMotionEquineRide.bankSlide({ ...RIDE_WINDOW, advance: { share: 0.25 }, fold: 40, pitch: 20, lift: 1 }),
  ),
  "AutoMovieMotionEquineRide.breathe": () => {
    const horse = horseWalk("horse");
    const moved = compileMovement(
      {
        ...AutoMovieMotionLegged.move({ ...horse.subject, trajectory: horse.route }),
        breath: AutoMovieMotionEquineRide.breathe({
          rest: { rate: 12, depth: 0.004 },
          depth: 0.012,
          flare: { rate: 90, widen: 0.6 },
        }),
      },
      [horse.model],
    );
    const body = moved.bodies.at(-1)!;
    return {
      duration: body.end,
      read: (t: number) => ({
        root: body.pose(t).root,
        breath: body.skin?.(t).breath,
      }),
    };
  },
  "AutoMovieMotionEquineRide.cut": () => {
    const cowModel = AutoMovieArchetypeOx.create({
      ...AutoMovieArchetypeOx.REFERENCE,
      id: "cow",
      tempo: 0,
      location: profileEntityLocation,
    });
    const cowTable = walkingTable("ox");
    const cowSpeed: number = cowTable.gaits.walk!.rows[0]!.speed;
    const cow: IAutoMovieMotionMovementLegged = AutoMovieMotionLegged.move({
      table: cowTable,
      model: modelRef("cow", "model"),
      ground: GROUND,
      trajectory: {
        start: { x: 0, z: 0, heading: 0 },
        legs: [{ kind: "straight", length: 8 }],
        cruise: cowSpeed,
        startSpeed: cowSpeed,
        endSpeed: cowSpeed,
      },
    });
    const cutter = horseWalk("cutter");
    return posed(
      AutoMovieMotionEquineRide.cut({
        ...cutter.subject,
        cow,
        offset: { x: 0.7, z: 0.2 },
        delay: 0.2,
        watch: {
          target: { type: "world", transform: { position: { x: 0, y: 1, z: 4 }, rotation: origin.rotation } },
          start: 0,
          end: 6,
          ease: 0.2,
        },
      }),
      [cowModel, cutter.model],
    );
  },
  "AutoMovieMotionEquineRide.draw": () => {
    const horse = horseWalk("drafter", "harness");
    const pull = AutoMovieMotionEquineRide.draw({
      site: "leftDraft",
      bearing: [
        { pull: 0, fore: 2453.4 / (2453.4 + 1568.6) },
        { pull: 260 / 4021, fore: 2334.8 / (2334.8 + 1737.1) },
        { pull: 490 / 4021, fore: 2286.9 / (2286.9 + 1826.4) },
        { pull: 710 / 4021, fore: 2198.8 / (2198.8 + 1997.3) },
      ],
      force: 700,
      rise: 18,
      start: 0,
      end: 8,
    });
    return posed(
      { ...AutoMovieMotionLegged.move({ ...horse.subject, trajectory: horse.route }), pull },
      [horse.model],
    );
  },
  "AutoMovieMotionEquineRide.follow": () => {
    const mareWalk = horseWalk("mare", "mare");
    const mare = AutoMovieMotionLegged.move({ ...mareWalk.subject, trajectory: mareWalk.route });
    const foalWalk = horseWalk("foal", "foal");
    return posed(
      AutoMovieMotionEquineRide.follow({
        ...foalWalk.subject,
        mare,
        side: "left",
        out: 0.8,
        back: 1.5,
      }),
      [mareWalk.model, foalWalk.model],
    );
  },
  "AutoMovieMotionEquineRide.jump": riddenFigure(
    AutoMovieMotionEquineRide.jump({
      ...AutoMovieMotionEquineRide.JUMP_FORM,
      distance: 3, height: 0.8, spread: 1, clearance: 0.05, gather: 0.05, landing: 0.05,
    }),
  ),
  "AutoMovieMotionEquineRide.lame": () => {
    const horse = horseWalk("lame");
    return posed(
      {
        ...AutoMovieMotionLegged.move({ ...horse.subject, trajectory: horse.route }),
        lameness: AutoMovieMotionEquineRide.lame({
          limb: "leftFore", excursion: 0.024, withers: AutoMovieMotionEquineRide.WITHERS_COMPENSATION,
        }),
      },
      [horse.model],
    );
  },
  "AutoMovieMotionEquineRide.pirouette": riddenFigure(
    AutoMovieMotionEquineRide.pirouette({ ...RIDE_WINDOW, side: "left" }),
  ),
  "AutoMovieMotionEquineRide.plough": () => {
    const horse = horseWalk("drafter", "harness", 8);
    const plough = suppliedPlough();
    const leader = AutoMovieMotionLegged.move({ ...horse.subject, trajectory: horse.route });
    return posed(
      AutoMovieMotionEquineRide.plough({
        model: modelRef("plough", "supplied-model"),
        leader,
        site: "leftDraft",
        length: 2,
        furrows: [{ start: 1, end: 2, depth: 0.15, entry: 0.6 }],
      }),
      [horse.model, plough],
    );
  },
  "AutoMovieMotionEquineRide.scramble": riddenFigure(
    AutoMovieMotionEquineRide.scramble({
      ...RIDE_WINDOW,
      bound: 0.8,
      fold: 40,
      lifts: { leftFore: 0.3, rightFore: 0.3, leftHind: 0.15, rightHind: 0.15 },
    }),
  ),
  "AutoMovieMotionEquineRide.shoulderIn": riddenFigure(
    AutoMovieMotionEquineRide.shoulderIn({ ...RIDE_WINDOW, side: "left" }),
  ),
  "AutoMovieMotionEquineRide.slideStop": riddenFigure(
    AutoMovieMotionEquineRide.slideStop({ start: 1, end: 3, entry: 0.2, advance: 0.4 }),
  ),
  "AutoMovieMotionEquineRide.spanishWalk": riddenFigure(
    AutoMovieMotionEquineRide.spanishWalk({ ...RIDE_WINDOW, turn: -60 }),
  ),
  "AutoMovieMotionEquineRide.swim": riddenFigure(
    AutoMovieMotionEquineRide.swim({
      ...RIDE_WINDOW,
      water: 1,
      immersion: 0.4,
      neck: 20,
      cycle: 1.2,
      phases: { leftFore: 0, rightHind: 0, rightFore: 0.5, leftHind: 0.5 },
      fore: [
        { flexion: -55, extension: -25, flexed: 0.135, extended: 0.73 },
        { flexion: 52.8, extension: 125.9, flexed: 0.4325, extended: 0.135 },
        { flexion: 60.9, extension: 156.7, flexed: 0.28375, extended: 0.135 },
        { flexion: 111.4, extension: 188.3, flexed: 0.73, extended: 0 },
      ],
      hind: [
        { flexion: 5, extension: 35, flexed: 0, extended: 0.8 / 1.2 },
        { flexion: 60.5, extension: 111.5, flexed: 0.3, extended: 0.86 },
        { flexion: 43.7, extension: 154.7, flexed: 0.58, extended: 0.8 },
        { flexion: 76.8, extension: 188.9, flexed: 0.36, extended: 0.86 },
      ],
    }),
  ),
  "AutoMovieMotionEquineRide.team": () => {
    const lead = horseWalk("pole");
    const pole = AutoMovieMotionLegged.move({ ...lead.subject, trajectory: lead.route });
    const wheelLeft = horseWalk("wheelLeft", "harness");
    const wheelRight = horseWalk("wheelRight", "harness");
    const leadLeft = horseWalk("leadLeft", "harness");
    const leadRight = horseWalk("leadRight", "harness");
    const places = AutoMovieMotionEquineRide.PLACES.fourInHand;
    const team = AutoMovieMotionEquineRide.team({
      pole,
      spacing: 1,
      length: 3,
      horses: [
        { ...wheelLeft.subject, place: places[0], ahead: 0 },
        { ...wheelRight.subject, place: places[1], ahead: 0 },
        { ...leadLeft.subject, place: places[2], ahead: 0 },
        { ...leadRight.subject, place: places[3], ahead: 0.2 },
      ],
    });
    return posed(team[0]!, [lead.model, wheelLeft.model]);
  },
  "AutoMovieMotionEquineRide.twoTrack": riddenFigure(
    AutoMovieMotionEquineRide.twoTrack({ ...RIDE_WINDOW, toward: "left", angle: 15 }),
  ),

  // Legged core & Quadruped laws
  "AutoMovieMotionLegged.act": horseAct((s) =>
    AutoMovieMotionLegged.act(horsePhases(s), {
      type: "keyed",
      keys: [
        { share: 0, posture: "stand" },
        { share: 0.5, posture: "stand", turns: { neck: [0, 15, 0] } },
        { share: 1, posture: "stand" },
      ],
    }),
  ),
  "AutoMovieMotionLegged.keyed": horseAct((s) =>
    AutoMovieMotionLegged.keyed(horsePhases(s), [
      { share: 0, posture: "stand" },
      { share: 0.5, posture: "stand", turns: { neck: [0, -15, 0] } },
      { share: 1, posture: "stand" },
    ]),
  ),
  "AutoMovieMotionQuadruped.face": horseAct((s) =>
    AutoMovieMotionQuadruped.face(
      AutoMovieMotionQuadruped.sit({ ...s, start: 0, end: 1 }),
      [{ links: ["neck", "head"], target: TARGET, start: 0, end: 1, ease: 0.2 }],
    ),
  ),
  "AutoMovieMotionQuadruped.lie": horseAct((s) =>
    AutoMovieMotionQuadruped.lie({
      ...s,
      start: 0,
      down: 1,
      roll: { posture: "lieRight", start: 1.5, reached: 2, leave: 2.5, end: 3 },
      up: 3.5,
      end: 4,
    }),
  ),
  "AutoMovieMotionQuadrupedGait.dogTrot": () => {
    const dog = AutoMovieArchetypeDog.create(
      { ...AutoMovieArchetypeDog.REFERENCE, id: "dog", tempo: 0, location: profileEntityLocation },
      1,
    );
    const table = AutoMovieMotionQuadrupedGait.dogTrot({
      reference: 0.55,
      scaling: "absolute",
      bob: 0,
      nod: { range: 0, timing: "support" },
      lift: { fore: 0.04, hind: 0.04 },
      fold: { fore: 45, hind: 30 },
      follow: { fore: 0.3, hind: 0.3 },
    });
    return posed(
      AutoMovieMotionLegged.move({
        model: modelRef("dog", "model"),
        table,
        ground: GROUND,
        trajectory: {
          start: { x: 0, z: 0, heading: 0 },
          legs: [{ kind: "straight", length: 6 }],
          cruise: 2.69,
          startSpeed: 2.69,
          endSpeed: 2.69,
        },
      }),
      [dog],
    );
  },
  "AutoMovieMotionQuadrupedGait.walk": () => {
    const dog = AutoMovieArchetypeDog.create(
      { ...AutoMovieArchetypeDog.REFERENCE, id: "dog", tempo: 0, location: profileEntityLocation },
      1,
    );
    const table = walkingTable("dog");
    const speed: number = table.gaits.walk!.rows[0]!.speed;
    return posed(
      AutoMovieMotionLegged.move({
        model: modelRef("dog", "model"),
        table,
        ground: GROUND,
        trajectory: {
          start: { x: 0, z: 0, heading: 0 },
          legs: [{ kind: "straight", length: 4 }],
          cruise: speed,
          startSpeed: speed,
          endSpeed: speed,
        },
      }),
      [dog],
    );
  },
};

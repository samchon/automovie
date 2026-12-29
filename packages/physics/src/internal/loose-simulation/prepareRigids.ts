import type {
  IAutoMovieRigLink,
  IAutoMovieRigSolid,
} from "@automovie/interface";

import type { AutoMoviePhysicsFlight } from "../../services/AutoMoviePhysicsFlight";
import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import type { AutoMoviePhysicsLooseSimulation } from "../../services/AutoMoviePhysicsLooseSimulation";
import { findChannel } from "../contents-weighing/findChannel";
import type { IFindingReport } from "../findings/IFindingReport";
import { STATE } from "../free-flight/STATE";
import { fillShape } from "../free-flight/fillShape";
import { prepareFlightBody } from "../free-flight/prepareFlightBody";
import { FRAME } from "../influence/FRAME";
import { assumeMass } from "../influence/assumeMass";
import { carryFrame } from "../influence/carryFrame";
import type { createWaveFrameCache } from "../influence/createWaveFrameCache";
import { prepareInfluence } from "../influence/prepareInfluence";
import { readMoveFrame } from "../influence/readMoveFrame";
import { writeStillFrame } from "../influence/writeStillFrame";
import type { IBodyMass } from "./IBodyMass";
import type { IEndReader } from "./IEndReader";
import type { ILooseCarrier } from "./ILooseCarrier";
import type { ILooseEnd } from "./ILooseEnd";
import type { ILooseGroup } from "./ILooseGroup";
import type { ILooseJoint } from "./ILooseJoint";
import type { ILooseMatter } from "./ILooseMatter";
import type { ILooseMover } from "./ILooseMover";
import type { ILooseRigid } from "./ILooseRigid";
import type { ILooseSeat } from "./ILooseSeat";
import type { ILooseShift } from "./ILooseShift";
import type { ILooseSolid } from "./ILooseSolid";
import type { IPreparedRigids } from "./IPreparedRigids";
import { combineMasses } from "./combineMasses";
import { createStillMove } from "./createStillMove";
import { createUpright } from "./createUpright";
import { findCarrier } from "./findCarrier";
import { frameAgainst } from "./frameAgainst";
import { leavesOf } from "./leavesOf";
import { moveShape } from "./moveShape";
import { placeSolid } from "./placeSolid";
import { prepareEnds } from "./prepareEnds";
import { readBeginValues } from "./readBeginValues";
import { readBreaks } from "./readBreaks";
import { readEnd } from "./readEnd";
import { readFreedoms } from "./readFreedoms";
import { readLinkFrames } from "./readLinkFrames";
import { seatLaws } from "./seatLaws";
import { standsWithin } from "./standsWithin";
import { weighLink } from "./weighLink";

/**
 * Prepare the bodies whose root is free and the links behind loose joints.
 *
 * A link that stands against a free root is one body with it, and one that stands against a link
 * behind a loose joint is one body with that link. Where something leads a joint between them the link
 * moves inside that body by a known movement, and the body has six unknown speeds as before. A joint
 * that something leads and whose movement is not given stands as at the begin, which is told.
 *
 * What acts on a body may have a frame on another one that is moved here as well, or on the points of a loose part. So
 * all bodies are listed first, and the laws are seated behind that.
 *
 * @param parts The loose parts that are made of points.
 * @param movers What leads so far. The carriers of loose joints are added, and what carries a frame of a law.
 */
export function prepareRigids(
  report: IFindingReport,
  props: AutoMoviePhysicsLooseSimulation.IProps,
  parts: { readonly matters: readonly ILooseMatter[]; readonly carried: readonly ILooseMatter[] },
  movers: ILooseMover[],
  rest: Float64Array,
  waveCache?: ReturnType<typeof createWaveFrameCache>,
): IPreparedRigids {
  const { bodies, laws, gravity, interval, tolerance } = props;
  let initial: Float64Array | undefined;
  const listed: Omit<ILooseRigid, "reach" | "outside" | "watch">[] = [];
  /** Prepares what acts on each of them, in their order. */
  const acts: (() => Pick<ILooseRigid, "outside" | "watch">)[] = [];
  const shifts: ILooseShift[] = [];
  const joints: ILooseJoint[] = [];
  const groups: ILooseGroup[] = [];
  const solids: Omit<ILooseSolid, "inner" | "sheet">[] = [];
  const seats: Map<string, ILooseSeat> = new Map();
  let coordinates: number = 0;
  function seatOf(body: number, link: number): ILooseSeat | null {
    return seats.get(`${body}/${link}`) ?? null;
  }
  const findEnd: IEndReader = prepareEnds(report, props, parts, movers, seatOf);

  for (const law of laws)
    if (
      (law.type === "force" ||
      law.type === "impulse") &&
      (law.at.type === "moves" ||
      law.at.type === "told")
    )
      report.tell("unsupported", law.statement, "a frame on a link or a loose part", `Statement ${law.statement} pushes at a frame that nothing carries. It is left out.`, "Put the frame on what is pushed.", [law.statement]);

  for (const [index, given] of bodies.entries()) {
    const { body, rig: resolved, loose, pieces, shape, moves: turning } = given;
    const { rig, links } = resolved;
    const owned: readonly { readonly part: number; readonly links: readonly number[] }[] = loose.flatMap((
      part,
    ) => {
      const declared = rig.loose?.[part];
      if (declared?.type !== "joints") return [];
      const names: ReadonlySet<string> = new Set(declared.joints);
      const own: readonly number[] = [...links.keys()].filter((link) => links[link].joint >= 0 && names.has(rig.joints![links[link].joint].id));
      if (own.length > 0) return [{ part, links: own }];
      report.tell("reference", [body, part], "joints of the rig", `Loose part "${declared.id}" of body ${body} names no joint of its rig. It is left out.`, "Name joints that the rig declares.");
      return [];
    }).sort((a, b) => a.links[0] - b.links[0]);
    const hung: ReadonlySet<number> = new Set(
      owned.flatMap((one) => one.links),
    );
    const free: boolean = pieces === null ||
      (pieces.place === null &&
      pieces.holder < 0);
    if (!free && hung.size === 0) continue;

    /** The link behind a loose joint with which each one moves, or -1 for those of the root. */
    const leaders: number[] = [];
    const groupsByLeader = new Map<number, number[]>();
    const declaredById = new Map<string, IAutoMovieRigLink>();
    for (const member of rig.links) {
      const { id } = member;
      if (!declaredById.has(id)) declaredById.set(id, member);
    }
    /** Whether something leads a joint between each link and that one. */
    const moves: boolean[] = [];
    for (const [link, { parent, first, count }] of links.entries()) {
      leaders.push(hung.has(link) ? link : parent >= 0 ? leaders[parent] : -1);
      const leader = leaders[link];
      const group = groupsByLeader.get(leader);
      if (group) group.push(link);
      else groupsByLeader.set(leader, [link]);
      moves.push(
        !hung.has(link) && ((parent >= 0 && moves[parent]) || Array.from({ length: count }, (
          _,
          k,
        ) => first + k).some((
          one,
        ) => Boolean(pieces?.coordinates[one]))),
      );
    }
    const led: readonly number[] = [...links.keys()].filter(
      (link) => moves[link] && !turning?.[link] && (free || leaders[link] >= 0),
    );
    if (led.length > 0)
      report.tell("reference", [body, ...led], "the movement of each link that something leads against what is loose", `Something leads the joints of links ${led.join(", ")} of body ${body}, and what carries them is loose. How they move against it is not given, so they stand as at second ${interval.start}.`, "Give the movement of these links against the link that carries them loose.");
    // A vessel weighs over the whole interval what it holds at its begin.
    const channel = findChannel(resolved);
    const values: readonly number[] = readBeginValues(given, interval.start);
    const frames: readonly Float64Array[] = readLinkFrames(resolved, values);

    /** List the links of a rigid body, and tell what carries them and their solids. */
    function gather(rigid: number, leader: number): readonly IMember[] {
      return (groupsByLeader.get(leader) ?? []).map((
        link,
      ): IMember => {
        const first: boolean = leader < 0 ? links[link].parent < 0 : link === leader;
        const given: AutoMoviePhysicsInfluencePreparing.IMove | null = (first ? null : turning?.[link]) ?? null;
        const frame: Float64Array = first ? createUpright() : given ? readBegin(given, interval.start) : leader < 0 ? frames[link] : frameAgainst(frames[leader], frames[link]);
        const move: IMember["move"] = given && !standsWithin(given, interval.start, interval.end) ? given : null;
        const shift: number = move ? shifts.push({ rigid, link, move }) - 1 : -1;
        seats.set(`${body}/${link}`, { rigid, frame: move ? createUpright() : frame, shift });
        const declared = declaredById.get(links[link].id)!;
        const own: readonly IAutoMovieRigSolid[] = declared.solids.filter((
          { kind },
        ) => kind !== "terrain");
        if (own.length < declared.solids.length)
          report.tell("unsupported", [body, link], "a solid that can move", `Link ${link} of body ${body} is loose and has a ground as a solid. The ground is left out.`, "Give it another solid.");
        for (const solid of own)
          solids.push({ part: { body, link, loose: null }, solid: first || move ? solid : placeSolid(frame, solid), clearance: 0, rigid, shift, material: rig.materials?.find((
            { id },
          ) => id === solid.material) ?? null });
        return { ...weighLink(report, { ...declared, solids: own }, [body, link], resolved, values, channel), link, declared, frame, move, solids: own };
      });
    }
    /**
     * Prepare what acts beside weight on these links as one rigid body.
     *
     * @param mass Kilograms of all of them.
     */
    function act(
      members: readonly IMember[],
      mass: number,
    ): Pick<ILooseRigid, "outside" | "watch"> {
      if (laws.length === 0) return { outside: null };
      let states: Float64Array | undefined;
      let places: Float64Array = rest;
      let watches: boolean = false;
      function follow(
        statement: number,
        frame: AutoMoviePhysicsInfluencePreparing.IFrameOnLink | AutoMoviePhysicsInfluencePreparing.IFramePoints,
      ): AutoMoviePhysicsInfluencePreparing.IFrameTold | null {
        const end: ILooseEnd | null = findEnd(statement, frame, true);
        if (!end) return null;
        watches ||= leavesOf(end).some(({ mover }) => mover < 0);
        return {
          type: "told",
          read: (second, out): void => {
            if (!states) {
              initial ??= Float64Array.from(
                { length: STATE * listed.length },
                (_, k) => (k % STATE === 6 ? 1 : 0),
              );
              states = initial;
            }
            out.set(readEnd({ movers, rigids: listed, shifts, report, distance: tolerance.distance }, end, places, states, second).frame!);
          },
        };
      }
      const acting: readonly AutoMoviePhysicsInfluencePreparing.ILaw[] = seatLaws(
        report,
        laws,
        body,
        members.map(({ link }) => link),
        follow,
      );
      if (acting.length === 0) return { outside: null };
      const outside: AutoMoviePhysicsInfluencePreparing.IReader | null = report.take(
        prepareInfluence(
          {
            body: {
              body,
              links: members.map((one, place) => ({
                mass: members.length === 1 ? mass : one.mass,
                centre: one.centre,
                solids: one.declared.solids,
                flow: one.declared.flow ?? null,
                moves: place === 0
                  ? null
                  : (one.move ?? createStillMove(one.frame, interval.start)),
              })),
            },
            laws: acting,
            gravity,
            interval,
            tolerance: tolerance.distance,
          },
          waveCache,
        ),
      );
      if (!watches) return { outside };
      return {
        outside,
        watch: (now, points): void => {
          states = now;
          places = points;
        },
      };
    }

    /** Add the masses of these links. What has none in all gets one, which is told. */
    function weigh(
      members: readonly IMember[],
    ): IBodyMass & { readonly placed: readonly IAutoMovieRigSolid[] } {
      const placed: readonly IAutoMovieRigSolid[] = members.flatMap(
        ({ frame, solids: own }) => own.map((solid) => placeSolid(frame, solid)),
      );
      const whole: IBodyMass = combineMasses(members);
      if (whole.mass > 0 && whole.mass < Infinity) return { ...whole, placed };
      const mass: number = assumeMass(placed);
      report.tell(
        "missing",
        [body, members[0].link, mass],
        "a mass above 0 kilograms",
        `Link ${members[0].link} of body ${body} is loose and has no mass with what stands against it. ${mass} kilograms are assumed.`,
        "Give the link a mass, or its material a density.",
      );
      return { ...whole, mass, placed };
    }

    /**
     * Tell the mass over time of some links as one rigid body.
     *
     * @param mass Kilograms that count. When the links tell none, nothing says how it moves inside.
     * @param filled How it lies at the begin.
     */
    function shapeOf(
      members: readonly IMember[],
      mass: number,
      filled: ReturnType<typeof fillShape>,
    ): ILooseRigid["shape"] {
      const told: number = members.reduce((sum, one) => sum + one.mass, 0);
      if (told !== mass || members.every(({ move }) => !move))
        return prepareFlightBody({ shape: filled.shape });
      return moveShape({
        parts: members,
        mass,
        even: filled.assumed ? filled.shape[0].inertia : null,
        interval,
      });
    }

    if (free) {
      const rigid: number = listed.length;
      const members: readonly IMember[] = gather(rigid, -1);
      const { mass, centre, inertia, placed } = weigh(members);
      // Without an entry the links tell it, those that move inside at every second.
      const filled = fillShape(
        report,
        {
          body,
          shape: shape.length > 0
            ? shape
            : [stand(interval.start, centre, inertia)],
          solids: placed,
        },
        mass,
        interval.start,
      );
      if (filled.assumed) tellInertia(report, body, filled.shape[0].inertia[0]);
      acts.push(() => act(members, mass));
      listed.push({
        index,
        body,
        link: 0,
        mass,
        shape: shape.length > 0
          ? prepareFlightBody({ shape: filled.shape })
          : shapeOf(members, mass, filled),
      });
      groups.push({
        index,
        part: { body, link: null, loose: null },
        first: rigid,
        count: 1,
        joint: joints.length,
        joints: 0,
        coordinate: coordinates,
        coordinates: 0,
      });
    }

    for (const { part, links: own } of owned) {
      const [first, joint, coordinate]: [number, number, number] = [
        listed.length,
        joints.length,
        coordinates,
      ];
      for (const link of own) {
        const { id, parent, joint: number } = links[link];
        const { frame, motion, breaks } = rig.joints![number];
        const child: number = listed.length;
        const members: readonly IMember[] = gather(child, link);
        const whole = weigh(members);
        // A link without any inertia can turn only together with its lever.
        const known: boolean = members.some(({ mass }) => mass > 0);
        const filled = known
          ? {
              shape: [stand(interval.start, whole.centre, whole.inertia)],
              assumed: false,
            }
          : fillShape(
              report,
              {
                body,
                shape: [stand(interval.start, whole.centre, whole.inertia)],
                solids: whole.placed,
              },
              whole.mass,
              interval.start,
            );
        if (filled.assumed)
          tellInertia(report, body, filled.shape[0].inertia[0]);
        const freedoms: readonly ILooseJoint.IFreedom[] = readFreedoms(
          report,
          resolved,
          link,
          body,
        );
        const carrier: ILooseCarrier = findCarrier(
          props,
          movers,
          seatOf,
          body,
          parent,
        );
        if (!carrier.known)
          report.tell("reference", [body, parent], "the movement of the link that carries it", `Link "${id}" of body ${body} hangs loose on link ${parent}, whose movement in the world is not given. That link stands against its root as at the begin.`, "Name the link among the led ones.");

        const still: Float64Array = new Float64Array(FRAME);
        writeStillFrame(frame, still, 0);
        const base: Float64Array = new Float64Array(FRAME);
        carryFrame(carrier.frame, 0, still, 0, base, 0);
        acts.push(() => act(members, whole.mass));
        listed.push({
          index,
          body,
          link,
          mass: whole.mass,
          shape: shapeOf(members, whole.mass, filled),
        });
        joints.push({
          child,
          parent: carrier.rigid,
          mover: carrier.mover,
          shift: carrier.shift,
          frame: base,
          motion,
          first: coordinates,
          freedoms,
          lever: leverOf(whole.mass, filled.shape[0]),
          breaks: readBreaks(breaks),
          off: null,
        });
        coordinates += freedoms.length;
      }
      groups.push({
        index,
        part: { body, link: null, loose: part },
        first,
        count: own.length,
        joint,
        joints: own.length,
        coordinate,
        coordinates: coordinates - coordinate,
      });
    }
  }
  return {
    rigids: listed.map((rigid, number) => ({ ...rigid, ...acts[number]() })),
    shifts,
    joints,
    coordinates,
    groups,
    solids,
    seatOf,
    readEnd: findEnd,
  };
}

/** A link of a rigid body. */
interface IMember extends IBodyMass {
  /** Number of the link. */
  readonly link: number;

  /** The link as its rig declares it. */
  readonly declared: IAutoMovieRigLink;

  /** The link in the axes of the body at the begin, as a frame that stands. */
  readonly frame: Float64Array;

  /** Its movement there, or `null` when it stands. */
  readonly move: AutoMoviePhysicsInfluencePreparing.IMove | null;

  /** Its solids in its own axes. */
  readonly solids: readonly IAutoMovieRigSolid[];
}

/** Read where a movement is at a second, as a frame that stands. */
function readBegin(
  move: AutoMoviePhysicsInfluencePreparing.IMove,
  second: number,
): Float64Array {
  const out: Float64Array = new Float64Array(FRAME);
  readMoveFrame(move, second, out, 0);
  return out.fill(0, 12);
}

/** A mass that stands, as a flight reads it. */
function stand(
  second: number,
  centre: IBodyMass["centre"],
  inertia: Float64Array,
): AutoMoviePhysicsFlight.IShape {
  return { second, centre, inertia, inner: { x: 0, y: 0, z: 0 } };
}

/** Tell that a body turns like a ball. */
function tellInertia(
  report: IFindingReport,
  body: number,
  inertia: number,
): void {
  report.tell(
    "missing",
    [body, inertia],
    "an inertia about each axis",
    `Body ${body} has no inertia about some axis. It turns like an even ball with ${inertia} kg m².`,
    "Give the body a solid with a volume, or state its inertia.",
  );
}

/** How far a link reaches from its joint: the way at which its mass resists a turn. */
function leverOf(
  mass: number,
  { centre, inertia }: AutoMoviePhysicsFlight.IShape,
): number {
  return Math.sqrt(
    (inertia[0] + inertia[1] + inertia[2]) / 2 / mass + centre.x * centre.x + centre.y * centre.y + centre.z * centre.z,
  );
}

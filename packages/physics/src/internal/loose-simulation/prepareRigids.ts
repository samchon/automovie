import type { IAutoMovieRigMass, IAutoMovieRigSolid, IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMoviePhysicsFlight } from "../../services/AutoMoviePhysicsFlight";
import { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import type { AutoMoviePhysicsLooseSimulation } from "../../services/AutoMoviePhysicsLooseSimulation";
import { prepareFlightBody } from "../free-flight/prepareFlightBody";
import { FRAME } from "../influence/FRAME";
import { carryFrame } from "../influence/carryFrame";
import { readPoint } from "../influence/readPoint";
import { refuseInfluence } from "../influence/refuseInfluence";
import { writeStillFrame } from "../influence/writeStillFrame";
import type { ILooseGroup } from "./ILooseGroup";
import type { ILooseJoint } from "./ILooseJoint";
import type { ILooseMover } from "./ILooseMover";
import type { ILooseRigid } from "./ILooseRigid";
import type { ILooseSeat } from "./ILooseSeat";
import type { ILooseSolid } from "./ILooseSolid";
import type { IPreparedRigids } from "./IPreparedRigids";
import { LOOSE } from "./LOOSE";
import { findLooseMover } from "./findLooseMover";
import { multiplyTurns } from "./multiplyTurns";
import { readFrameTurn } from "./readFrameTurn";
import { readFreedoms } from "./readFreedoms";
import { readLinkFrames } from "./readLinkFrames";

/**
 * Prepare the bodies whose root is free and the links behind loose joints, or name what is
 * not known.
 *
 * A link that stands against its free root is one body with it. So is what it carries.
 *
 * @param movers What leads so far. The carriers of loose joints are added.
 */
export function prepareRigids(props: AutoMoviePhysicsLooseSimulation.IProps, movers: ILooseMover[]): IAutoMovieStagingResult<IPreparedRigids> {
  const { bodies, outside, laws, gravity, interval } = props;
  const rigids: Omit<ILooseRigid, "reach">[] = [];
  const joints: ILooseJoint[] = [];
  const groups: ILooseGroup[] = [];
  const solids: Omit<ILooseSolid, "inner" | "sheet">[] = [];
  const seats: Map<string, ILooseSeat> = new Map();
  let coordinates: number = 0;
  function seatOf(body: number, link: number): ILooseSeat | null {
    return seats.get(`${body}/${link}`) ?? null;
  }

  for (const [index, given] of bodies.entries()) {
    const { body, rig: resolved, loose, pieces, shape } = given;
    const { rig, links } = resolved;
    const owned: readonly { readonly part: number; readonly links: readonly number[] }[] = loose.flatMap((part) => {
      const declared = rig.loose?.[part];
      if (declared?.type !== "joints") return [];
      const names: ReadonlySet<string> = new Set(declared.joints);
      return [{ part, links: [...links.keys()].filter((link) => links[link].joint >= 0 && names.has(rig.joints![links[link].joint].id)) }];
    }).sort((a, b) => a.links[0] - b.links[0]);
    const hung: ReadonlySet<number> = new Set(owned.flatMap((one) => one.links));
    /** Whether a link hangs on a loose joint, by itself or through what carries it. */
    const hangs: boolean[] = [];
    for (const [link, { parent }] of links.entries()) hangs.push(hung.has(link) || (parent >= 0 && hangs[parent]));
    const stiff: number = hangs.findIndex((own, link) => own && !hung.has(link));
    // @todo Carry a link that stands against a loose one as one body with it.
    if (stiff >= 0)
      return refuseInfluence(LOOSE, "unsupported", [body, stiff], "loose joints up to the end of a chain", `Link ${stiff} of body ${body} hangs behind a loose joint by one that is not loose.`, "Name its joint among the loose ones.");

    function addSolid(rigid: number, link: number, solid: IAutoMovieRigSolid): void {
      solids.push({ part: { body, link, loose: null }, solid, rigid, material: rig.materials?.find(({ id }) => id === solid.material) ?? null });
    }

    if (pieces === null || (pieces.place === null && pieces.holder < 0)) {
      if (shape.length === 0 || shape.some(({ second }, entry) => entry > 0 && second <= shape[entry - 1].second))
        return refuseInfluence(LOOSE, shape.length === 0 ? "missing" : "range", body, "its mass at one second or more, in rising order", `Body ${body} is free, and its mass is not given at rising seconds.`, "Give one entry for a body that keeps its shape.");
      const own: readonly number[] = [...links.keys()].filter((link) => !hangs[link]);
      const unknown: number | undefined = own.find((link) => rig.links.find(({ id }) => id === links[link].id)!.mass === null);
      if (unknown !== undefined)
        return refuseInfluence(LOOSE, "missing", [body, unknown], "the mass of each link", `Body ${body} is free, and the mass of its link ${unknown} is not known.`, "Give the link a mass, or its material a density.");
      const mass: number = own.reduce((sum, link) => sum + rig.links.find(({ id }) => id === links[link].id)!.mass!.mass, 0);
      if (!(mass > 0))
        return refuseInfluence(LOOSE, "range", [body, mass], "a mass above 0 kilograms", `Body ${body} is free and has no mass.`, "Give one of its links a mass.");
      const rigid: number = rigids.push({
        index, body, link: 0, mass, outside: outside[index] ?? null, shape: prepareFlightBody({ body, mass, shape, solids: [] }),
      }) - 1;
      groups.push({ index, part: { body, link: null, loose: null }, first: rigid, count: 1, joint: joints.length, joints: 0, coordinate: coordinates, coordinates: 0 });

      const values: ArrayLike<number> = pieces?.still ?? resolved.coordinates.map(({ rest }) => rest);
      const frames: readonly Float64Array[] = readLinkFrames(resolved, values);
      const moves: boolean[] = [];
      for (const [link, { parent, first, count }] of links.entries()) {
        moves.push((parent >= 0 && moves[parent]) || Array.from({ length: count }, (_, k) => first + k).some((one) => Boolean(pieces?.coordinates[one])));
        if (hangs[link]) continue;
        const declared: readonly IAutoMovieRigSolid[] = rig.links.find(({ id }) => id === links[link].id)!.solids;
        // @todo Let a solid move against the free root that carries it.
        if (moves[link]) {
          if (declared.length > 0)
            return refuseInfluence(LOOSE, "unsupported", [body, link], "links with solids that stand against a free root", `Link ${link} of body ${body} has solids and moves against its root, which is free.`, "Let its joints stand, or take the body out of the loose ones.");
          continue;
        }
        seats.set(`${body}/${link}`, { rigid, frame: frames[link] });
        for (const solid of declared) {
          if (solid.kind === "terrain")
            return refuseInfluence(LOOSE, "unsupported", [body, link], "a solid that can move", `Link ${link} of body ${body} is free and has a ground as a solid.`, "Give it another solid.");
          if (parent < 0) {
            addSolid(rigid, link, solid);
            continue;
          }
          const { position, rotation: { x, y, z, w } } = solid.transform;
          const [px, py, pz] = readPoint(frames[link], 0, position);
          const [a, b, c, d] = multiplyTurns(readFrameTurn(frames[link]), [x, y, z, w]);
          addSolid(rigid, link, { ...solid, transform: { position: { x: px, y: py, z: pz }, rotation: { x: a, y: b, z: c, w: d } } });
        }
      }
    }

    for (const { part, links: own } of owned) {
      const [first, joint, coordinate]: [number, number, number] = [rigids.length, joints.length, coordinates];
      for (const link of own) {
        const { id, parent, joint: number } = links[link];
        const declared = rig.links.find((one) => one.id === id)!;
        const { frame, motion } = rig.joints![number];
        const { mass, flow } = declared;
        if (!mass || !(mass.mass > 0))
          return refuseInfluence(LOOSE, "missing", [body, link], "a mass above 0 kilograms", `Link "${id}" of body ${body} hangs on a loose joint, and it has no known mass.`, "Give the link a mass, or its material a density.");
        if (declared.solids.some(({ kind }) => kind === "terrain"))
          return refuseInfluence(LOOSE, "unsupported", [body, link], "a solid that can move", `Link "${id}" of body ${body} hangs loose and has a ground as a solid.`, "Give it another solid.");
        const freedoms = readFreedoms(resolved, link, body);
        if (!freedoms.success) return freedoms;
        const seat: ILooseSeat | null = seatOf(body, parent);
        const mover: number = seat ? -1 : findLooseMover(props, movers, { type: "link", body, link: parent });
        if (!seat && mover < 0)
          return refuseInfluence(LOOSE, "missing", [body, parent], "the movement of the link that carries it", `Link "${id}" of body ${body} hangs loose on link ${parent}, whose movement in the world is not given.`, "Name the link among the led ones.");

        const still: Float64Array = new Float64Array(FRAME);
        writeStillFrame(frame, still, 0);
        const base: Float64Array = new Float64Array(FRAME);
        if (seat) carryFrame(seat.frame, 0, still, 0, base, 0);
        const acting = laws.filter((law) => (law.type === "field" || law.type === "fluid") && law.on.includes(body));
        let reader: AutoMoviePhysicsInfluencePreparing.IReader | null = null;
        if (acting.length > 0) {
          const prepared = AutoMoviePhysicsInfluencePreparing.prepare({
            body: { body, links: [{ mass: mass.mass, centre: mass.centre, solids: declared.solids, flow: flow ?? null, moves: null }] }, laws: acting, gravity, interval,
          });
          if (!prepared.success) return { ...prepared, value: null };
          reader = prepared.value;
        }
        const child: number = rigids.push({
          index, body, link, mass: mass.mass, outside: reader, shape: prepareFlightBody({ body, mass: mass.mass, shape: [shapeOf(mass, interval.start)], solids: [] }),
        }) - 1;
        joints.push({
          child, parent: seat ? seat.rigid : -1, mover, frame: seat ? base : still, motion, first: coordinates, freedoms: freedoms.value, lever: leverOf(mass),
        });
        coordinates += freedoms.value.length;
        const upright: Float64Array = new Float64Array(FRAME);
        for (const at of [3, 7, 11]) upright[at] = 1;
        seats.set(`${body}/${link}`, { rigid: child, frame: upright });
        for (const solid of declared.solids) addSolid(child, link, solid);
      }
      groups.push({ index, part: { body, link: null, loose: part }, first, count: own.length, joint, joints: own.length, coordinate, coordinates: coordinates - coordinate });
    }
  }
  return { success: true, value: { rigids, joints, coordinates, groups, solids, seatOf } };
}

/** The mass of one link as a flight reads it. */
function shapeOf({ centre, moments, products }: IAutoMovieRigMass, second: number): AutoMoviePhysicsFlight.IShape {
  return { second, centre, inertia: Float64Array.of(moments.x, moments.y, moments.z, products.x, products.y, products.z), inner: { x: 0, y: 0, z: 0 } };
}

/** How far a link reaches from its joint: the way at which its mass resists a turn. */
function leverOf({ mass, centre, moments }: IAutoMovieRigMass): number {
  return Math.sqrt((moments.x + moments.y + moments.z) / 2 / mass + centre.x ** 2 + centre.y ** 2 + centre.z ** 2);
}

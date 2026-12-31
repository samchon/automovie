import {
  AutoMovieGeometryLooseSiteOperations,
  AutoMovieGeometryQuaternion,
} from "@automovie/geometry";
import type { IAutoMovieRigidTransform } from "@automovie/interface";

import type { AutoMoviePhysicsLooseSimulation } from "../../services/AutoMoviePhysicsLooseSimulation";
import type { IFindingReport } from "../findings/IFindingReport";
import { FRAME } from "../influence/FRAME";
import type { IFrameRule } from "../influence/IFrameRule";
import { carryFrame } from "../influence/carryFrame";
import { prepareFrameRule } from "../influence/prepareFrameRule";
import { writeStillFrame } from "../influence/writeStillFrame";
import type { IEndReader } from "./IEndReader";
import type { ILooseCarrier } from "./ILooseCarrier";
import type { ILooseEnd } from "./ILooseEnd";
import type { ILooseEndAlong } from "./ILooseEndAlong";
import type { ILooseEndMade } from "./ILooseEndMade";
import type { ILooseMatter } from "./ILooseMatter";
import type { ILooseMover } from "./ILooseMover";
import type { ILooseSeat } from "./ILooseSeat";
import { createUpright } from "./createUpright";
import { findCarrier } from "./findCarrier";
import { findLooseMover } from "./findLooseMover";
import { layAlong } from "./layAlong";

/** The place of the points itself, in the axes of the part. */
const HERE: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

/** An end of which nothing is known yet. */
const NONE: ILooseEnd = {
  points: [],
  weights: [],
  mover: -1,
  rigid: -1,
  shift: -1,
  own: null,
  index: -1,
};

/**
 * Prepare the finding of what carries the ends of holds and the frames of laws.
 *
 * An end on a part that is only carried is a place on the root of its body. An end on points has the axes that
 * the matter around them tells, and so has one that runs along a cord. They are read only where somebody asks for them.
 *
 * @param movers What leads so far. The led ends are added.
 * @param seatOf What finds the rigid body that carries a link.
 */
export function prepareEnds(
  report: IFindingReport,
  props: AutoMoviePhysicsLooseSimulation.IProps,
  { matters, carried }: { readonly matters: readonly ILooseMatter[]; readonly carried: readonly ILooseMatter[] },
  movers: ILooseMover[],
  seatOf: (body: number, link: number) => ILooseSeat | null,
): IEndReader {
  // Moving parts precede carried ones, including when a rig repeats a part.
  const parts = new Map<number, Map<number, ILooseMatter>>();
  const moving = new Set(matters);
  for (const list of [matters, carried])
    for (const matter of list) {
      const { body, loose } = matter.part;
      if (loose === null) continue;
      let own = parts.get(body);
      if (!own) {
        own = new Map();
        parts.set(body, own);
      }
      if (!own.has(loose)) own.set(loose, matter);
    }

  const beginFrames: Map<number, readonly Float64Array[]> = new Map();
  function place(
    body: number,
    link: number,
    at: Float64Array,
  ): { readonly end: ILooseEnd; readonly known: boolean } {
    const { mover, rigid, shift, frame, known }: ILooseCarrier = findCarrier(
      props,
      movers,
      seatOf,
      body,
      link,
      beginFrames,
    );
    const own: Float64Array = new Float64Array(FRAME);
    carryFrame(frame, 0, at, 0, own, 0);
    return { end: { ...NONE, mover, rigid, shift, own }, known };
  }
  function readEnd(
    statement: number,
    end: Parameters<IEndReader>[1],
    framed: boolean,
  ): ILooseEnd | null {
    // Only whoever moves everything tells such a frame, and that is this simulation itself.
    if (end.type === "told") return null;
    if (end.type === "moves")
      return { ...NONE, mover: findLooseMover(props, movers, end), own: createUpright() };
    const at: Float64Array = new Float64Array(FRAME);
    if (end.type === "link") {
      writeStillFrame(end.at, at, 0);
      const { end: own, known } = place(end.body, end.link, at);
      return known ? own : null;
    }
    if (end.type === "along") {
      const along: ILooseEndAlong | null = layAlong(
        report,
        statement,
        matters,
        end,
        props.interval,
      );
      if (!along) return null;
      writeStillFrame(HERE, at, 0);
      const points: readonly number[] = [
        ...new Set(along.reaches.flatMap(({ a, b }) => [a, b])),
      ];
      return {
        ...NONE,
        index: parts.get(end.body)!.get(end.part)!.index,
        points,
        weights: points.map(() => 0),
        along: framed
          ? { ...along, axes: { statement, root: place(end.body, 0, at).end } }
          : along,
      };
    }
    if (end.type === "made") {
      const rule: IFrameRule = prepareFrameRule(
        end.rule,
        end.members.map(({ weight }) => weight),
      );
      const { x, y, z } = end.at.position;
      const members: ILooseEndMade.IMember[] = [];
      for (const [index, number] of rule.members.entries()) {
        const member = end.members[number];
        // A place beside a mean goes with its attitude, and that needs those of all.
        const own: ILooseEnd | null = readEnd(
          statement,
          "end" in member ? member.end : member.frame,
          rule.axes === "always"
            ? true
            : rule.axes === "all"
              ? framed || x !== 0 || y !== 0 || z !== 0
              : rule.axes === "second"
                ? index === 1 && (framed || x !== 0 || y !== 0 || z !== 0)
                : rule.axes === "first" && index === 0,
        );
        if (!own) return null;
        members.push({ end: own, weight: member.weight });
      }
      if (members.length === 0) return null;
      writeStillFrame(end.at, at, 0);
      return { ...NONE, own: at, made: { statement, members, rule } };
    }
    const matter: ILooseMatter | undefined = parts.get(end.body)?.get(end.part);
    if (
      !matter ||
      end.points.some((point) => point >= matter.declared.rest.length / 3)
    )
      return null;
    const { position, rotation } = end.at ?? HERE;
    if (!moving.has(matter)) {
      const [x, y, z]: readonly number[] = [0, 1, 2].map((axis) =>
        end.points.reduce(
          (sum, point, k) => sum + end.weights[k] * matter.rest[3 * point + axis],
          0,
        ),
      );
      writeStillFrame(
        {
          position: { x: x + position.x, y: y + position.y, z: z + position.z },
          rotation,
        },
        at,
        0,
      );
      return place(end.body, 0, at).end;
    }
    const { declared, mesh, first, index } = matter;
    // Whatever parts makes a copy of a point.
    const whole: boolean = mesh.count === declared.rest.length / 3;
    const beside: boolean = position.x !== 0 ||
      position.y !== 0 ||
      position.z !== 0;
    if (whole && !framed && !beside) {
      // A site uses the neighbours only for its axes. Sum repeated shares in declaration order,
      // then read the points in the same order as a site on the unchanged part.
      const shares: Map<number, number> = new Map();
      end.points.forEach((point, k) =>
        shares.set(point, (shares.get(point) ?? 0) + end.weights[k]),
      );
      const points: number[] = [...shares.keys()].filter((point) => shares.get(point) !== 0).sort(
        (a, b) => a - b,
      );
      return {
        ...NONE,
        index,
        points: points.map((point) => first + point),
        weights: points.map((point) => shares.get(point)!),
      };
    }
    const [site] = AutoMovieGeometryLooseSiteOperations.followLooseSite(
      declared,
      Array.from(end.points, (point, k) => ({
        index: point,
        weight: end.weights[k],
      })),
      [
        whole
          ? { points: mesh.count }
          : {
              points: mesh.count,
              from: { points: mesh.points, weights: mesh.weights },
              cells: mesh.cells,
            },
      ],
      rotation,
    );
    // Nothing there was left.
    if (!site) return null;
    const read: readonly number[] = Array.from(
      site.points,
      (point) => first + point,
    );
    const own: readonly number[] = [...site.weights.keys()].filter(
      (k) => site.weights[k] !== 0,
    );
    const bare: ILooseEnd = {
      ...NONE,
      index,
      points: own.map((k) => read[k]),
      weights: own.map((k) => site.weights[k]),
    };
    if (!framed && !beside) return bare;
    writeStillFrame(HERE, at, 0);
    return {
      ...bare,
      site: {
        statement,
        site,
        points: read,
        offset: beside
          ? AutoMovieGeometryQuaternion.rotateVector(AutoMovieGeometryQuaternion.inverse(rotation), position)
          : null,
        root: place(end.body, 0, at).end,
      },
    };
  }

  return readEnd;
}

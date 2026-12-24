import type { IAutoMovieMotionInterval, IAutoMovieStagingResult, IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import { FRAME } from "./FRAME";
import type { IFlowSolid } from "./IFlowSolid";
import type { IFrameReader } from "./IFrameReader";
import type { IInfluenceLaw } from "./IInfluenceLaw";
import type { IPreparedInfluence } from "./IPreparedInfluence";
import type { IPreparedPush } from "./IPreparedPush";
import { checkFluids } from "./checkFluids";
import { prepareFieldLaw } from "./prepareFieldLaw";
import { prepareFlowSolid } from "./prepareFlowSolid";
import { prepareFluidLaw } from "./prepareFluidLaw";
import { prepareForceLaw } from "./prepareForceLaw";
import { prepareFrameReader } from "./prepareFrameReader";
import { prepareTieLaw } from "./prepareTieLaw";
import { readAcceleration } from "./readAcceleration";
import { refuseInfluence } from "./refuseInfluence";

/**
 * Greatest density, kg/m³, of a fluid that need not know the volume of an open surface. Air
 * bears a thing by less than a hundredth of its weight from 120 kg/m³ upward.
 */
const THIN: number = 10;

/**
 * Prepare every influence on every body of a request.
 *
 * What cannot act on one of the bodies in the interval is left out. What reads a frame of
 * a body that is not given is refused.
 *
 * @param producer The operation that is asked.
 */
export function prepareInfluences(
  producer: string,
  { bodies, laws, gravity, interval }: {
    readonly bodies: readonly AutoMoviePhysicsInfluencePreparing.IBody[];
    readonly laws: readonly AutoMoviePhysicsInfluencePreparing.ILaw[];
    readonly gravity: IAutoMovieVector3;
    readonly interval: IAutoMovieMotionInterval;
  },
): IAutoMovieStagingResult<{ readonly influences: readonly IPreparedInfluence[]; readonly pushes: readonly IPreparedPush[] }> {
  const influences: IPreparedInfluence[] = [];
  const pushes: IPreparedPush[] = [];
  const place = (frame: AutoMoviePhysicsInfluencePreparing.IFrame): number =>
    (frame.type === "link" ? bodies.findIndex(({ body }) => body === frame.body) : -1);
  const list = (body: number, frames: readonly AutoMoviePhysicsInfluencePreparing.IFrame[]): readonly number[] =>
    [...new Set([body, ...frames.map(place)])].filter((one) => one >= 0);
  const unknown = (statement: number, body: number): ReturnType<typeof refuseInfluence> => refuseInfluence(
    producer, "missing", [statement, body], "the movement of every body that carries a frame of the statement",
    `Statement ${statement} has a frame on body ${body}, whose movement is not given here.`,
    "Give the frame by its movement, or ask for both bodies together.",
  );

  const solids: (readonly IFlowSolid[] | undefined)[] = [];
  const readSolids = (body: number): readonly IFlowSolid[] =>
    (solids[body] ??= bodies[body].links.flatMap(({ solids: own }, link) => own.flatMap((solid) => prepareFlowSolid(solid, link) ?? [])));

  for (const [source, law] of laws.entries()) {
    const { statement, during } = law;
    if (law.type === "impulse") {
      if (during.start < interval.start || during.start > interval.end) continue;
    } else if (during.start >= during.end || during.start >= interval.end && interval.end > interval.start || during.end <= interval.start) continue;

    if (law.type === "force" || law.type === "impulse") {
      if (law.at.type !== "link")
        return refuseInfluence(producer, "missing", statement, "a frame on a link", `Statement ${statement} pushes at a frame that no link carries.`, "Put the frame on the link that is pushed.");
      const body: number = place(law.at);
      if (body < 0) continue;
      const [readPlace, readAxes] = [law.at, law.in].map((frame) => prepareFrameReader(frame, bodies));
      if (typeof readPlace === "number") return unknown(statement, readPlace);
      if (typeof readAxes === "number") return unknown(statement, readAxes);
      const reads: readonly number[] = list(body, [law.in]);
      if (law.type === "impulse") pushes.push({ body, link: law.at.link, reads, law, place: readPlace, axes: readAxes });
      else influences.push({ body, source, reads, law: prepareForceLaw(law, body, law.at.link, readPlace, readAxes) });
      continue;
    }

    if (law.type === "tie") {
      const frames: readonly AutoMoviePhysicsInfluencePreparing.IFrame[] = [law.a, ...law.over, law.b];
      const own: readonly number[] = list(-1, frames);
      if (own.length === 0) continue;
      const readers: IFrameReader[] = [];
      for (const frame of frames) {
        const reader: IFrameReader | number = prepareFrameReader(frame, bodies);
        if (typeof reader === "number") return unknown(statement, reader);
        readers.push(reader);
      }
      if (law.length.times.length === 0 || law.length.coefficients.some((value, at) => at % 4 === 0 && value <= 0))
        return refuseInfluence(producer, "range", statement, "a length above 0 metres", `The tie of statement ${statement} has no length at some second.`, "Give it a length, or join the two frames by a relation.");
      for (const body of own) influences.push({ body, source, reads: own, law: prepareTieLaw(law, body, bodies[body], readers) });
      continue;
    }

    const frame: AutoMoviePhysicsInfluencePreparing.IFrame = law.type === "field" ? law.in : law.surface;
    for (const [body, given] of bodies.entries()) {
      if (!law.on.includes(given.body)) continue;
      const read: IFrameReader | number = prepareFrameReader(frame, bodies);
      if (typeof read === "number") return unknown(statement, read);
      let prepared: IInfluenceLaw;
      let reads: readonly number[] = list(body, [frame]);
      if (law.type === "field") {
        const masses: readonly number[] = given.links.flatMap(({ mass }) => mass ?? []);
        if (masses.length < given.links.length)
          return refuseInfluence(producer, "missing", [statement, given.body], "the mass of every link", `Statement ${statement} accelerates body ${given.body}, of which a link has no mass.`, "Give the link a mass or its material a density.");
        prepared = prepareFieldLaw(law, body, given, masses, read);
      } else {
        const around: readonly AutoMoviePhysicsInfluencePreparing.ILaw.IFluid[] = laws.flatMap((one) => (one.type === "fluid" && one.on.includes(given.body) ? [one] : []));
        const fault = checkFluids(around);
        if (fault)
          return refuseInfluence(producer, fault.kind, fault.statements, "one fluid at each place", `${fault.reason} They are statements ${fault.statements.join(" and ")} around body ${given.body}.`, "Give them times that follow each other, or turn the surface of the upper one over.");
        const own: readonly IFlowSolid[] = readSolids(body);
        if (law.bounded && law.density > THIN && own.some(({ mesh, rounds, volume }) => !mesh && rounds.length === 0 && volume === 0))
          return refuseInfluence(producer, "missing", [statement, given.body], "solids that bound a volume", `The fluid of statement ${statement} bears body ${given.body} by its volume, and one of its meshes is open.`, "Close the mesh, or give the link another solid for its volume.");
        const bounds: { read: IFrameReader; during: { start: number; end: number } }[] = [];
        for (const one of law.bounded ? [law] : around.filter(({ bounded }) => bounded)) {
          const surface: IFrameReader | number = prepareFrameReader(one.surface, bodies);
          if (typeof surface === "number") return unknown(one.statement, surface);
          bounds.push({ read: surface, during: one.during });
          reads = [...new Set([...reads, ...list(body, [one.surface])])];
        }
        const fields: { law: AutoMoviePhysicsInfluencePreparing.ILaw.IField; read: IFrameReader }[] = [];
        for (const one of laws) {
          if (one.type !== "field" || !one.on.includes(given.body)) continue;
          const reader: IFrameReader | number = prepareFrameReader(one.in, bodies);
          if (typeof reader === "number") return unknown(one.statement, reader);
          fields.push({ law: one, read: reader });
          reads = [...new Set([...reads, ...list(body, [one.in])])];
        }
        const carrier: Float64Array = new Float64Array(FRAME);
        prepared = prepareFluidLaw(law, body, given, own, read, bounds, (second, links, at) => {
          const sum: [number, number, number] = [gravity.x, gravity.y, gravity.z];
          for (const { law: field, read: readField } of fields) {
            if (second < field.during.start || second >= field.during.end) continue;
            readField(second, links, carrier);
            for (const [axis, value] of readAcceleration(field, second, carrier, at).entries()) sum[axis] += value;
          }
          return sum;
        });
      }
      influences.push({ body, source, reads, law: prepared });
    }
  }
  return { success: true, value: { influences, pushes } };
}

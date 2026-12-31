import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import type { AutoMoviePhysicsLooseSimulation } from "../../services/AutoMoviePhysicsLooseSimulation";
import { prepareClearanceReader } from "../clearance/prepareClearanceReader";
import type { IFindingReport } from "../findings/IFindingReport";
import { createWaveFrameCache } from "../influence/createWaveFrameCache";
import { prepareStream } from "../influence/prepareStream";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseClamp } from "./ILooseClamp";
import type { ILooseCord } from "./ILooseCord";
import type { ILooseEnd } from "./ILooseEnd";
import type { ILooseGroup } from "./ILooseGroup";
import type { ILooseHold } from "./ILooseHold";
import type { ILooseLaw } from "./ILooseLaw";
import type { ILooseMatter } from "./ILooseMatter";
import type { ILooseMover } from "./ILooseMover";
import type { ILoosePush } from "./ILoosePush";
import type { IPartMesh } from "./IPartMesh";
import { SAME } from "./SAME";
import { bendCords } from "./bendCords";
import { createLooseTrees } from "./createLooseTrees";
import { crossJoints } from "./crossJoints";
import { findLooseMover } from "./findLooseMover";
import { isLooseSheet } from "./isLooseSheet";
import { joinsPoints } from "./joinsPoints";
import { labelPieces } from "./labelPieces";
import { listClamps } from "./listClamps";
import { listGripped } from "./listGripped";
import { listMatters } from "./listMatters";
import { loadPoints } from "./loadPoints";
import { measurePair } from "./measurePair";
import { namesPart } from "./namesPart";
import { prepareFacetQueries } from "./prepareFacetQueries";
import { prepareGuides } from "./prepareGuides";
import { weighMatter } from "./weighMatter";
import { prepareHolds } from "./prepareHolds";
import { prepareLoops } from "./prepareLoops";
import { prepareMeshes } from "./prepareMeshes";
import { preparePoses } from "./preparePoses";
import { prepareRigids } from "./prepareRigids";
import { prepareSolids } from "./prepareSolids";
import { readStartStates } from "./readStartStates";
import { tellTwists } from "./tellTwists";
import { tieMatters } from "./tieMatters";

/** Seconds that are computed for a request without a length, one picture of a screen that shows 60 of them. The finding names it. */
const FRAME_LENGTH: number = 1 / 60;

/**
 * Metres and degrees that count as met when the request admits none.
 *
 * They are a choice for things of the size of a hand to a room, which the finding names: a millimetre, and the angle by which
 * a point 0.57 metres from the axis moves by as much. Both stay as they are when a scene is rescaled, so a scene of another
 * size states its own.
 */
const [NEAR, CLOSE]: readonly [number, number] = [0.001, 0.1];

/**
 * Prepare the loose parts and the rigid bodies of a request.
 *
 * What cannot be read is left out, and what nobody stated is assumed. Both are told.
 *
 * @param meshes Points and cells of the parts that were cut before. All others are as their rigs declare them.
 * @param tieLength Contact ties keep the two local radii between centres, including any clearance in the sheet.
 */
export function prepareLoose(
  report: IFindingReport,
  given: AutoMoviePhysicsLooseSimulation.IProps,
  meshes: readonly IPartMesh[] = [],
  tieLength: "rest" | "contact" = "rest",
  storage?: ILooseCase["storage"],
): ILooseCase {
  // A tie that pulls points is met with them, since a light point would swing against its force.
  const stretched: readonly AutoMoviePhysicsInfluencePreparing.ILaw.ITie[] = given.laws.flatMap(
    (law) => (law.type === "tie" && [law.a, ...law.over, law.b].some(hasPoints)
      ? [law]
      : []),
  );
  const read: AutoMoviePhysicsLooseSimulation.IProps = {
    ...given,
    laws: given.laws.filter(
      (law) => law.type !== "tie" || !stretched.includes(law),
    ),
    interval: keepInterval(report, given),
    tolerance: keepTolerance(report, given),
  };
  const movers: ILooseMover[] = [];
  const listed = listMatters(report, read, meshes);
  const { matters } = listed;
  const pointCount: number = matters.reduce((sum, matter) => sum + matter.count, 0);
  storage?.doubles(5 * pointCount);
  const masses = new Float64Array(pointCount);
  const rest = new Float64Array(3 * masses.length);
  for (const matter of matters) rest.set(matter.rest, 3 * matter.first);
  const waveCache = createWaveFrameCache();
  const { rigids: loosened, shifts, joints, coordinates, groups, seatOf, readEnd, solids: carried } = prepareRigids(
    report,
    read,
    listed,
    movers,
    rest,
    waveCache,
  );
  const supports: AutoMoviePhysicsLooseSimulation.ISupport[] = [];
  for (const support of read.supports ?? []) {
    const { statement, body, part, during, closes = 0 } = support;
    if (during.end <= read.interval.start || during.start >= read.interval.end) continue;
    if (during.end <= during.start || closes < 0 || during.start + closes > during.end ||
      !matters.some((matter) => matter.part.body === body && matter.part.loose === part && isLooseSheet(matter))) {
      report.tell("missing", [statement, body, part], "a sheet and time to reach its fit",
        `The support of part ${part} on body ${body} has no sheet or no time to close. It is left out.`,
        "Name a simulated sheet and let its support close within the interval.", statement < 0 ? [] : [statement], "error");
      continue;
    }
    if (supports.some((other) => other.body === body && other.part === part &&
      other.during.start < during.end && other.during.end > during.start)) {
      report.tell("conflict", [statement, body, part], "one fit at a time",
        `Sheet ${part} on body ${body} already has a support during statement ${statement}. The first is kept.`,
        "End the earlier support before another begins.", statement < 0 ? [] : [statement]);
      continue;
    }
    supports.push(support);
  }
  const props: AutoMoviePhysicsLooseSimulation.IProps = {
    ...read,
    supports: supports.length ? supports : undefined,
    changes: keepChanges(report, read, matters, listed.carried, groups),
  };
  const cords: ILooseCord[] = [];
  const pieces: number[] = [];
  const radii: Float64Array = new Float64Array(masses.length);
  let loads: Float64Array | undefined;
  for (const [number, matter] of matters.entries()) {
    const { declared, first, count, radius, mesh: { cells, parents } } = matter;
    const width: number = cells.length / parents.length;
    const weights = listed.masses[number]!;
    if (weights instanceof Float64Array) {
      storage?.work.debit("operations", parents.length);
      const fabrics = isLooseSheet(matter) ? matter.fabrics : null;
      for (let cell: number = 0; cell < parents.length; ++cell) {
        const share: number = weights[cell] / width;
        const reach: number = fabrics ? fabrics[cell]!.thickness / 2 : radius;
        for (let corner: number = 0; corner < width; ++corner) {
          const point: number = first + cells[width * cell + corner];
          masses[point] += share;
          // Where plies meet, the thickest one keeps things apart.
          if (fabrics) radii[point] = Math.max(radii[point], reach);
        }
      }
      if (!fabrics) radii.fill(radius, first, first + count);
      if (declared.carries?.length) {
        if (!loads) storage?.doubles(masses.length);
        loads ??= new Float64Array(masses.length);
        loadPoints(matter, loads, masses, radii);
      }
    } else {
      // Offsets can move when another part gains points. These entries
      // already include all attached loads in the original cell order.
      masses.set(weights.masses, first);
      radii.set(weights.radii, first);
      if (declared.carries?.length) {
        if (!loads) storage?.doubles(masses.length);
        loads ??= new Float64Array(masses.length);
        loads.set(weights.loads, first);
      }
      storage?.work.debit("traversed", 2 * count * (declared.carries?.length ? 3 : 2) * Float64Array.BYTES_PER_ELEMENT);
    }
    if (declared.type !== "cord") continue;
    const strands: Map<number, number[]> = new Map();
    for (const [point, label] of labelPieces(cells, 2, matter.count).entries()) {
      const strand = strands.get(label);
      if (strand) strand.push(first + point);
      else strands.set(label, [first + point]);
    }
    cords.push({
      ...matter,
      cord: declared,
      start: pieces.length / 2,
      pieces: parents.length,
      strands: [...strands.values()],
    });
    for (const point of cells) pieces.push(first + point);
  }
  // Two indices, one rest length and one compliance per cord segment.
  storage?.doubles(3 * (pieces.length / 2));
  const lengths: Float64Array = Float64Array.from(
    { length: pieces.length / 2 },
    (_, piece) => measurePair(rest, pieces[2 * piece + 1], pieces[2 * piece]),
  );

  const tied = tieMatters(report, props, matters, movers, seatOf, tieLength === "contact" ? radii : undefined);
  const guides = prepareGuides(report, props, cords, movers, seatOf);
  const holds: readonly ILooseHold[] = [
    ...prepareHolds(report, props, stretched, readEnd, seatOf),
    ...tied.holds,
    ...prepareLoops(props, movers, seatOf),
  ];

  const displaced: Float64Array[] = [];
  const laws: ILooseLaw[] = [];
  const pushes: ILoosePush[] = [];
  function lack(statement: number): void {
    report.tell(
      "reference",
      statement,
      "a frame whose movement is given",
      `Influence ${statement} is stated in a link whose movement is not given, or in a loose part that is not moved here. It does not act on loose parts.`,
      "Name the link among the led ones, or its body among the loose ones.",
      [statement],
    );
  }
  for (const law of props.laws) {
    if (law.type === "tie") continue;
    if (law.type === "force" || law.type === "impulse") {
      if (!hasPoints(law.at)) continue;
      const at: ILooseEnd | null = readEnd(
        law.statement,
        law.at,
        law.moment !== null,
      );
      const axes: ILooseEnd | null = readEnd(law.statement, law.in, true);
      if (!at || !axes) {
        lack(law.statement);
        continue;
      }
      pushes.push({ law, at, axes });
      continue;
    }
    const reached: readonly number[] = matters.flatMap(
      ({ part }, matter) => (law.on.includes(part.body) && (law.only?.some((
        { body, link },
      ) => body === part.body && link === null) ?? true)
        ? [matter]
        : []),
    );
    if (reached.length === 0) continue;
    const frame: AutoMoviePhysicsInfluencePreparing.IFrame = law.type === "field"
      ? law.in
      : law.surface;
    const seat: ILooseEnd | null = readEnd(law.statement, frame, true);
    if (!seat) {
      lack(law.statement);
      continue;
    }
    if (law.type === "fluid")
      for (const number of reached)
        if (matters[number].declared.type !== "cord") {
          const weights = listed.masses[number]!;
          displaced[number] = weights instanceof Float64Array
            ? weights : weights.displaced ?? weighMatter(matters[number]!);
        }
    const wave = law.type === "fluid" && law.waves
      ? waveCache.read(law.statement, law.waves, props.gravity, (warnings) => {
          for (const warning of warnings) {
            const reason: string = `Statement ${law.statement}: ${warning.reason}`;
            if (
              report.findings.some(
                (f) => f.severity === "warning" && f.kind === "range" && f.reason === reason,
              )
            )
              continue;
            report.tell(
              "range",
              [law.statement, warning.value],
              "a choppiness whose waves do not fold over",
              reason,
              warning.fix,
              undefined,
              "warning",
            );
          }
        })
      : null;
    if (wave && typeof wave !== "function") {
      const reason: string = `The waves of statement ${law.statement} cannot be read: ${wave.axis} is ${wave.value}. Its surface stays plain.`;
      if (
        report.findings.some(
          (f) => f.severity === "error" && f.kind === "range" && f.reason === reason,
        )
      ) {
        report.leave(law.statement);
      } else {
        report.tell(
          "range",
          [law.statement, wave.value],
          "waves that a surface can have",
          reason,
          wave.fix,
          [law.statement],
        );
      }
    }
    laws.push({
      law,
      frame: seat,
      matters: reached,
      vary: law.type === "fluid" ? prepareStream(law) : null,
      wave: typeof wave === "function" ? wave : null,
    });
  }

  const owners: readonly number[] = matters.flatMap(({ count }, matter) =>
    Array.from({ length: count }, () => matter),
  );
  const measured = prepareSolids(
    report,
    [
      ...props.led.flatMap(({ body, link, solid, material, clearance = 0 }) => (solid ? [{ part: { body, link, loose: null }, solid, material, clearance, rigid: -1, shift: -1, mover: findLooseMover(props, movers, { type: "link", body, link }) }] : [])),
      ...carried.map((solid) => ({ ...solid, mover: -1 })),
    ],
    loosened,
    shifts,
    props.interval,
    [...radii],
    [...lengths].map((length, piece) => [
      matters[owners[pieces[2 * piece]]].radius,
      length,
    ]),
  );
  const startStates = readStartStates(props.start);
  const shapedStarts: Set<string> | null =
    startStates !== null && startStates.length > 0 ? new Set<string>() : null;
  if (shapedStarts !== null && startStates !== null) {
    for (let i: number = 0; i < startStates.length; ++i) {
      const state = startStates[i]!;
      if (state.rest !== null)
        shapedStarts.add(
          `${state.part.body}/${state.part.loose ?? ""}/${state.part.link ?? ""}`,
        );
    }
  }
  const shapedChanges: Set<string> | null =
    props.changes.length > 0 ? new Set<string>() : null;
  if (shapedChanges !== null) {
    for (let i: number = 0; i < props.changes.length; ++i) {
      const change = props.changes[i]!;
      if (change.type === "shape")
        shapedChanges.add(
          `${change.part.body}/${change.part.loose ?? ""}/${change.part.link ?? ""}`,
        );
    }
  }
  const shaped: readonly boolean[] = cords.map(({ part }) => {
    const key: string = `${part.body}/${part.loose ?? ""}/${part.link ?? ""}`;
    if (shapedStarts !== null && shapedStarts.has(key)) return true;
    if (shapedChanges === null) return false;
    return (
      shapedChanges.has(key) ||
      shapedChanges.has(`${part.body}//`)
    );
  });
  const { bends, curls } = bendCords(cords, pieces, rest, shaped);
  const clamps: readonly ILooseClamp[] = listClamps(
    curls,
    pieces,
    tied.carriers,
  );
  const twisted = {
    curls,
    pushes,
    gripped: listGripped(curls, clamps, lengths.length),
    pieces: Uint32Array.from(pieces),
  };
  tellTwists(report, twisted);
  const clearance = measured.links ? prepareClearanceReader(measured.links) : null;
  let facets: ReturnType<typeof prepareFacetQueries> | undefined;
  const meshed: ILooseCase["meshes"] = prepareMeshes(
    report,
    matters,
    rest,
    pieces,
    holds.filter((hold) => joinsPoints(hold, props.interval)).map(
      ({ a, b }) => [a.points[0]!, b.points[0]!],
    ),
  );
  return {
    report,
    props,
    ...(stretched.length && { sourceLaws: given.laws }),
    matters,
    cords,
    guides,
    meshes: meshed,
    trees: createLooseTrees({ meshes: meshed, masses, pieces: twisted.pieces, lengths }),
    strung: cords.reduce((sum, { count }) => sum + count, 0),
    radii,
    carried: listed.carried,
    owners,
    ties: tied.ties,
    movers,
    holds,
    laws,
    shifts,
    joints,
    unlinks: crossJoints(report, props, { groups, joints, rigids: loosened }),
    coordinates,
    groups,
    masses,
    loads: loads ?? new Float64Array(0),
    displaced,
    rest,
    lengths,
    ...measured,
    clearance,
    facets: () => {
      facets ??= prepareFacetQueries(measured, clearance);
      return facets;
    },
    ...preparePoses(report, props, { rigids: loosened, joints }),
    bounds: true,
    bends,
    clamps,
    ...twisted,
    gives: Float64Array.from(
      cords.flatMap(({ cord: { stretch }, pieces: own }) =>
        Array.from({ length: own }, () => (stretch === null ? 0 : 1 / stretch)),
      ),
    ),
    distance: props.tolerance.distance,
    angle: AutoMovieGeometryMath.radians(props.tolerance.angle),
    time: props.tolerance.time,
  };
}

/** Whether a frame is carried by points of a loose part, alone or among others. */
function hasPoints(frame: AutoMoviePhysicsInfluencePreparing.IFrame): boolean {
  return frame.type === "points" ||
    (frame.type === "made" &&
    frame.members.some(({ frame: own, weight }) => weight > 0 && hasPoints(own)));
}

/** Give a request a time with a length. */
function keepInterval(
  report: IFindingReport,
  { interval }: AutoMoviePhysicsLooseSimulation.IProps,
): AutoMoviePhysicsLooseSimulation.IProps["interval"] {
  const { start, end } = interval;
  // Detect overflow of the duration before it determines the frame count.
  if (end > start && end - start < Infinity) return interval;
  const from: number = start + FRAME_LENGTH > start ? start : 0;
  report.tell(
    "range",
    [start, end],
    "an end after the begin",
    `The time from ${start} to ${end} seconds has no length that can be computed. The first ${FRAME_LENGTH} seconds from ${from} on are computed.`,
    "Ask for a time with a length.",
  );
  return { start: from, end: from + FRAME_LENGTH };
}

/** Give a request errors that count as met. */
function keepTolerance(
  report: IFindingReport,
  { tolerance }: AutoMoviePhysicsLooseSimulation.IProps,
): AutoMoviePhysicsLooseSimulation.IProps["tolerance"] {
  const { distance, angle } = tolerance;
  const [near, close]: [number, number] = [
    distance > 0 ? distance : NEAR,
    angle > 0 ? angle : CLOSE,
  ];
  if (near === distance && close === angle) return tolerance;
  report.tell(
    "range",
    [distance, angle],
    "tolerances above 0",
    `Without an error that counts as met no step is good enough. ${near} metres and ${close} degrees are taken.`,
    "Give a distance and an angle above 0.",
  );
  return { ...tolerance, distance: near, angle: close };
}

/** Whether a line has a place for each of its seconds, and these rise. */
function isLine(
  { path, seconds }: AutoMoviePhysicsLooseSimulation.ICut,
): boolean {
  return seconds.length > 1 &&
    path.length === 3 * seconds.length &&
    // Detect overflow of the differences needed to interpolate each segment.
    seconds.every((second, at) => at === 0 ||
      (second > seconds[at - 1] && second - seconds[at - 1] < Infinity)) &&
    path.every((value, at) => at < 3 || Math.abs(value - path[at - 3]) < Infinity);
}

/** Keep the changes that are made here, each with one part, and tell of the others. */
function keepChanges(
  report: IFindingReport,
  { changes }: AutoMoviePhysicsLooseSimulation.IProps,
  matters: readonly ILooseMatter[],
  carried: readonly ILooseMatter[],
  groups: readonly ILooseGroup[],
): readonly AutoMoviePhysicsLooseSimulation.IChange[] {
  /** The new rest shapes of each part that are kept so far. */
  const shaping: Map<AutoMoviePhysicsLooseSimulation.IPart, AutoMoviePhysicsLooseSimulation.IShaped[]> = new Map();
  /** Two rest shapes cannot be reached by one part over one time. The one that is stated first is. */
  function alone(change: AutoMoviePhysicsLooseSimulation.IChange): boolean {
    if (change.type !== "shape") return true;
    const { during: { start, end }, part, statement } = change;
    const own = shaping.get(part);
    const first = own?.find(({ during }) =>
      Math.abs(during.end - end) <= SAME || (start < during.end && during.start < end));
    if (first === undefined) {
      if (own) own.push(change);
      else shaping.set(part, [change]);
      return true;
    }
    report.tell("range", [statement, first.statement], "one new rest shape of a part at a time", `Changes ${first.statement} and ${statement} give one loose part of body ${part.body} two rest shapes at the same time. Change ${statement} is left out.`, "State the second shape after the first one is reached.", [statement]);
    return false;
  }
  const made = changes.flatMap((
    change,
  ): readonly AutoMoviePhysicsLooseSimulation.IChange[] => {
    const { statement, part } = change;
    const named: readonly ILooseMatter[] = [...matters, ...carried].filter((
      matter,
    ) => namesPart([part], matter.part));
    const jointed: readonly ILooseGroup[] = groups.filter(
      (group) => group.joints > 0 && namesPart([part], group.part),
    );
    if (named.length + jointed.length === 0) {
      report.tell("reference", statement, "a loose part of this request", `Change ${statement} names no loose part of body ${part.body} that is moved here. It is left out.`, "Name a loose part that is listed.", [statement]);
      return [];
    }
    if (change.type !== "cut" && named.length === 0) {
      report.tell("unsupported", statement, change.type === "edge" ? "a known line through a part of joints" : "points that can take another shape", `Change ${statement} is ${change.type === "edge" ? "an edge" : "another rest shape"} for a loose part of body ${part.body} that is made of joints. It is left out.`, change.type === "edge" ? "State the surface that the edge sweeps as a line with its way." : "Lead the joints to other values.", [statement]);
      return [];
    }
    if (change.type !== "shape") {
      const still: readonly ILooseMatter[] = carried.filter((matter) => named.includes(matter));
      if (still.length > 0)
        report.tell("range", statement, "parts with an extent", `Change ${statement} cuts ${still.map(({ declared: { id } }) => `"${id}"`).join(", ")}, which has no extent that could part. It stays whole.`, "Keep the points of the part apart.", [statement]);
      if (change.type === "cut" && !isLine(change)) {
        report.tell("range", [statement, change.path.length, change.seconds.length], "two places or more with rising seconds", `The line of cut ${statement} has no way that can be followed in time. Nothing is cut.`, "State three numbers for each place of the line and a later second for each next one.", [statement]);
        return [];
      }
      const soft: readonly ILooseMatter[] = change.type === "edge" ? matters.filter((
        matter,
      ) => named.includes(matter) && matter.declared.type === "volume") : [];
      if (soft.length > 0)
        report.tell("unsupported", statement, "a known line through a volume", `Change ${statement} is an edge that is led through ${soft.map(({ declared: { id } }) => `"${id}"`).join(", ")}. A volume is divided before it moves, so it stays whole.`, "State the surface that the edge sweeps as a line with its way.", [statement]);
      return [
        ...matters.filter((matter) => named.includes(matter) && !soft.includes(matter)).map((
          { part: own },
        ) => ({ ...change, part: own })),
        ...(change.type === "cut" ? jointed.map(({ part: own }) => ({ ...change, part: own })) : []),
      ];
    }
    const wrong: readonly ILooseMatter[] = named.filter(({ declared }) => declared.rest.length !== change.rest.length);
    for (const { declared } of wrong)
      report.tell("range", [statement, change.rest.length], `${declared.rest.length} numbers`, `Change ${statement} gives loose part "${declared.id}" a rest shape with another number of points. It keeps the one that it has.`, "State three numbers for each point of the part.", [statement]);
    return matters.filter((matter) => named.includes(matter) && !wrong.includes(matter)).map((
      matter,
    ) => ({ ...change, part: matter.part }));
  });
  return made.filter(alone);
}

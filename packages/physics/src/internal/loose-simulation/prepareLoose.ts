import { AutoMovieGeometryMath as Math3 } from "@automovie/geometry";
import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import type { AutoMoviePhysicsLooseSimulation } from "../../services/AutoMoviePhysicsLooseSimulation";
import { FRAME } from "../influence/FRAME";
import { prepareStream } from "../influence/prepareStream";
import { refuseInfluence } from "../influence/refuseInfluence";
import { writeStillFrame } from "../influence/writeStillFrame";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseCord } from "./ILooseCord";
import type { ILooseHold } from "./ILooseHold";
import type { ILooseLaw } from "./ILooseLaw";
import type { ILooseMatter } from "./ILooseMatter";
import type { ILooseMesh } from "./ILooseMesh";
import type { ILooseMover } from "./ILooseMover";
import { LOOSE } from "./LOOSE";
import { bendCords } from "./bendCords";
import { findLooseMover } from "./findLooseMover";
import { listClamps } from "./listClamps";
import { listMatters } from "./listMatters";
import { namesPart } from "./namesPart";
import { prepareHolds } from "./prepareHolds";
import { prepareRigids } from "./prepareRigids";
import { prepareSolids } from "./prepareSolids";
import { tieMatters } from "./tieMatters";
import { weighMatter } from "./weighMatter";

/**
 * Prepare the loose parts and the rigid bodies of a request, or name what is not known.
 *
 * @param meshes The points and cells of the loose parts as cuts and tears have left them, in
 *   the order of {@link listMatters}, or `null` for those of their rigs.
 */
export function prepareLoose(props: AutoMoviePhysicsLooseSimulation.IProps, meshes: readonly ILooseMesh[] | null): IAutoMovieStagingResult<ILooseCase> {
  const { led, changes, laws: acting, interval, start, tolerance } = props;
  if (!(interval.end > interval.start))
    return refuseInfluence(LOOSE, "range", [interval.start, interval.end], "an end after the begin", `The time from ${interval.start} to ${interval.end} seconds has no length.`, "Ask for a time with a length.");
  const movers: ILooseMover[] = [];
  const free = prepareRigids(props, movers);
  if (!free.success) return free;
  const { rigids: loosened, joints, coordinates, groups, seatOf } = free.value;
  const listed = listMatters(props, meshes);
  if (!listed.success) return listed;
  const matters: readonly ILooseMatter[] = listed.value;
  const masses: Float64Array = new Float64Array(matters.reduce((sum, { count }) => sum + count, 0));
  const rest: Float64Array = Float64Array.from(matters.flatMap((matter) => [...matter.rest]));
  const cords: ILooseCord[] = [];
  const pieces: number[] = [];
  for (const matter of matters) {
    const { declared, first, mesh: { cells, parents }, part: { body, loose } } = matter;
    const weights: Float64Array = weighMatter(matter);
    const flat: number = weights.findIndex((weight) => !(weight > 0));
    if (flat >= 0)
      return refuseInfluence(LOOSE, "range", [body, loose!, parents[flat]], "cells with an extent and a density above 0", `Cell ${parents[flat]} of loose part "${declared.id}" of body ${body} has no mass at rest.`, "Leave the cell out, or keep its points apart.");
    const width: number = cells.length / parents.length;
    for (const [at, point] of cells.entries()) masses[first + point] += weights[Math.floor(at / width)] / width;
    if (declared.type !== "cord") continue;
    cords.push({ ...matter, cord: declared, start: pieces.length / 2, pieces: parents.length });
    for (const point of cells) pieces.push(first + point);
  }
  const lengths: Float64Array = Float64Array.from({ length: pieces.length / 2 }, (_, piece) => {
    const [a, b]: [number, number] = [3 * pieces[2 * piece], 3 * pieces[2 * piece + 1]];
    return Math.sqrt((rest[b] - rest[a]) ** 2 + (rest[b + 1] - rest[a + 1]) ** 2 + (rest[b + 2] - rest[a + 2]) ** 2);
  });

  const tied = tieMatters(props, matters, movers, seatOf);
  if (!tied.success) return tied;
  const held = prepareHolds(props, matters, movers, seatOf);
  if (!held.success) return held;
  const holds: readonly ILooseHold[] = [...held.value, ...tied.value.holds];

  const laws: ILooseLaw[] = [];
  for (const law of acting) {
    if (law.type !== "field" && law.type !== "fluid") continue;
    const reached: readonly number[] = matters.flatMap(({ part }, matter) => (law.on.includes(part.body) ? [matter] : []));
    if (reached.length === 0) continue;
    const frame: AutoMoviePhysicsInfluencePreparing.IFrame = law.type === "field" ? law.in : law.surface;
    const mover: number = findLooseMover(props, movers, frame);
    if (mover < 0)
      return refuseInfluence(LOOSE, "missing", law.statement, "a frame whose movement is given", `Influence ${law.statement} is stated in a link whose movement is not given.`, "Name the link among the led ones.");
    let own: Float64Array | null = null;
    if (frame.type === "link") {
      own = new Float64Array(FRAME);
      writeStillFrame(frame.at, own, 0);
    }
    laws.push({ law, mover, own, matters: reached, vary: law.type === "fluid" ? prepareStream(law) : null });
  }
  for (const change of changes) {
    const { statement, part } = change;
    const named: readonly ILooseMatter[] = matters.filter((matter) => namesPart([part], matter.part));
    if (change.type === "shape") {
      const other: ILooseMatter | undefined = named.find(({ declared }) => declared.rest.length !== change.rest.length);
      if (other)
        return refuseInfluence(LOOSE, "range", [statement, change.rest.length], `${other.declared.rest.length} numbers`, `Change ${statement} gives loose part "${other.declared.id}" a rest shape with another number of points.`, "State three numbers for each point of the part.");
      continue;
    }
    // Links are rigid, and a volume would need new cells through its inside.
    if (named.length === 0 || named.some(({ declared: { type } }) => type === "volume"))
      return refuseInfluence(LOOSE, "unsupported", statement, "a cord or a sheet", `Change ${statement} cuts part ${part.loose} of body ${part.body}, which is no cord and no sheet.`, "Cut a cord or a sheet.");
    if (change.type === "cut" && (change.path.length !== 3 * change.seconds.length || change.seconds.length < 2 || change.seconds.some((second, k) => k > 0 && !(second > change.seconds[k - 1]))))
      return refuseInfluence(LOOSE, "range", statement, "two places or more, each with a later second than the one before", `The line of cut ${statement} has ${change.path.length / 3} places and ${change.seconds.length} seconds, or they do not rise.`, "State a rising second for each place.");
  }

  const carriers: readonly number[] = [
    ...led.map(({ body, link }) => findLooseMover(props, movers, { type: "link", body, link })), ...free.value.solids.map(() => -1),
  ];
  const owners: readonly number[] = matters.flatMap(({ count }, matter) => Array.from({ length: count }, () => matter));
  const measured = prepareSolids(
    [...led.map(({ body, link, solid, material }) => ({ part: { body, link, loose: null }, solid, material, rigid: -1 })), ...free.value.solids],
    loosened, owners.map((owner) => matters[owner].radius), [...lengths].map((length, piece) => [matters[owners[pieces[2 * piece]]].radius, length]),
  );
  if (!measured.success) return measured;
  const shaped: readonly boolean[] = cords.map(({ part }) => changes.some((change) => change.type === "shape" && namesPart([change.part], part))
    || (start !== "settled" && start.some((state) => state.rest !== null && state.part.body === part.body && state.part.loose === part.loose)));
  const { bends, curls } = bendCords(cords, pieces, rest, shaped);
  return {
    success: true,
    value: {
      props, matters, cords, owners, ties: tied.value.ties, movers, carriers, holds, laws, joints, coordinates, groups, masses, rest, lengths, ...measured.value,
      bends, curls, clamps: listClamps(curls, pieces, tied.value.carriers),
      pieces: Uint32Array.from(pieces), gives: Float64Array.from(cords.flatMap(({ cord: { stretch }, pieces: own }) => Array.from({ length: own }, () => (stretch === null ? 0 : 1 / stretch)))),
      sweeps: matters.length > cords.length || changes.some(({ type }) => type !== "shape") || holds.some(({ a, b }) => a.site !== null || b.site !== null),
      distance: tolerance.distance, angle: Math3.radians(tolerance.angle), time: tolerance.time,
    },
  };
}

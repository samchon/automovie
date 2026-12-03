import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanSegment,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import type { IHumanMaterialContactPair } from "../../posture/internal/IHumanMaterialContactPair";
import { prepareHumanMaterialContactPair } from "../../posture/internal/humanMaterialContactPreparePair";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { prepareReadHumanFrame } from "./readHumanFrame";

/*
 * Certify a closed film window of settled authored display and bind its bone
 * read. A provisional placement or a window that can move has no reader.
 * The reader resolves one composed pose before any separately baked simulation.
 */
export function prepareStationaryHumanDisplay(
  person: IAutoMovieMotionHumanSegment.IPerson,
  requested?: readonly AutoMovieHumanoidBone[],
): (
  window: IAutoMovieMotionHumanActionPlan.IDisplayedInterval,
) => ReadDisplay | undefined {
  const frame: ReturnType<typeof prepareReadHumanFrame> =
    prepareReadHumanFrame(person);
  const bones: ReturnType<typeof preparePoseBones> = preparePoseBones(
    person.performer.body,
    requested,
  );
  return ({ start, end }): ReadDisplay | undefined => {
    const { entered, ready }: IAutoMovieMotionHumanSegment.IPerson = person;
    if (entered === undefined || ready !== undefined || start > end)
      return undefined;
    const last: number = person.segments.at(-1)?.end ?? Infinity;
    const from: number = Math.min(start, last);
    const to: number = Math.min(end, last);
    const segment: IAutoMovieMotionHumanSegment | undefined = entered(from);
    // Placement changes only forward on this clock. The closing second's
    // representative is the beginning of its continuous hold, so it must
    // already be showing when the requested window starts.
    if (
      segment !== entered(to) ||
      (segment !== undefined && segment.composed.representative(to) > from)
    )
      return undefined;
    return (): IAutoMovieResolvedBones => bones(frame(to).pose);
  };
}

/* The single demanded bone read of a certified window. */
type ReadDisplay = () => IAutoMovieResolvedBones;

/* The finite receiving surfaces for one contact between two performers. */
interface IStationaryMaterialSites {
  first: IAutoMovieHumanoidSurfaces.IFrame;
  second: IAutoMovieHumanoidSurfaces.IFrame;
}

/*
 * Resolve all material witnesses on two stationary performers with one bone
 * read each. Every site's pair must meet within the given gap in metres, and
 * each witness must be on its named region or within that tolerance of its
 * named socket. No contact query runs on an unproven display window.
 */
export function prepareStationaryHumanMaterial(
  first: IAutoMovieMotionHumanSegment.IPerson,
  second: IAutoMovieMotionHumanSegment.IPerson,
  sites: readonly IStationaryMaterialSites[],
  tolerance: number,
): (
  window: IAutoMovieMotionHumanActionPlan.IDisplayedInterval,
) => readonly IHumanMaterialContactPair[] | undefined {
  const readFirst: ReturnType<typeof prepareStationaryHumanDisplay> =
    prepareStationaryHumanDisplay(first, sites.map((site) => site.first.bone));
  const readSecond: ReturnType<typeof prepareStationaryHumanDisplay> =
    prepareStationaryHumanDisplay(second, sites.map((site) => site.second.bone));
  const queries: readonly Material[] = sites.map(({ first: a, second: b }) => {
    const own: number = AutoMovieEngineBoneIndex[a.bone];
    const other: number = AutoMovieEngineBoneIndex[b.bone];
    const normalA =
      AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfaceNormal(a);
    const normalB =
      AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfaceNormal(b);
    const query = prepareHumanMaterialContactPair(
      first.performer.body,
      a.bone,
      second.performer.body,
      b.bone,
    );
    const radiusA: number = a.radius ?? tolerance;
    const radiusB: number = b.radius ?? tolerance;
    return (mine, theirs): IHumanMaterialContactPair | undefined => {
      const boneA: IAutoMovieResolvedBone | undefined = mine[own];
      const boneB: IAutoMovieResolvedBone | undefined = theirs[other];
      if (boneA === undefined || boneB === undefined) return undefined;
      const result: IHumanMaterialContactPair | undefined = query(
        mine,
        theirs,
        normalA(boneA),
        normalB(boneB),
        tolerance,
      );
      return result !== undefined &&
        AutoMovieEngineVector3.distance(result.second.point, a.point) <= radiusA &&
        AutoMovieEngineVector3.distance(result.first.point, b.point) <= radiusB
        ? result
        : undefined;
    };
  });
  return (window): readonly IHumanMaterialContactPair[] | undefined => {
    const first: ReadDisplay | undefined = readFirst(window);
    if (first === undefined) return undefined;
    const second: ReadDisplay | undefined = readSecond(window);
    if (second === undefined) return undefined;
    const mine: IAutoMovieResolvedBones = first();
    const theirs: IAutoMovieResolvedBones = second();
    const contacts: IHumanMaterialContactPair[] = [];
    for (const query of queries) {
      const material: IHumanMaterialContactPair | undefined = query(mine, theirs);
      if (material === undefined) return undefined;
      contacts.push(material);
    }
    return contacts;
  };
}

/* The two material points and clearance at a certified resting pose. */
type Material = (
  first: IAutoMovieResolvedBones,
  second: IAutoMovieResolvedBones,
) => IHumanMaterialContactPair | undefined;

import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieEntry,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMoviePhysicalSegment,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { HumanColliderRig } from "./HumanColliderRig";
import { humanColliderPlacementMirrored } from "./humanColliderPlacementMirrored";

/*
 * Read unchanged neutral data, lazily indexing first profile names in original
 * scan order.
 */
export function humanColliderPlacementSided(
  body: Pick<IAutoMovieMotionHumanBody, HumanColliderRig>,
): IAutoMovieMotionHumanColliders.INeutral {
  const rests: ReadonlyMap<string, IAutoMovieVector3> = body.rest;
  function own(
    segment: IAutoMoviePhysicalSegment,
  ): IAutoMovieMotionHumanColliders.ISegment | null {
    const rest: IAutoMovieVector3 | undefined = rests.get(segment.bone);
    return rest === undefined
      ? null
      : {
          bone: segment.bone,
          offset: AutoMovieEngineVector3.subtract(
            segment.neutral.position,
            rest,
          ),
          rotation: segment.neutral.rotation,
          shapes: segment.shapes,
        };
  }
  const first: Map<string, IAutoMoviePhysicalSegment> = new Map();
  let scanned: number = 0;
  function twin(name: string): IAutoMoviePhysicalSegment | undefined {
    const found: IAutoMoviePhysicalSegment | undefined = first.get(name);
    if (found !== undefined) return found;
    while (scanned < body.profile.segments.length) {
      const segment: IAutoMoviePhysicalSegment =
        body.profile.segments[scanned++]!;
      const bone: string = segment.bone;
      if (!first.has(bone)) first.set(bone, segment);
      if (bone === name) return segment;
    }
    return undefined;
  }
  const out: IAutoMovieMotionHumanColliders.ISegment[] = [];
  for (const segment of body.profile.segments) {
    const mirroredFrom: IAutoMoviePhysicalSegment | undefined =
      segment.bone.startsWith("left")
        ? twin(`right${segment.bone.slice(4)}`)
        : undefined;
    const read: IAutoMovieMotionHumanColliders.ISegment | null = own(
      mirroredFrom ?? segment,
    );
    if (read === null) continue;
    out.push(mirroredFrom === undefined ? read : humanColliderPlacementMirrored(read, segment.bone));
  }
  const canonical: IAutoMovieEntry<string, AutoMovieHumanoidBone>[] = [];
  for (const bone of body.skeleton.bones) {
const at: number = canonical.findIndex((entry: IAutoMovieEntry<string, AutoMovieHumanoidBone>): boolean => entry.key === bone.bone);
const next: IAutoMovieEntry<string, AutoMovieHumanoidBone> = { key: bone.bone, value: bone.bone };
if (at < 0) canonical.push(next);
else canonical[at] = next;
}
  const bones: Set<AutoMovieHumanoidBone> = new Set();
  for (const segment of out) {
    const bone: AutoMovieHumanoidBone | undefined = canonical.find((entry: IAutoMovieEntry<string, AutoMovieHumanoidBone>): boolean => entry.key === segment.bone)?.value;
    if (bone !== undefined) bones.add(bone);
  }
  return { segments: out, bones };
}

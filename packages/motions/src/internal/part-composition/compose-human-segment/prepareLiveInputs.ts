import { AutoMovieCoreBoneIndex } from "@automovie/core";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPerformerReader,
  IAutoMovieMotionHumanPreparedInput,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { CARRIER_BONES } from "../../human-performance-reading/CARRIER_BONES";
import { prepareFirstHumanBinding } from "../../reference-frames/prepareFirstHumanBinding";
import { prepareHumanBoneSelector } from "../../reference-frames/prepareHumanBoneSelector";
import { readHumanFramePerformer } from "../../reference-frames/readHumanFramePerformer";
import { readPosedBoneRigidFrame } from "../../reference-frames/readPosedBoneRigidFrame";
import { poseInput } from "./poseInput";

/**
 * Bind direct features sharing a performer and reaction delay as one rig read.
 * A partial projection, prop or refused selector retains the individual readers.
 * Only fixed bindings survive the call. The pose belongs to one display second.
 */
export function prepareLiveInputs(
  context: IAutoMovieMotionHumanActionContext,
  inputs: readonly IAutoMovieMotionHumanPreparedInput[],
  used: ReadonlySet<number>,
): (film: number, selected: ReadonlySet<number>, frames: Frames) => void {
  const actors: Map<string, Map<number, IMember[]>> = new Map();
  for (const slot of used) {
    const { target, delay = 0 }: IAutoMovieMotionHumanPreparedInput = inputs[slot]!;
    if (!selectable(target)) continue;
    const entity: string | undefined = target.entity;
    if (entity === undefined || entity === context.subject) continue;
    const groups: Map<number, IMember[]> = actors.get(entity) ?? new Map();
    const members: IMember[] = groups.get(delay) ?? [];
    members.push({ slot, target });
    groups.set(delay, members);
    actors.set(entity, groups);
  }
  const batches: ((
    film: number,
    selected: ReadonlySet<number>,
    frames: Frames,
  ) => void)[] = [];
  for (const [entity, groups] of actors)
    for (const [delay, members] of groups) {
      if (members.length < 2) continue;
      const bind: () => Batch | undefined = prepareFirstHumanBinding((): Batch | undefined => {
        const actor: IAutoMovieMotionHumanPerformerReader | undefined =
          readHumanFramePerformer(context, entity);
        if (actor === undefined) return undefined;
        const bones: Set<AutoMovieHumanoidBone> = new Set();
        const writes: ((pose: IAutoMovieResolvedBones, frames: Frames) => void)[] = [];
        for (const { slot, target } of members) {
          const selector: ReturnType<typeof prepareHumanBoneSelector> =
            prepareHumanBoneSelector(entity, actor.body, target);
          if (!selector.success) return undefined;
          bones.add(selector.value.bone);
          const index: number = AutoMovieCoreBoneIndex[selector.value.bone];
          writes.push((pose: IAutoMovieResolvedBones, frames: Frames): void => {
            const frame: IAutoMovieRigidTransform = readPosedBoneRigidFrame(pose[index]!);
            frames[slot] = poseInput(selector.value.place(frame));
          });
        }
        const requested: AutoMovieHumanoidBone[] = [...bones];
        // While a fit is open, a carrier read can precede a limb read of
        // this very actor. Preserve those separate dependency edges.
        const carrier: boolean = CARRIER_BONES.has(requested[0]!);
        if (
          requested.some((bone: AutoMovieHumanoidBone): boolean => CARRIER_BONES.has(bone) !== carrier)
        )
          return undefined;
        const read: ReturnType<typeof actor.prepareBones> = actor.prepareBones(requested);
        return (film: number, frames: Frames): void => {
          const pose: IAutoMovieResolvedBones = read(film - delay);
          for (const write of writes) write(pose, frames);
        };
      });
      batches.push((
        film: number,
        selected: ReadonlySet<number>,
        frames: Frames,
      ): void => {
        if (
          members.every(({ slot }: IMember): boolean => selected.has(slot) && frames[slot] === undefined)
        )
          bind()?.(film, frames);
      });
    }
  return (
    film: number,
    selected: ReadonlySet<number>,
    frames: Frames,
  ): void => {
    for (const batch of batches) batch(film, selected, frames);
  };

  /**
   * Whether the bone selector reads the target. A `down` face is chosen as the
   * operation is entered, so its own reader keeps it.
   */
  function selectable(
    target: IAutoMovieMotionFrameTarget,
  ): target is IMember["target"] {
    return (
      target.type === "site" ||
      target.type === "link" ||
      (target.type === "segment" && target.face !== "down")
    );
  }
}
type Frames = (IAutoMovieMotionFrameSample | undefined)[];
type Batch = (film: number, frames: Frames) => void;

interface IMember {
  slot: number;
  target: Parameters<typeof prepareHumanBoneSelector>[2];
}

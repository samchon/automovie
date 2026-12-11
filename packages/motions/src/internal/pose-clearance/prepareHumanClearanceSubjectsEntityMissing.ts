import { createHumanMotionAbort, type HumanMotionAbort } from "../human-refusal-diagnostics/humanMotionAbort";

export function prepareHumanClearanceSubjectsEntityMissing(id: string): HumanMotionAbort {
  return createHumanMotionAbort({
    kind: "participant",
    axis: "subjects",
    value: id,
    reason: `${id} has no colliders the performance places, so no clearance to it can be measured`,
    fix: "name a performer, or a prop that declares collider shapes",
  });
}

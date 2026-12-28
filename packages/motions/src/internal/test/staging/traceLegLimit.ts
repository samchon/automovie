import type { IPlayedActs } from "./IPlayedActs";

/** Sample each side of the first missed leg acceleration at its reported peak. */
export function traceLegLimit(
  played: Required<IPlayedActs>,
  id: string,
  hip: string,
  anchors: readonly string[],
  joints: readonly string[],
): string {
  const index = played.motion.bodies.findIndex((body) => body.id === id);
  const body = played.motion.bodies[index];
  if (!body) return "";
  const axes = body.rig.coordinates.flatMap(({ of, axis }, i) =>
    joints.includes(of) ? [{ of, axis, i }] : []);
  const hit = played.report.limits.find(({ limit, answer }) =>
    limit.body === id && limit.field === "acceleration" &&
    axes.some(({ of, axis }) => limit.part === of || limit.part === of + "." + axis) &&
    answer.outcome.type !== "met" && answer.worst !== null);
  if (!hit || hit.answer.worst === null) return "";
  const peak = hit.answer.worst;
  return [-0.005, -0.001, 0, 0.001, 0.005].map((offset) => {
    const second = peak + offset;
    const sample = played.reader.read({ second, rates: true });
    const state = sample.bodies[index];
    if (state?.type !== "present") return `Absent at ${second}`;
    const pose = played.pose(id, sample);
    const xyz = (name: string) => {
      const { x, y, z } = pose(name).position;
      return [x, y, z];
    };
    return "Leg sample " + JSON.stringify({
      second, limit: hit.limit.part, root: Array.from(state.frames.subarray(0, 7)),
      hip: xyz(hip), anchors: anchors.map(xyz),
      axes: axes.map(({ of, axis, i }) => [of, axis, state.values[i], state.rates?.[i]]),
    });
  }).join("\n");
}

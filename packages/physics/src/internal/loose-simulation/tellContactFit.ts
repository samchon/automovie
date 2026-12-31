import type { IAutoMovieResolvedPieces, IAutoMovieStagedLoose } from "@automovie/interface";

import { upperSum } from "../clearance/upperSum";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseFrame } from "./ILooseFrame";
import type { ILooseHit } from "./ILooseHit";
import type { ILooseRule } from "./ILooseRule";
import type { ILooseState } from "./ILooseState";
import { prepareContactFrames } from "./prepareContactFrames";

/**
 * Check the contact margins left for playback on accepted steps.
 *
 * Moving every vertex by at most e moves every convex combination of them
 * by at most e. For a contact between two fitted parts both errors count,
 * including two different places of a single cord. Each step starts from
 * the solver state, so a fit error does not enter the next solve.
 *
 * The energy estimate for an independent joint, in contrast, belongs to
 * the solver state itself. Once the joint has rejoined a coupled solve,
 * its previous scalar estimate cannot certify a contact response.
 */
export function tellContactFit(
  { report, distance, solids }: Pick<ILooseCase, "report" | "distance" | "solids">,
  frames: readonly ILooseFrame[],
  stored: readonly (readonly IAutoMovieStagedLoose[])[],
  pieces: readonly IAutoMovieResolvedPieces[],
  initial?: ILooseState["swingErrors"],
  reactions?: ReadonlyMap<ILooseHit, number | null>,
): void {
  let compare: ReturnType<typeof prepareContactFrames> | undefined;
  const cursor: number[] = [];
  let incoming = initial;
  let unknown: boolean = false;
  let interrupted = false;
  let worst: number = distance;
  let at: number = 0;
  let subject: string = "";
  function error(part: number, second: number): number {
    const blocks = stored[part];
    if (!blocks?.length) return Infinity;
    let index: number = cursor[part] ?? 0;
    while (index < blocks.length && blocks[index].interval.end < second) ++index;
    cursor[part] = index;
    if (index >= blocks.length || blocks[index].interval.start > second) return Infinity;
    let bound: number = 0;
    // Both sides of a cut can have a value at this second.
    while (index < blocks.length && blocks[index].interval.start <= second)
      bound = Math.max(bound, blocks[index++].error);
    return bound < Infinity ? bound : Infinity;
  }
  function firm(rule: ILooseRule): boolean {
    return rule.kind !== "passes" && (rule.layers.length > 0 || rule.give === null);
  }
  for (const frame of frames) {
    const history = frame.state.swingErrors;
    // A drive, hold or impulse can end the independent motion before
    // there is any reported contact. The old estimate then stops here.
    if (!unknown && incoming && frame.steps.length)
      for (const [child, prior] of incoming) {
        if (!prior || prior.speed === 0 || history?.get(child) !== null) continue;
        unknown = true;
        report.tell(
          "undecided", [frame.start, child, prior.speed],
          "an error bound through the change of joint motion",
          `At second ${frame.start} rigid body ${child} entered the stepped solve with a gravity estimate valid only for its independent motion.`,
          "Check the subsequent motion from an independently known joint state.",
        );
        break;
      }
    incoming = history;
    for (const [index, step] of frame.steps.entries()) {
      if (!step.hits.length && !step.touches.length && !step.laps.length) continue;
      const one: ILooseCase = frame.cases[index] ?? frame.one;
      // A repeated resting frame retains the first frame's loads.
      const second: number = Math.max(frame.start, step.second);
      function check(solid: number): void {
        if (unknown || !history?.size) return;
        const rigid: number = solids[solid].rigid;
        if (rigid < 0 || history.get(rigid) !== null) return;
        unknown = true;
        report.tell(
          "undecided", [second, solid],
          "a contact response with a bounded incoming joint state",
          `Solid ${solid} contacted another part at second ${second} without a joint error bound valid through the coupled response.`,
          "Check the contact from an independently known joint state.",
        );
      }
      function rootError(solid: number): number {
        if (one.solids[solid].rigid < 0) return 0;
        compare ??= prepareContactFrames(pieces);
        return compare(one, step.state.rigids, second, solid);
      }
      for (const hit of step.hits) {
        const { meet: { a, b, rule }, depth } = hit;
        if (rule.kind === "passes") continue;
        check(a);
        check(b);
        const reaction = reactions?.get(hit);
        if (reaction === null && !interrupted) {
          interrupted = true;
          report.tell(
            "undecided", [second, a, b],
            "a continuous history of forces and impulses through contact",
            `At second ${second} the accumulated centre error for solids ${a} and ${b} has no finite reaction bound.`,
            "Check the support motion and the balance of reactions before this contact.",
            [], "warning",
          );
        }
        if (!firm(rule)) continue;
        // A missing history still leaves the measured depth and fit to check.
        const residual = reaction === null ? depth : upperSum(depth, reaction ?? 0);
        const upper = upperSum(residual, upperSum(rootError(a), rootError(b)));
        if (upper > worst) {
          worst = upper;
          at = second;
          subject = `solids ${a} and ${b}`;
        }
      }
      for (const { pair: { cord, solid, rule }, depth } of step.touches) {
        if (rule.kind !== "passes") check(solid);
        if (!firm(rule)) continue;
        const upper = upperSum(depth, upperSum(error(cord, second), rootError(solid)));
        if (upper > worst) {
          worst = upper;
          at = second;
          subject = `loose part ${cord} and solid ${solid}`;
        }
      }
      for (const { pair: { cross: { first, second: other, rule } }, depth } of step.laps) {
        if (!firm(rule)) continue;
        const upper = upperSum(depth, upperSum(error(first, second), error(other, second)));
        if (upper > worst) {
          worst = upper;
          at = second;
          subject = `loose parts ${first} and ${other}`;
        }
      }
    }
  }
  if (subject)
    report.tell(
      "undecided", worst < Infinity ? [at, worst] : [at],
      `at most ${distance} metres of unresolved contact after fitting`,
      worst < Infinity
        ? `The contact residual, tracked centre errors and fitting errors for ${subject} reach ${worst} metres at second ${at}.`
        : `The stored curves of ${subject} give no finite contact bound at second ${at}.`,
      "Check the contacting parts and the precision of their stored positions.",
    );
}

import type {
  IAutoMovieRecoveryMetaball as Artifact,
  IAutoMovieRecoveryOptions,
  IAutoMovieRecoveryResult,
} from "@automovie/interface";

import type { IRecoveryCancellation } from "../cancellation/IRecoveryCancellation";
import { pollRecoveryCancellation } from "../cancellation/pollRecoveryCancellation";
import { recoveryCancellation } from "../cancellation/recoveryCancellation";
import { completeRecovery } from "../operation-results/completeRecovery";
import { interruptedRecovery } from "../operation-results/interruptedRecovery";
import { terminateRecovery } from "../operation-results/terminateRecovery";
import { METRES_PER_MILLIMETRE } from "../units/METRES_PER_MILLIMETRE";
import type { IMetaballRegistration } from "./IMetaballRegistration";
import type { IMetaballSurface } from "./IMetaballSurface";
import { admitMetaballPolicy } from "./admitMetaballPolicy";
import { admitMetaballRegistration } from "./admitMetaballRegistration";
import { fitMetaballComponent } from "./fitMetaballComponent";
import { prepareMetaballSurface } from "./prepareMetaballSurface";

/**
 * Fit every requested component, and keep the ID of a missing or cancelled fit
 * too. What is wrong with a surface stands in the diagnostics of its part beside
 * the field that fits the rest of it.
 */
export function observeMetaballs(
  source: Artifact.ISource,
  limits: Artifact.IPolicy,
  options: Pick<IAutoMovieRecoveryOptions, "cancelled">,
): IAutoMovieRecoveryResult<Artifact> {
  const operator: IAutoMovieRecoveryResult<never>["operator"] = "metaball-fit-v1";
  const stop: IRecoveryCancellation = {
    probe: options.cancelled,
    requested: false,
    callback: false,
  };
  try {
    const diagnostics: string[] = [];
    const policy: Artifact.IPolicy = admitMetaballPolicy(limits, diagnostics);
    const named: IMetaballRegistration = admitMetaballRegistration(
      source.source,
      source.registration,
      source.components.map((c) => c.id),
    );
    const artifact: Artifact = {
      version: 1,
      units: "m",
      source: named.source,
      policy,
      parts: [],
      registration: named.registration,
    };
    diagnostics.push(...named.diagnostics);
    if (limits.hardness !== undefined && policy.hardness === undefined)
      diagnostics.push(`A hardness of ${limits.hardness} shows no surface, so it was fitted. State one above 1.`);
    for (const [index, component] of source.components.entries()) {
      const id: string = named.ids[index]!;
      let part: Artifact.IPart;
      if (stop.requested || pollRecoveryCancellation(stop)) {
        part = { id, field: null, termination: "cancelled", iterations: 0,
          coverage: 0, residual: null, diagnostics: ["cancelled"] };
      } else {
        try {
          const surface: IMetaballSurface = prepareMetaballSurface(
            component.verticesMm,
            component.triangles,
            policy.exactCoordinateAliases,
            policy.sourceOrientationSign,
            METRES_PER_MILLIMETRE,
          );
          const fitted: Artifact.IPart =
            fitMetaballComponent(id, surface, policy, () =>
              pollRecoveryCancellation(stop),
            );
          part = {
            ...fitted,
            diagnostics: [...surface.diagnostics, ...fitted.diagnostics],
          };
        } catch (error) {
          if (stop.callback || !(error instanceof RangeError)) throw error;
          part = { id, field: null, termination: "invalid", iterations: 0,
            coverage: 0, residual: null, diagnostics: [error.message] };
        }
      }
      artifact.parts.push(part);
      for (const reason of part.diagnostics)
        diagnostics.push(id + ": " + reason);
    }
    if (stop.requested)
      return interruptedRecovery<Artifact>(operator, {
        ...recoveryCancellation(operator), value: artifact,
      });
    if (!artifact.parts.some((p) => p.field))
      return terminateRecovery(operator, "refused", diagnostics);
    return completeRecovery(
      operator,
      diagnostics.length ? "partial" : "complete",
      artifact,
      [...source.registration.uncertainty, ...diagnostics],
    );
  } catch (error) {
    return terminateRecovery(operator, stop.callback ? "failed" : "refused", [
      String(error),
    ]);
  }
}

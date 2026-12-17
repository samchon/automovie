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
import type { IMetaballSurface } from "./IMetaballSurface";
import { admitMetaballPolicy } from "./admitMetaballPolicy";
import { admitMetaballRegistration } from "./admitMetaballRegistration";
import { fitMetaballComponent } from "./fitMetaballComponent";
import { prepareMetaballSurface } from "./prepareMetaballSurface";

/** Keep every requested component ID, including missing and cancelled fits. */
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
    const policy: Artifact.IPolicy = admitMetaballPolicy(limits);
    const artifact: Artifact = {
      version: 1,
      units: "m",
      source: source.source,
      policy,
      parts: [],
      registration: admitMetaballRegistration(
        source.source,
        source.registration,
        source.components.map((c) => c.id),
      ),
    };
    const diagnostics: string[] = [];
    for (const component of source.components) {
      const id: string = component.id;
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
            0.001,
          );
          if (surface.diagnostics.length)
            throw new RangeError(surface.diagnostics.join(", "));
          part =
            fitMetaballComponent(id, surface, policy, () => pollRecoveryCancellation(stop));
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

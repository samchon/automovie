import type { IAutoMovieModel } from "@automovie/interface";

import type { AutoMovieRenderTextureResolver } from "../../scene/material/AutoMovieRenderTextureResolver";
import type { IAutoMovieRenderModelObject } from "../../scene/mesh/IAutoMovieRenderModelObject";
import { buildModelTemplate } from "./buildModelTemplate";
import { constructOwnedSceneResources } from "./constructOwnedSceneResources";
import { mountModelTemplate } from "./mountModelTemplate";

/**
 * Build a renderable `three.js` object from an {@link IAutoMovieModel} for a
 * single place.
 *
 * It is one copy of the model's template: {@link buildModelTemplate} makes the
 * geometry and materials and {@link mountModelTemplate} the bones and meshes,
 * exactly as for a model that is placed many times.
 *
 * The returned `bones` map is what {@link applyPose} drives, and the model's
 * `lookAt` rides along so {@link AutoMovieRenderPlayer} can turn its eye
 * bones. A mesh's morph targets reach `morphTargetDictionary` by name, so
 * {@link applyExpression} drives them.
 *
 * `resolveTexture` is how a declared finish gets its pixels, and it is the
 * host's to supply because this package performs no I/O: the caller decodes
 * the model's bindings first (an `AutoMovieRenderTextureCache` primes them in
 * one pass) and hands over an {@link AutoMovieRenderTextureResolver} that
 * answers synchronously. Omitting it builds every material with its scalar
 * coefficients and no maps. The resolver must answer with a texture object
 * per binding, because {@link AutoMovieRenderMaterial.build} writes that
 * binding's colour space, transform and sampler onto whatever it is given.
 *
 * If a part, binding or attachment fails, every geometry, material and
 * skeleton made so far is released, including those not yet attached.
 * A successful return transfers them to the caller, and texture wrappers stay
 * with the resolver's owner.
 */
export function buildSceneModel(
  model: IAutoMovieModel,
  resolveTexture?: AutoMovieRenderTextureResolver,
): IAutoMovieRenderModelObject {
  return constructOwnedSceneResources(
    (own): IAutoMovieRenderModelObject =>
      mountModelTemplate(
        model,
        buildModelTemplate(model, resolveTexture, own),
        own,
      ).built,
  );
}

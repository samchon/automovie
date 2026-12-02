---
name: 3d-modeling-diffusion
description: Generates a commissioned detail option's form with a text- or image-to-3D model.
---

# Diffusion

Generate a commissioned [detail option](../../development/entities.md#detail). Use the coarse form for dimensions and parts and canon references for appearance.

| Read | To |
| --- | --- |
| [Geometry condition](shape-hints.md#geometry-condition) | Generate a mesh from a coarse form |
| [Texture on the given mesh](shape-hints.md#texture-on-the-given-mesh) | Generate a finish for an accepted mesh |
| [Bodies](shape-hints.md#bodies) | Keep the polygon man's skeleton in a detailed person |
| [Rendered views](shape-hints.md#views-rendered-from-the-shape) | Guide a model that takes images in place of geometry |
| [Text prompts](prompts.md) | Generate from the subject's record alone |

Prepare [turnaround views](../../image/turnaround-views.md) when the route takes [image hints](image-hints.md).

Choose from [3D models](models.md) or beyond within the authority recorded in [project context](../../production/project-context.md#intake). Record the selected endpoint. Use [request](request.md) to specify the input and acceptance criteria.

Freeze each accepted result and take it into the entity's detail option under [Conditioning](../conditioning.md). Keep it where [media records](../../production/media-records.md#files) sets, and compare it with the coarse form as [detail](../../development/entities.md#detail) sets.

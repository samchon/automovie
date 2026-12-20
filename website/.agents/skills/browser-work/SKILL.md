---
name: browser-work
description: Runs package computation in the visitor's browser and measures it in the exported site.
---

# Browser work

Photo guides and body regeneration run on the visitor's data. The site owns worker lifetime, message transport and page latency. Use the [compiler SDK](../../../../.agents/skills/project/SKILL.md#compiler-ownership) for model evaluation, change detection and reuse.

## Keep the data local

- Keep a visitor's files in the browser. Allow only the same-origin GET requests the page needs for its scripts and model data.
- Return from a worker only the rows the page displays. Return a refusal as its fix text, not as a thrown error.

## Keep the worker alive

- Keep the SDK session in the worker. Let the compiler prepare body data and the recovery package load detector graphs. Never key or cache their results in the page or worker adapter.
- Keep the worker for repeated reads. A repeat fetches no model data and replaces no worker.
- Close the worker when the page clears its inputs.

## Draw the boundary

Fix a refused, slow or wrong result in the package that computes it, and verify it there first, with the visitor's input unchanged. The site then rechecks only what it adds: bundling, export, worker wiring and the page.

## Measure the exported page

- Measure in the exported site with its real worker and backend, not a development server.
- Record first and repeated latency, the backend, the fetch count and decoded bytes. Report a number only for the backend that produced it.
- Submit a negative control, such as a blank image, to check refusal, request hygiene and worker reuse without depending on detector accuracy.

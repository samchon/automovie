---
name: browser-work
description: Runs package computation in the visitor's browser and measures it in the exported site.
---

# Browser work

Some pages run package computation on the visitor's data, such as photo guides and body regeneration. The packages own the computation. The site owns where it runs, what crosses the worker boundary and how fast the exported page answers.

## Keep the data local

- Keep a visitor's files in the browser. Allow only the same-origin GET requests the page needs for its scripts and model data.
- Return from a worker only the rows the page displays. Return a refusal as its fix text, not as a thrown error.

## Prepare once per worker

- Prepare input-independent work once per worker, such as a body law at start or detector graphs on first use, and reuse it for every request.
- Keep the worker for repeated reads. A repeat fetches no model data and replaces no worker.
- Close the worker when the page clears its inputs.

## Draw the boundary

Fix a refused, slow or wrong result in the package that computes it, and verify it there first, with the visitor's input unchanged. The site then rechecks only what it adds: bundling, export, worker wiring and the page.

## Measure the exported page

- Measure in the exported site with its real worker and backend, not a development server.
- Record first and repeated latency, the backend, the fetch count and decoded bytes. Report a number only for the backend that produced it.
- Submit a negative control, such as a blank image, to check refusal, request hygiene and worker reuse without depending on detector accuracy.

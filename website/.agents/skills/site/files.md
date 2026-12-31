# Read visitor files

Keep visitor files in the browser. Allow only same-origin GET requests for required scripts and model data. Exclude visitor data and filenames from those requests.

Run photo detection, segmentation and surface comparison in the page. Reuse the SDK session across reads. Close it when the last input is removed or the page closes.

Check that users can cancel a read. [Cancel superseded work](../../../../.agents/skills/optimization/work.md#pending-work) and verify that late results cannot replace current results or restore cleared inputs.

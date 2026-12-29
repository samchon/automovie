# Control transport time

Use the [compiler's playback decisions](../mission/ownership.md) to select the second to show. Preserve the motion at that second, even after a seek or a late placement.

When sound is enabled, start it first and set the clock origin to the instant sound begins. Ignore both success and failure of a superseded start.

Stop the transport on every seek. If the requested second falls outside the available range, clamp it to the nearest endpoint.

Without a loop, show the exact interval end and pause.

Keep playing through speed, interval and mode changes. If playback has already stopped at the interval end, leave it stopped.

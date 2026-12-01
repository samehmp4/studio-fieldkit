# Playtest Trace

An offline browser instrument for recording short game-control sequences and attaching input timing to QA reports.

Open **index.html** in a modern desktop or mobile browser. The page uses adjacent CSS and JavaScript files and makes no network requests. To serve it locally, run `python3 -m http.server 8080 --bind 127.0.0.1` in this directory and open http://127.0.0.1:8080.

Select **Start recording**, then press arrow keys or Space, or click or tap inside the grid. The marker responds to directional presses and pointer contacts. Escape, the Stop recording button, leaving the field, switching windows, or hiding the page ends recording. Load sample previews a three-event session. Export JSON saves the current timeline. A new session replaces the previous timeline after confirmation. Closing or refreshing the page discards it.

## Export format

Version 1 contains a session duration in milliseconds and an ordered array of events. Each event has an integer millisecond offset from recording start. Keyboard press/release events identify an allowlisted physical control by code. Pointer contacts include device type and normalized coordinates, with (0,0) at the upper left and (1,1) at the lower right. Simultaneous events retain observation order. Stopping a session may leave a press without its release.

The recorder observes only the test field and omits text, mouse movement, keyboard auto-repeat, and browser shortcuts using Control, Alt, or Meta. There are no accounts, analytics, cookies, or storage services.

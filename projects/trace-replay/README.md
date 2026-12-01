# Trace Replay

Open a Playtest Trace JSON file and see which keys were held and where pointer contacts landed at any point in the session. Compare a log entry with the visual field by selecting its timestamp. The sample uses fictional inputs.

From this folder run `python3 -m http.server 8013 --bind 127.0.0.1` and open <http://127.0.0.1:8013/>. Select **Play**, drag the timeline, or choose a recorded event. Playback supports half speed, normal speed, and double speed. Files stay in the browser. The diagram shows the original normalized coordinates and the last contact reached. It does not simulate game physics or synthesize input events.

The app reads version 1 Playtest Trace files up to 1 MB and 8,000 events. Run `node --test` for model tests.

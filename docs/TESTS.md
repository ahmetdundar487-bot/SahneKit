# What was tested in 1.0.0

| Check | Observed result |
| --- | --- |
| Node core and stdio tests | 12 tests passed. Includes timing, text boundaries, markup escaping, invalid input, request parsing and unique output folders. |
| Media tests | 3 tests passed. All four backgrounds moved at each aspect ratio. FFmpeg decoded AVC with and without AAC from the MP4 writer. An embedded photo and a WAV file were rendered through the CLI. |
| Packed extension smoke test | After unpacking the MCPB, a local harness ran the manifest command, negotiated MCP 2025-11-25 and called both tools. The generated HTML, SRT and JSON contained the supplied Turkish text. |
| Browser | Chromium created a 7.5-second 1920 × 1080 WebM from a two-line Turkish input. Format switching, scene duplication, movement, deletion and undo were exercised. |
| CLI example | FFprobe reported 540 H.264 frames at 1080 × 1920 and 30 fps, with an 18-second 48 kHz AAC track. |
| Local Anadolu 1 host | The adapter was loaded against the existing Python host. Its HTTP routes, chat answer in local example mode, button script, HTML response and rejection of an unrelated origin were checked on loopback. In a separate Chromium test with a sample chat entry, the adapter button sent its text to a new editor tab, where it became two editable scenes. |

The tests ran on Linux. The Windows launcher, native Claude Desktop installation, actual host menu, full-model inference, and end-to-end browser MP4 export on a system with both WebCodecs encoders have not been verified. The host may restrict custom extensions. Appearance and encoding speed can vary by device.

Run `npm test` for the core suite. The optional media suite uses `npm install` and `npm run test:media` with FFmpeg and ffprobe on PATH. Run `python3 tools/pack.py` to regenerate both adapters and the standalone file. No live account, stars, adoption figures or third-party certification are used by these tests.

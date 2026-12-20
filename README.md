# SahneKit

Turn a short script into an animated lesson, a project update or a vertical video. Choose a scene style, add your own photos or narration, and export a video with a separate SRT file.

**[Türkçe kullanım ve kurulum](docs/KULLANIM.md)** · [Watch the 18-second example](examples/gun-dogumu.mp4) · [Example project](examples/gun-dogumu.json) · [MIT](LICENSE)

![Four frames from the Turkish lesson on sunrise. A mountain landscape, a turning globe, moving ribbons of light and the sun above water.](docs/frames.jpg)

## Try it on a computer

1. Download [SahneKit.html](dist/SahneKit.html) using GitHub’s **Download raw file** button. Open the downloaded file in a current desktop browser. The editor has a Turkish interface.
2. Choose **Metinden oluştur**. Paste a script like the one below. Each line becomes a separate scene. The vertical bar separates a headline from the text below it.
3. Choose **Sahneleri oluştur**. Use **Oynat** to preview. Select a scene to change its duration, artwork, photo or text.
4. Choose **Dışa aktar** → **Videoyu oluştur**. Once encoding is complete, click the MP4 or WebM download button. Choose **Altyazıyı indir** for SRT. **Kaydet** saves the editable JSON project.

```text
A question | Why does the Sun appear to rise?
Earth turns | Our side of the planet rotates toward the Sun.
First light | The Sun appears above the horizon.
```

The standalone editor runs without an account, network service or installation. Four procedural animations, two synthesized scores, three aspect ratios and optional audio and photos are included. Scripts use timed text and drawings. The tool does not generate live-action footage or synthesize narration. Upload your own recording to add a voice.

## Desktop integrations

| Component | What it does |
| --- | --- |
| [Local MCP bundle](dist/SahneKit.mcpb) | Adds two tools to compatible desktop hosts. Select a local folder when installing. The bundle has no npm runtime dependencies. |
| [DundarAI Anadolu 1 adapter](dist/SahneKit-Anadolu.zip) | Adds a video action to a local chat answer when started through the optional launcher. No change to the original host files. |
| [Command line renderer](tools/render.js) | Produces a 30 fps H.264 MP4, AAC sound and a matching subtitle file with Node.js, Canvas and FFmpeg. |

The MCP tool `sahnekit_plan` returns a storyboard, duration and captions without writing a file. The tool `sahnekit_create` creates a fresh subfolder containing an editor with the storyboard embedded, project JSON and SRT. **The user exports the finished video inside that editor.** The tools accept plain text or structured scenes. They do not accept filesystem paths or remote media. See [MCP examples and field limits](docs/MCP.md).

## Rendering and development

With Node.js 18+ and Python 3.10+, these commands run without installing dependencies.

```sh
npm test
python3 tools/pack.py
```

For the optional command line renderer, install FFmpeg with libx264 and AAC, ensure `ffmpeg` and `ffprobe` are available on PATH, then run the following in the repository directory.

```sh
npm install
npm run test:media
npm run render -- examples/gun-dogumu.json my-lesson.mp4 1080
```

Use a new output filename. Existing MP4 and SRT files are protected. For a smaller video replace `1080` with `720`. The sample uses the same drawing and music code as the editor. Fonts and encoding can differ between systems.

## Privacy and limits

- Browser encoding uses the available H.264 and AAC WebCodecs encoders or the browser’s recording formats. Some browsers provide WebM only. Keep the tab visible for real-time recording. Use the CLI when you need predictable H.264 output.
- A project can hold 1–24 scenes of 2–12 seconds each, one soundtrack and an optional photo per scene. There is no automatic upload or cloud backup. A saved JSON project may contain the photos and audio. Review it before sharing.
- The editor and MCP server make no network requests. A connected chat provider may receive what you type into its own interface. The optional desktop host is separate software with its own terms.
- This is an independent, unsigned project. It has no formal affiliation with Anthropic. See [test coverage and known limits](docs/TESTS.md).

## Credits and contributing

**DundarAI ile geliştirilmiştir.** The Turkish sunrise lesson draws on an answer from the local DundarAI Anadolu 1 assistant. Its desktop interface was also used to develop the optional adapter. The AI model, service and weights are separate. They are not included in this repository.

Read [CONTRIBUTING.md](CONTRIBUTING.md) to report a bug, add a template or help translate the editor. Source code and original templates are MIT licensed. Use media you have permission to share.

# Local desktop integration

The [MCPB bundle](../dist/SahneKit.mcpb) targets Node-based desktop hosts. For eligible users of Claude Desktop, the [official guide to installing a local extension](https://support.claude.com/en/articles/10949351-getting-started-with-local-mcp-servers-on-claude-desktop) describes the extension manager and its Advanced settings. Use only when permitted by your host and organization. The bundle is unsigned. No directory listing or host approval is claimed.

Choose an existing project directory at installation. For a host using a manual stdio configuration, run `node /absolute/path/server/index.js` with the environment variable `SAHNEKIT_DIR` set to an existing absolute directory. Nothing listens on a network port.

## Example prompt

> SahneKit ile bir güneşin doğuşu dersi hazırla. Önce üç sahne planla. Her biri dört saniye sürsün. Türkçe kullan. Dikey biçimde, sakin müzikle, sırasıyla ufuk, küre ve ufuk arka planlarını kullan. Projeyi oluştur ve hangi klasörde açacağımı söyle.

## Planning

`sahnekit_plan` takes a required script and optional name, format, label, soundtrack and volume. It returns project JSON, total seconds and subtitle text. It writes nothing.

```json
{
  "script": "First light | The horizon glows.\nEarth turns | Our side turns toward the Sun.",
  "name": "First light",
  "format": "9:16",
  "soundtrack": "calm"
}
```

## Creating a project

`sahnekit_create` takes a script or an explicit scene list. Pass exactly one. A scene has a required title and optional body, seconds and style.

```json
{
  "name": "İlk ışık",
  "format": "16:9",
  "label": "GÖKYÜZÜ",
  "volume": 0.6,
  "soundtrack": "calm",
  "scenes": [
    {"title":"Ufka bak","body":"Gökyüzü aydınlanmaya başlıyor.","seconds":4,"style":"dawn"},
    {"title":"Dünya dönüyor","seconds":4,"style":"planet"}
  ]
}
```

| Input | Valid values |
| --- | --- |
| Script | 1–4,000 characters, at most 24 scenes after splitting |
| Format | `9:16`, `16:9`, `1:1` |
| Soundtrack | `calm`, `pulse`, `off` |
| Volume | 0–1 |
| Style | `dawn`, `planet`, `wave`, `paper` |
| Seconds | 2–12 in tenths |
| Scene title / body | 68 / 160 characters maximum |
| Project name / series label | 70 / 36 characters maximum |

The output uses a newly created directory named `SahneKit-XXXXXX` with a random suffix. The tool only returns a relative folder name, filenames and basic project details. It has no tool to list folders or open files. Use the local editor to add photos or a recording. A language model cannot provide file paths to these tools. Every project contains **SahneKit.html**, **project.json** and **subtitles.srt**. The timeline is ready for editing. Export the actual video in the editor or via the optional command-line renderer.

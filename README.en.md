[![OpenSkyDive Mobile for Android, playing a sunset over the Xiang River](docs/media/cover.png)](docs/media/river.mp4)

[简体中文](README.md)　·　**English**　·　[Setup guide (中文)](docs/guide.md)　·　[Developer notes (中文)](docs/development.md)

# OpenSkyDive Mobile

**“Open Bilibili and search for the Tang dynasty.”**

OpenSkyDive brings up the app, looks for the search field and reads the next step aloud. Say “确认执行” to go ahead, change the search, or take over from there.

This open-source Android assistant accepts speech and text. Three controls travel with you from screen to screen. Speak, run the next step, or stop. The current interface and voice commands are in Chinese.

## A day in Changsha

<p align="center">
<a href="docs/media/river.mp4"><img src="docs/media/river.webp" width="32%" alt="Local playback of the Xiang River at sunset and an aerial view of Orange Isle."></a>
<a href="docs/media/changsha.mp4"><img src="docs/media/changsha.webp" width="32%" alt="Travel concept showing a hostel bed, a private room and a short walking route."></a>
<a href="docs/media/night.mp4"><img src="docs/media/night.webp" width="32%" alt="Sleep timer concept showing music pausing at the end of a countdown."></a>
</p>

Each film runs for 12 seconds. [River light](docs/media/river.mp4) combines concept footage with an Android recording of the system file picker and local player. [The slow route](docs/media/changsha.mp4) and [One last song](docs/media/night.mp4) explore travel planning and a sleep timer through interface concepts.

## Try it on Android 11+

Choose an experimental build of version 0.5. [Access](dist/OpenSkyDive-Access.apk?raw=true) has larger touch targets. [Research](dist/OpenSkyDive-Research.apk?raw=true) adds per-step timing, model usage and system events you can export as JSONL. [Verify your download](dist/SHA256SUMS).

Tap **播放本地文件**, choose a track and select **10 分钟** to pause after ten minutes. This works offline. The file stays on your phone. You can also launch a supported app by name or pass a title to your calendar and choose when to save the event.

## Where we want to take it

**One person directing several agents.** Ask for a Saturday at a museum with your grandmother. One agent checks entry times, another looks for a step-free route and a third finds lunch nearby. If the station lift is out of order, you should hear about it before choosing a time. Moving the outing to Sunday should take a single sentence.

**Access across the web and PC apps.** For someone with low vision or limited hand movement, a tiny date picker can stand between finding an exhibition and booking a visit. We want people to be able to hear the available times, choose a slot by voice and have the details read back before they submit.

## Run the gateway

For guided actions such as the search above, use Node.js 22+ and a signed-in Codex CLI. Run these commands from the repository root.

```sh
node tools/catalog.mjs --check
node --test tests/check.mjs
node gateway/server.mjs
```

On a test device connected by USB, run `adb reverse tcp:8787 tcp:8787` and enter `http://127.0.0.1:8787` and the terminal pairing code under **连接与隐私**. Use `http://10.0.2.2:8787` on the official emulator. Enable the Android accessibility service for one edition. Guided tasks share your instructions and supported screen text with the gateway and inference service. Full-screen capture is opt-in. Speech recognition depends on your device.

[Build and test](docs/guide.md) · [Verification notes](docs/verification.md) · [MIT license](LICENSE)

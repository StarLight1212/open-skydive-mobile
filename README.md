# Open Skydive for Android · OpenSkyDive Mobile

**Tell your phone what to open. Hear the next step. Change your mind mid-task.**

OpenSkyDive Mobile is an independent, open-source Android voice agent inspired by OpenAI Skydive. Launch apps, review suggested taps and stop a task by voice.

[简体中文](README.zh-CN.md) · **English**　 · 　[Quick start](https://starlight1212.github.io/open-skydive-mobile/) · [Access APK](dist/OpenSkyDive-Access.apk?raw=true)　 · 　[Research APK](dist/OpenSkyDive-Research.apk?raw=true)　 · 　[MIT](LICENSE)

[![OpenSkyDive Mobile for Android, playing a sunset over the Xiang River](docs/media/cover.png)](docs/media/river.mp4)

## Android voice commands

| Try this in Mandarin | What happens | Setup |
| --- | --- | --- |
| 打开播放器 · Open the player | Pick a local file and set a pause timer. | No gateway |
| 打开微信 · Open WeChat | Launch WeChat and take over. | App installed |
| 确认执行 · Confirm | Approve the pending action after reviewing it. | Active guided task |

[Voice commands and troubleshooting](docs/android-voice-commands.md) · [Tested devices and apps](tests/scope.csv)

### Search inside an app

After [pairing](docs/guide.md), try **打开B站搜索唐朝** (“Open Bilibili and search for the Tang dynasty”). On a supported screen, listen for the proposed search term. Tap **说话** and say **确认执行** to approve it. The interface and spoken commands are in Chinese.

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

## How it works

**What runs offline?** The Android file picker, media player, app shortcuts and calendar handoff work without a model. Speech recognition depends on the installed service. Guided tasks use a paired gateway.

**Is this OpenAI Skydive for Android?** This independent MIT-licensed project uses Android accessibility APIs. It has no affiliation with OpenAI or the desktop projects that share the Open Skydive name.

**What does the agent see?** [Pilot.java](android/src/org/opensky/Pilot.java) reads visible controls in supported apps. The [gateway](gateway/server.mjs) receives task text and control labels. Screenshots are optional. Tap **说话** and say **停止** to stop.

**How can I study a run?** Export a single Research session as JSONL and run `node tests/report.mjs run.jsonl`. Compare median and p95 request times, token use and rejected actions. Check the final screen separately. See [device coverage](tests/scope.csv) and [test results](docs/results.txt).

## Where we want to take it

**One person directing several agents.** Ask for a Saturday at a museum with your grandmother. One agent checks entry times, another looks for a step-free route and a third finds lunch nearby. If the station lift is out of order, you should hear about it before choosing a time. Moving the outing to Sunday should take a single sentence.

**Access across the web and PC apps.** For someone with low vision or limited hand movement, a tiny date picker can stand between finding an exhibition and booking a visit. We want people to be able to hear the available times, choose a slot by voice and have the details read back before they submit.

## Run the gateway

For guided actions, use Node.js 22+ and a signed-in Codex CLI. Clone the project and start the server.

```sh
git clone https://github.com/StarLight1212/open-skydive-mobile.git
cd open-skydive-mobile
node tools/catalog.mjs --check
node --test tests/check.mjs
node gateway/server.mjs
```

On a test device connected by USB, run `adb reverse tcp:8787 tcp:8787` and enter `http://127.0.0.1:8787` and the terminal pairing code under **连接与隐私**. Use `http://10.0.2.2:8787` on the official emulator. Enable the Android accessibility service for one edition. Guided tasks share your instructions and supported screen text with the gateway and inference service. Full-screen capture is opt-in. Speech recognition depends on your device.

[Build and test](docs/guide.md) · [Verification notes](docs/verification.md) · [MIT license](LICENSE)

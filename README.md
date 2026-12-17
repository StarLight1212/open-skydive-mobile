# OpenSkyDive Mobile · Voice access across Android and the web

**“Read the available times.” → “Choose 2 PM.” → “Read it back.” You decide whether to submit.**

**0.6.0 Beta 1 · 中文语音预约与无障碍出行** · [简体中文](README.zh-CN.md) · [Download offline practice](dist/Practice.html?raw=true) · [Try online](https://starlight1212.github.io/open-skydive-mobile/practice/) · [Android Access](dist/OpenSkyDive-Access.apk?raw=true) · [Setup guide (中文)](docs/accessible-assistant.md)

OpenSkyDive is an independent, open-source assistant for blind and low-vision users. Use Mandarin on your phone or a keyboard on your computer. The new workflows do not require Android’s accessibility control service.

## What changed in 0.6

- **The page changed? Listen again.** The Chrome/Edge extension reads supported time slots and skips sold-out options. It won’t guess between two 2 PM slots or reuse a stale list. It reads back date, party size, venue and time. The assistant never presses Submit, but some sites save immediately on selection.
- **Change one detail, keep the rest.** Say “周六带外婆去看展，少走路，午饭就在附近吃。” Enter the venue and confirm the date. Three agents search for opening and booking information, step-free routes and nearby lunch. Say “那就周日去” to rerun all three with the same constraints. Conflicts and unknowns come first.
- **Different tasks, different data paths.** Booking commands and readbacks pass through the paired local gateway without a language model. Outing searches require explicit consent and three online model calls per round. System dictation may use the network.

### Try a booking without an account

Save [Practice.html](dist/Practice.html?raw=true) and open it in a browser. Choose **读场次 → 选下午两点 → 核对**. Then read the slots again, change the party size and try to select. The assistant should ask you to reread. This fictional form works offline without an extension or API key.

For real pages, run `node tools/extension.mjs` and load `dist/ListenWeb` as an unpacked extension. Supports labeled native radio buttons and select menus, not every booking site. [Desktop focus readers](docs/accessible-assistant.md) are experimental. The APKs use a new test key and may not install over previous builds.

## Android app and demos

OpenSkyDive Mobile is an independent open-source project inspired by OpenAI Skydive.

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

Choose an experimental build of version 0.6.0 Beta 1. [Access](dist/OpenSkyDive-Access.apk?raw=true) has larger touch targets. [Research](dist/OpenSkyDive-Research.apk?raw=true) adds per-step timing, model usage and system events you can export as JSONL. [Verify your download](dist/SHA256SUMS).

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
node --test tests/check.mjs tests/assist.mjs
node tools/extension.mjs
node gateway/server.mjs
```

On a test device connected by USB, run `adb reverse tcp:8787 tcp:8787` and enter `http://127.0.0.1:8787` and the terminal pairing code under **连接与隐私**. Use `http://10.0.2.2:8787` on the official emulator. Enable the Android accessibility service for one edition. Guided tasks share your instructions and supported screen text with the gateway and inference service. Full-screen capture is opt-in. Speech recognition depends on your device.

[Build and test](docs/guide.md) · [Verification notes](docs/verification.md) · [MIT license](LICENSE)

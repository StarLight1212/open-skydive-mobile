# OpenSkyDive Mobile: Android text reader and voice assistant

**Hear the choices. Change your mind. Keep the final tap.**

OpenSkyDive helps blind and low-vision users listen to messages on Android and review bookings on the web. Start with just a phone, or try a fictional museum booking in your browser.

**[Try the live demo](https://starlight1212.github.io/open-skydive-mobile/practice/)** | **[Watch with sound (25 seconds)](docs/media/booking.mp4?raw=true)** | [Download Android](dist/OpenSkyDive-Access.apk?raw=true) | [Chinese README](README.zh-CN.md)

[![Five booking steps: list two available times, change the party size, refresh the list, select 2 PM and review without submitting.](docs/media/booking.gif)](docs/media/booking.mp4?raw=true)

*Scripted captures of the working practice form, with English captions and synthetic English narration. The original interface is in Chinese. [Text walkthrough](#hear-the-booking-before-you-submit) | [Offline practice](dist/Practice.html?raw=true)*

## Android 0.7 Beta 1

**Share a message, hear it one section at a time, and replay the part you missed.** No computer, account, pairing code or accessibility control permission is required for the reader.

[Download Access for Android 11+](dist/OpenSkyDive-Access.apk?raw=true) | [Research APK](dist/OpenSkyDive-Research.apk?raw=true) | [SHA-256 checksums](dist/SHA256SUMS) | [Chinese README](README.zh-CN.md)

**The Android interface is in Simplified Chinese and voice commands use Mandarin.** The labels and examples below are English translations. Both APKs are test-signed builds of 0.7.0 Beta 1. Start with Access for larger controls. Research adds timing and usage reports.

## First minute on your phone

1. Tap **Time** or **Battery** on the home screen. The result appears as text. When touch exploration is on, the app leaves the announcement to your screen reader to avoid speaking twice.
2. Select a message in another app, choose **Share**, then choose the SkyDive reader. If the app only shares links, copy the actual text and paste it into **Read text** instead. The reader does not fetch web pages.
3. Tap **Start reading**. Pause and resume to replay the current section, skip forward or back, or change speed from 0.75x to 1.5x. Leaving the reader stops playback.

For example, if a clinic sends a long appointment notice, replay the section with the room number without listening to the whole message again. Sharing text never starts speech automatically. The reader accepts up to 20,000 UTF-16 units and does not send the text to the project gateway or a language model.

**No sound?** Check media volume and install a Chinese voice in Android's text-to-speech settings. System speech synthesis and dictation may use the network. You can still use the buttons and keyboard without a microphone. In daily mode, system dictation recognizes short requests such as "What time is it?" immediately. Other requests stay in the input box for review.

## Three short films from Changsha

[![Earlier Android player showing the sunset over the Xiang River. Play River Light.](docs/media/cover.png)](docs/media/river.mp4?raw=true)

<p align="center">
  <a href="docs/media/river.mp4?raw=true"><img src="docs/media/river.webp" width="32%" alt="River Light: play a local video on Android."></a>
  <a href="docs/media/changsha.mp4?raw=true"><img src="docs/media/changsha.webp" width="32%" alt="The Slow Route: compare rooms and walking distances."></a>
  <a href="docs/media/night.mp4?raw=true"><img src="docs/media/night.webp" width="32%" alt="One Last Song: set a sleep timer for music."></a>
</p>

**[River Light](docs/media/river.mp4?raw=true)** includes an Android recording of the file picker and player from version 0.5. **[The Slow Route](docs/media/changsha.mp4?raw=true)** and **[One Last Song](docs/media/night.mp4?raw=true)** are concept films, not device tests. Each film runs for 12 seconds.

## Which features need a computer?

| Task | What you need | What stays under your control |
| --- | --- | --- |
| Read shared text, check time or battery | Phone and a Chinese voice for audio | When speech starts and stops |
| Play local media, open an app, draft a calendar event | Phone with the relevant file or app | File selection, sleep timer and saving the event |
| Review a web booking | Paired gateway and Chrome or Edge extension | Which slot to select and whether to submit |
| Plan a low-walking outing | Paired gateway and online model access | Destination, date and consent for each search round |
| Navigate a supported Android app | Paired gateway, model access and accessibility service | Review proposed taps, text entry and back actions |

## Hear the booking before you submit

[Open the practice form](https://starlight1212.github.io/open-skydive-mobile/practice/) and try the same change of plans as in the film:

1. List the times for two people. Only 1 PM and 2 PM are available.
2. Change the party size to three and try selecting 2 PM. The assistant asks you to refresh the list instead of relying on an outdated result.
3. List the times again, select 2 PM and review: June 20, 2099, three visitors, east entrance, 2 to 4 PM. Nothing has been submitted.

The practice form uses fictional data and needs no account. On real pages the extension supports labeled native radio buttons and select menus. It skips unavailable options and asks for clarification when times are ambiguous. It never presses Submit, but some sites save a selection immediately. Booking commands and readbacks pass through the gateway without a model. [Extension and experimental desktop reader setup](docs/accessible-assistant.md)

## Change the day without starting over

"Take Grandma to a museum on Saturday. Keep walking to a minimum and find lunch nearby." Confirm a venue and date. Three agents look for entry times, step-free routes and nearby dining in parallel. The report puts conflicts and missing evidence first. Change Saturday to Sunday to repeat the searches with the same constraints. Each round uses three online model calls. Confirm lift service and opening times with the venue before leaving.

## Connect a test device

Skip this section for phone-only tasks. For guided tasks, use Node.js 22 or later and a signed-in Codex CLI.

```sh
git clone https://github.com/StarLight1212/open-skydive-mobile.git
cd open-skydive-mobile
node tools/catalog.mjs --check
node --test tests/check.mjs tests/assist.mjs
node tools/extension.mjs
node gateway/server.mjs
```

For USB testing, run `adb reverse tcp:8787 tcp:8787` in a second terminal. Enter `http://127.0.0.1:8787` and the terminal pairing code in connection settings. Use `http://10.0.2.2:8787` on the official Android emulator. For web bookings, load `dist/ListenWeb` as an unpacked extension and connect it on the target tab.

Only guided Android navigation needs the accessibility service. Enable it for one edition at a time. [Pilot](android/src/org/opensky/Pilot.java) shares task instructions and visible control labels with the [gateway](gateway/server.mjs) and inference service. Screenshots are optional. Avoid sensitive screens. Stopping a task cannot undo a completed action.

## Development and testing

Research users can export a session as JSONL and run `node tests/report.mjs run.jsonl`. Timing and token counts do not prove a task succeeded. Check the final screen separately.

[Build guide](docs/guide.md) | [Voice command guide](docs/android-voice-commands.md) | [Device coverage](tests/scope.csv) | [Verification notes](docs/verification.md)

OpenSkyDive Mobile is an independent [MIT-licensed project](LICENSE). It is not affiliated with OpenAI or other projects named Open Skydive.

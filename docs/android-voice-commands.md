# Android voice commands for OpenSkyDive Mobile

[Open Skydive for Android](../README.md) · [中文安装指南](guide.md) · [Supported app names](../uniapp/hybrid/html/catalog.json)

Start with a typed command in Access or Research on Android 11+. Once it works, tap the microphone and repeat it in Mandarin. This separates recognition problems from app setup.

## Open an app or play a local file

| Say or type | Meaning | Expected result |
| --- | --- | --- |
| 打开播放器 | Open the player | Choose a file on your phone. |
| 播放本地音乐 | Play local music | Pick a track, then select a pause timer in the player. |
| 打开微信 | Open WeChat | Android opens the installed app. You take over from there. |
| 打开B站 | Open Bilibili | The shortcut expands B站 to 哔哩哔哩. |

These shortcuts run locally without a paired model. The speech recognizer on your phone may use a network connection. To try the player without speech recognition, tap **播放本地文件** and choose a compatible video. Set **1 分钟** and keep the player open to test the pause timer.

## Search inside an app

On a test device, [pair the gateway](guide.md) and enable the accessibility service for one edition. Grant microphone access from the home screen before using voice in another app.

Try **打开B站搜索唐朝** (“Open Bilibili and search for the Tang dynasty”). Adding a search term changes the task. The assistant needs to find a search control on the current screen. When it proposes an action, check the field and text before you approve. Controls vary by app version.

| During a task | What happens |
| --- | --- |
| Tap 说话 and say 确认执行 | Approve the pending action. |
| Tap 说话 and say 停一下 | End the current task. Start a new task to continue. |
| Tap 停止 | Stop without using speech. |

## If a command fails

- **Typing works but speech fails.** Check microphone access and the device's Chinese speech recognition service.
- **An app opens but search stalls.** Check pairing and accessibility permissions. Look for a login prompt or a changed search field. Complete sign-in yourself.
- **The wrong action is proposed.** Stop and note the app version, screen and command. [Report a reproducible issue](https://github.com/StarLight1212/open-skydive-mobile/issues/new) without private screen content or pairing codes.

See the [local command parser](../uniapp/hybrid/html/app.js), [Android action handler](../android/src/org/opensky/Pilot.java) and [device test matrix](../tests/scope.csv).

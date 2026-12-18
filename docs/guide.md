# OpenSkyDive Mobile 0.7.0 Beta 1

首次安装建议用 Access。无需电脑、配对码或无障碍控制权限：点「现在几点」检查播报，点「朗读文字」粘贴一段通知，点「开始朗读」。暂停后从本段开头重读。也可以从其他应用分享纯文本，最多 20000 个 UTF-16 单元。请勿分享敏感信息。无法发声时检查媒体音量、系统文字转语音引擎与中文语音包；系统识别和合成服务可能联网。

新功能见[少走路出行、电脑预约与焦点朗读](accessible-assistant.md)。以下无障碍服务授权仅用于原有的手机引导任务。此次 APK 使用本地测试签名，不保证可覆盖安装。

在 Android 11 或更高版本上使用。Access 提供较大触控区，Research 额外记录每步请求时间、用量、系统受理事件。两个 APK 均从相同代码构建，安装后可离线使用系统文件选择器、本地播放和已配置应用的启动入口。

## 安装 Android 测试版

从 [dist](../dist) 选择一个测试 APK 安装。已有同一签名的 0.4 时可以覆盖升级。进入“播放本地文件”，通过系统选择器选一个可解码的视频或音乐。支持暂停、继续、进度拖动和 1/5/10/30 分钟定时暂停。退出页面暂停，计时只在此播放器实例中有效。播放页面不将内容发给模型。日程按钮把输入内容交给设备日历的编辑界面，需要设备有日历处理程序，是否保存由本人决定。输入“打开微信”“打开支付宝”等精确指令直接请求打开本机已装应用。微信和支付宝只启动，不读取账户。

## 配对网关

复杂任务使用 Node.js 22+ 和 Codex CLI。在仓库根目录执行以下命令。

```sh
codex login status
node gateway/server.mjs
```

1. 记下终端显示的本次配对码。在开发机打开 http://127.0.0.1:8787/health 检查服务状态。
2. 在手机左上角打开「连接与隐私」，填入下表中的地址和本次配对码。API 密钥留在服务端。
3. 在测试设备上只启用一个版本的无障碍服务。首次使用语音时，先在助手首页按一次麦克风，按系统提示授权。
4. 已安装哔哩哔哩的设备可以试试“打开B站搜索唐朝”。听到提示后，点「执行」或点「说话」再说“确认执行”。需要结束时，点「停止」。

| 设备 | 准备工作 | 网关地址 |
| --- | --- | --- |
| Android 官方模拟器 | 在同一台电脑上运行网关 | http://10.0.2.2:8787 |
| USB 调试真机 | 在另一终端运行 `adb reverse tcp:8787 tcp:8787` | http://127.0.0.1:8787 |

开发机浏览器可以打开 http://127.0.0.1:8787/ 进行单轮问答与图片上传。请将网关保留在本机或可信网络内。

## 数据与语音

网关默认使用本机 Codex 登录和受信任的 hooks，模型为 GPT-6.1 Terra Medium。SKY_CODEX_BIN 指定可执行文件。仅在明确设置 SKY_ENGINE=api 时使用服务端环境变量 OPENAI_API_KEY。MAX_CALLS 默认 50，包含复核和失败尝试。服务进程退出后重置。停止不能撤回已发请求。高级任务向网关和推理服务发送指令及白名单目标的控件文字。截图需单独授权，包含整屏内容，切勿在私人页面开启。请检查全局 hooks 的日志策略。

系统语音取决于已安装的识别器和 TTS。无系统语音时可键入文字。配对网关的可选听写使用 Python 3 和 Vosk，设置 SKY_VOSK_LIB 和 SKY_VOSK_MODEL 为本地库及中文模型的绝对路径。勾选本地听写，按麦克风开始，再按停止，最长 12 秒。网关只接收 16 kHz 单声道有符号 16 位小端 PCM，用户确认后才把文本作为任务提交。

## 构建与测试

需要 JDK 17、Android SDK Platform 35、Build Tools 35.0.1、zip、Bash 及 Node 22。设置 JAVA_HOME 和 ANDROID_HOME。可选 ECJ、BT、PLATFORM 均使用绝对路径。默认生成本地测试签名，切勿用于生产发布。

```sh
node tools/catalog.mjs --check
node --test tests/check.mjs tests/assist.mjs
bash android/build.sh
python3 tests/verify-package.py
adb devices
ANDROID_SERIAL=emulator-5560 bash tests/android-smoke.sh
```

替换实际模拟器编号。tests/ui.cjs 额外需要 Playwright 与 Chrome，仅验证界面及桥消息。tests/live.mjs 需要一个公开 PNG 路径，显式运行才会消耗模型额度。uniapp 是可单独导入 HBuilderX 的伴侣端，未在 iOS 编译验收。Android 主程序使用原生 Java 与本地 HTML。

详见 [二次开发](development.md) 和 [验证记录](verification.md)。

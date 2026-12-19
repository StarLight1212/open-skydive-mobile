# OpenSkyDive Mobile · 给视障用户的手机与网页语音助手

**“读一下可选的场次。” → “选下午两点。” → “核对一下。” 最后是否提交，由你决定。**

**0.7.0 Beta 1** · [下载安卓无障碍版](dist/OpenSkyDive-Access.apk?raw=true) · [下载离线预约练习](dist/Practice.html?raw=true) · [在线体验，无需安装](https://starlight1212.github.io/open-skydive-mobile/practice/) · [安装扩展与手机配对](docs/accessible-assistant.md) · [English](README.md)

[![预约练习：从两人改为三人，旧场次失效，重新读取后选下午两点，最后核对但不提交。](docs/media/booking.gif)](docs/media/booking.mp4?raw=true)

**[观看 25 秒有声演示](docs/media/booking.mp4?raw=true)** · [亲自试试](https://starlight1212.github.io/open-skydive-mobile/practice/)

画面来自实际运行的虚构预约练习页，配英文字幕与合成旁白。先读场次，把人数从两人改成三人，再选下午两点。助手会先要求重读，而不是继续使用旧结果。重新选好后，核对日期、人数、入口和时段，助手不会点击提交。

## 0.7 新增：不连电脑，装好就能试

先点「现在几点」或「剩余电量」。也可点「说话」问“现在几点了？”或“手机电量还剩多少？”。没有语音识别服务也能用按钮。开启触摸探索时，首页将结果交给读屏软件播报。

从短信或备忘录选中文字，分享给「用 SkyDive Access 朗读」，再点「开始朗读」。可暂停、按段回听、调速；离开页面即停。没有分享选项时，打开首页「朗读文字」粘贴即可。只分享网址不会抓取正文。朗读使用系统中文语音引擎，是否联网取决于引擎。

不用在长网页里逐个找按钮。用手机说中文，或在电脑上用键盘操作。新版的电脑预约和出行查询都无需开启 Android 无障碍控制服务。

## 需要配对的两项进阶功能

### 1. 网页变了，助手会停下来让你重新听

Chrome / Edge 扩展可以定位预约入口、跳过已标明售罄的场次。两个场次都从下午两点开始，它不会猜。读完后网页刷新、日期或人数变了，它会请你重新听，再选择。最后回读**日期、人数、地点和场次**，没读到的字段会明确告诉你。

**免安装体验：** 保存[离线练习文件](dist/Practice.html?raw=true)，用浏览器打开，依次按「读场次」「选下午两点」「核对」。再读一次场次，把人数从 2 改为 3，试着再选。你会听到重新读取的提示。练习使用虚构表单，无需账号、扩展或 API 密钥。

真实网页目前支持有标签的标准单选框和下拉框。助手不点击提交，但部分网站选中即保存，请先确认页面规则。手机与电脑之间的预约指令、回读只经过配对网关，不交给语言模型；系统听写可能联网。

### 2. “那就周日去”，不用把外婆的需求再说一遍

> 周六带外婆去看展，少走路，午饭就在附近吃。

填好城市和场馆，核对日期后，三个智能体分头查：**场馆预约**看开放和放票规则，**地铁与步行**查电梯出口到无障碍入口的距离，**附近午餐**找平层或有电梯的餐馆。先报闭馆、检修等冲突，查不到就标「待核实」。改到周日，原来的步行和吃饭要求继续保留，三项重新查。

出行查询需授权联网，每轮占用三次模型调用。网页线索不代表实时余票或电梯运行状态，不会代订。

[电脑焦点朗读与完整配置](docs/accessible-assistant.md) · Windows / macOS 焦点朗读为实验功能。新版 APK 使用独立测试签名，可能无法覆盖旧版。

## 安卓应用与演示

OpenSkyDive Mobile 是受 OpenAI Skydive 启发的独立开源项目。

**简体中文** · [English](README.md)　 · 　[快速上手](https://starlight1212.github.io/open-skydive-mobile/zh/) · [Access APK](dist/OpenSkyDive-Access.apk?raw=true)　 · 　[Research APK](dist/OpenSkyDive-Research.apk?raw=true)　 · 　[MIT](LICENSE)

[![OpenSkyDive Mobile · Android 0.5，手机上的本地播放器正在播放湘江日落](docs/media/cover.png)](docs/media/river.mp4)

## 安卓语音指令速查

| 说什么 | 手机如何响应 | 使用条件 |
| --- | --- | --- |
| 打开播放器 | 打开文件选择器，选好音乐后可设置定时暂停。 | 无需网关 |
| 打开微信 | 启动微信，由你继续操作。 | 已安装微信 |
| 确认执行 | 确认当前等待核对的动作。 | 引导任务进行中 |

[安装和语音设置](docs/guide.md) · [语音指令与排错（英文）](docs/android-voice-commands.md) · [应用测试记录](tests/scope.csv)

### 在应用里搜索

[配对网关](docs/guide.md)后，试着说 **“打开B站搜索唐朝”**。如果助手识别到搜索框，它会读出准备填入的关键词。点「说话」，说“确认执行”。想改成“唐朝的长安城”，可以直接补上一句。

## 长沙的一天

从一段湘江日落开始。沿着江边走一走，晚上回到住处，给自己留一首歌的时间。

<p align="center">
<a href="docs/media/river.mp4"><img src="docs/media/river.webp" width="32%" alt="听见夜色。Android 本地播放器中的湘江从落日余晖切换到橘子洲航拍。"></a>
<a href="docs/media/changsha.mp4"><img src="docs/media/changsha.webp" width="32%" alt="长沙，慢慢走。旅行概念片，比较住处，分清床位和单间，挑一条少走路的路线。"></a>
<a href="docs/media/night.mp4"><img src="docs/media/night.webp" width="32%" alt="晚风入耳。音乐定时概念片，选好一首曲子，倒计时结束后暂停。"></a>
</p>

<p align="center"><a href="docs/media/river.mp4">▶ 听见夜色</a>　　　　 <a href="docs/media/changsha.mp4">▶ 长沙，慢慢走</a>　　　　 <a href="docs/media/night.mp4">▶ 晚风入耳</a></p>

每支短片 12 秒，点画面看配乐原片。《听见夜色》穿插了 Android 系统选片和本地播放实录。后两支是旅行与音乐的交互概念片。[图文版演示](docs/films.md)

## 先试一件小事

在 Android 11 或更高版本的设备上，选一个 0.7.0 Beta 1 测试版安装。当前为独立测试签名，可能不能覆盖旧版本。请优先使用测试设备，勿为升级直接删除个人数据。

| 版本 | 怎么选 |
| --- | --- |
| [**下载 Access**](dist/OpenSkyDive-Access.apk?raw=true) | 用更大的触控区打开应用、播放文件、填写日程。 |
| [**下载 Research**](dist/OpenSkyDive-Research.apk?raw=true) | 逐步查看请求耗时、模型用量和系统响应，导出 JSONL 做对照实验。 |

装好后，点 **播放本地文件**，选一段喜欢的音乐，设为 **10 分钟** 后暂停。整个过程可以离线完成，文件留在手机上。

也可以输入“打开微信”，或写下“周六陪外婆去看展”，点 **用输入内容建日程**，在系统日历里选好时间，保存。

使用语音搜索前，请先[配对本机网关并启用无障碍服务](docs/guide.md)。可用的语音服务和页面控件取决于设备与应用版本。

## 常见问题

**这是 OpenAI 官方的 Skydive 安卓版吗？**  
这是独立开发的 MIT 开源项目，使用 Android 无障碍服务，与 OpenAI 及同名桌面项目没有隶属关系。

**哪些操作可以离线完成？**  
播放本地文件、打开已适配的应用、把标题交给系统日历，都可以离线使用。语音识别是否联网取决于设备上的识别服务。

**助手能看到什么？**  
[手机端](android/src/org/opensky/Pilot.java)读取支持应用的可见控件。引导任务会把指令和控件文字交给[配对网关](gateway/server.mjs)与推理服务。全屏截图需单独开启。想中断时，点「说话」再说「停止」，也可以直接点「停止」。

**怎样比较两次操作的表现？**  
在 Research 导出单次任务记录，运行 `node tests/report.mjs run.jsonl`。对比请求耗时中位数、P95、模型用量和系统拒绝次数，再核对手机上的实际结果。[设备测试范围](tests/scope.csv) · [测试日志](docs/results.txt)

## 接下来想做的两件事

### 一个人指挥多个智能体

“周六带外婆去看展，少走路，午饭就在附近吃。”

我们想让几个智能体分头去查。一个看展馆的预约时段，一个查地铁口到大门有多远，另一个找附近有电梯的餐馆。碰上闭馆或电梯检修，它们先把冲突找出来。你可以只改一句“那就周日去”，再听一遍调整后的安排。

### 让残障人士更独立地使用互联网和电脑

在手机上找到了展览，到了电脑前，还得在一张很长的网页里找到预约入口。对看不清小字、或很难精确移动鼠标的人来说，这一步可能就要花上好几分钟。

我们希望把手机上的语音交互带到网页和 PC 软件里，让残障人士能独立完成更多日常小事。说“读一下可选的场次”，听完再说“选下午两点”。填到最后，让电脑把日期、人数和地点读回来。什么时候提交，自己决定。

## 从源码运行

本地播放、应用启动和日历入口可直接在手机上使用。要运行任务网关，准备 Node.js 22+ 和已登录的 Codex CLI，执行以下命令。

```sh
git clone https://github.com/StarLight1212/open-skydive-mobile.git
cd open-skydive-mobile
node tools/catalog.mjs --check
node --test tests/check.mjs tests/assist.mjs
node tools/extension.mjs
node gateway/server.mjs
```

终端会显示本次配对码。请在手机的「连接与隐私」里填写。配对后，任务指令和允许读取的页面文字会发往网关及推理服务。全屏截图需另行开启。

[安装、构建与隐私设置](docs/guide.md) · [适配应用与推理后端](docs/development.md) · [测试记录](docs/verification.md) · [APK 校验值](dist/SHA256SUMS) · [MIT 许可证](LICENSE)

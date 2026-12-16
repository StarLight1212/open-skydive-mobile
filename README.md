[![OpenSkyDive Mobile · Android 0.5，手机上的本地播放器正在播放湘江日落](docs/media/cover.png)](docs/media/river.mp4)

<p align="center"><strong>中文</strong>　·　<a href="README.en.md">English</a>　　｜　　<a href="docs/guide.md">安装与配对</a>　·　<a href="docs/development.md">开发指南</a>　·　<a href="docs/verification.md">测试记录</a></p>

# OpenSkyDive Mobile

**“打开B站，搜一下唐朝。”**

OpenSkyDive 打开应用，找到搜索框，读出准备填入的关键词。听对了，点一下“说话”，告诉它“确认执行”。想换成“唐朝的长安城”，补上一句就好。

OpenSkyDive 是一款开源 Android 助手。你可以用语音或文字交代任务，在熟悉的应用里继续操作。“说话”“执行”和“停止”都在同一条悬浮栏上。换了页面，你依然知道去哪里叫停。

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

在 Android 11 或更高版本的设备上，选一个 0.5 测试版安装。

| 版本 | 怎么选 |
| --- | --- |
| [**下载 Access**](dist/OpenSkyDive-Access.apk?raw=true) | 用更大的触控区打开应用、播放文件、填写日程。 |
| [**下载 Research**](dist/OpenSkyDive-Research.apk?raw=true) | 逐步查看请求耗时、模型用量和系统响应，导出 JSONL 做对照实验。 |

装好后，点 **播放本地文件**，选一段喜欢的音乐，设为 **10 分钟** 后暂停。整个过程可以离线完成，文件留在手机上。

也可以输入“打开微信”，或写下“周六陪外婆去看展”，点 **用输入内容建日程**，在系统日历里选好时间，保存。

要试开头那句语音搜索，请先[配对本机网关并启用无障碍服务](docs/guide.md)。可用的语音服务和页面控件取决于设备与应用版本。

## 接下来想做的两件事

### 一个人指挥多个智能体

“周六带外婆去看展，少走路，午饭就在附近吃。”

我们想让几个智能体分头去查。一个看展馆的预约时段，一个查地铁口到大门有多远，另一个找附近有电梯的餐馆。碰上闭馆或电梯检修，它们先把冲突找出来。你可以只改一句“那就周日去”，再听一遍调整后的安排。

### 让残障人士更独立地使用互联网和电脑

在手机上找到了展览，到了电脑前，还得在一张很长的网页里找到预约入口。对看不清小字、或很难精确移动鼠标的人来说，这一步可能就要花上好几分钟。

我们希望把手机上的语音交互带到网页和 PC 软件里，让残障人士能独立完成更多日常小事。说“读一下可选的场次”，听完再说“选下午两点”。填到最后，让电脑把日期、人数和地点读回来。什么时候提交，自己决定。

## 从源码运行

本地播放、应用启动和日历入口可直接在手机上使用。要运行任务网关，准备 Node.js 22+ 和已登录的 Codex CLI，在仓库根目录执行以下命令。

```sh
node tools/catalog.mjs --check
node --test tests/check.mjs
node gateway/server.mjs
```

终端会显示本次配对码。请在手机的「连接与隐私」里填写。配对后，任务指令和允许读取的页面文字会发往网关及推理服务。全屏截图需另行开启。

[安装、构建与隐私设置](docs/guide.md) · [适配应用与推理后端](docs/development.md) · [测试记录](docs/verification.md) · [APK 校验值](dist/SHA256SUMS) · [MIT 许可证](LICENSE)

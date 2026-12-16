# 二次开发手册

## 应用适配

在 uniapp/hybrid/html/catalog.json 编辑。apps 为显示名到包名的一对一映射，variants 为同一应用不同发行包，aliases 为精确启动别名。新应用只添加 apps 即可本地启动。添加 aliases 后可以输入“打开”加别名。只有经过设备实测的目标才应加入 assist，允许读取可见控件和请求操作。微信及支付宝被额外限制为本人接管。配置是信任边界，发布前核对目标包、发行主体和签名，勿将未知分发包随意列为变体。

例如，对于团队自己的测试应用，先在 apps 加入 "笔记": "com.example.notes"，在 aliases 加入 "记事本": "笔记"。需要新任务时在 cases 添加二元组并在 titles 添加对应标题。执行下列命令，重启网关并重装 APK。

```sh
node tools/catalog.mjs
node --test tests/check.mjs
bash android/build.sh
```

tools/catalog.mjs 校验包名冲突、未知引用、标题及隐私应用误授权，并生成 catalog.js。不要手改生成文件。ui.cjs 从配置读取任务数，并保留沙发搜索等基线用例。

## 运行链路

1. app.js 处理本地命令，Home.java 根据包管理器确定实际入口。WebView 只装载打包资源。系统权限与前台服务状态通过 syncState 反馈。LocalPlayer.java 单独使用只读文档 URI，私有页面只接受已选择文件的随机 URL，不把媒体信息交给决策服务。
2. Pilot.java 的 inspect 获取当前白名单页面。fast 处理明确的搜索意图。plan 组织指令、上下文、节点和用户主动允许的截图，request 在单线程队列请求网关。epoch 使取消后的旧响应失效。
3. gateway/server.mjs 的 prepare 构建请求，plan 可执行独立复核，validate 限制可见目标。decide 在设备端复验，点击、填字、返回均需用户核对。新动作必须同步更新 schema、validate、设备端检查及负向测试。不要将模型输出拼接为 shell 命令或任意 Intent。
4. Research 的 share 导出 JSONL。运行 node tests/report.mjs 文件名.jsonl 统计等待时间和用量。系统接收请求和模型声称完成都不能代替结果证据。

## 新增推理后端

独立编写入口，不需要修改手机端协议。下例供支持 Responses 风格输入的自有服务适配。仅在服务端配置密钥和受信任的固定地址，部署时禁止让手机提供模型服务 URL。示例省略了业务鉴权，使用前按服务规范补齐。

```js
import {server} from './gateway/server.mjs'
import {randomBytes} from 'node:crypto'
const token = randomBytes(20).toString('hex')
async function provider({body, signal, review}) {
  const r = await fetch(process.env.MODEL_URL, {
    method: 'POST', redirect: 'error',
    signal: AbortSignal.any([signal, AbortSignal.timeout(40000)]),
    headers: {'content-type': 'application/json'},
    body: JSON.stringify({request: body, independentReview: review})
  })
  if (!r.ok) throw Error('推理请求失败')
  return r.json()
}
server(token, null, 50, 'custom', provider).listen(8787, '127.0.0.1')
console.log(token)
```

provider 返回对象包含 action、target、say、note 四个字符串，usage 包含整数 input 和 output，可选 cached。action 支持 open、tap、search、scroll、back、ask、done、handoff。tap 的 target 必须是本轮控件编号。双次复核时第二次调用必须独立推断，不要沿用第一次的答案。生产部署需调整界面的模型名称、/health 标签与计费口径。测试详见 tests/check.mjs 的 provider extension 用例。

## 发布边界

不分发真实账号、交易接口、签名私钥、模型权重或商业平台 APK。源码采用 [MIT 许可证](../LICENSE)。现有构建为测试版，应在正式发布前完成无障碍用户测试、审核授权、隐私检查、目标应用兼容性和自有签名配置。

# MAP 双人协作与自动同步

## 首次启用

双方分别克隆仓库，已有克隆在 main 上执行 `git pull --ff-only`。从项目根目录启动 Agent。需要 Git 和 Node.js 18+，无需 npm 安装。

- **Codex** 单独打开 `map-team-lab` 仓库根目录，审阅并信任这个项目。在桌面版的 **Settings → Hooks** 或 CLI 的 `/hooks` 里检查并信任 [.codex/hooks.json](.codex/hooks.json) 的 SessionStart，之后新开会话。钩子定义更改后需重新审阅。
- **Claude Code** 审阅并信任项目的 [.claude/settings.json](.claude/settings.json)，确认 `/hooks` 中有 SessionStart，再新开会话。
- **OpenCode 2 + DeepSeek** 启用项目中的 [本地插件](.opencode/plugins/map-context/index.ts)。在模型请求前同步，相邻 30 秒复用同一份摘要。其他客户端若读取 AGENTS.md 且能执行命令，可以走首次请求的备用流程。

## 看到什么表示同步成功

Codex 和 Claude Code 开始或恢复会话时，启动钩子自动读取远端。支持提示的客户端会显示「MAP · 已同步」。不必输入“同步进度”。如果客户端没有执行钩子，AGENTS.md 指示 Agent 在首次普通请求前尝试同一脚本，执行受客户端权限限制。只打开文件夹、切换一个仍在运行的窗口不会触发新会话。

摘要包括 main 的最近 3 条提交及文件、其他开发分支的最新提交、coordination 中的进度、决定、近期消息和认领记录。首次还没有 coordination 时会明确提示。记录有数量与长度限制，消息列表包含已读消息。离线会标识缓存或无数据。需要诊断时可执行 `node tools/map-context.cjs`，自动化回归测试用 `node --test tests/context.test.cjs`。

启动只从 origin 获取 Git 对象并更新本地缓存，不切分支、不合并、不上传、不标记已读。远端记录摘要会进入当前 Agent 的模型上下文。**这是公开测试仓库**，只发布模拟数据，不放内部代码、私聊、密钥或个人资料。自动同步看不到他人未发布的本地进度。

## 双人验证

一人发送模拟问题，另一人在对方推送完成后新开会话。第二人的首次正常请求应能用到问题中的频率，不需要单独发同步指令。以下收件箱命令只用于手动核对或实际回复。发布需要写入权限、可用的 Git 登录及 Git Bash 或其他 POSIX Shell。

| 顺序 | 操作 | 预期 |
| --- | --- | --- |
| 1 · 发起人 control | 在项目根目录让 Agent 执行 `bash pair.sh ask 125`。也可以自己挑 50、100、200、250、500。 | 首次建立 coordination 分支并发出问题。不要把所选数字告诉对方。 |
| 2 · 同事 sim | 让 Agent 执行 `bash pair.sh inbox sim`，读最早未答的问题，计算周期，执行 `bash pair.sh reply 毫秒数`，把毫秒数换成算出的整数。 | 回复中列出原问题文件名，成功发布后标记问题已读。 |
| 3 · 发起人 control | 执行 `bash pair.sh inbox control` 和 `bash pair.sh status`。 | 核对回复的 refs、结果和两个工作线的状态。周期乘以频率应为 1000。 |

等上一轮回复后再发下一轮。control 端保留全部回复，按 refs 区分。远端 main 不会被测试脚本修改。GitHub 网页切换到 coordination 分支也能查看 messages 和 status。已打开的会话不会持续监听。

如果提示无权限，请检查是否已接受协作邀请，以及终端使用的 GitHub 账号能否读写该仓库。先在终端正常执行 git fetch origin 以完成登录。脚本使用演示作者名，不会更改 Git 登录或全局配置。

本演练封装 [MAP](https://github.com/gao-xh/multi-agent-protocol) 2.1.1 的部分脚本，许可证见 [MIT](tools/multi-agent-protocol/LICENSE)。不执行实机指令。

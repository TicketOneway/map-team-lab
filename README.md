# MAP 双人通信测试

两人在各自电脑上用自己的 GitHub 账号克隆这个私有仓库。需有写入权限和 Git Bash 或其他 POSIX Shell。请在网络正常、Git 已能直接访问仓库时测试。每人只扮演一方。请只使用模拟数据。

| 顺序 | 操作 | 预期 |
| --- | --- | --- |
| 1 · 发起人 control | 在项目根目录让 Agent 执行 `bash pair.sh ask 125`。也可以自己挑 50、100、200、250、500。 | 首次建立 coordination 分支并发出问题。不要把所选数字告诉对方。 |
| 2 · 同事 sim | 让 Agent 执行 `bash pair.sh inbox sim`，读最早未答的问题，计算周期，执行 `bash pair.sh reply 毫秒数`，把毫秒数换成算出的整数。 | 回复中列出原问题文件名，成功发布后标记问题已读。 |
| 3 · 发起人 control | 执行 `bash pair.sh inbox control` 和 `bash pair.sh status`。 | 核对回复的 refs、结果和两个工作线的状态。周期乘以频率应为 1000。 |

等上一轮回复后再发下一轮。control 端保留全部回复，按 refs 区分。消息通过 Git 拉取，不会自动弹窗。远端 main 不会被测试脚本修改。GitHub 网页切换到 coordination 分支也能查看 messages 和 status。

如果提示无权限，请检查是否已接受协作邀请，以及终端使用的 GitHub 账号能否读写该仓库。先在终端正常执行 git fetch origin 以完成登录。脚本使用演示作者名，不会更改 Git 登录或全局配置。

本演练封装 [MAP](https://github.com/gao-xh/multi-agent-protocol) 2.1.1 的部分脚本，许可证见 [MIT](tools/multi-agent-protocol/LICENSE)。验证通信、消息引用和状态同步，不安装插件，不执行实机指令。

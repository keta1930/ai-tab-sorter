# AI Tab Sorter

[简体中文](README.md) · [English](README.en.md) · [MIT License](LICENSE)

一键整理 Chrome / Edge 标签页。自动将同一域名的网页归集在一起，并借助大模型按任务和主题排列不同网站。

## 演示

**纵向标签栏（列式）**

![AI Tab Sorter 在 Chrome 纵向标签栏中整理网页](assets/demo-vertical.gif)

**横向标签栏（行式）**

![AI Tab Sorter 在 Chromium 横向标签栏中整理网页](assets/demo.gif)

两段演示均使用 20 个示例标签页，覆盖五个域名，录制真实浏览器中的 AI 排序过程。

## 功能

- **AI 智能排序**。先按域名归集标签页，再根据网页标题和域名分析网站之间的语义关系。
- **OpenAI Chat Completions API 兼容**。支持自定义 Base URL、API Key 和 Model，可连接云端模型服务及本地部署模型。
- **本地域名排序**。无需 API Key，直接在浏览器中完成排序。模型请求失败时自动降级。
- **批量关闭同域名标签页**。右键任意网页标签，一次关闭当前窗口同域名的多个未固定网页。
- **跨区间归集**。即使网页被新标签页、扩展管理页或已有标签组隔开，同域名的未分组网页仍能集中排列。
- **保留浏览器状态**。固定标签页保持原位，已有标签组保留成员关系，内部页面和标签组保持相对顺序。
- **自定义排序偏好**。例如将核心工作和开发文档靠前，参考资料居中，娱乐内容靠后。
- **校验与状态反馈**。校验模型返回的排序编号，当排序期间用户修改标签页时停止操作。

域名以网页的主机名为准，`www.github.com` 与 `github.com` 归为一组。不同子域名由模型判断语义关系。同域名内的标签页保留原来的相对顺序。

## 安装

扩展基于 Manifest V3 和原生 JavaScript，无需构建、安装 npm 依赖或启动后端。

1. 从 GitHub 下载源码，或使用 Git 克隆项目。

   ```bash
   git clone https://github.com/keta1930/ai-tab-sorter.git
   ```

2. 在 Chrome 打开 `chrome://extensions/`，或在 Edge 打开 `edge://extensions/`。
3. 启用「开发者模式」，点击「加载已解压的扩展程序」。
4. 选择项目中的 `extension/` 目录，该目录包含 `manifest.json`。
5. 在浏览器工具栏的扩展程序菜单中固定 AI Tab Sorter。

使用 Windows Chrome 和 WSL 源码时，可以通过以下命令获取扩展目录的 Windows 路径。浏览器无法直接加载 WSL 路径时，将整个 `extension/` 目录复制到 Windows 本地目录后加载。

```bash
wslpath -w "$(pwd)/extension"
```

## 配置与使用

右键点击工具栏图标，选择「排序设置」。AI 排序使用 OpenAI Chat Completions API 协议，可以使用任何兼容该协议并能返回排序 JSON 的模型服务。默认预填智谱 GLM 配置。

| 配置 | 默认值 |
| --- | --- |
| Base URL | `https://open.bigmodel.cn/api/coding/paas/v4` |
| 模型 | `glm-5.3-flash` |

以下是常见接口地址示例。Model 使用各服务提供的模型 ID。

| 服务 | Base URL |
| --- | --- |
| OpenAI | `https://api.openai.com/v1` |
| DeepSeek | `https://api.deepseek.com` |
| GLM | `https://open.bigmodel.cn/api/coding/paas/v4` |
| Ollama（本地） | `http://localhost:11434/v1` |

1. 填写 Base URL、Model 和服务对应的 API Key。本地服务无需认证时可留空。
2. 点击「测试连接」，首次使用新接口时允许浏览器访问对应地址，确认成功后保存设置。
3. 选择默认排序方式，按需修改排序偏好。
4. 左键点击扩展图标，即可整理当前窗口。

Base URL 会自动拼接 `/chat/completions`，也可以填写完整请求地址。切换到不同的服务来源时，请填写该服务对应的 API Key。远程服务建议使用 HTTPS。

右键点击图标并选择「仅按域名整理当前窗口」，可随时执行本地排序。也可以在设置中将其设为默认模式。

### 批量关闭同域名标签页

在 Chrome 150 及以上版本中，右键点击标签栏的某个网页标签，选择「关闭同域名全部标签页（保留固定页）」。例如，点击任意 arXiv 网页即可一次关闭当前窗口的全部未固定 arXiv 标签页。

也可以右键网页空白处或扩展程序图标执行同一操作，或者在 `chrome://extensions/shortcuts` 中为批量关闭设置自己的快捷键。该操作在浏览器本地完成，范围为当前窗口的同域名未固定网页，包括已有标签组中的匹配网页。

| 图标标记 | 含义 |
| --- | --- |
| `AI` | 模型正在分析语义关系 |
| `...` | 正在读取或移动标签页 |
| `OK` | 整理完成 |
| `LOC` | AI 未配置或请求失败，已按域名整理 |
| `ERR` | 排序中断或失败，悬停图标可查看原因 |

升级时拉取新版源码，若使用 Windows 本地目录副本则同步更新，再在扩展管理页面点击「重新加载」。

## 隐私

AI 模式会将参与排序的网页标题、域名及归集数量发送至你配置的模型接口。API Key 保存在浏览器本地扩展存储中。使用本地域名排序时无需模型服务。

详细数据处理方式见 [隐私说明](PRIVACY.md)。

## 开发与贡献

`extension/` 包含可直接加载的扩展，`tests/` 包含 JavaScript 单元测试。使用 Node.js 运行测试。

```bash
npm test
```

欢迎通过 [Issues](https://github.com/keta1930/ai-tab-sorter/issues) 提交问题与建议。参与开发请阅读 [贡献指南](CONTRIBUTING.md) 和 [社区行为准则](CODE_OF_CONDUCT.md)。

## 许可证

本项目采用 [MIT License](LICENSE)。

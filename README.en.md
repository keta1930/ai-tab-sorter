# AI Tab Sorter

[简体中文](README.md) · [English](README.en.md) · [MIT License](LICENSE)

Organize Chrome and Edge tabs in one click. Collect pages from the same domain, then use an LLM to arrange related websites by topic and task.

## Demo

**Vertical tab layout**

![AI Tab Sorter organizing a vertical Chrome tab strip](assets/demo-vertical.gif)

**Horizontal tab layout**

![AI Tab Sorter organizing a horizontal Chromium tab strip](assets/demo.gif)

Both recordings use 20 sample tabs across five domains and show the real AI-powered sorting action in a browser.

## Features

- **AI-powered sorting.** Collect tabs by domain locally, then use page titles and domains to determine semantic relationships between websites.
- **Local domain sorting.** Organize tabs directly in the browser without an API key. API failures fall back to local sorting.
- **Cross-boundary collection.** Collect ungrouped pages from the same domain even when new-tab pages, extension pages, or existing tab groups sit between them.
- **Preserve browser state.** Pinned tabs stay in place, existing tab groups retain their members, and internal pages and groups keep their relative order.
- **Custom sorting preferences.** Prioritize work and development documentation, followed by references and entertainment, or define your own preference.
- **Validation and status feedback.** Validate every domain ID returned by the model and stop sorting if the tab strip changes during the operation.

Domains are matched by hostname. For example, `www.github.com` and `github.com` belong to the same domain group, while related subdomains are ordered semantically. Pages within each domain retain their relative order.

## Installation

The extension uses Manifest V3 and vanilla JavaScript. It requires no build step, npm dependencies, or backend service.

1. Download the source from GitHub or clone the repository.

   ```bash
   git clone https://github.com/keta1930/ai-tab-sorter.git
   ```

2. Open `chrome://extensions/` in Chrome or `edge://extensions/` in Edge.
3. Enable **Developer mode** and click **Load unpacked**.
4. Select the project's `extension/` directory, which contains `manifest.json`.
5. Pin AI Tab Sorter using the browser's extensions menu.

For Windows Chrome with source code in WSL, get the Windows path to the extension directory with the following command. If Chrome cannot load a WSL path directly, copy the entire `extension/` directory to a local Windows directory and load that copy.

```bash
wslpath -w "$(pwd)/extension"
```

## Configuration and usage

Right-click the toolbar icon and select **排序设置 (Sorting settings)**. The extension currently has a Chinese settings interface and uses the Zhipu GLM OpenAI Chat Completion-compatible endpoint by default.

| Setting | Default |
| --- | --- |
| Base URL | `https://open.bigmodel.cn/api/coding/paas/v4` |
| Model | `glm-5.3-flash` |

1. Enter your own Zhipu API key.
2. Click **测试连接 (Test connection)** and save the settings after a successful test.
3. Choose the default sorting mode and customize the sorting preference if desired.
4. Left-click the extension icon to organize the current window.

Right-click the icon and select **仅按域名整理当前窗口 (Sort current window by domain only)** to run local sorting at any time. You can also set it as the default mode.

| Toolbar badge | Meaning |
| --- | --- |
| `AI` | The model is analyzing semantic relationships |
| `...` | Reading or moving tabs |
| `OK` | Sorting completed |
| `LOC` | AI is unconfigured or failed, so local domain sorting was used |
| `ERR` | Sorting stopped or failed. Hover over the icon for details. |

To update, pull the latest source, update any Windows directory copy, and click **Reload** on the extension management page.

## Privacy

AI mode sends the titles, hostnames, and counts of web pages participating in sorting to the Zhipu API. Your API key is stored in browser-local extension storage. Local domain sorting requires no model service.

For the full data-handling details, see the [privacy notice](PRIVACY.md).

## Development and contributions

`extension/` contains the loadable browser extension and `tests/` contains its JavaScript unit tests. Run the tests with Node.js.

```bash
npm test
```

Feedback and suggestions are welcome through [GitHub Issues](https://github.com/keta1930/ai-tab-sorter/issues). To contribute, read the [contribution guide](CONTRIBUTING.md) and [code of conduct](CODE_OF_CONDUCT.md).

## License

This project is licensed under the [MIT License](LICENSE).

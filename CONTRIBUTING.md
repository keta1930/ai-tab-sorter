# Contributing / 贡献指南

Contributions are welcome. Please follow the steps below.

## Report a bug or suggest a feature

Use [GitHub Issues](https://github.com/keta1930/ai-tab-sorter/issues). Provide your browser version, extension version, expected behavior, and reproducible steps. Use sample URLs and redact private tab titles, API keys, and personal information. Report security vulnerabilities through the [security reporting process](SECURITY.md).

## Development

1. Fork and clone the repository.
2. Load the `extension/` directory as an unpacked extension using the [installation instructions](README.en.md#installation).
3. Create a branch and make a focused change.
4. Run `npm test` using Node.js. Test browser-level changes in a separate browser profile using sample tabs.
5. Open a pull request with the problem, the change, and the verification performed.

The browser extension is dependency-free. Keep the sorting logic readable, preserve existing pinned tabs and user-defined group memberships, validate model output, and keep API credentials out of source code.

Update the Chinese and English READMEs together when user-facing behavior changes. Contributions are distributed under the project's [MIT License](LICENSE).

## 中文说明

提交问题时请提供浏览器版本、扩展版本、复现步骤和预期表现，使用示例网页并隐藏私人标题及 API Key。修改代码后运行 `npm test`，在独立浏览器环境验证功能，并在 Pull Request 描述修改原因和验证结果。用户可见功能变化时同步更新两版 README。

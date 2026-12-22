# Privacy notice / 隐私说明

AI Tab Sorter is a browser extension for organizing tabs in the current window.

## Data handling

- To sort tabs, the extension reads their identifiers, URLs, titles, positions, pinned state, and group membership using the browser's tabs API. Tab lists and URLs are processed in memory on the user's device.
- Local domain sorting does not send tab information to an external service.
- When the user runs AI sorting, the extension sends synthetic domain IDs, hostnames, up to eight unique page titles per domain, counts, and the configured sorting preference to the Zhipu AI Chat Completion endpoint at `https://open.bigmodel.cn/api/coding/paas/v4/chat/completions`. The request excludes the URL field, page contents, pinned tabs, and existing Chrome group members. Titles themselves may contain URLs or personal information.
- The user's API key is stored in browser-local extension storage and is used as the authorization credential for requests to the Zhipu endpoint. The optional connection test sends synthetic example domain data to the same endpoint.
- Settings remain stored locally until the user changes or removes them or uninstalls the extension. The project does not operate a separate backend or include analytics, advertising, or tracking code.

Zhipu AI processes requests under its own service terms and privacy practices. Use local domain sorting whenever you want to organize tabs without calling the model service. You can remove the stored API key in the extension's settings and save the change.

## 中文说明

扩展通过浏览器 tabs API 读取当前窗口的标签页标识、URL、标题、位置、固定状态及分组状态，并在本机内存中处理。纯本地域名排序无需网络调用。

AI 模式将待排序网页的域名、编号、每域名最多八个不同标题、网页数量及排序偏好发送到智谱 Chat Completion 接口。请求排除完整 URL 字段、页面正文、固定标签页及已有标签组成员。网页标题本身可能包含 URL 或个人信息。API Key 保存在本地扩展存储中，用于向智谱接口认证。测试连接使用示例域名数据。

项目没有独立后端、分析统计、广告或跟踪代码。智谱依据自身服务协议及隐私规则处理请求。用户可以在设置中清空 API Key 后保存，或切换为本地域名排序。

# ChromePlug

个人 Chrome 扩展插件归档。每个插件保存在独立目录中，便于查找、安装与后续维护。

## 插件列表

| 插件 | 目录 | 简介 |
| --- | --- | --- |
| DeepSeek 划词翻译 | [`deepseek-translate/`](./deepseek-translate/) | 基于 DeepSeek 的网页划词翻译扩展，支持悬浮按钮、`Alt + A`、右键翻译、流式输出、多语言与多种翻译风格。 |

## 安装目录中的插件

1. 下载本仓库（`Code` → `Download ZIP`）并解压，或执行 `git clone`。
2. 打开 Chrome 的 `chrome://extensions/`，开启 **开发者模式**。
3. 点击 **加载已解压的扩展程序**，选择对应插件目录，例如本仓库中的 `deepseek-translate/`。
4. 首次启用后按插件内的 `README.md` 配置 API Key。

> 每个插件目录本身即是一个可加载的 Chrome 扩展，请选择包含 `manifest.json` 的那一层目录。

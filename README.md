# 离线运维指令库

纯离线、便携式的运维指令查看工具，首批覆盖华为、H3C、Cisco 网络设备。

## 功能

- 命令速查：按命令、用途、标签、厂商、风险等级检索
- 场景排障：按故障现象查看排查步骤和推荐命令
- 智能推荐：基于离线规则和关键词评分推荐命令
- 厂商对照：华为 / H3C / Cisco 同目的命令对照
- 模板生成：填写变量生成配置和回滚配置
- 风险提示：高风险命令显示执行前检查和回滚命令
- 一键复制：命令、模板、回滚命令均可复制

## 开发运行

```powershell
npm install --cache .npm-cache
npm run electron:dev
```

## 构建便携版

```powershell
npm run package:win
```

构建完成后，`dist/` 目录会包含：

- `offline-ops-command-center-0.1.0.exe`
- `data/`

将这两个一起复制到 U 盘即可运行。后续更新内容时，直接编辑同目录下 `data/*.json`，重新打开应用即可生效。

## 数据文件

- `data/commands.json`：命令条目、风险、回滚、标签、适用场景
- `data/scenarios.json`：排障场景、症状、步骤和推荐命令
- `data/vendor-map.json`：厂商命令对照
- `data/templates.json`：配置模板和回滚模板
- `data/recommendation-rules.json`：离线智能推荐规则

应用启动时会优先读取当前运行目录下的 `data/`。如果没有外置数据目录，则读取打包内置数据。

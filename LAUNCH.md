# 把说明书变成行动卡 / Turn manuals into actionable cards

冗长教程经常需要来回滚动，做到哪里、之前为什么跳过也容易忘记。说明书行动卡将用户粘贴的按行教程整理为可编辑行动步骤：检查、操作、计时和是/否分支。核对后开启独立执行，每个动作都追加到本地日志，下次直接复用模板。

**试用流程：** 解压 ZIP，打开 dashboard.html，载入桌面文件归档虚构示例。尝试选择分支、暂停/继续计时、记录备注，查看历史并重新执行。欢迎反馈哪些编辑和复盘方式有帮助，以及你遇到的具体使用问题（请使用合成或打码数据）。

Manual Action Cards is a local-first tutorial-to-workflow organizer. Paste line-numbered instructions, review the split, convert steps to checks, actions, timers, or forward-only yes/no branches, then start an independent run with a frozen plan snapshot. Pause and resume timers, record notes and skips, review your actual path, and start fresh whenever needed.

No runtime account, cloud service, or telemetry. The optional browser extension has not been fully tested in normal Chrome/Edge. The tested entry point is the local dashboard.html. This does not verify the accuracy or safety of pasted instructions, does not issue background alarms, and is not suitable for dangerous or safety-critical tasks. Local storage and JSON backups are not encrypted. No reusable open-source license has been selected.

![Actual synthetic preview](dashboard-preview.png)

## v0.2 practical recovery / 核对和恢复

新增准备清单、填写跳过与中断理由、保留审计的最近一次普通步骤撤回、按状态筛选和本次日志导出。程序仅追加撤回事件，不删原事件或撤销真实操作。计时与分支等不可撤回，永久中断后只能新建运行。旧版 schema1 仍可读取。

The v0.2 preview adds run-specific preparation checks, reasoned skips and interruptions, a narrowly scoped append-only correction for the most recently completed ordinary step, run-status filtering and a local text log. It preserves earlier records and does not undo actions in the physical world.

## v0.3 evidence, review and reuse / 证据、复核与安全复用

每次运行前人工核对完整快照，执行时可追加文字证据及可选参考标识，应用不自动核实。通过独立模板格式分享可预览的计划，默认排除原文和全部运行记录。按原模板分组对比历史动作与起止时间，但不推断效率或成功率。

Review each frozen plan before running, record textual evidence separately from ordinary notes, and exchange a standalone template file without run history or IDs. Source text is opt-in; users inspect the exact export and manually share it. Per-template historical comparisons describe actions, not performance. Evidence references are text only and are not verified or automatically opened.

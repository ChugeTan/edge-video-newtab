# v1.4.0 商店更新提交说明

> 提交时间：2026-11-28 18:20（Asia/Singapore）
> 提交状态：**In review**（当前在架 v1.3.0；审核通过后自动更新）

## 本次更新内容

- **改名**：视频新标签页 → **Chugetan视频新标签页**（English: Chugetan Video New Tab）
- manifest：`name = Chugetan视频新标签页`、`short_name = Chugetan新标签页`（12 字符以内）、`version = 1.4.0`
- 功能与界面无变化，仅同步商店名称与描述首句

## 提交材料核验

| 项目 | 结果 |
| --- | --- |
| 发行包 | `Chugetan视频新标签页-v1.4.0.zip`（2,301,339 字节，10 个文件，manifest 位于 zip 根目录） |
| manifest.version | 1.4.0（高于在架 1.3.0 ✓） |
| 源码/部署/仓库一致性 | 一致，整包 SHA-256 `A6BAD34B0D9FFF73E740D03D06091DE5824603FFFAA41BA2638E39CF769A6DBB` |
| 冒烟测试 | 40/40 通过，0 JS 错误 |
| 真实 Edge | 扩展页显示「Chugetan视频新标签页 1.4.0」，无错误 |
| 商店列表 | Extension name 自动更新；英文描述首句更新为 Chugetan Video New Tab |
| 认证备注 | 1,173 字符英文说明（改名 + 6 步测试步骤） |

## 提交后

- 商店显示：UPDATE 1.4.0 In review；LIVE 1.3.0
- 预计 7 个工作日内审核完成，通过后商店自动显示新名称
- 提交成功截图：`D:\EdgeVideoNewTab\提交成功截图-v1.4.0.png`
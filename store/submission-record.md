# 商店提交记录

- 提交时间：2026-10-24 14:30（Asia/Singapore）
- 状态：**In review（审核中）**
- 预期：微软通常 7 个工作日内给出审核结果

## 扩展身份

| 项目 | 值 |
| --- | --- |
| 名称 | 视频新标签页 |
| 版本 | 1.2.0 |
| Store ID | 0RDCKBMWDVNB |
| CRX ID | ddccmlebbnfkjbfkkkpcdfpgonmidgni |
| Product ID | c62adb37-74e4-4357-85fb-28dc4945a8d0 |
| 商店链接 | 审核通过后可用 |

## 已完成的提交内容

- 开发者账号：Individual，发布者 ChugeTan（Seller ID 96872000）
- 发行包：视频新标签页-v1.2.0.zip（已通过包校验）
- 可见性：Public（241 个市场）
- 属性：娱乐（Entertainment）；支持邮箱 Tanchuge@outlook.com；无成人内容
- 隐私：无数据收集；storage / unlimitedStorage 权限说明；无远程代码；3 项合规声明
- 商店列表（English - Complete）：描述、300×300 Logo、440×280 小宣传图（纯截图）、3 张 1280×800 截图、1400×560 大宣传图（纯截图）、5 个搜索词
- 审核备注：已填写英文测试说明（无需测试凭据）

## 审核通过后

- 商店链接会出现在 Partner Center → Extension overview → URL
- 后续更新：修改 manifest version → 重新打包 → Partner Center 提交 Update

---

# v1.3.0 更新提交（2026-11-08 00:0x）

| 项目 | 值 |
| --- | --- |
| 版本 | 1.3.0（1.2.0 仍在架，Live） |
| 提交时间 | 2026-11-07 23:5x ~ 2026-11-08 00:0x（Asia/Shanghai） |
| 状态 | **In review（审核中）**，微软提示 7 个工作日内答复 |
| 发行包 | 视频新标签页-v1.3.0.zip（1.3.0，包校验 Complete） |
| 商店列表 | English (United States)，3 张新截图 + 新小/大宣传图已替换 |
| 认证备注 | 已填写 1,840/2,000 字符的英文更新说明（含 1.3.0 变更点与 2 分钟测试步骤） |
| 变更内容 | 搜索框默认移至左上角；新增「搜索框位置」设置；时钟/日期显示时自动避让 |

补充说明（本次提交时的表单细节）：

- 提交页「Does a tester need credentials…」选择的是 **Yes, I need to provide credentials, accounts, or other info for testers**。
  原因：选择 No 时平台会把「Notes for certification」输入框整体禁用（必填星号消失），无法填写任何说明；
  而页面提示「Submissions without certification notes may be flagged or failed」。备注正文已明确写明测试者无需账号或凭据、可完全离线测试。
- 提交后可在 Extension overview 看到 `UPDATE · 版本 1.3.0 · In review`，并出现 Update / Cancel submission 两个按钮。

## v1.4.0 改名提交（2026-11-28 18:20）

| 项目 | 内容 |
| --- | --- |
| 名称 | Chugetan视频新标签页 |
| 版本 | 1.4.0（In review；当前在架 1.3.0） |
| 发行包 | Chugetan视频新标签页-v1.4.0.zip（2,301,339 字节，10 个文件） |
| 商店名称 | Extension name 已自动更新为「Chugetan视频新标签页」 |
| 商店描述 | 英文描述首句已更新为 Chugetan Video New Tab；其余内容不变 |
| 认证备注 | 1,173 字符英文说明（改名 + 测试步骤） |
| 状态 | In review（7 个工作日内） |

### 本次变更

- manifest：`name` = Chugetan视频新标签页，`short_name` = Chugetan新标签页，`version` = 1.4.0
- 功能无变化，仅改名；桌面版扩展已重新加载并验证显示新名称
## v1.4.1 搜索框自由拖动（2026-11-28 19:20，待提交）

| 项目 | 内容 |
| --- | --- |
| 名称 | Chugetan视频新标签页 |
| 版本 | 1.4.1（待提交；商店 v1.4.0 审核中） |
| 发行包 | Chugetan视频新标签页-v1.4.1.zip（2302642 字节，10 个文件） |
| 更新内容 | 搜索框位置新增「自由拖动」，可拖到任意位置并记忆坐标 |
| 测试 | 45/45 通过，0 JS 错误 |
| 状态 | **待提交**：等 v1.4.0 审核通过后提交 v1.4.1 |

说明：v1.4.0 改名版仍在审核，Partner Center 同时只允许一个进行中的提交，所以 v1.4.1 先准备好，审核通过后立即提交。
## v1.4.2 顶部居中 + 自由拖动（2026-11-28 21:00，待提交）

| 项目 | 内容 |
| --- | --- |
| 名称 | Chugetan视频新标签页 |
| 版本 | 1.4.2（待提交；商店 v1.4.0 审核中） |
| 发行包 | Chugetan视频新标签页-v1.4.2.zip（2302968 字节，10 个文件） |
| 更新内容 | 默认搜索框顶部居中；新增顶部居中预设；自由拖动保留；旧左上角/居中自动迁移 |
| 测试 | 46/46 通过，0 JS 错误 |
| 状态 | **待提交**：等 v1.4.0 审核通过后提交 v1.4.2（合并 v1.4.1 的自由拖动功能） |
# v1.6.0 更新说明（WebGL2 液态玻璃镜头）

> 日期：2026-12-11
> 状态：**已提交（In review）** · 2026-12-11 18:55；当前在架 v1.5.0 Live

## 背景

参考了 [bilalgursen/liquid-glass](https://github.com/bilalgursen/liquid-glass)（MIT）：它的液态玻璃镜头实现比我们原来的着色器更先进，但它是 React/Tailwind/UI SDK 组件库，依赖页面 DOM 快照，无法直接用于视频背景的无依赖 MV3 扩展。

## 本次改动

- 将其核心镜头着色器移植为 WebGL2 渲染器，直接采样背景视频：
  - bevel 高度场法线与边缘折射
  - 镜片中心轻微放大
  - 沿折射方向 7 次色散采样
  - 磨砂改用纹理 mipmap（textureLod），更平滑
  - 菲涅耳边缘光、内阴影带、顶部反射、底部焦散、镜面反射采样
- 保留原有 5 个滑杆、玻璃画质（高清/流畅）、自由拖动、顶部居中等全部功能
- MIT 署名：`extension/NOTICE.md`、`THIRD_PARTY_NOTICES.md`、README 致谢

## 验证

- 自动化测试 48/48 通过，0 JS 错误；真机 Edge 已重载 1.6.0
- 效果对比：`_vnt-test/install-shots/362-glass-v150-vs-v160.png`

## 后续

- v1.6.0 已提交审核（In review），通过后商店自动更新
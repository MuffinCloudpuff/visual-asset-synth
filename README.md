# 角色织锦 AI (Character Tapestry AI)

[![Open in AI Studio](https://img.shields.io/badge/Open_in-Google_AI_Studio-blue?style=for-the-badge&logo=google)](https://ai.studio/apps/a1b2b73c-04e8-4ba6-ae80-62d8cb4707e5)

**一个基于浏览器的专业级视觉资产合成与管理引擎。**

旨在为设计师、开发者以及数字艺术家提供沉浸式的图像处理体验。应用集成了智能抠图、像素级手动修补、瀑布流/水平布局算法，以及一键生成超高分辨率画卷的能力。采用极具物理呼吸感的 “Aura” 玻璃拟物设计语言（支持暗黑/明亮双模切换），在保证极高视觉标准的同时提供了出色的前端性能体验。

## ✨ 核心特性

- **🖼️ 资产布局引擎:** 支持网格阵列 (Grid) 与水平长卷 (Horizontal) 双模式无缝切换，动态预览多个视觉资产的组合结果。
- **✂️ 智能隔离与精细修补:** 
  - **语义提取引擎：** 基于自然语言指令，智能隔离或提取图像中的特定像素。
  - **像素级手动修补：** 内置支持无限缩放、鼠标中/右键自由平移的 Canvas 画板；提供动态尺寸笔刷、精准屏幕吸色器以及完整的历史流（撤销/重做）控制。
- **🛡️ AI 安全与合规评估:** 生成最终资产前，可选执行一致性审计与安全合规逻辑，确保导出内容的可用性与安全性。
- **🌙 Aura 沉浸美学:** 
  - 严谨的响应式暗色模式/浅色模式无缝热切换。
  - 大量运用层叠物理高斯模糊 (Glassmorphism)、微交互阻尼弹性反馈以及丝滑的组件入场动画。
- **🚀 高清资产导出:** 在纯客户端环境下，基于浏览器 Canvas 引擎将多个视觉切片渲染拼接为超高分辨率成果并支持一键下载。

## 🛠️ 技术栈

- **框架内核:** React 18 / TypeScript
- **样式引擎:** Tailwind CSS (基于 Class 的响应式暗色模式架构)
- **构建工具:** Vite
- **底层渲染:** 大量运用原生 HTML5 Canvas API 处理图像缩放、颜色拾取与像素级绘制。

## 🚀 本地构建与运行

1. 克隆代码仓库:
   ```bash
   git clone https://github.com/your-username/character-tapestry-ai.git
   cd character-tapestry-ai
   ```

2. 安装包依赖:
   ```bash
   npm install
   ```

3. 启动开发服务器:
   ```bash
   npm run dev
   ```

4. 在浏览器中打开本地服务端口 (例如: `http://localhost:3000`)。

## 📄 协议

本项目基于 MIT 协议开源。

# 4PL计算器 (4PL Calculator)

> **工业级 IVD ELISA / ECL / HTRF 四参数逻辑回归 (4PL) 曲线拟合与浓度分析系统**  
> *A Professional Cross-Platform (Desktop & Android) 4-Parameter Logistic Immunoassay Quantitative Workstation*

![Platform: Linux / Windows / Android](https://img.shields.io/badge/Platform-Linux%20%7C%20Windows%20%7C%20Android-3b82f6?style=for-the-badge)
![Tech: Tauri v2 + Vanilla TS](https://img.shields.io/badge/Tech-Tauri%20v2%20%2B%20Vanilla%20TS-10b981?style=for-the-badge)
![Math: Levenberg--Marquardt](https://img.shields.io/badge/Math-Levenberg--Marquardt-6366f1?style=for-the-badge)
![License: All Rights Reserved](https://img.shields.io/badge/License-All%20Rights%20Reserved-ef4444?style=for-the-badge)

---

## 项目简介 (Overview)

**4PL计算器** 是一款专为体外诊断（IVD）、酶联免疫吸附试验（ELISA）、化学发光（ECL）及均相酶分辨荧光（HTRF）等生物检测场景打造的高精度标准曲线拟合与样本浓度反算系统。

系统采用 **Vanilla TypeScript + Levenberg-Marquardt 非线性加权回归引擎 + Tauri v2 / Rust 跨平台架构**，彻底摒弃臃肿的 UI 框架，在提供极致运行效率与零卡顿渲染的同时，完美兼顾实验室专业多屏工作站与移动端（安卓手机 / 微信小程序布局）的单手交互体验。

---

## 核心特性 (Key Features)

### 1. 工业级四参数逻辑回归 (4PL) 引擎
* **标准数学模型**：基于国际标准 4PL 方程：
  $$y = D + \frac{A - D}{1 + \left(\frac{x}{C}\right)^B}$$
  * `A`: 背景最小值 (Bottom / $D_0$)
  * `B`: 斜率因子 / 希尔系数 (Hill Slope)
  * `C`: 半效浓度 ($IC_{50} / EC_{50}$)
  * `D`: 饱和最大值 (Top / $D_\infty$)
* **$1/y^2$ 动态加权**：内置基于 Levenberg-Marquardt 算法的非线性最小二乘迭代，采用 $w_i = 1/y_i^2$ 相对误差加权，彻底解决高浓度高 OD 值点主导拟合曲线的问题，全力保护低浓度下限的定量灵敏度与准确度。
* **判定系数监控**：实时输出 $R^2$ 拟合优度，自动标注曲线可信度状态（完美、优良、警告）。

### 2. 原生 App 与微信小程序响应式架构
* **双模态无缝自适应**：
  * **桌面宽屏模式（> 768px）**：呈现高信息密度的专业双栏/多栏实验室工作站布局，图表与测定表一览无余。
  * **手机竖屏模式（≤ 768px）**：瞬间自适应变身为微信小程序与原生移动 App 架构，自动隐藏冗长横幅，顶格加载高斯模糊原生 App Bar（顶部导航栏）与底部 3-Tab 导航栏（Navigator）。
* **单页选项卡切换（Tab-Switching）**：移动端告别冗长的上下滚动，通过底部 Tab（标准品 / 拟合曲线 / 样本测定）瞬间切换独占视图，符合原手操作习惯。

### 3. 极致性能与内核优化
* **零 UI 框架开销**：采用纯 Vanilla TypeScript 构建 DOM 绑定，无虚拟 DOM Diff 损耗，内存占用极低。
* **攻克 Linux WebKitGTK 渲染缺陷**：针对 GTK 桌面应用（Tauri Linux WebKit）的合成器底层缺陷，全面优化背景层渲染与图表生命周期，彻底解决页面切换白屏、等待卡死及悬浮窗 Bug。
* **瞬间着色与防抖节流**：图表切换 0ms 绘图；窗口尺寸调整内置 100ms 异步防抖节流，CPU 占用率控制在极低水平。

### 4. 实验室完备监测体系
* **复孔自动运算**：支持双重复孔（Replicate 1 / Replicate 2）OD 值自动平均，并扣除 620nm 参比波长背景。
* **稀释倍数自动还原**：内置 Dilution 乘数因子，自动计算原始血清/血浆实际浓度。
* **异常拦截与报警**：
  * **超限外推 (Extrapolated)**：当样本 OD 值超越标准品线性饱和区时，自动标注红色警告。
  * **低于下限 (Below LLOQ)**：低于最低校准品浓度时自动提示，严守发报告规范。
* **血清-血浆转换器**：预置基于 Revvity 官方白皮书的 Passing-Bablok 临床回归公式，一键换算不同样本介质浓度。

### 5. 自由无拘束交互
* **解除行数限制**：彻底去除至少保留3行的限制，用户可自由清空或随意增删校准品。
* **静默降级提示**：当数据点少于 4 个无法解方程时，系统不再弹出报错对话框，而是静默提示点数不足 (需≥4点)，补足后立即自动重合。

---

## 编译与部署 (Build & Deployment)

本项目已配置跨平台打包编译工具链：

* **应用包名 (Bundle Identifier)**: `cn.sulyhub.c4pl`
* **应用显示名称 (App Name)**: `4PL计算器` *(支持安卓系统多语言自适应显示)*

### 1. 环境准备
确保系统已安装 [Node.js](https://nodejs.org/)、[Rust](https://rustup.rs/) 及对应平台的构建依赖（Windows 构建需 MSVC，Linux 需 `webkit2gtk-4.1`，Android 需 Android Studio SDK/NDK）。

```bash
# 安装前端依赖
npm install
```

### 2. 桌面端打包 (Windows .exe / Linux .deb / macOS .app)
```bash
# 启动本地开发热重载
npm run tauri dev

# 打包发布版桌面安装包 (Windows 环境下推荐指定 nsis，避免中文字符触发 WiX 工具链编码异常)
npm run tauri build -- --bundles nsis
```
*(构建产物输出于：`src-tauri/target/release/bundle/`；Windows 独立便携版 EXE 体积约 8.7MB，NSIS 安装包约 1.9MB，完美兼容 Windows 10 / 11)*

### 3. Android 手机端打包 (.apk)
```bash
# 首次构建初始化 Android 结构（已完成可跳过）
npx tauri android init

# 构建全架构通用版 APK (Universal APK - 包含 ARM64, ARM32, x86, x86_64)
npx tauri android build --apk

# 极速编译技巧：只针对现代手机 ARM64 架构编译（编译速度快 4 倍，体积小 75%）：
npx tauri android build --apk --target aarch64
```
*(构建产物输出于：`src-tauri/gen/android/app/build/outputs/apk/universal/release/`)*

---

## 版权与法律声明 (Copyright & License)

**All Rights Reserved.**

**Copyright (c) 2026 Sulytwelve (`sulyhub.cn`). All Rights Reserved.**

1. **仅供评估**：本仓库公开之源代码仅供个人在线阅览、学习与技术架构评估使用。
2. **严禁商用**：未经著作权人（Sulytwelve / `sulyhub.cn`）事先书面授权，严禁任何个人、企业或学术机构将本项目的源代码、编译产物、核心逻辑或衍生版本用于任何商业用途、销售盈利或集成至第三方软硬件产品中。
3. **禁止分发与再授权**：严禁未经许可对本项目代码进行复制、重新分发、镜像托管或以开源/闭源形式发布。

---
*Powered by Sulytwelve (`sulyhub.cn`) & Antigravity*

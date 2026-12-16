# 精选滤镜的来源与修改

原作者、算法改动和参考版本见 SELECTED-SOURCES.md、licenses/hlsl-selected-sources.md 与 licenses/three-family/NOTICE.md。保留 three、postprocessing、AMD CAS 和 SweetFX 的许可全文。自动统计、二维体积光、星尘和边缘组合为项目独立实现。

2026-12-16 整理。八项效果的参数与片元程序位于源码根目录的 src/effects/lab/selected-hq-*。目录内的 catalog.json 和来源说明保留参考版本的命名及参数记录。开发版对光晕、光圈、边缘和粒子效果做过适配，具体实现以源码为准。主程序处理图层、透明度、多遍渲染及历史帧。其他滤镜的许可见上一级目录。

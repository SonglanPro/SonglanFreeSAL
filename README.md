# SonglanFreeSAL · SAL Studio 离线核心

SAL Studio 离线核心源码，涵盖导播、图层编辑与特效渲染，采用 GPL-3.0-or-later 许可。

## 源码目录

- [导播](src/director) 包含场景和来源编排、分组显隐、转场配置、快捷键冲突检查、音量换算和歌词动作调度。摄像头、窗口和音频来源只保留配置模型，不包含采集或传输实现。
- [数据模型](src/model) 和 [编辑操作](src/editor) 包含图层、参数、动作和镜头预设。
- [渲染与时间轴](src/engine) 和 [效果](src/effects) 包含关键帧采样、坐标变换、光照、调色和着色器。

本仓库不含桌面应用入口，无法单独构建完整客户端。集成时需在本地提供 Three.js 0.186.1。TypeScript 环境需支持 JSON 模块，并将带 `?raw` 的 `.frag` 和 `.glsl` 文件作为字符串载入。部分调色查找表使用恒等映射，不会产生原预设的风格效果。

## 许可与修改说明

菘蓝社于 2026-12-16 整理离线核心，移除了客户端专用的类型、效果注册和渲染分支。2026-12-20 同步了 0.17.1 的高光、抗锯齿、辉光着色器及效果菜单调整，并整理了第三方署名。源码不含账号、用户数据存储、网络通信或联网构建入口。第三方网址仅用于标明出处。

项目方有权授权的代码按 GNU 通用公共许可证第 3 版或任何后续版本（GPL-3.0-or-later）提供，不附带担保。许可全文见 [COPYING](COPYING)。

第三方代码及改编部分保留各自的版权、许可和修改说明，详见 [licenses](licenses) 及各文件内的声明。KAGEE 的移植说明见 [NOTICE.txt](src/engine/render/kagee/NOTICE.txt)。再分发时请保留适用的许可与署名。

SAL Studio 0.17.1 完整客户端的歌词机使用 [JIZURA 0.13.0](https://github.com/852wa/JIZURA/)（© 2026 hakoniwa，[MIT 许可](https://github.com/852wa/JIZURA/blob/main/LICENSE)）生成歌词排版和文字动画。本离线核心仓库未收录 JIZURA 源码。

[SHA256SUMS](SHA256SUMS) 列出本版本除清单自身外的各文件校验值。

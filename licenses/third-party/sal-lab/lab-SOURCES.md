# 效果来源与适配

风格滤镜及运动模糊的当前实现、许可和文件路径见 style-sources.json 和源码根目录下的 src/effects/lab。
以下记录只涉及其他十个效果的参考来源。参考项目 exeldro/obs-shaderfilter 的版本为 4b48d4f7c41d991903061c30e119e020cfe02de4。保留原始署名及许可说明。

## 1. 泛光

- 文件：effects/bloom.json、effects/bloom.frag
- 上游：[原文件](https://github.com/exeldro/obs-shaderfilter/blob/4b48d4f7c41d991903061c30e119e020cfe02de4/data/examples/bloom.shader)
- 归属：Charles Fettinger；OpenGL转换 Exeldro
- 实现：独立实现亮部阈值与48点径向加权扩散。
- 许可记录：上游仓库GPL-2.0，原文见licenses/obs-shaderfilter-GPL-2.0.txt；本次独立实现，未复制上游源码。
- 差异：原版对所有采样颜色累加；本版增加线性亮部阈值，固定12方向×4圈，半径使用真实像素。Alpha采用源与光晕并集；画布不扩展。

## 2. 投影

- 文件：effects/drop-shadow.json、effects/drop-shadow.frag
- 上游：[原文件](https://github.com/exeldro/obs-shaderfilter/blob/4b48d4f7c41d991903061c30e119e020cfe02de4/data/examples/drop_shadow.shader)
- 归属：Charles Fettinger（修改）；OpenGL转换 Exeldro
- 实现：独立实现Alpha方框模糊、偏移及源在前的预乘合成。
- 许可记录：上游仓库GPL-2.0，原文见licenses/obs-shaderfilter-GPL-2.0.txt；本次独立实现，未复制上游源码。
- 差异：最大半径8（289邻域样本），原版最大15。正Y定义为视觉向下；去除原is_alpha_premultiplied开关，由宿主统一输入预乘Alpha。

## 3. 扫光

- 文件：effects/shine.json、effects/shine.frag
- 上游：[原文件](https://github.com/exeldro/obs-shaderfilter/blob/4b48d4f7c41d991903061c30e119e020cfe02de4/data/examples/shine.shader)
- 归属：Charles Fettinger；OpenGL转换 Exeldro
- 实现：独立实现由位置、速度、宽度与角度控制的周期程序光带。
- 许可记录：上游仓库GPL-2.0，原文见licenses/obs-shaderfilter-GPL-2.0.txt；本次独立实现，未复制上游源码。
- 差异：不使用原l_tex额外luma纹理，不实现隐藏、wipe、glitch、ease等原版模式；固定uTime。位置为周期相位，0和1相同。颜色参数为线性RGB，加光但保留源Alpha。

## 4. 聚光灯

- 文件：effects/spotlight.json、effects/spotlight.frag
- 上游：[原文件](https://github.com/exeldro/obs-shaderfilter/blob/4b48d4f7c41d991903061c30e119e020cfe02de4/data/examples/spotlight.shader)
- 归属：Charles Fettinger
- 实现：独立实现圆形柔边聚光、环境光和可选周期轨迹。
- 许可记录：上游仓库GPL-2.0，原文见licenses/obs-shaderfilter-GPL-2.0.txt；本次独立实现，未复制上游源码。
- 差异：不是原版三维法线点积幂函数；采用短边比例圆形灯斑，半径/柔边/环境光控制，无随机glitch。保留源Alpha，不随灯光压暗Alpha。

## 5. 暗角

- 文件：effects/vignette.json、effects/vignette.frag
- 上游：[原文件](https://github.com/exeldro/obs-shaderfilter/blob/4b48d4f7c41d991903061c30e119e020cfe02de4/data/examples/vignetting.shader)
- 归属：Q-mii、Exeldro（OpenGL转换；原作者未在文件标明）
- 实现：独立实现可移动中心的椭圆平滑暗角。
- 许可记录：上游仓库GPL-2.0，原文见licenses/obs-shaderfilter-GPL-2.0.txt；本次独立实现，未复制上游源码。
- 差异：不保留原纵向sin增亮项或负值因子，统一只压暗并保留Alpha；外圈小于内圈时以内圈+0.001形成硬边过渡。

## 6. 色差

- 文件：effects/chromatic-aberration.json、effects/chromatic-aberration.frag
- 上游：[原文件](https://github.com/exeldro/obs-shaderfilter/blob/4b48d4f7c41d991903061c30e119e020cfe02de4/data/examples/chromatic-aberration.shader)
- 归属：上游引用Shadertoy XssGz8；OBS/OpenGL转换 Exeldro
- 实现：独立实现径向红蓝位移，未复制Shadertoy代码。
- 许可记录：上游仓库GPL-2.0；Shadertoy单文件许可未确认，因此仅作语义参考、无源码复制。
- 差异：原Shadertoy文件无明确单文件再分发许可；不移植光谱迭代、Brown-Conrady/barrel、随机或gamma重复转换。绿色保持原位置，红蓝向中心/外围采样，保留源Alpha。

## 7. RGB通道分离

- 文件：effects/rgb-split.json、effects/rgb-split.frag
- 上游：[原文件](https://github.com/exeldro/obs-shaderfilter/blob/4b48d4f7c41d991903061c30e119e020cfe02de4/data/examples/rgb_split.shader)
- 归属：原文件未标作者；obs-shaderfilter项目贡献者
- 实现：独立实现三个通道的独立XY平移。
- 许可记录：上游仓库GPL-2.0，原文见licenses/obs-shaderfilter-GPL-2.0.txt；本次独立实现，未复制上游源码。
- 差异：原版单位为归一化百分比，本版为实际像素，正值向右/下；每次采样先反预乘，组合后乘源Alpha，越界通道为0。

## 8. 方框模糊

- 文件：effects/box-blur.json、effects/box-blur.frag
- 上游：[原文件](https://github.com/exeldro/obs-shaderfilter/blob/4b48d4f7c41d991903061c30e119e020cfe02de4/data/examples/box-blur.shader)
- 归属：原文件未标作者；obs-shaderfilter项目贡献者
- 实现：独立实现正方形等权预乘RGBA平均。
- 许可记录：上游仓库GPL-2.0，原文见licenses/obs-shaderfilter-GPL-2.0.txt；本次独立实现，未复制上游源码。
- 差异：半径上限8，步长固定1像素，修正原count从1开始及重复Alpha乘法；保留原两侧区域交集/并集语义。不是原Strength同时放大采样步长的稀疏核。

## 9. 高级高斯模糊

- 文件：effects/gaussian-blur-advanced.json、effects/gaussian-blur-advanced.frag
- 上游：[原文件](https://github.com/exeldro/obs-shaderfilter/blob/4b48d4f7c41d991903061c30e119e020cfe02de4/data/examples/gaussian-blur-advanced.shader)
- 归属：原文件未标作者；obs-shaderfilter项目贡献者
- 实现：按上游方向×质量和区域约束语义独立实现径向均值。
- 许可记录：上游仓库GPL-2.0，原文见licenses/obs-shaderfilter-GPL-2.0.txt；本次独立实现，未复制上游源码。
- 差异：最多24方向×8质量+中心=193样本，原版可达100×100；并非数学高斯权重核。直接平均预乘RGBA，避免重复乘Alpha。参数Top对应屏幕上方。

## 11. 智能降噪

- 文件：effects/smart-denoise.json、effects/smart-denoise.frag
- 上游：[原文件](https://github.com/exeldro/obs-shaderfilter/blob/4b48d4f7c41d991903061c30e119e020cfe02de4/data/examples/smart_denoise.shader)
- 归属：Michele Morrone（glslSmartDeNoise）；Euiko（OBS转换，2025-02-10）
- 实现：按标准双边滤波概念独立编写；未逐行复制BSD源码。
- 许可记录：原算法BSD-2-Clause，许可原文见licenses/SmartDeNoise-BSD-2-Clause.txt；本次独立实现，未复制上游源码。
- 差异：使用圆形整数采样网格，空间权重×线性色差权重，并按邻居Alpha加权；保留源Alpha。Sigma默认1.5在0.1–3范围内，修正原默认5超过上限3。round(Sigma×系数)上限6，最多113有效样本；非AI。

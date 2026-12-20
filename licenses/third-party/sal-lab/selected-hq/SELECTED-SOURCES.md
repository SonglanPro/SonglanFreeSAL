# 精选滤镜算法与适配说明

下表记录八类算法的参考实现。

| 类别 | 效果 | 选取的部分与可调能力 |
| --- | --- | --- |
| 自动色彩调整 | 精细自动色彩调整 | 全图Alpha加权log亮度和RGB统计，曝光限制、灰世界白平衡、指数明暗适应；不会只读中心像素 |
| 光晕 | 精细多尺度光晕 | 亮度柔阈值、8级13点降采样/9点tent上采样、17遍线性能量合成 |
| 调色 | 线性HDR精细调色 | 曝光、Bradford白平衡、对比枢轴、饱和/Vibrance与RGB Lift/Gamma/Gain，16个参数 |
| 锐化 | AMD CAS精细锐化 | 官方9邻域高质量内核、每RGB独立权重、精确sqrt/倒数；透明邻域coverage扩展 |
| 光照 | 径向体积光 | 图像亮部驱动96步稳定积分，光源位置、长度、指数衰减与光色 |
| 粒子特效 | 柔光星尘 | 最多96个确定性光粒，亚像素抗锯齿、大小层次、平滑生命周期、闪烁与星芒 |
| 光圈模糊 | 二维多边形光圈 | 环状gather采样，最高624样本、叶片、旋转、光圈形状与高光权重；预乘归一保护透明色 |
| 边缘光 | 精细边缘光 | Alpha轮廓/亮度Sobel边缘、细边与17点可分离柔光；可在透明外缘产生光 |

## 为什么选择这些部分

自动色彩的时间适应参考[postprocessing AdaptiveLuminancePass](https://github.com/pmndrs/postprocessing/tree/9cf03cff26615636a564d8bfddf765edb8917441/src/passes)的指数适应思路；整图双路加权归约、曝光限制和受限灰世界白平衡为本轮独立组合。13级逐2归约覆盖测试器8192输入上限，任意奇数尺寸使用ceil和越界零贡献，透明像素不污染统计。无色信息时白平衡为单位增益；不是ISF Auto Color Tone（该源实为配色重映射），不误称两者同算法。

光晕以[pmndrs/postprocessing](https://github.com/pmndrs/postprocessing/tree/9cf03cff26615636a564d8bfddf765edb8917441)亮度提取与MipmapBlur链为来源，保留Zlib声明。采用真实多尺度链，避免简单几次邻域采样冒充宽光晕。源变更、透明边界和差异见licenses/three-family/NOTICE.md。

锐化采用[AMD FidelityFX CAS](https://github.com/GPUOpen-Effects/FidelityFX-CAS/tree/9fabcc9a2c45f958aff55ddfda337e74ef894b7f)的CasFilter(noScaling=true)，启用BETTER_DIAGONALS/SLOW/GO_SLOWER数学路径，MIT许可。CAS原公式为归一SDR，对HDR/负中心像素保留输入，不能宣称进行了HDR CAS锐化；Alpha邻域覆盖是本轮扩展。详细CPU/GPU数值和许可在licenses/hlsl-selected-sources.md。

调色参考[SweetFX](https://github.com/CeeJayDK/SweetFX/tree/93ddf39b357f5da534ed6d34ba4ec8cc7dcfa361)的Lift/Gamma/Gain、Vibrance与曝光数学，MIT；线性HDR工作域、Bradford白平衡和对比枢轴为明确扩展，去掉将输出夹到1的操作，仍限制RGBA16F可表达的极值。不是原ReShade编码域逐bit复刻。

二维光圈取[Three.js](https://github.com/mrdoob/three.js/tree/c8f537f860c8dc60cdb7f7b4e0ec68ebc3bdd594/examples/jsm/shaders)与postprocessing光圈gather/高光权重思想，加入多边形叶片与透明归一，是新二维组合；没有深度时不能产生按前后景分离的真实景深。

边缘光参考 [Three.js Sobel 算子](https://github.com/mrdoob/three.js/blob/c8f537f860c8dc60cdb7f7b4e0ec68ebc3bdd594/examples/jsm/shaders/SobelOperatorShader.js)与MIT标准ISF库的轮廓/柔光组织，梯度、柔光与Alpha合成为本轮独立组合。二维光照参考Three GodRays屏幕径向散射思想，使用亮部而不是虚构深度遮挡；没有法线/深度，不能进行三维重打光。粒子为本轮独立程序化光粒实现，使用固定种子与宿主时间，不读取墙钟或网络。

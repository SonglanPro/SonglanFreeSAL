# 十项调色着色器来源与适配

本目录记录 2026-10-23 新增的十项调色着色器的来源与适配。固定版本、原文件 SHA-256 及许可文件位置见 `sources.json`。

## OKLab

- 官方作者：Björn Ottosson。
- 官方算法：https://bottosson.github.io/posts/oklab/
- 固定仓库提交：`7561fbab5c8b982020ed212aebb0b8620c44b228`。
- 采用2021更新的linear-sRGB→OKLab与逆矩阵；将C++标量运算转换为GLSL，cbrt保留有符号处理。
- 作者允许Public Domain或MIT，本项目明确选MIT；完整原文为OKLAB-MIT.txt。
- 用于color-hue、color-chroma、color-gradient、color-replace。这些选择/渐变/重着色工具是本项目的组合算法，不是作者现成滤镜。
- color-chroma的固定L/h二分色域边界搜索为独立实现；不复制或冒称原作者cusp/gamut-intersection优化代码。

## OpenColorIO

- 官方项目：https://github.com/AcademySoftwareFoundation/OpenColorIO
- 采用稳定标签v2.4.2、提交`6918fad3f5d22ac3ef2397c754bf4268c2b58dd0`。
- BSD-3-Clause，完整原文为OPENCOLORIO-BSD-3-CLAUSE.txt。
- color-cdl按CDLOpCPU.cpp的no-clamp负值power分支与SOP/saturation顺序建立参考；工作域固定linear-sRGB，增加有限HDR数值保护及Alpha边界。
- color-curves为独立的单调Hermite/Fritsch-Carlson限制实现，不复制OCIO B样条实现。
- color-tones为独立五档EV锚点与亮度比例缩放，不声称OCIO GradingTone完整移植。
- color-mixer为标准3×3矩阵及独立灰轴行和修正，不引入OCIO运行时。

## 独立标准数学组合

- color-monochrome：Rec.709线性亮度、可调非负归一化通道权重与有符号幂，不声称真实胶片物理模拟。
- color-highlight：阈值以上使用`threshold+d/(1+d/shoulder)`的C1连续有理肩部，按亮度比缩放RGB；不复制第三方宿主或完整显示变换。Reinhard等人的有理色调映射是数学背景，非此实现的完整算法等价声明：https://www-old.cs.utah.edu/docs/techreports/2002/pdf/UUCS-02-001.pdf 。
- 不捆绑来源不明的LUT，不把ACES/AgX显示变换用于现有SDR画面，不新增运行时依赖。

## 颜色与有限性适配

统一linear-sRGB预乘RGBA；mix=0由宿主原样拷贝，包含隐藏RGB。非零mix才清零透明隐藏RGB；中性正Alpha在shader中直接返回。非中性先将straight RGB限制至±65000（为RGBA16F舍入留余量），再乘原Alpha；不在1截断。详细参数和验收向量见specs/057-curated-shader-effects/contracts/color-parameters.md。

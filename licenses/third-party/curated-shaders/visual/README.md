# 新增20种视觉着色器来源

本目录保存完整 MIT 许可。SAL 只使用/适配下述着色器算法，不引入 Pixi、glfx 或额外 Three 渲染器；没有引入新运行依赖。

| 上游 | 固定提交 | 许可文件 |
|---|---|---|
| [PixiJS Filters](https://github.com/pixijs/filters/tree/e9d1ca987864f121680bb0d7e9612c05b37748de) | e9d1ca987864f121680bb0d7e9612c05b37748de | pixi-filters-LICENSE.txt |
| [glfx.js](https://github.com/evanw/glfx.js/tree/86ae72acfffcd50774507eb7b69887ba2493dc35) | 86ae72acfffcd50774507eb7b69887ba2493dc35 | glfx-LICENSE.txt |
| [Three.js](https://github.com/mrdoob/three.js/tree/c8f537f860c8dc60cdb7f7b4e0ec68ebc3bdd594) | c8f537f860c8dc60cdb7f7b4e0ec68ebc3bdd594 | three-LICENSE.txt |
| [Ashima webgl-noise](https://github.com/ashima/webgl-noise/tree/6abed1e77ed1e18b181627c35f688eb30c9fe75e) | 6abed1e77ed1e18b181627c35f688eb30c9fe75e | ashima-LICENSE.txt |

`sources.json` 记录 38 份源文件和许可的固定提交链接及 SHA-256。Ashima 完整许可分别保留 Ashima Arts、Stefan Gustavson 版权；`noise3D.glsl` 自带作者/许可头原样保留在新增噪声shader中。

| SAL文件前缀 `curated-` | 上游文件 | 适配与差异 |
|---|---|---|
| ascii | Pixi `src/ascii/ascii.frag` | 保留八字符5×5位图；格中心颜色、可调字符颜色；当前位置Alpha保持 |
| emboss | Pixi `src/emboss/emboss.frag` | 方向两侧亮度差；新增可调距离/角度，显式sRGB域 |
| bevel | Pixi `src/bevel/bevel.frag` | Alpha边缘亮暗；在线性域处理，修正重复预乘 |
| reflection | Pixi `src/reflection/reflection.frag` | 水线镜像/波纹；透明边界及渐隐、有限宿主时间 |
| radial-blur | Pixi `src/radial-blur/radial-blur.frag` | 对称角度采样，有限3–65点与10%半径柔边 |
| zoom-blur | Pixi `src/zoom-blur/zoom-blur.frag` | 4t(1-t)权重；固定对称中点采样，不依赖上游随机偏移；内外半径柔边 |
| tilt-shift | Pixi `src/tilt-shift/` | 仅参考清晰带思想；SAL独立121点默认二维Gaussian，非上游两遍复刻 |
| shockwave | Pixi `src/shockwave/shockwave.frag` | sin环形位移；中心零距离保护、周期宿主时间、线性增光 |
| old-film | Pixi `src/old-film/old-film.frag` | 参考褐色/颗粒/划痕/暗角组成；SAL确定种子与帧率、不同褐色矩阵及划痕公式；不晃动 |
| bulge-pinch | Pixi `src/bulge-pinch/bulge-pinch.frag` | 凸凹径向映射；零半径/中心保护，实际像素等比 |
| hex-pixelate | glfx `src/filters/fun/hexagonalpixelate.js` | 保留轴坐标最近格心算法；预乘Alpha混合与透明边界 |
| kaleido | Three `examples/jsm/shaders/KaleidoShader.js` | 极坐标扇区折返；可调中心/缩放，像素等比，中心保护 |
| outline | Pixi `src/outline/outline.frag` | 圆周最大Alpha；SAL差分外圈与源后合成，8–64点 |
| crosshatch | Pixi `src/cross-hatch/crosshatch.frag` | 四阈值排线；可调间距/宽度/角度/对比，距离抗锯齿，保原Alpha |
| color-halftone | glfx `src/filters/fun/colorhalftone.js` | CMYK四方向正弦网点；纯黑分母保护，乘法墨色重建、保HDR余量 |
| ink | glfx `src/filters/fun/ink.js` | 双尺度均值差；SAL 5×5与五点十字，线性可调有符号强度 |
| mirror | Three `examples/jsm/shaders/MirrorShader.js` | 四个保留半幅方向；可调镜像轴 |
| perspective | glfx `src/filters/warp/perspective.js`、`matrixwarp.js` | SAL独立数学推导单应矩阵；未复制上游Java来源matrix.js；凸性/退化/逆矩阵分母保护 |
| frei-chen | Three `examples/jsm/shaders/FreiChenShader.js` | 九核能量比；sRGB亮度替换RGB向量长度；S=0保护，保原Alpha |
| simplex-noise | Ashima `src/noise3D.glsl` | 核心函数与版权头原样；SAL四层以内归一fBm、宿主时间、线性RGB乘光 |

共同适配：SAL API1、linear-sRGB预乘输入输出，启用时Alpha零RGB零；颜色风格显式反预乘/SDR风格化/线性HDR余量回加；straight RGB限±65000后预乘，避免低Alpha图层出口溢出。mix=0仍由既有宿主精确旁路。颜色参数按sRGB解释，几何采样越界透明。

这些是20个新增独立实现；同用途不等于此前软件没有该能力。KAGEE已有移轴、旋转/缩放模糊和胶片等。不会自动改写、删除旧工程效果，也不增加单效果预设保存格式；用户复用继续通过现有动作库。

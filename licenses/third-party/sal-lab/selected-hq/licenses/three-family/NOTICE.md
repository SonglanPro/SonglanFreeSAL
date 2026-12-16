# 精选着色器来源

postprocessing 9cf03cff26615636a564d8bfddf765edb8917441：Zlib；three.js c8f537f860c8dc60cdb7f7b4e0ec68ebc3bdd594：MIT。原许可全文随包保留。

selected-hq-bloom 为修改移植：保留13tap降采样与9tap tent上采样、八级链路和smoothstep亮度阈值；增加ISF调度及线性预乘Alpha合成。

selected-hq-bokeh 是新组合的二维光圈卷积：参考BokehShader2环状gather/高光增益与BokehMaterial盘形卷积，加入多边形叶片/旋转、解析羽化、线性预乘采样/Alpha归一；不是上游完整景深，没有深度、焦平面、前后遮挡。

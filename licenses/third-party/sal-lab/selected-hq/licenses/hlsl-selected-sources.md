# 精选 HLSL 算法来源与差异

## sal.selected-hq-sharpen

来源：https://github.com/GPUOpen-Effects/FidelityFX-CAS/blob/9fabcc9a2c45f958aff55ddfda337e74ef894b7f/ffx-cas/ffx_cas.h

原文件 SHA256：3224935584202390ca9bc0149a45973ad2269f4d874abb2ff13625263fc036e0；许可 MIT。

- 仅不缩放分支；三质量开关启用
- 低覆盖邻居颜色向中心回退，保留中心Alpha
- 全黑极限避免0/0
- 原算法SDR域之外的中心HDR/负值像素旁路保留，不声称HDR锐化

## sal.selected-hq-grade

来源：https://github.com/CeeJayDK/SweetFX/tree/93ddf39b357f5da534ed6d34ba4ec8cc7dcfa361/Shaders/SweetFX

原文件 SHA256：5a6b6c85d0e09ed4c507f3b5f1b3b2f4f0f1268e24bb0ec81edbd431e28566df；许可 MIT。

- LGG/曝光/Vibrance在linear straight执行；不声称原gamma效果逐bit等价
- LGG移除上下饱和裁剪，signed pow稳定延伸负色值
- Vibrance按HDR相对色差约束权重，SDR与原式一致
- 白平衡为独立标准Bradford/CIE daylight公式，非复制Unity Companion代码
- 新增以线性pivot为锚的幂对比与亮度饱和插值；中性直接原值返回
- 合法极端参数组合在最终预乘结果限制到RGBA16F有限范围±65504，不在1处截断HDR

调色白平衡公式采用Bradford矩阵与CIE daylight locus（4000–12000K）；色温6504K、tint0直接跳过以保留中性。LGG保留上游操作顺序和公式，但工作域、裁剪和signed power为明确扩展，不冒充原版完全等价。CAS在SDR等覆盖域采用官方高质量分支；输出显示仍可能截断HDR，测试使用内部float探针验证。无新依赖，不改正式SAL。

标准数学核对：[Bradford矩阵](https://colour.readthedocs.io/en/latest/generated/colour.adaptation.CAT_BRADFORD.html)、[CIE daylight色温色度关系](https://colour.readthedocs.io/en/latest/generated/colour.temperature.CCT_to_xy_CIE_D.html)。仅参考标准方程，自行实现，没有复制Colour库或Unity Companion代码。

// 只收起重复的新建入口；定义、渲染和旧工程实例继续保留。
export const RETIRED_EFFECT_REPLACEMENTS:Readonly<Record<string,string>>={
 'sal.selected-hq-bokeh':'sal.gaussian-blur-advanced',
 pixelate:'sal.pixelation',
 vignette:'sal.vignette',
 chromatic:'sal.chromatic-aberration',
 'sal.bloom':'sal.highlight-bloom',
 'sal.fisheye':'sal.fisheye-xy',
 obsFxMotionBlur:'sal.motion-blur',
 'sal.global-color':'sal.group-grade',
 'sal.curated-old-film':'sal.reference-film',
};
// 保留旧工程的参数定义，这些效果不再参与渲染。
const disabledEffects:ReadonlySet<string>=new Set([
 'sal.curated-simplex-noise','sal.fan-rays','kageeGlow','sal.selected-hq-bloom',
 'sal.reference-lut','sal.reference-grade','sal.six-color-shift','sal.antialias','sal.morphological-aa',
 'sal.center-color','sal.white-balance','sal.subject-brightness','sal.stage-light','sal.reference-flare',
 'sal.turbulence','sal.weather',
 'sal.group-outline','sal.group-shadow','sal.group-rim',
 'sal.color-levels','sal.layer-color','sal.crop','sal.select-color','sal.reference-layer-blur','sal.iris-blur',
 'sal.reference-flash','sal.shape-gradient','obsFxRecursion',
]);
export const isDisabledEffect=(id:string)=>disabledEffects.has(id);
// 其余已移除的界面项沿用原有渲染规则。
export const REMOVED_EFFECTS:ReadonlySet<string>=new Set([
 ...disabledEffects,
 'sal.drop-shadow','sal.shine','sal.selected-hq-sharpen','sal.reference-sharpen','sal.selected-hq-light','sal.selected-hq-edge',
 'sal.color-cdl','sal.color-curves','sal.color-hue','sal.color-chroma','sal.color-mixer','sal.color-monochrome','sal.color-gradient','sal.color-replace','sal.spotlight',
 'sal.selected-hq-auto','sal.selected-hq-grade','sal.color-tones','sal.color-highlight',
]);
export const isRemovedEffect=(id:string)=>REMOVED_EFFECTS.has(id);
export const isRetiredEffect=(id:string)=>id==='sal.screen-light'||isRemovedEffect(id)||Object.hasOwn(RETIRED_EFFECT_REPLACEMENTS,id);

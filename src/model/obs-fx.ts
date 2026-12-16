import type {ParameterDefinition} from './parameters';
import blur from '../effects/lab/gaussian-blur-advanced.json';

export const GLASS_REGION=blur.parameters.filter(field=>field.key.startsWith('region_'));

// OBS 效果包重实现。
// 磨砂玻璃=全画面加权随机采样模糊; 递归=纹理环形队列反馈; 冻结=抓帧保持+周期刷新;
// 故障=时间门控横块错位+RGB分离; 色彩飞溅=HSV距离保色; 复古像素=Bayer抖动+4色调色板+跳帧。
export const OBS_FX_PARAMETERS: readonly ParameterDefinition[] = [
  // 自定义着色器2.6/examples/运动模糊.shader：当前帧与上一输出的指数混合。
  { id: 'obsfx.motionBlur.strength', label: '残影强度', owners: ['effect'], type: 'number', min: 0, max: 1, step: 0.001, defaultValue: 0.3, additive: true },
  // 磨砂玻璃
  ...(['x', 'y'] as const).map((axis): ParameterDefinition => ({ id: `obsfx.glass.center.${axis}`, label: `玻璃中心 ${axis.toUpperCase()}`, owners: ['effect'], type: 'number', min: -0.5, max: 1.5, step: 0.01, defaultValue: 0.5, additive: true })),
  ...(['w', 'h'] as const).map((axis): ParameterDefinition => ({ id: `obsfx.glass.size.${axis}`, label: `玻璃大小 ${axis === 'w' ? '宽' : '高'}`, owners: ['effect'], type: 'number', min: 0, max: 1, step: 0.01, defaultValue: 0.5, additive: true })),
  { id: 'obsfx.glass.cornerRadius', label: '玻璃圆角', owners: ['effect'], type: 'number', min: 0, max: 0.5, step: 0.01, defaultValue: 0.08, additive: true },
  ...GLASS_REGION.map((field):ParameterDefinition=>({
    id:'obsfx.glass.'+field.key,label:field.label,owners:['effect'],type:field.boolean?'boolean':'number',
    min:field.min,max:field.max,step:field.step,defaultValue:field.boolean?Boolean(field.default):field.default,additive:!field.boolean,
  })),
  { id: 'obsfx.glass.blur', label: '磨砂强度', owners: ['effect'], type: 'number', min: 0, max: 1, step: 0.01, defaultValue: 0.35, additive: true },
  { id: 'obsfx.glass.brightness', label: '玻璃亮度', owners: ['effect'], type: 'number', min: -1, max: 1, step: 0.01, defaultValue: 0.1, additive: true },
  // 递归套嵌
  { id: 'obsfx.recursion.delayMs', label: '递归延迟', owners: ['effect'], type: 'number', min: 0, max: 2000, step: 16, unit: 'ms', defaultValue: 250, additive: false },
  ...(['x', 'y'] as const).map((axis): ParameterDefinition => ({ id: `obsfx.recursion.offset.${axis}`, label: `递归偏移 ${axis.toUpperCase()}`, owners: ['effect'], type: 'number', min: -1, max: 1, step: 0.01, defaultValue: 0, additive: true })),
  { id: 'obsfx.recursion.scale', label: '递归缩放', owners: ['effect'], type: 'number', min: 0.1, max: 2, step: 0.01, defaultValue: 0.96, additive: false },
  { id: 'obsfx.recursion.rotation', label: '递归旋转', owners: ['effect'], type: 'number', min: -360, max: 360, step: 1, unit: '°', defaultValue: 0, additive: true },
  { id: 'obsfx.recursion.decay', label: '递归衰减', owners: ['effect'], type: 'number', min: 0, max: 1, step: 0.01, defaultValue: 0.88, additive: false },
  { id: 'obsfx.recursion.inverse', label: '递归压底', owners: ['effect'], type: 'boolean', defaultValue: false, additive: false },
  // 画面冻结
  { id: 'obsfx.freeze.holdMs', label: '冻结时长', owners: ['effect'], type: 'number', min: 0, max: 60000, step: 100, unit: 'ms', defaultValue: 0, additive: false },
  { id: 'obsfx.freeze.refreshMs', label: '重抓间隔', owners: ['effect'], type: 'number', min: 0, max: 60000, step: 100, unit: 'ms', defaultValue: 0, additive: false },
  ...(['x', 'y'] as const).map((axis): ParameterDefinition => ({ id: `obsfx.freeze.center.${axis}`, label: `冻结中心 ${axis.toUpperCase()}`, owners: ['effect'], type: 'number', min: -0.5, max: 1.5, step: 0.01, defaultValue: 0.5, additive: true })),
  ...(['w', 'h'] as const).map((axis): ParameterDefinition => ({ id: `obsfx.freeze.size.${axis}`, label: `冻结区域 ${axis === 'w' ? '宽' : '高'}`, owners: ['effect'], type: 'number', min: 0, max: 1, step: 0.01, defaultValue: 1, additive: true })),
  // 信号故障
  { id: 'obsfx.glitch.frequency', label: '故障频率', owners: ['effect'], type: 'number', min: 0, max: 100, step: 1, defaultValue: 20, additive: true },
  { id: 'obsfx.glitch.strength', label: '故障强度', owners: ['effect'], type: 'number', min: 0, max: 100, step: 1, defaultValue: 40, additive: true },
  { id: 'obsfx.glitch.density', label: '故障密度', owners: ['effect'], type: 'number', min: 0, max: 100, step: 1, defaultValue: 40, additive: true },
  { id: 'obsfx.glitch.rgbSplit', label: '通道分离', owners: ['effect'], type: 'number', min: 0, max: 100, step: 1, defaultValue: 40, additive: true },
  { id: 'obsfx.glitch.paused', label: '暂停故障', owners: ['effect'], type: 'boolean', defaultValue: false, additive: false },
  // 色彩飞溅
  { id: 'obsfx.splash.tolerance', label: '颜色容差', owners: ['effect'], type: 'number', min: 0, max: 100, step: 1, defaultValue: 30, additive: true },
  { id: 'obsfx.splash.saturation', label: '灰部饱和', owners: ['effect'], type: 'number', min: 0, max: 2, step: 0.01, defaultValue: 0, additive: true },
  { id: 'obsfx.splash.contrast', label: '灰部对比', owners: ['effect'], type: 'number', min: 0.5, max: 2, step: 0.01, defaultValue: 1, additive: true },
  { id: 'obsfx.splash.brightness', label: '灰部亮度', owners: ['effect'], type: 'number', min: -1, max: 1, step: 0.01, defaultValue: 0, additive: true },
  // 复古像素
  { id: 'obsfx.retro.pixelSize', label: '像素大小', owners: ['effect'], type: 'number', min: 1, max: 128, step: 1, unit: 'px', defaultValue: 12, additive: false },
  { id: 'obsfx.retro.brightness', label: '像素亮度', owners: ['effect'], type: 'number', min: -1, max: 1, step: 0.01, defaultValue: 0, additive: true },
  { id: 'obsfx.retro.frameRate', label: '跳帧速率', owners: ['effect'], type: 'number', min: 0, max: 60, step: 1, unit: 'fps', defaultValue: 0, additive: false },
  { id: 'obsfx.retro.palette', label: '调色板', owners: ['effect'], type: 'string', choices: ['gameboy', 'urban'], choiceLabels: ['游戏机绿', '都市传说蓝'], defaultValue: 'gameboy', additive: false },
];

export const OBS_FX_EFFECTS = [
  { id: 'obsFxMotionBlur', name: '运动模糊', panel: 'lighting', targets: ['layer', 'composition'], parameters: ['obsfx.motionBlur.strength'] },
  { id: 'obsFxFrostedGlass', name: '全屏磨砂玻璃', panel: 'effects', targets: ['layer', 'composition'], parameters: ['obsfx.glass.center.x', 'obsfx.glass.center.y', 'obsfx.glass.size.w', 'obsfx.glass.size.h', 'obsfx.glass.cornerRadius', 'obsfx.glass.blur', 'obsfx.glass.brightness', ...GLASS_REGION.map(field=>'obsfx.glass.'+field.key)] },
  { id: 'obsFxRecursion', name: '递归套嵌', panel: 'effects', targets: ['layer'], parameters: ['obsfx.recursion.delayMs', 'obsfx.recursion.offset.x', 'obsfx.recursion.offset.y', 'obsfx.recursion.scale', 'obsfx.recursion.rotation', 'obsfx.recursion.decay', 'obsfx.recursion.inverse'] },
  { id: 'obsFxFreeze', name: '画面冻结', panel: 'effects', targets: ['layer'], parameters: ['obsfx.freeze.holdMs', 'obsfx.freeze.refreshMs', 'obsfx.freeze.center.x', 'obsfx.freeze.center.y', 'obsfx.freeze.size.w', 'obsfx.freeze.size.h'] },
  { id: 'obsFxGlitch', name: '信号故障', panel: 'effects', targets: ['layer', 'composition'], parameters: ['obsfx.glitch.frequency', 'obsfx.glitch.strength', 'obsfx.glitch.density', 'obsfx.glitch.rgbSplit', 'obsfx.glitch.paused'] },
  { id: 'obsFxColorSplash', name: '色彩泼洒', panel: 'effects', targets: ['layer', 'composition'], parameters: ['color.r', 'color.g', 'color.b', 'obsfx.splash.tolerance', 'obsfx.splash.saturation', 'obsfx.splash.contrast', 'obsfx.splash.brightness'] },
  { id: 'obsFxRetroGame', name: '复古像素', panel: 'effects', targets: ['layer', 'composition'], parameters: ['obsfx.retro.pixelSize', 'obsfx.retro.brightness', 'obsfx.retro.frameRate', 'obsfx.retro.palette'] },
] as const;

const shortNames:Readonly<Record<string,string>>={
 '精细自动色彩调整':'自动色彩',
 '精细多尺度光晕':'多尺度光晕',
 '精选 · 线性 HDR 精细调色':'HDR调色',
 '精选 · AMD CAS 精细锐化':'CAS锐化',
 '精细光照 · 径向体积光':'体积光',
 '精细粒子 · 柔光星尘':'柔光星尘',
 '精细二维光圈模糊':'光圈模糊',
 '精细轮廓光':'轮廓光',
 '弯曲摄像头画面 A 版':'弯曲画面',
 '磨砂玻璃区域':'磨砂玻璃',
};
export function effectDisplayName(name:string){const plain=name.replace(/（[^）]*）|\([^)]*\)/g,'').replace(/^(?:KAGEE|OBS)\s*/i,'').trim().replaceAll('边缘光','轮廓光');return shortNames[plain]??plain;}

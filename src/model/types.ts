import type {DirectorConfig,DirectorSource} from '../director/model';

export const TICKS_PER_SECOND = 48_000;
export type Id = string;
export type ActionCategory = 'filter' | 'effect' | 'camera';
export type Ease = 'easeInOut' | 'autoBezier' | 'linear' | 'hold' | 'bezier';
export type BlendMode = 'normal' | 'darken' | 'multiply' | 'lighten' | 'screen' | 'overlay' | 'softLight' | 'hardLight' | 'colorDodge' | 'colorBurn' | 'difference' | 'exclusion' | 'add' | 'subtract';
export type OwnerKind = 'layer' | 'camera' | 'atmosphere' | 'effect' | 'mask' | 'audio';
export type TargetRef = { kind: 'composition'; id: Id } | { kind: 'layer'; id: Id } | { kind: 'camera'; compositionId: Id };
export type ObjectRef = { kind: 'binding'; bindingId: Id } | { kind: 'local'; localId: Id };
export type ParameterRef = { owner: ObjectRef; ownerKind: OwnerKind; parameterId: string; component?: 'r' | 'g' | 'b' | 'a' | 'x' | 'y' | 'z' };
export type ParameterValue = number | string | boolean;
export type Vec3 = { x: number; y: number; z: number };
export type Transform = { position: Vec3; rotation: Vec3; scale: Vec3 };
export type LayerCrop = {top:number;bottom:number;left:number;right:number};
export type LayerSource = {kind:'director';sourceId:string;definition:DirectorSource} | { kind: 'color'; color: [number, number, number, number] } | { kind: 'asset'; assetId: Id } | { kind: 'demo'; pattern: 'background' | 'performer' | 'particles' | 'frame' };
export type MaskSource =
  | { kind: 'shape'; shape: 'rectangle' | 'ellipse' | 'polygon' | 'star' | 'heart' | 'superformula' }
  | { kind: 'layer'; layerId: Id; stage: 'source' | 'localEffectsOutput'; space: 'sourceUv' | 'targetUv' | 'composition'; channelWeights: [number, number, number, number] }
  | { kind: 'image' | 'svg'; assetId: Id }
  | { kind: 'gradient' | 'alphaHistory' | 'chroma' | 'distance' };
export type Mask = { id: Id; source: MaskSource; mode: 'effect' | 'cropAlpha'; params: Record<string, ParameterValue> };
export type EffectInstance = { id: Id; definitionId: string; enabled: boolean; params: Record<string, ParameterValue>; mask?: Mask; focusLayerId?: Id };
export type Layer = { crop?:LayerCrop; mediaPlayback?: { loop: boolean; muted: boolean; volume: number }; id: Id; name: string; visible: boolean; source: LayerSource; stackOrder: number; transform: Transform; depth: number; depthMode?: 'auto' | 'manual'; lockApparentScale: boolean; faceCamera?: boolean; backgroundCoverScale?: number; opacity: number; blendMode: BlendMode; lighting: { exposure: number; saturation: number; hue: number; atmosphereWeight: number }; effects: EffectInstance[]; mask?: Mask };
export type Camera = { cameraType?:'one-node'|'two-node'; orbitAnchor?:{point:Vec3;rotation:Vec3;pan:Vec3}; position: Vec3; rotation: Vec3; target: Vec3; fov: number; near: number; far: number; projection?: 'perspective' | 'orthographic'; orthographicSize?: number; parallaxOrigin?: Vec3; parallaxPivotZ?: number; focusFollow?: { enabled: boolean; layerId: Id | null } };
export type Atmosphere = { strength: number; colorBlend: number; brightnessAdapt: number; edgeLight?: number; edgeWidth?: number; responseMs?: number };
export type OverallAdjustment = { mode:'normal'|'diffusion'; contrast:number; brightness:number; concentration:number; opacity:number; radius?:number };
export type Composition = { id: Id; name: string; backgroundLayerId: Id | null; performerLayerId?: Id | null; camera: Camera; atmosphere: Atmosphere; overallAdjustment?: OverallAdjustment; globalEffects: EffectInstance[] };
export type Asset = { id: Id; kind: 'image' | 'video' | 'audio' | 'svg'; status: 'available' | 'missing'; mediaMetadata?: { durationTicks?: number; width?: number; height?: number; hasAudio?: boolean } };
export type Binding = { semanticRole?: 'performer' | 'background'; id: Id; role: string; expectedKind: OwnerKind; required: boolean; defaultObjectId?: Id; ownerBindingId?: Id; definitionId?: string };
export type ActionMask = Omit<Mask, 'source'> & { source: Exclude<MaskSource, { kind: 'layer' }> | { kind: 'layer'; layer: ObjectRef; stage: 'source' | 'localEffectsOutput'; space: 'sourceUv' | 'targetUv' | 'composition'; channelWeights: [number, number, number, number] } };
export type ActionEffect = Omit<EffectInstance, 'mask' | 'focusLayerId'> & { mask?: ActionMask; focusLayer?: ObjectRef };
export type ActionLayer = Omit<Layer, 'effects' | 'mask'> & { effects: ActionEffect[]; mask?: ActionMask };
type Resource<L, E, M> =
  | { localId: Id; kind: 'layer'; layer: L; anchor: ObjectRef; placement: 'before' | 'after' }
  | { localId: Id; kind: 'effect'; owner: ObjectRef; effect: E }
  | { localId: Id; kind: 'mask'; owner: ObjectRef; mask: M };
export type OwnedResource = Resource<ActionLayer, ActionEffect, ActionMask>;
export type ResolvedOwnedResource = Resource<Layer, EffectInstance, Mask>;
export type NumberKey = { id: Id; tick: number; value: number; easeOut: Ease; inHandle?: {x:number;y:number}; outHandle?: {x:number;y:number} };
export type ClipTransition = { kind: 'cut' | 'dissolve' | 'moveScale' | 'mask'; durationTicks: number };
export type VideoClip = { id: Id; assetId: Id; startTick: number; sourceInTick: number; durationTicks: number; placement: { kind: 'slot'; targetLayerBindingId: Id } | { kind: 'temporary'; targetLocalLayerId: Id }; blendMode: BlendMode; transitionIn: ClipTransition; transitionOut: ClipTransition; linkedAudioClipId?: Id };
export type AudioClip = { id: Id; assetId: Id; startTick: number; sourceInTick: number; durationTicks: number; gainDb: number; muted: boolean; fadeInTicks: number; fadeOutTicks: number; linkedVideoClipId?: Id };
export type Track =
  | { kind: 'number'; id: Id; target: ParameterRef; operation: 'absolute' | 'delta' | 'multiply'; constant?: number; animationEnabled?: boolean; space?: 'canvas'; keys: NumberKey[] }
  | { kind: 'event'; id: Id; target: ParameterRef; constant?: string | boolean; animationEnabled?: boolean; events: { tick: number; value: string | boolean; inherit?: boolean }[] }
  | { kind: 'video'; id: Id; clips: VideoClip[] }
  | { kind: 'audio'; id: Id; clips: AudioClip[] };
export type CameraMotion={spatial?:boolean;kind:'handheld'|'sway'|'orbit'|'breathe'|'drift'|'beat'|'impact';amount:number;speed:number;periodSeconds:number;bpm:number;cameraBindingId:Id};
export type ActionChild = {id:Id;actionId:Id;startTick:number;inTick:number;durationTicks:number;speed:number;weight:number;order:number;weightKeys?:NumberKey[];bindings?:Record<Id,Id>};
export type ActionObjectControl = {owner:ObjectRef;ownerKind:OwnerKind;end:'hold'|'restore'};
export type ObjectActionSettings = {controls:ActionObjectControl[];camera?:Camera};
export type ActionDefinition = { objectAction?:ObjectActionSettings; composition?: {children:ActionChild[]}; id: Id; revision: number; inheritSceneState?:boolean; name: string; durationTicks: number; bindings: Binding[]; ownedResources: OwnedResource[]; tracks: Track[]; cameraMotion?:CameraMotion;cameraShot?:{targetOrigin?:Vec3}; playback: { endTick?:number; loop?: 'none' | 'repeat' | 'pingpong'; speed?: number; exitTicks?: number; weightKeys?: NumberKey[]; mode: 'once' | 'toggle' | 'hold'; retrigger: 'restart' | 'ignore'; end: 'restore' | 'hold'; channel: 'switch' | 'additive'; switchGroup: string; weight: number }; transition: { kind: 'cut' | 'camera' | 'mask'; durationTicks: number; audio: 'cut' | 'crossfade';ease?:'kageeSmooth' } };
export type AudioInputSource = 'program';
export type AudioBand = 'bass' | 'mid' | 'high' | 'rms';
type AudioRuleBase = { id: Id; band: AudioBand; enabled: boolean; attackMs?: number; releaseMs?: number };
export type AudioRule = AudioRuleBase & ({ mode?: 'continuous'; target: { ownerId: Id; ownerKind: OwnerKind; parameterId: string }; amount: number; threshold?: number } | { mode: 'trigger'; threshold: number; cooldownMs: number; actionId: Id });
export type Project = { schemaVersion: 2; id: Id; name: string; revision: number; output: { width: number; height: number; fpsNumerator: number; fpsDenominator: number; workingColorSpace: 'linear-srgb' }; assets: Asset[]; composition: Composition; layers: Layer[]; actions: ActionDefinition[]; library: { actionId: Id; thumbnail: string | null; shortcut: string | null; displayOrder: number; category?:ActionCategory; storage?:'project' }[]; audioRules: AudioRule[]; audioInput?: { source: AudioInputSource }; director?:DirectorConfig };
export type ValidationError = { code: 'INVALID_PROJECT' | 'INVALID_ACTION' | 'UNKNOWN_PARAMETER' | 'UNRESOLVED_BINDING' | 'MISSING_ASSET' | 'MEDIA_SLOT_CONFLICT' | 'PROPERTY_CONFLICT' | 'DEPENDENCY_CYCLE' | 'NOT_READY' | 'INVALID_TIME'; message: string; objects?: string[] };
export type Result<T> = { ok: true; value: T } | { ok: false; error: ValidationError };
export type RuntimeInstance = { instanceId: Id; actionId: Id; definitionRevision: number; state: 'ready' | 'playing' | 'paused' | 'exiting' | 'held' | 'stopped'; speed?:number;weight?:number;order?:number;parentInstanceId?:Id; startTime: number; playheadTicks: number; generation: number; resolvedBindings: Record<string, Id>; ownedHandles: Id[] };
export type EvaluatedMedia = { instanceId: Id; clipId: Id; mediaSessionId: Id; assetId: Id; ownerId: Id; sourceTick: number; generation: number; gain: number; frozen: boolean; kind: 'video' | 'audio'; sceneId?: Id; visual?: { blendMode: BlendMode; in: { kind: ClipTransition['kind']; progress: number }; out: { kind: ClipTransition['kind']; progress: number } } };
export type ActionContribution = {instanceId:Id;actionId:Id;trackId:Id;ownerId:Id;ownerKind:OwnerKind;parameterId:string;operation:'absolute'|'delta'|'multiply'|'set';value:ParameterValue;weight:number;order:number;localTick:number};
export type EvaluatedScene = { backgroundApplied?:boolean;cameraActive?:boolean;foundationValues?:Readonly<Record<string,ParameterValue>>;effectClocks?:Readonly<Record<Id,{tick:number;generation:number}>>;resourceWeights?:Readonly<Record<Id,number>>;contributions?:ActionContribution[]; tick: number; generation: number; sceneId?: Id; values: Readonly<Record<string, ParameterValue>>; overrideValues: Readonly<Record<string, ParameterValue>>; instances: RuntimeInstance[]; ownedResources: { ownerInstanceId: Id; handleId: Id; resource: ResolvedOwnedResource }[]; media: EvaluatedMedia[]; dependencies: [Id, Id][] };
export type EvaluatedTransition = {
  id: Id;
  kind: 'mask' | 'audio';
  startTick: number;
  durationTicks: number;
  progress: number;
  incomingSceneId: Id;
  outgoing: { kind: 'scene'; scene: EvaluatedScene } | { kind: 'snapshot'; snapshotId: Id; capturePreviousOutput: true };
  audio: { outgoingGain: number; incomingGain: number };
};
export type EvaluatedFrame = EvaluatedScene & { cameraBasis?:Camera; editorLocalIds?:Readonly<Record<Id,Id>>; transition?: EvaluatedTransition };


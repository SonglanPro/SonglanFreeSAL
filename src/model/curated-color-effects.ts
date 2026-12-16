import type {LabDescriptor} from './lab-effects';
import cdl from '../effects/lab/color-cdl.json';
import curves from '../effects/lab/color-curves.json';
import tones from '../effects/lab/color-tones.json';
import hue from '../effects/lab/color-hue.json';
import chroma from '../effects/lab/color-chroma.json';
import mixer from '../effects/lab/color-mixer.json';
import monochrome from '../effects/lab/color-monochrome.json';
import gradient from '../effects/lab/color-gradient.json';
import replace from '../effects/lab/color-replace.json';
import highlight from '../effects/lab/color-highlight.json';

export const CURATED_COLOR_DESCRIPTORS:readonly LabDescriptor[]=[cdl,curves,tones,hue,chroma,mixer,monochrome,gradient,replace,highlight] as readonly LabDescriptor[];

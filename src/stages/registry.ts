import type { StageDef } from '../types/captcha';
import ReversePsychologyStage from './ali-kaan/ReversePsychologyStage';
import RunawayCheckboxStage from './ali-kaan/RunawayCheckboxStage';
import AbsurdGridStage from './arda/AbsurdGridStage';
import DoYouKnowHimStage from './arda/DoYouKnowHimStage';
import MicroDiffGridStage from './arda/MicroDiffGridStage';
import SabotageCountdownStage from './dogukan/SabotageCountdownStage';
import SlingshotSliderStage from './dogukan/SlingshotSliderStage';

// Challenge pool: each developer adds their stage here with a single line (Phase 2).
export const stages: StageDef[] = [
  { id: 'runaway-checkbox', title: 'Kaçan Checkbox', owner: 'ali-kaan', component: RunawayCheckboxStage },
  { id: 'reverse-psychology', title: 'Ters Psikoloji', owner: 'ali-kaan', component: ReversePsychologyStage },
  { id: 'absurd-grid', title: 'Absürt Grid', owner: 'arda', component: AbsurdGridStage },
  { id: 'micro-diff-grid', title: 'Mikro Fark', owner: 'arda', component: MicroDiffGridStage },
  { id: 'do-you-know-him', title: 'Bu Adam Kim', owner: 'arda', component: DoYouKnowHimStage },
  { id: 'sabotage-countdown', title: 'Hızlanan Geri Sayım', owner: 'dogukan', component: SabotageCountdownStage },
  { id: 'slingshot-slider', title: 'Sapan Kaydırıcı', owner: 'dogukan', component: SlingshotSliderStage },
];

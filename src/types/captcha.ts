import type { ComponentType } from 'react';

export interface StageResult {
  attempts: number;
  timeSpentMs: number;
  note?: string;
}

export interface StageProps {
  onPass: (result?: StageResult) => void;
  onFail: (reason: string, suspicionDelta?: number) => void;
  onInteraction?: () => void;
}

export interface StageDef {
  id: string;
  title: string;
  owner: 'ali-kaan' | 'arda' | 'dogukan';
  component: ComponentType<StageProps>;
}

export interface CertificateProps {
  elapsedMs: number;
  totalAttempts: number; // failed attempts so far
  suspicionScore: number; // 0-100
  onRestart: () => void; // back to the challenge loop
}

import { useRef, useState } from 'react';
import HumanityCertificate from './src/components/certificate/HumanityCertificate';
import GameShell from './src/components/layout/GameShell';
import type { ToastMessage } from './src/components/layout/Toast';
import { stages } from './src/stages/registry';

export const CERTIFICATE_EVERY = 5;

const randomStageIndex = () => Math.floor(Math.random() * stages.length);
const clampScore = (score: number) => Math.min(100, Math.max(0, score));

export default function App() {
  // runKey changes on every new challenge, so a repeated stage still remounts.
  const [{ stageIndex, runKey }, setRun] = useState(() => ({ stageIndex: randomStageIndex(), runKey: 0 }));
  const [completedCount, setCompletedCount] = useState(0);
  const [showCertificate, setShowCertificate] = useState(false);
  const [suspicionScore, setSuspicionScore] = useState(50);
  const [totalAttempts, setTotalAttempts] = useState(0);
  // A ref, not ticking state: App must not re-render stages every second.
  const startedAt = useRef(Date.now());
  const resolvedRun = useRef(-1);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const nextChallenge = () => setRun((run) => ({ stageIndex: randomStageIndex(), runKey: run.runKey + 1 }));

  // A run ends once: ignore repeated or late onPass/onFail calls from the same challenge.
  const resolveRun = () => {
    if (resolvedRun.current === runKey) return false;
    resolvedRun.current = runKey;
    return true;
  };

  const handlePass = () => {
    if (!resolveRun()) return;

    const completed = completedCount + 1;
    setCompletedCount(completed);
    setSuspicionScore((score) => clampScore(score - 5));
    if (completed % CERTIFICATE_EVERY === 0) setShowCertificate(true);
    else nextChallenge();
  };

  const handleFail = (reason: string, suspicionDelta = 10) => {
    if (!resolveRun()) return;
    setToast((previous) => ({ id: (previous?.id ?? 0) + 1, text: reason }));
    setSuspicionScore((score) => clampScore(score + suspicionDelta));
    setTotalAttempts((count) => count + 1);
    nextChallenge();
  };

  const restart = () => {
    setShowCertificate(false);
    nextChallenge();
  };

  const Stage = stages[stageIndex]?.component;

  return (
    <GameShell suspicionScore={suspicionScore} startedAt={startedAt.current} toast={toast}>
      {showCertificate ? (
        <HumanityCertificate
          elapsedMs={Date.now() - startedAt.current}
          totalAttempts={totalAttempts}
          suspicionScore={suspicionScore}
          onRestart={restart}
        />
      ) : Stage ? (
        <Stage key={runKey} onPass={handlePass} onFail={handleFail} />
      ) : (
        <p>Henüz challenge yok.</p>
      )}
    </GameShell>
  );
}

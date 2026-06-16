export interface AnalysisProgressState {
  percent: number;
  stage: string;
}

interface AnalysisProgressProps {
  progress: AnalysisProgressState;
  isActive: boolean;
}

export function AnalysisProgress({ progress, isActive }: AnalysisProgressProps) {
  const percent = Math.min(100, Math.max(0, Math.round(progress.percent)));

  return (
    <div className={`analysis-progress ${isActive ? "active" : "complete"}`} role="status" aria-live="polite">
      <div className="analysis-progress-copy">
        <span>{progress.stage}</span>
        <strong>{percent}%</strong>
      </div>
      <div className="analysis-progress-track" aria-hidden="true">
        <span style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}

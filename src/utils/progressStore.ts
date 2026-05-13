const progressMap = new Map<string, { current: number, total: number }>();

export function setProgress(jobId: string, current: number, total: number) {
  progressMap.set(jobId, { current, total });
}

export function getProgress(jobId: string) {
  const progress = progressMap.get(jobId);
  if (!progress) return null;
  
  const percentage = Math.round((progress.current / progress.total) * 100);
  const isComplete = progress.current >= progress.total;
  
  return {
    ...progress,
    percentage,
    isComplete,
    remaining: progress.total - progress.current
  };
}

export function deleteProgress(jobId: string) {
  progressMap.delete(jobId);
} 
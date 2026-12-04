import { dateLabel, useSnapshot } from "../lib/data";

export function SnapshotChip({ className = "" }: { className?: string }) {
  const { data, isPending, isError } = useSnapshot();
  let text = "Checking data snapshot";
  if (isError) text = "Data snapshot unavailable";
  else if (!isPending && data) text = `Data snapshot retrieved ${dateLabel(data.source.retrieved_utc)}`;
  return (
    <span className={`snap-chip ${className}`} title={data ? `sha256 ${data.source.metrics_sha256.slice(0, 12)}` : undefined}>
      {text}
    </span>
  );
}

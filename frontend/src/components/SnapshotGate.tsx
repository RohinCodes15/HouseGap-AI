import type { ReactNode } from "react";
import { useSnapshot } from "../lib/data";
import type { Snapshot } from "../lib/schema";
import { StateBlock } from "./StateBlock";

/** Handles loading and error for anything built from the Phase 1 snapshot. Children only see validated data. */
export function SnapshotGate({ children }: { children: (snapshot: Snapshot) => ReactNode }) {
  const query = useSnapshot();
  if (query.isPending) return <StateBlock variant="loading" title="Loading data snapshot" />;
  if (query.isError) {
    return (
      <StateBlock
        variant="error"
        title="The data snapshot could not be loaded"
        action={
          <button type="button" className="btn ghost small" onClick={() => void query.refetch()}>
            Try again
          </button>
        }
      >
        {query.error.message}. Nothing is shown in its place, because estimated numbers would be misleading.
      </StateBlock>
    );
  }
  return <>{children(query.data)}</>;
}

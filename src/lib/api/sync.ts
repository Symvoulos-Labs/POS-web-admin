import { adminGet, adminPost } from "../api";
import { fetchBranches } from "./branches";

export interface BranchSyncStatus {
  branchId: string;
  branchName: string;
  status: "ONLINE" | "OFFLINE";
  lastHeartbeat: string;
  pendingOutboxCount: number;
}

export interface DeadLetterEvent {
  id: string;
  branchId: string;
  branchName?: string;
  eventType: string;
  payload: string;
  errorMessage: string;
  failedAt: string;
  retryCount: number;
}

export interface ReplayEventRequest {
  payload?: string;
}

export async function fetchSyncStatus(): Promise<BranchSyncStatus[]> {
  const branches = await fetchBranches();
  const now = Date.now();
  return branches.map((b) => {
    const hbTime = b.lastHeartbeat ? new Date(b.lastHeartbeat).getTime() : 0;
    const isOnline = hbTime > 0 && now - hbTime <= 2 * 60 * 1000;
    return {
      branchId: b.id,
      branchName: b.name,
      status: isOnline ? "ONLINE" : "OFFLINE",
      lastHeartbeat: b.lastHeartbeat ?? b.createdAt,
      pendingOutboxCount: 0,
    };
  });
}

export function fetchDeadLetterEvents(): Promise<DeadLetterEvent[]> {
  return adminGet<DeadLetterEvent[]>("dead-letter");
}

export function replayEvent(id: string, body?: ReplayEventRequest): Promise<void> {
  return adminPost<void>(`dead-letter/${id}/replay`, body ?? {});
}

import {
  CheckCircle,
  Clock,
  Handshake,
  WarningCircle,
  XCircle,
} from "@phosphor-icons/react/ssr";
import type { Icon, IconWeight } from "@phosphor-icons/react";
import {
  ACCOUNT_STATUS_LABELS,
  ASSET_STATUS_LABELS,
  CONVERSATION_STATUS_LABELS,
} from "@/components/lib/enums";
import type { AccountStatus, AssetStatus, ConversationStatus } from "@/components/lib/types";

type Kind = "asset" | "account" | "conversation";

const ASSET_STYLES: Record<AssetStatus, string> = {
  DRAFT: "bg-status-draftBg text-status-draft",
  ACTIVE: "bg-status-activeBg text-status-active",
  PENDING: "bg-status-pendingBg text-status-pending",
  SOLD: "bg-status-soldBg text-status-sold",
  ARCHIVED: "bg-status-archivedBg text-status-archived",
};

// Icon per status (regular = neutral/informational, fill = accent/definitive state).
const ASSET_ICONS: Record<AssetStatus, { icon: Icon; weight: IconWeight }> = {
  DRAFT: { icon: Clock, weight: "regular" },
  ACTIVE: { icon: CheckCircle, weight: "fill" },
  PENDING: { icon: Clock, weight: "regular" },
  SOLD: { icon: Handshake, weight: "fill" },
  ARCHIVED: { icon: XCircle, weight: "regular" },
};

const ACCOUNT_STYLES: Record<AccountStatus, string> = {
  ACTIVE: "bg-status-activeBg text-status-active",
  SUSPENDED: "bg-status-suspendedBg text-status-suspended",
  REMOVED: "bg-status-removedBg text-status-removed",
};

const ACCOUNT_ICONS: Record<AccountStatus, { icon: Icon; weight: IconWeight }> = {
  ACTIVE: { icon: CheckCircle, weight: "fill" },
  SUSPENDED: { icon: WarningCircle, weight: "fill" },
  REMOVED: { icon: XCircle, weight: "fill" },
};

const CONVERSATION_STYLES: Record<ConversationStatus, string> = {
  OPEN: "bg-status-openBg text-status-open",
  CLOSED: "bg-status-closedBg text-status-closed",
};

const CONVERSATION_ICONS: Record<ConversationStatus, { icon: Icon; weight: IconWeight }> = {
  OPEN: { icon: CheckCircle, weight: "regular" },
  CLOSED: { icon: XCircle, weight: "regular" },
};

export function StatusBadge({ kind, status }: { kind: Kind; status: string }) {
  if (kind === "asset") {
    const s = status as AssetStatus;
    const meta = ASSET_ICONS[s];
    const StatusIcon = meta?.icon ?? WarningCircle;
    return (
      <span className={`n5-badge ${ASSET_STYLES[s] ?? "bg-surface-muted text-ink-muted"}`}>
        <StatusIcon size={12} weight={meta?.weight ?? "regular"} aria-hidden="true" />
        {ASSET_STATUS_LABELS[s] ?? status}
      </span>
    );
  }
  if (kind === "account") {
    const s = status as AccountStatus;
    const meta = ACCOUNT_ICONS[s];
    const StatusIcon = meta?.icon ?? WarningCircle;
    return (
      <span className={`n5-badge ${ACCOUNT_STYLES[s] ?? "bg-surface-muted text-ink-muted"}`}>
        <StatusIcon size={12} weight={meta?.weight ?? "regular"} aria-hidden="true" />
        {ACCOUNT_STATUS_LABELS[s] ?? status}
      </span>
    );
  }
  const s = status as ConversationStatus;
  const meta = CONVERSATION_ICONS[s];
  const StatusIcon = meta?.icon ?? WarningCircle;
  return (
    <span className={`n5-badge ${CONVERSATION_STYLES[s] ?? "bg-surface-muted text-ink-muted"}`}>
      <StatusIcon size={12} weight={meta?.weight ?? "regular"} aria-hidden="true" />
      {CONVERSATION_STATUS_LABELS[s] ?? status}
    </span>
  );
}

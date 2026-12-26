import { useMemo, useState } from "react";
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import { ArrowRight, GripVertical, Plus } from "lucide-react";
import {
  planeAdapter,
  type PlaneIssue,
  type PlaneIssueStatus,
} from "../../lib/connectors/plane";
import { useSatelliteQuery } from "../../lib/query/useSatelliteQuery";
import { useConnectorMode } from "../../kernel/useConnectorMode";
import { SatelliteWindowShell } from "./SatelliteWindowShell";

const COLUMNS: Array<{ id: PlaneIssueStatus; label: string; color: string }> = [
  { id: "backlog", label: "Backlog", color: "#94A3B8" },
  { id: "in_progress", label: "In Progress", color: "#0A84FF" },
  { id: "review", label: "Review", color: "#FF9F0A" },
  { id: "done", label: "Done", color: "#30D158" },
];

const NEXT_STATUS: Record<PlaneIssueStatus, PlaneIssueStatus> = {
  backlog: "in_progress",
  in_progress: "review",
  review: "done",
  done: "backlog",
};

interface IssueCardViewProps {
  issue: PlaneIssue;
  onAdvance?: (issue: PlaneIssue) => void;
  isOverlay?: boolean;
}

function IssueCardView({ issue, onAdvance, isOverlay = false }: IssueCardViewProps) {
  return (
    <div
      className="rounded-xl p-2.5 space-y-2 select-none"
      style={{
        background: "var(--kore-surface-2)",
        border: isOverlay
          ? "1px solid var(--kore-accent)"
          : "1px solid var(--kore-border)",
        boxShadow: isOverlay ? "0 14px 28px rgba(0, 0, 0, 0.35)" : undefined,
      }}
    >
      <div className="flex items-center justify-between gap-1 text-[10px]">
        <span
          className="inline-flex items-center gap-1 font-mono font-medium"
          style={{ color: "var(--kore-text-muted)" }}
        >
          <GripVertical size={11} className="opacity-60" />
          {issue.key}
        </span>
        <span
          className="rounded px-1.5 py-0.5 font-semibold uppercase text-[9px]"
          style={{
            background:
              issue.priority === "urgent"
                ? "rgba(255, 69, 58, 0.16)"
                : issue.priority === "high"
                  ? "rgba(255, 159, 10, 0.16)"
                  : "var(--kore-surface-3)",
            color:
              issue.priority === "urgent"
                ? "var(--kore-danger)"
                : issue.priority === "high"
                  ? "var(--kore-warning)"
                  : "var(--kore-text-secondary)",
          }}
        >
          {issue.priority}
        </span>
      </div>

      <div className="text-[12px] font-medium leading-snug">{issue.title}</div>

      <div className="flex items-center justify-between gap-1 pt-0.5">
        <span
          className="kore-tabular text-[10px]"
          style={{ color: "var(--kore-text-secondary)" }}
        >
          {issue.assignee} · {issue.points}pt
        </span>
        {onAdvance && (
          <button
            type="button"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={() => onAdvance(issue)}
            className="inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 text-[10px] font-medium hover:bg-white/10 cursor-pointer"
            style={{
              background: "var(--kore-surface-3)",
              color: "var(--kore-accent)",
            }}
            title={`Move to ${NEXT_STATUS[issue.status].replace("_", " ")}`}
          >
            <span>Move</span>
            <ArrowRight size={10} />
          </button>
        )}
      </div>
    </div>
  );
}

function DraggableIssueCard({
  issue,
  onAdvance,
}: {
  issue: PlaneIssue;
  onAdvance: (issue: PlaneIssue) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: issue.id,
  });

  const style = {
    transform: CSS.Translate.toString(transform),
    opacity: isDragging ? 0.35 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...listeners}
      {...attributes}
      className="cursor-grab active:cursor-grabbing touch-none"
    >
      <IssueCardView issue={issue} onAdvance={onAdvance} />
    </div>
  );
}

function KanbanColumn({
  col,
  issues,
  onAdvance,
}: {
  col: { id: PlaneIssueStatus; label: string; color: string };
  issues: PlaneIssue[];
  onAdvance: (issue: PlaneIssue) => void;
}) {
  const { isOver, setNodeRef } = useDroppable({ id: col.id });

  return (
    <div
      ref={setNodeRef}
      className="rounded-xl p-2.5 space-y-2 flex flex-col min-h-[160px] transition-colors"
      style={{
        background: isOver ? "var(--kore-accent-soft)" : "var(--kore-surface-1)",
        border: isOver
          ? "1px dashed var(--kore-accent)"
          : "1px solid var(--kore-border)",
      }}
    >
      <div className="flex items-center justify-between px-1">
        <div className="flex items-center gap-1.5 text-[11px] font-semibold">
          <span className="h-2 w-2 rounded-full" style={{ background: col.color }} />
          <span>{col.label}</span>
        </div>
        <span
          className="kore-tabular text-[10px] rounded px-1.5 py-0.5"
          style={{
            background: "var(--kore-surface-2)",
            color: "var(--kore-text-muted)",
          }}
        >
          {issues.length}
        </span>
      </div>

      <div className="space-y-2 flex-1">
        {issues.map((issue) => (
          <DraggableIssueCard
            key={issue.id}
            issue={issue}
            onAdvance={onAdvance}
          />
        ))}
      </div>
    </div>
  );
}

export function PlaneProjectsApp() {
  const endpoint = useConnectorMode((s) => s.getEndpoint("plane"));
  const { data: snapshot, status, asOf, warning, isFetching, refetch } = useSatelliteQuery(
    planeAdapter,
    "plane",
  );

  const [statusOverrides, setStatusOverrides] = useState<Record<string, PlaneIssueStatus>>({});
  const [addedIssues, setAddedIssues] = useState<PlaneIssue[]>([]);
  const [activeDragId, setActiveDragId] = useState<string | null>(null);
  const [newTitle, setNewTitle] = useState("");
  const [newAssignee, setNewAssignee] = useState("Alex");

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor),
  );

  const issues = useMemo(() => {
    const base = [...addedIssues, ...(snapshot?.issues ?? [])];
    return base.map((issue) => ({
      ...issue,
      status: statusOverrides[issue.id] ?? issue.status,
    }));
  }, [snapshot, addedIssues, statusOverrides]);

  const activeDragIssue = useMemo(
    () => (activeDragId ? issues.find((i) => i.id === activeDragId) ?? null : null),
    [activeDragId, issues],
  );

  const { totalPoints, completedPoints } = useMemo(() => {
    const total = issues.reduce((sum, i) => sum + i.points, 0);
    const done = issues
      .filter((i) => i.status === "done")
      .reduce((sum, i) => sum + i.points, 0);
    return { totalPoints: total, completedPoints: done };
  }, [issues]);

  const progressPct = totalPoints > 0 ? Math.round((completedPoints / totalPoints) * 100) : 0;

  const handleAdvanceStatus = (issue: PlaneIssue) => {
    setStatusOverrides((prev) => ({
      ...prev,
      [issue.id]: NEXT_STATUS[issue.status],
    }));
  };

  const handleDragStart = (event: DragStartEvent) => {
    setActiveDragId(String(event.active.id));
  };

  const handleDragEnd = (event: DragEndEvent) => {
    setActiveDragId(null);
    const overId = event.over?.id;
    if (!overId) return;
    const targetCol = COLUMNS.find((c) => c.id === overId);
    if (!targetCol) return;
    const issueId = String(event.active.id);
    setStatusOverrides((prev) => ({
      ...prev,
      [issueId]: targetCol.id,
    }));
  };

  const handleAddIssue = () => {
    if (!newTitle.trim()) return;
    const nextNum = 147 + addedIssues.length;
    setAddedIssues((prev) => [
      {
        id: `pl-local-${Date.now()}`,
        key: `KORE-${nextNum}`,
        title: newTitle.trim(),
        status: "backlog",
        priority: "medium",
        assignee: newAssignee.trim() || "Alex",
        points: 2,
        label: "Shared",
      },
      ...prev,
    ]);
    setNewTitle("");
  };

  return (
    <SatelliteWindowShell
      icon="kanban"
      accentColor="#8B5CF6"
      title="Plane Projects"
      subtitle={`${snapshot?.workspaceName ?? "Shared Workspace"} · ${snapshot?.cycleName ?? "Active Sprint"} (Drag cards across columns)`}
      status={status}
      asOf={asOf}
      originalAppUrl={endpoint || "http://localhost:8085"}
      onRefresh={() => void refetch()}
      isFetching={isFetching}
      warning={warning}
    >
      <div className="p-4 space-y-4">
        {/* Sprint Progress + Quick Issue Creation */}
        <div
          className="rounded-xl p-3.5 space-y-3"
          style={{
            background: "var(--kore-surface-2)",
            border: "1px solid var(--kore-border)",
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-[13px] font-semibold">
                {snapshot?.cycleName ?? "Active Sprint"}
              </div>
              <div className="kore-tabular text-[11px]" style={{ color: "var(--kore-text-muted)" }}>
                {snapshot?.startDate} → {snapshot?.endDate} · {completedPoints} / {totalPoints} pts
                completed
              </div>
            </div>
            <span
              className="kore-tabular rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
              style={{
                background: "rgba(139, 92, 246, 0.18)",
                color: "#C4B5FD",
              }}
            >
              {progressPct}% Sprint Done
            </span>
          </div>

          <div
            className="h-1.5 rounded-full overflow-hidden"
            style={{ background: "var(--kore-surface-3)" }}
          >
            <div
              className="h-full rounded-full transition-all duration-200"
              style={{ width: `${progressPct}%`, background: "#8B5CF6" }}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <input
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleAddIssue();
              }}
              placeholder="Add shared sprint issue..."
              className="flex-1 min-w-[180px] rounded-lg px-2.5 py-1.5 text-[11px] outline-none"
              style={{
                background: "var(--kore-surface-1)",
                border: "1px solid var(--kore-border)",
              }}
            />
            <select
              value={newAssignee}
              onChange={(e) => setNewAssignee(e.target.value)}
              aria-label="Assignee"
              className="rounded-lg px-2.5 py-1.5 text-[11px] outline-none"
              style={{
                background: "var(--kore-surface-1)",
                border: "1px solid var(--kore-border)",
              }}
            >
              <option value="Alex">Alex</option>
              <option value="Linh">Linh</option>
            </select>
            <button
              type="button"
              onClick={handleAddIssue}
              disabled={!newTitle.trim()}
              className="inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-[11px] font-medium text-white cursor-pointer disabled:opacity-40"
              style={{ background: "var(--kore-accent)" }}
            >
              <Plus size={12} />
              <span>Add Issue</span>
            </button>
          </div>
        </div>

        {/* 4-Column Tactile Drag-and-Drop Kanban Board */}
        <DndContext
          sensors={sensors}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {COLUMNS.map((col) => (
              <KanbanColumn
                key={col.id}
                col={col}
                issues={issues.filter((i) => i.status === col.id)}
                onAdvance={handleAdvanceStatus}
              />
            ))}
          </div>

          <DragOverlay>
            {activeDragIssue ? (
              <IssueCardView issue={activeDragIssue} isOverlay />
            ) : null}
          </DragOverlay>
        </DndContext>
      </div>
    </SatelliteWindowShell>
  );
}

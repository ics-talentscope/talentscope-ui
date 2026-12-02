"use client";

import React, { useEffect, useState, useRef, useMemo, useCallback } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CenteredPageLoading, PageLoadingSkeleton, ScreeningTableSkeleton, Skeleton } from "@/components/ui/skeleton";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faClipboardList,
  faUsers,
  faUserCheck,
  faUserXmark,
  faGraduationCap,
  faEnvelope,
  faGear,
  faPercent,
  faRotateLeft,
  faSliders,
  faChartLine,
  faHandshake,
  faCircleUser,
  faLink,
  faIdBadge,
  faBriefcase,
  faBuilding,
  faAward,
  faUserTie,
  faLocationDot,
  faAddressCard,
  faSitemap,
} from "@fortawesome/free-solid-svg-icons";
import {
  Loader2,
  ArrowLeft,
  ArrowRight,
  FileText,
  ClipboardList,
  Eye,
  Download,
  Play,
  Sparkles,
  Upload,
  Trash2,
  CheckCircle2,
  XCircle,
  RefreshCcw,
  AlertCircle,
  HelpCircle,
  Video,
  Mail,
  X,
  Users,
  Settings,
  Activity,
  ShieldAlert,
  ChevronDown,
  ChevronUp,
  Edit2,
  Pin,
  Layers,
  KeyRound,
  Check,
  Percent,
  Search,
  UserCheck,
  UserX,
  GraduationCap,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import dynamic from "next/dynamic";
import { formatPortalTimestamp } from "@/lib/portal-format";
const SystemMonitor = dynamic(() => import("@/components/admin/monitor/SystemMonitor"), { ssr: false });
const AdminResumeDetails = dynamic(() => import("@/components/AdminResumeDetails").then(mod => mod.AdminResumeDetails), {
  ssr: false,
  loading: () => (
    <div className="fixed inset-0 z-50 bg-indigo-900/60 backdrop-blur-sm flex items-center justify-center p-6">
      <div className="bg-card p-6 rounded-3xl w-full max-w-md skeleton-screen space-y-4" role="status" aria-label="Loading analysis details">
        <Skeleton className="h-5 w-40" />
        <Skeleton className="h-3 w-full" />
        <Skeleton className="h-3 w-5/6" />
        <Skeleton className="h-24 w-full rounded-2xl" />
        <div className="flex gap-2">
          <Skeleton className="h-3 w-16" />
          <Skeleton className="h-3 w-20" />
          <Skeleton className="h-3 w-12" />
        </div>
      </div>
    </div>
  )
});
import ThemeToggle from "@/components/ThemeToggle";
import PlyrVideoPlayer from "@/components/PlyrVideoPlayer";
import {
  getPortalTestStatusBadgeClass,
  getPortalTestStatusLabel,
  mapBackendTestStatus,
  matchesPortalTestStatusFilter,
  PORTAL_TEST_STATUS_FILTER_OPTIONS,
  type PortalTestStatusFilter,
  formatPortalScore,
  portalScorePercent,
  portalScoreColorClass,
} from "@/lib/portal-test-status";
import { formatProductDisplayName } from "@/lib/product-display-name";
import { getPortalPrimaryProctoring } from "@/lib/portal-proctor-display";
import { calculateSkillMatch, candidateMatchText, compareMatchRank, compileJdForMatch, decisionFromScore, employeeMatchText, extractJdMandatorySkills, extractJdPrimarySkills, profileExperienceYears, QUALIFIED_COVERAGE_PERCENT, scoreOverrideForJd, type SkillBreakdownItem, type ScoreParts } from "@/lib/skill-match";
import {
  ADMIN_SESSION_EXPIRED_EVENT,
  accessFlagsFromPayload,
  clearAdminAccessFlags,
  readAdminAccessFlags,
  storeAdminAccessFlags,
  type AdminAccessFlags,
} from "@/lib/admin-accounts";
import { AdminAccessManager } from "@/components/admin/AdminAccessManager";
import { EmployeePortalManager } from "@/components/admin/EmployeePortalManager";
import { SlalomBootcampManager, BOOTCAMP_DATA_CHANGED_EVENT } from "@/components/admin/SlalomBootcampManager";
import { QuickSearchModal } from "@/components/admin/QuickSearchModal";
import { isPortalMappingFileName } from "@/lib/portal-mapping-file";

function portalEmployeeName(account: { full_name?: string | null; employee_id?: string | null }): string {
  const name = account.full_name?.trim();
  if (name) return name;
  return account.employee_id?.trim() || "—";
}

function portalEmployeeId(account: { employee_id?: string | null }): string {
  return account.employee_id?.trim() || "—";
}

function normalizeEmployeeId(value: unknown): string {
  return String(value || "").trim().replace(/^(\d+)\.0+$/, "$1").toLowerCase();
}

function isArchivedPortalTest(test: { topicId?: string | null }): boolean {
  return String(test.topicId ?? "").startsWith("resource-product-assessment-history");
}

const CORP_POOL_EARLIER_BATCH = "__earlier__";
const ADMIN_LIST_PAGE_SIZES = [25, 50, 75, 100] as const;
const DEFAULT_ADMIN_LIST_PAGE_SIZE = ADMIN_LIST_PAGE_SIZES[0];

function getPageItems<T>(items: T[], page: number, pageSize: number): T[] {
  const pageCount = Math.max(1, Math.ceil(items.length / pageSize));
  const safePage = Math.min(Math.max(page, 1), pageCount);
  const start = (safePage - 1) * pageSize;
  return items.slice(start, start + pageSize);
}

function AdminListPagination({
  page,
  total,
  pageSize,
  onPageChange,
  onPageSizeChange,
}: {
  page: number;
  total: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
}) {
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const currentPage = Math.min(Math.max(page, 1), pageCount);
  const firstItem = total === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const lastItem = Math.min(currentPage * pageSize, total);

  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between text-xs text-muted-foreground">
      <span>
        Showing {firstItem}–{lastItem} of {total}
      </span>
      <div className="flex items-center gap-3">
        <label className="flex items-center gap-1.5 whitespace-nowrap font-semibold">
          Rows per page
          <select
            value={pageSize}
            onChange={(event) => onPageSizeChange(Number(event.target.value))}
            className="h-8 rounded-lg border border-border bg-background px-2 text-xs text-foreground"
            aria-label="Rows per page"
          >
            {ADMIN_LIST_PAGE_SIZES.map((size) => (
              <option key={size} value={size}>{size}</option>
            ))}
          </select>
        </label>
        <nav className="flex items-center gap-2" aria-label="List pagination">
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={currentPage === 1}
            onClick={() => onPageChange(currentPage - 1)}
            className="h-8 rounded-lg px-2.5 text-xs"
          >
            Previous
          </Button>
          <span aria-live="polite">
            Page {currentPage} of {pageCount}
          </span>
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={currentPage === pageCount}
            onClick={() => onPageChange(currentPage + 1)}
            className="h-8 rounded-lg px-2.5 text-xs"
          >
            Next
          </Button>
        </nav>
      </div>
    </div>
  );
}

// macOS file pickers grey out files whose type isn't listed, so give MIME types alongside extensions.
const FILE_TYPES = {
  pdf: ".pdf,application/pdf",
  word: ".doc,.docx,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xlsx: ".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  xls: ".xls,application/vnd.ms-excel",
  csv: ".csv,text/csv,text/comma-separated-values,application/csv",
  zip: ".zip,application/zip,application/x-zip-compressed",
  txt: ".txt,text/plain",
  html: ".html,.htm,text/html",
};

function acceptTypes(...kinds: Array<keyof typeof FILE_TYPES>): string {
  return kinds.map((k) => FILE_TYPES[k]).join(",");
}

function uploadGroupKey(item: {
  upload_batch?: string;
  uploadBatch?: string;
  uploaded_at?: string;
  createdAt?: string;
}): string {
  const stamped = String(item.upload_batch || item.uploadBatch || item.uploaded_at || "").trim();
  if (stamped) return stamped;
  const created = String(item.createdAt || "").trim();
  if (created) {
    const day = requirementCreatedDayKey(created);
    if (day) return `day:${day}`;
  }
  return CORP_POOL_EARLIER_BATCH;
}

function formatDayKeyLabel(dayKey: string): string {
  const [y, m, d] = dayKey.split("-").map(Number);
  if (!y || !m || !d) return dayKey;
  return new Date(y, m - 1, d, 12).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function formatCorpPoolBatchDay(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function formatCorpPoolBatchTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleTimeString("en-IN", {
    timeZone: "Asia/Kolkata",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

function uploadGroupDayLabel(key: string): string {
  if (key === CORP_POOL_EARLIER_BATCH) {
    return formatCorpPoolBatchDay(new Date().toISOString()) || formatDayKeyLabel(
      new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" })
    );
  }
  if (key.startsWith("day:")) return formatDayKeyLabel(key.slice(4));
  return formatCorpPoolBatchDay(key) || formatCorpPoolBatchDay(new Date().toISOString());
}

function uploadGroupSortTime(key: string): number {
  if (key === CORP_POOL_EARLIER_BATCH) return 0;
  if (key.startsWith("day:")) return new Date(`${key.slice(4)}T00:00:00`).getTime();
  const time = new Date(key).getTime();
  return Number.isNaN(time) ? 0 : time;
}

function labelUploadGroups(keys: string[]): Map<string, string> {
  const dayHits = new Map<string, number>();
  for (const key of keys) {
    const day = uploadGroupDayLabel(key);
    dayHits.set(day, (dayHits.get(day) || 0) + 1);
  }
  const labels = new Map<string, string>();
  for (const key of keys) {
    const day = uploadGroupDayLabel(key);
    const time = key === CORP_POOL_EARLIER_BATCH || key.startsWith("day:")
      ? ""
      : formatCorpPoolBatchTime(key);
    labels.set(key, (dayHits.get(day) || 0) > 1 && time ? `${day} · ${time}` : day);
  }
  return labels;
}

function toggleIdGroup(selected: string[], groupIds: string[]): string[] {
  const allSelected = groupIds.length > 0 && groupIds.every((id) => selected.includes(id));
  if (allSelected) return selected.filter((id) => !groupIds.includes(id));
  return Array.from(new Set([...selected, ...groupIds]));
}

function UploadDateHeaderRow({
  label,
  colSpan,
  showDivider,
  groupIds,
  selectedIds,
  onToggleGroup,
  tinted,
}: {
  label: string;
  colSpan: number;
  showDivider: boolean;
  groupIds: string[];
  selectedIds: string[];
  onToggleGroup: () => void;
  tinted?: boolean;
}) {
  const allSelected = groupIds.length > 0 && groupIds.every((id) => selectedIds.includes(id));
  const someSelected = groupIds.some((id) => selectedIds.includes(id));
  return (
    <>
      {showDivider && (
        <tr>
          <td colSpan={colSpan} className="p-0">
            <div className="h-px bg-slate-300 dark:bg-slate-600" />
          </td>
        </tr>
      )}
      <tr className={tinted ? "bg-sky-50/80 dark:bg-sky-950/30" : undefined}>
        <td colSpan={colSpan} className="px-3 py-3">
          <label className="inline-flex items-center gap-2 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={allSelected}
              ref={(el) => {
                if (el) el.indeterminate = someSelected && !allSelected;
              }}
              onChange={onToggleGroup}
              className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 border-slate-300 dark:border-slate-700 cursor-pointer"
              title={`Select everyone under ${label}`}
              aria-label={`Select all under ${label}`}
            />
            <span className={`text-[11px] font-medium ${
              tinted
                ? "text-sky-700 dark:text-sky-300 font-semibold"
                : "text-slate-400 dark:text-slate-500"
            }`}>
              {label}
            </span>
          </label>
        </td>
      </tr>
    </>
  );
}

function personSkillChips(emp: { skills?: string | null; matchingSkills?: string[] | null }): string[] {
  const fromSkills = String(emp.skills || "")
    .split(/[,;|/]+/)
    .map((skill) => skill.replace(/\s+/g, " ").trim())
    .filter((skill) => {
      if (skill.length < 2 || skill.length > 32) return false;
      if (skill.toLowerCase() === "none listed") return false;
      if (/^\d+\s*of\s*\d+$/i.test(skill)) return false;
      if (!/[A-Za-z]{2,}/.test(skill)) return false;
      if (/[^\x20-\x7E]/.test(skill)) return false;
      return true;
    });
  const seen = new Set<string>();
  const unique: string[] = [];
  for (const skill of fromSkills) {
    const key = skill.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    unique.push(skill);
  }
  if (unique.length) return unique;
  return (Array.isArray(emp.matchingSkills) ? emp.matchingSkills : []).filter(
    (skill) => typeof skill === "string" && skill.length >= 2 && skill.length <= 32 && /[A-Za-z]{2,}/.test(skill)
  );
}

function outboxStatusBadge(status?: string | null): { label: string; className: string } {
  const raw = (status || "").toLowerCase();
  if (raw === "sent") {
    return { label: "Sent", className: "bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border-0" };
  }
  if (raw.includes("failed")) {
    return { label: "Send failed", className: "bg-rose-100 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border-0" };
  }
  return { label: "Simulated", className: "bg-secondary text-primary border-0" };
}

function skillMatchBadge(item: Pick<SkillBreakdownItem, "status" | "scoring">): { label: string; className: string } {
  if (!item.scoring && item.status !== "missing") {
    return { label: "Present", className: "bg-slate-200/80 dark:bg-slate-700 text-slate-700 dark:text-slate-200" };
  }
  if (!item.scoring) {
    return { label: "Not scored", className: "bg-slate-100 dark:bg-slate-800 text-slate-500" };
  }
  if (item.status === "strong") {
    return { label: "Strong", className: "bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300" };
  }
  if (item.status === "solid") {
    return { label: "Match", className: "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300" };
  }
  if (item.status === "weak") {
    return { label: "Weak", className: "bg-amber-100 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300" };
  }
  return { label: "Missing", className: "bg-rose-100 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300" };
}

function ScorePartRow({
  label,
  points,
  max,
  hint,
}: {
  label: string;
  points: number;
  max: number;
  hint?: string;
}) {
  const pct = max > 0 ? Math.min(100, (points / max) * 100) : 0;
  return (
    <div className="space-y-1">
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">{label}</span>
        <span className="text-[10px] font-bold text-slate-600 dark:text-slate-300">
          {points}/{max} pts{hint ? ` · ${hint}` : ""}
        </span>
      </div>
      <div className="h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
        <div className="h-full rounded-full bg-indigo-500 dark:bg-indigo-400" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

function portalPrimaryCompletedAt(account: {
  test_status?: string | null;
  test_id?: string | null;
  completed_at?: string | null;
  tests?: Array<{ id: string; status?: string; completedAt?: string | null }>;
}): string | null {
  if (account.test_status !== "completed") return null;
  if (account.completed_at) return account.completed_at;
  const primary =
    account.tests?.find((t) => t.id === account.test_id && t.status === "completed") ??
    account.tests?.find((t) => t.status === "completed");
  return primary?.completedAt ?? null;
}

function portalTestTitle(title: string | null | undefined): string {
  return String(title || "").replace(/\s+\(previous(?: attempt)?\)$/i, "").trim();
}

function formatPortalCompletedAt(value: string | null | undefined): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

/** Local calendar day key (YYYY-MM-DD) for Completed On filtering. */
function portalCompletedDayKey(value: string | null | undefined): string | null {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return portalDayKeyFromDate(date);
}

function portalDayKeyFromDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function portalParseDayKey(dayKey: string): Date {
  return new Date(`${dayKey}T12:00:00`);
}

/** Monday (local) of the week that contains `date`. Weeks are Mon–Sun. */
function portalStartOfWeekMonday(date: Date): Date {
  const local = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const day = local.getDay(); // 0=Sun ... 6=Sat
  const diff = day === 0 ? -6 : 1 - day;
  local.setDate(local.getDate() + diff);
  return local;
}

function portalAddDays(date: Date, days: number): Date {
  const next = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  next.setDate(next.getDate() + days);
  return next;
}

function portalWeekStartKeyForDay(dayKey: string): string {
  return portalDayKeyFromDate(portalStartOfWeekMonday(portalParseDayKey(dayKey)));
}

function portalWeekEndKey(weekStartKey: string): string {
  return portalDayKeyFromDate(portalAddDays(portalParseDayKey(weekStartKey), 6));
}

/** Display like "Aug 12, 2026" from a YYYY-MM-DD key. */
function formatPortalCompletedDayLabel(dayKey: string): string {
  const date = portalParseDayKey(dayKey);
  if (Number.isNaN(date.getTime())) return dayKey;
  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

/** Display like "Aug 3 - Aug 9" for a Mon–Sun week start key. */
function formatPortalWeekRangeShort(weekStartKey: string): string {
  const start = portalParseDayKey(weekStartKey);
  const end = portalParseDayKey(portalWeekEndKey(weekStartKey));
  const startLabel = start.toLocaleDateString(undefined, { month: "short", day: "numeric" });
  const endLabel = end.toLocaleDateString(undefined, { month: "short", day: "numeric" });
  return `${startLabel} - ${endLabel}`;
}

type PortalCompletedFilterOption = {
  value: string;
  label: string;
};

type PortalCompletedOlderWeek = {
  weekStartKey: string;
  weekFilterValue: string;
  label: string;
  dayKeys: string[];
  dayOptions: PortalCompletedFilterOption[];
};

type PortalCompletedFilterModel = {
  currentWeekOptions: PortalCompletedFilterOption[];
  lastWeekOptions: PortalCompletedFilterOption[];
  lastWeekDayKeys: string[];
  olderWeeks: PortalCompletedOlderWeek[];
};

type PortalCompletedDateMenu =
  | { type: "root" }
  | { type: "last-week" }
  | { type: "week"; weekStartKey: string };

const PORTAL_LAST_WEEK_FILTER = "last-week";
const PORTAL_WEEK_FILTER_PREFIX = "week:";

function buildPortalCompletedFilterModel(
  dayKeys: string[],
  now: Date = new Date()
): PortalCompletedFilterModel {
  const currentWeekStart = portalStartOfWeekMonday(now);
  const currentWeekStartKey = portalDayKeyFromDate(currentWeekStart);
  const lastWeekStartKey = portalDayKeyFromDate(portalAddDays(currentWeekStart, -7));

  const byWeek = new Map<string, string[]>();
  for (const dayKey of dayKeys) {
    const weekStartKey = portalWeekStartKeyForDay(dayKey);
    const list = byWeek.get(weekStartKey) ?? [];
    list.push(dayKey);
    byWeek.set(weekStartKey, list);
  }

  const toDayOptions = (days: string[] | undefined): PortalCompletedFilterOption[] =>
    [...(days ?? [])]
      .sort((a, b) => b.localeCompare(a))
      .map((dayKey) => ({
        value: dayKey,
        label: formatPortalCompletedDayLabel(dayKey),
      }));

  const currentWeekOptions = toDayOptions(byWeek.get(currentWeekStartKey));
  const lastWeekDayKeys = [...(byWeek.get(lastWeekStartKey) ?? [])].sort((a, b) =>
    b.localeCompare(a)
  );
  const lastWeekOptions = toDayOptions(lastWeekDayKeys);

  const olderWeeks: PortalCompletedOlderWeek[] = Array.from(byWeek.keys())
    .filter((weekStartKey) => weekStartKey < lastWeekStartKey)
    .sort((a, b) => b.localeCompare(a))
    .map((weekStartKey) => {
      const weekDayKeys = [...(byWeek.get(weekStartKey) ?? [])].sort((a, b) =>
        b.localeCompare(a)
      );
      return {
        weekStartKey,
        weekFilterValue: `${PORTAL_WEEK_FILTER_PREFIX}${weekStartKey}`,
        label: `Week (${formatPortalWeekRangeShort(weekStartKey)})`,
        dayKeys: weekDayKeys,
        dayOptions: toDayOptions(weekDayKeys),
      };
    });

  return {
    currentWeekOptions,
    lastWeekOptions,
    lastWeekDayKeys,
    olderWeeks,
  };
}

function matchesPortalCompletedDateFilter(
  dayKey: string | null,
  filter: string,
  now: Date = new Date()
): boolean {
  if (filter === "all") return true;
  if (!dayKey) return false;

  if (filter === PORTAL_LAST_WEEK_FILTER) {
    const currentWeekStart = portalStartOfWeekMonday(now);
    const lastWeekStartKey = portalDayKeyFromDate(portalAddDays(currentWeekStart, -7));
    return portalWeekStartKeyForDay(dayKey) === lastWeekStartKey;
  }

  if (filter.startsWith(PORTAL_WEEK_FILTER_PREFIX)) {
    const weekStartKey = filter.slice(PORTAL_WEEK_FILTER_PREFIX.length);
    return portalWeekStartKeyForDay(dayKey) === weekStartKey;
  }

  return dayKey === filter;
}

function isPortalLastWeekFilterValue(
  filter: string,
  lastWeekDayKeys: string[]
): boolean {
  return filter === PORTAL_LAST_WEEK_FILTER || lastWeekDayKeys.includes(filter);
}

function findPortalOlderWeekForFilter(
  filter: string,
  olderWeeks: PortalCompletedOlderWeek[]
): PortalCompletedOlderWeek | null {
  if (filter.startsWith(PORTAL_WEEK_FILTER_PREFIX)) {
    const weekStartKey = filter.slice(PORTAL_WEEK_FILTER_PREFIX.length);
    return olderWeeks.find((week) => week.weekStartKey === weekStartKey) ?? null;
  }
  return olderWeeks.find((week) => week.dayKeys.includes(filter)) ?? null;
}

function getPortalCompletedDateMenuForFilter(
  filter: string,
  model: PortalCompletedFilterModel
): PortalCompletedDateMenu {
  if (isPortalLastWeekFilterValue(filter, model.lastWeekDayKeys)) {
    return { type: "last-week" };
  }
  const olderWeek = findPortalOlderWeekForFilter(filter, model.olderWeeks);
  if (olderWeek) {
    return { type: "week", weekStartKey: olderWeek.weekStartKey };
  }
  return { type: "root" };
}

function formatPortalCompletedFilterButtonLabel(filter: string): string {
  if (filter === "all") return "Completed On: All";
  if (filter === PORTAL_LAST_WEEK_FILTER) return "Completed On: Last Week";
  if (filter.startsWith(PORTAL_WEEK_FILTER_PREFIX)) {
    const weekStartKey = filter.slice(PORTAL_WEEK_FILTER_PREFIX.length);
    return `Completed On: Week (${formatPortalWeekRangeShort(weekStartKey)})`;
  }
  return `Completed On: ${formatPortalCompletedDayLabel(filter)}`;
}

function portalVideoTest(account: {
  test_id?: string | null;
  test_status?: string | null;
  tests?: Array<{
    id: string;
    videoUrl?: string | null;
    status?: string;
    hasRecording?: boolean;
    proctoring?: { videoUploaded?: boolean } | null;
  }>;
}): { testId: string; hasVideo: boolean } | null {
  const recordingReady = (test: {
    status?: string;
    hasRecording?: boolean;
    videoUrl?: string | null;
    proctoring?: { videoUploaded?: boolean } | null;
  }) =>
    test.status === "completed" &&
    Boolean(test.hasRecording || test.proctoring?.videoUploaded || test.videoUrl);

  const completedWithVideo = account.tests?.find(recordingReady);
  if (completedWithVideo) {
    return { testId: completedWithVideo.id, hasVideo: true };
  }

  if (account.test_status === "completed" && account.test_id) {
    const primary = account.tests?.find((t) => t.id === account.test_id);
    if (primary && recordingReady(primary)) {
      return { testId: primary.id, hasVideo: true };
    }
  }

  if (account.test_id) return { testId: account.test_id, hasVideo: false };
  return null;
}

function sanitizeDownloadPart(value: string): string {
  return String(value || "")
    .trim()
    .replace(/[<>:"/\\|?*\x00-\x1F]/g, "")
    .replace(/\s+/g, "_")
    .replace(/_+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 80);
}

function portalVideoFileName(employeeId: string, employeeName: string): string {
  const idPart = sanitizeDownloadPart(employeeId) || "employee";
  const namePart = sanitizeDownloadPart(employeeName);
  return namePart ? `${idPart}-${namePart}.webm` : `${idPart}.webm`;
}

const inflightGets = new Map<string, Promise<Response>>();
const CLIENT_ID =
  typeof window !== "undefined" && typeof window.crypto?.randomUUID === "function"
    ? window.crypto.randomUUID()
    : `c${Math.random().toString(36).slice(2)}`;

function adminFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const method = (init?.method || "GET").toUpperCase();
  if (method === "GET" && !init?.body && !init?.signal && typeof input === "string") {
    const key = input;
    const shared = inflightGets.get(key);
    if (shared) return shared.then((res) => res.clone());
    const request = adminFetchNow(input, init).finally(() => {
      if (inflightGets.get(key) === request) inflightGets.delete(key);
    });
    inflightGets.set(key, request);
    return request.then((res) => res.clone());
  }
  return adminFetchNow(input, init);
}

function adminFetchNow(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const token = typeof window !== "undefined" ? window.sessionStorage.getItem("admin_token") : null;
  const headersObj: Record<string, string> = {};

  if (init?.headers) {
    if (init.headers instanceof Headers) {
      init.headers.forEach((value, key) => {
        headersObj[key] = value;
      });
    } else if (Array.isArray(init.headers)) {
      init.headers.forEach(([key, value]) => {
        headersObj[key] = value;
      });
    } else {
      Object.assign(headersObj, init.headers);
    }
  }

  if (token) {
    headersObj["Authorization"] = `Bearer ${token}`;
  }
  headersObj["X-Client-Id"] = CLIENT_ID;

  // Remove Content-Type for FormData requests so browser can set boundary automatically
  if (init?.body && typeof init.body !== "string" && !(init.body instanceof URLSearchParams)) {
    delete headersObj["Content-Type"];
  }

  return window.fetch(input, {
    ...init,
    headers: headersObj,
  }).then((res) => {
    if (
      res.status === 401 &&
      token &&
      typeof window !== "undefined" &&
      window.sessionStorage.getItem("admin_token") === token
    ) {
      window.dispatchEvent(new Event(ADMIN_SESSION_EXPIRED_EVENT));
    }
    return res;
  });
}

const fetch = adminFetch;

function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchWithTimeout(input: string, ms: number, label: string): Promise<Response | null> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), ms);
  try {
    return await adminFetch(input, { signal: controller.signal });
  } catch (err) {
    console.warn(`[admin] ${label} failed/timed out after ${ms}ms`, err);
    return null;
  } finally {
    window.clearTimeout(timer);
  }
}

const inflightJson = new Map<string, Promise<any | null>>();

function fetchJsonWithRetry(
  url: string,
  opts: { timeoutMs: number; retries?: number; label: string }
): Promise<any | null> {
  const shared = inflightJson.get(url);
  if (shared) return shared;
  const request = fetchJsonWithRetryOnce(url, opts).finally(() => {
    if (inflightJson.get(url) === request) inflightJson.delete(url);
  });
  inflightJson.set(url, request);
  return request;
}

async function fetchJsonWithRetryOnce(
  url: string,
  opts: { timeoutMs: number; retries?: number; label: string }
): Promise<any | null> {
  const retries = opts.retries ?? 2;
  for (let attempt = 1; attempt <= retries + 1; attempt++) {
    const res = await fetchWithTimeout(url, opts.timeoutMs, `${opts.label}#${attempt}`);
    if (res?.ok) {
      const data = await res.json().catch(() => null);
      if (data && typeof data === "object") return data;
    }
    if (attempt <= retries) await delay(400 * attempt);
  }
  return null;
}

function isPortalSettingsPayload(data: any): boolean {
  if (!data || typeof data !== "object" || Array.isArray(data)) return false;
  if (typeof data.showSystemLogsViewer === "boolean") return true;
  return !data.error && Object.keys(data).length > 0;
}

function extractJobTitleFromJd(text: string, fallback = "Untitled requirement"): string {
  const raw = String(text || "").trim();
  if (!raw) return fallback;
  const labeled = raw.match(/Job Title:\s*(.+?)(?:\n|Mandatory Skills:|Primary Skills:|$)/i);
  if (labeled?.[1]) {
    return labeled[1].replace(/\s+/g, " ").trim() || fallback;
  }
  const firstLine = raw.split(/\r?\n/).map((l) => l.trim()).find(Boolean) || "";
  if (
    firstLine &&
    !firstLine.toLowerCase().startsWith("mandatory skills:") &&
    !firstLine.toLowerCase().startsWith("primary skills:")
  ) {
    return firstLine.replace(/\s+/g, " ").slice(0, 120);
  }
  return fallback;
}

function applyLabeledSkillsToJd(
  text: string,
  label: "Mandatory Skills" | "Primary Skills",
  skills: string
): string {
  const line = skills.trim() ? `${label}: ${skills.trim()}` : "";
  const re = new RegExp(`^${label}:\\s*.+$`, "im");
  const raw = String(text || "").trim();
  if (re.test(raw)) {
    if (!line) return raw.replace(re, "").replace(/\n{3,}/g, "\n\n").trim();
    return raw.replace(re, line);
  }
  if (!line) return raw;
  if (/^Job Title:\s*.+$/im.test(raw)) {
    return raw.replace(/^(Job Title:\s*.+)$/im, `$1\n\n${line}`);
  }
  if (label === "Primary Skills" && /^Mandatory Skills:\s*.+$/im.test(raw)) {
    return raw.replace(/^(Mandatory Skills:\s*.+)$/im, `$1\n\n${line}`);
  }
  return `${line}\n\n${raw}`.trim();
}

function RequirementSkillChips({
  skills,
  emptyLabel,
  isEditing,
  editingValue,
  onEditingChange,
  onEdit,
  onSave,
  onCancel,
  chipClassName,
}: {
  skills: string[];
  emptyLabel: string;
  isEditing: boolean;
  editingValue: string;
  onEditingChange: (value: string) => void;
  onEdit: () => void;
  onSave: () => void;
  onCancel: () => void;
  chipClassName: string;
}) {
  if (isEditing) {
    return (
      <div className="flex items-center gap-1">
        <input
          type="text"
          value={editingValue}
          onChange={(e) => onEditingChange(e.target.value)}
          className="w-44 p-1 text-[10px] font-bold rounded border border-indigo-200 bg-white text-slate-800 outline-none focus:ring-1 focus:ring-indigo-400 dark:bg-slate-900 dark:border-slate-800 dark:text-slate-200"
          placeholder="comma-separated skills"
          autoFocus
        />
        <button
          type="button"
          onClick={onSave}
          className="p-1 rounded text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/20"
          title="Save"
        >
          <CheckCircle2 className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="p-1 rounded text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          title="Cancel"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    );
  }
  return (
    <div className="flex items-center gap-1 group">
      <div className="flex flex-wrap gap-1 max-w-[180px]">
        {skills.length > 0 ? (
          skills.slice(0, 4).map((s, i) => (
            <Badge key={`${s}-${i}`} className={chipClassName}>
              {s}
            </Badge>
          ))
        ) : (
          <span className="text-slate-400 italic text-[10px]">{emptyLabel}</span>
        )}
        {skills.length > 4 && (
          <span className="text-slate-400 text-[9px] font-extrabold self-center">
            +{skills.length - 4} more
          </span>
        )}
      </div>
      <button
        type="button"
        onClick={onEdit}
        className="p-0.5 rounded text-slate-400 hover:text-indigo-650 opacity-0 group-hover:opacity-100 transition-opacity duration-150"
        title="Edit skills"
      >
        <Edit2 className="w-3 h-3" />
      </button>
    </div>
  );
}

function applyJobTitleToJd(text: string, newTitle: string): string {
  const title = newTitle.replace(/\s+/g, " ").trim();
  const raw = String(text || "").trim();
  if (!title) return raw;
  if (/^Job Title:\s*/im.test(raw)) {
    return raw.replace(/^Job Title:\s*.+$/im, `Job Title: ${title}`);
  }
  return `Job Title: ${title}\n\n${raw}`.trim();
}

function requirementCreatedDayKey(createdAt: unknown): string {
  const d = new Date(String(createdAt || ""));
  if (Number.isNaN(d.getTime())) return "";
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function formatRequirementDayLabel(dayKey: string): string {
  const [y, m, d] = dayKey.split("-").map(Number);
  if (!y || !m || !d) return dayKey;
  return new Date(y, m - 1, d).toLocaleDateString();
}

function requirementFileParts(fileName?: string): { brNo: string; filename: string } {
  const raw = String(fileName || "Pasted Job Description").trim() || "Pasted Job Description";
  if (raw.includes(" | ")) {
    const idx = raw.indexOf(" | ");
    return { brNo: raw.slice(0, idx).trim() || "N/A", filename: raw.slice(idx + 3).trim() || raw };
  }
  if (/^\d+BR$/i.test(raw)) return { brNo: raw, filename: raw };
  return { brNo: "N/A", filename: raw };
}

function composeRequirementFileName(brNo: string, filename: string): string {
  const br = brNo.trim();
  const file = filename.trim() || "Pasted Job Description";
  if (!br || br.toUpperCase() === "N/A") return file;
  return `${br} | ${file}`;
}

function sanitizeExportFilePart(value: string): string {
  return value
    .replace(/[<>:"/\\|?*\u0000-\u001f]/g, "-")
    .replace(/\s+/g, " ")
    .replace(/[. ]+$/g, "")
    .trim();
}

function interviewExportFileName(jdFileName?: string, jdText?: string): string {
  const { brNo, filename } = requirementFileParts(jdFileName);
  const fromTitle = extractJobTitleFromJd(jdText || "", "");
  const fromFile = filename
    .replace(/\.(txt|xlsx|xls|docx|pdf|html|htm)$/i, "")
    .replace(/\s+/g, " ")
    .trim();
  const roleName = sanitizeExportFilePart(fromTitle || fromFile);
  const br = brNo !== "N/A" ? sanitizeExportFilePart(brNo) : "";
  const combined = br && roleName ? `${br} - ${roleName}` : br || roleName;
  return `${combined || "corp_pool_shortlisted"}.xlsx`;
}

function dateInputToCreatedAt(dateStr: string, previous?: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return previous || new Date().toISOString();
  const [year, month, day] = dateStr.split("-").map(Number);
  const prior = previous ? new Date(previous) : null;
  const hours = prior && !Number.isNaN(prior.getTime()) ? prior.getHours() : 12;
  const minutes = prior && !Number.isNaN(prior.getTime()) ? prior.getMinutes() : 0;
  return new Date(year, month - 1, day, hours, minutes, 0).toISOString();
}

function InlineCellEditor({
  value,
  onSave,
  onCancel,
  className,
  type = "text",
  placeholder,
}: {
  value: string;
  onSave: (next: string) => void;
  onCancel: () => void;
  className?: string;
  type?: string;
  placeholder?: string;
}) {
  const [draft, setDraft] = React.useState(value);
  return (
    <div className="flex items-center gap-1">
      <input
        type={type}
        value={draft}
        placeholder={placeholder}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") onSave(draft);
          if (e.key === "Escape") onCancel();
        }}
        className={className || "w-24 p-1 text-[10px] font-bold rounded border border-indigo-200 bg-white text-slate-800 outline-none focus:ring-1 focus:ring-indigo-400 dark:bg-slate-900 dark:border-slate-800 dark:text-slate-200"}
        autoFocus
      />
      <button
        type="button"
        onClick={() => onSave(draft)}
        className="p-1 rounded text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/20"
        title="Save"
      >
        <CheckCircle2 className="w-3.5 h-3.5" />
      </button>
      <button
        type="button"
        onClick={onCancel}
        className="p-1 rounded text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
        title="Cancel"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}

function ShortlistToggle({
  shortlisted,
  onClick,
  compact = true,
}: {
  shortlisted: boolean;
  onClick: () => void;
  compact?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        onClick();
      }}
      title={shortlisted ? "Click to remove from shortlist" : "Click to shortlist"}
      aria-pressed={shortlisted}
      className={`shortlist-btn cursor-pointer ${shortlisted ? "is-on" : "is-off"} ${compact ? "h-7 px-2.5 text-[10px]" : "h-9 px-5 text-xs"}`}
    >
      {shortlisted ? (
        <>
          <Check className="w-3.5 h-3.5 shortlist-check" />
          Shortlisted
        </>
      ) : (
        "Shortlist"
      )}
    </button>
  );
}

function requirementDuplicateKey(jd: { id?: string; jdText?: string }): string {
  const title = extractJobTitleFromJd(jd.jdText || "", "").toLowerCase();
  const skillsMatch = String(jd.jdText || "").match(/Mandatory Skills:\s*(.+?)(?:\n|$)/i);
  const skills = (skillsMatch?.[1] || "").replace(/\s+/g, " ").trim().toLowerCase();
  const genericTitle = !title || title === "technical role" || title === "untitled requirement";
  if (genericTitle) {
    const text = String(jd.jdText || "").trim().toLowerCase();
    return text.length < 40 ? `id:${jd.id}` : text;
  }
  if (skills) return `${title}::${skills}`;
  const text = String(jd.jdText || "").trim().toLowerCase();
  return text.length < 80 ? `id:${jd.id}` : `${title}::${text.slice(0, 240)}`;
}

function calculateCandidateMatch(row: any, jdText: string) {
  if (!row || !jdText) {
    return {
      score: 0,
      matchingSkills: [] as string[],
      matchedCount: 0,
      requiredCount: 0,
      decision: "reject" as const,
      rationale: "No skills or requirement text to score.",
    };
  }
  const profileText = candidateMatchText(row);
  const years = profileExperienceYears(
    row.parsed?.experience,
    row.parsed?.yearsExperience ?? row.yearsExperience ?? row.years_experience,
    profileText
  );
  return calculateSkillMatch(profileText, jdText, undefined, years);
}



interface UploadFileStatus {
  name: string;
  status: "pending" | "uploading" | "completed" | "failed";
  error?: string;
  score?: number;
  suitability?: "suitable" | "unsuitable";
}

interface ResetLog {
  id: string;
  candidateEmail: string;
  resetBy: string;
  source: string;
  createdAt: string;
}

function resolveJdId(jdId: string): string {
  // Identity — JD UUIDs come from Supabase; no hardcoded remaps.
  return jdId || "";
}

const PINNED_JD_STORAGE_KEY = "hr-console-pinned-jd-id";
const SELECTED_POOL_STORAGE_KEY = "hr-console-selected-pool";
const FULL_STACK_SELECTED_POOL = {
  ids: ["1040204", "1029342", "1019777", "1042674", "1041554", "1032084", "1035362", "1039956"],
  dateLabel: "11 Sep 2026",
};

function readPinnedJdId(): string {
  if (typeof window === "undefined") return "";
  try {
    return localStorage.getItem(PINNED_JD_STORAGE_KEY) || "";
  } catch {
    return "";
  }
}

function readStoredSelectedPool(): { ids: string[]; dateLabel: string } | null {
  if (typeof window === "undefined") return FULL_STACK_SELECTED_POOL;
  try {
    const raw = localStorage.getItem(SELECTED_POOL_STORAGE_KEY);
    if (raw === "null") return null;
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed?.ids) && parsed.ids.length) {
        return { ids: parsed.ids.map((id: unknown) => String(id)), dateLabel: String(parsed.dateLabel || FULL_STACK_SELECTED_POOL.dateLabel) };
      }
    }
  } catch {}
  return FULL_STACK_SELECTED_POOL;
}

function isNamedPinnedJd(jd: { fileName?: string; jdText?: string }): boolean {
  const file = (jd.fileName || "").toLowerCase();
  const text = (jd.jdText || "").toLowerCase();
  return file.includes("pinned") || text.includes("[pinned]");
}

function pickDefaultJd(jdsList: any[]): any | undefined {
  if (!jdsList?.length) return undefined;
  const pinnedId = readPinnedJdId();
  if (pinnedId) {
    const pinned = jdsList.find((j) => j.id === pinnedId);
    if (pinned) return pinned;
  }
  const named = jdsList.find((j) => isNamedPinnedJd(j));
  if (named) return named;
  return jdsList[0];
}

export default function AdminDashboard() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const requestedWorkspace = searchParams.get("workspace");
  const isDedicatedWorkspace = requestedWorkspace !== null;
  const [resumes, setResumes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // JD to BR Modal states
  const [showJdToBrModal, setShowJdToBrModal] = useState(false);
  const [jdToBrFiles, setJdToBrFiles] = useState<File[]>([]);
  const [excelTemplate, setExcelTemplate] = useState<File | null>(null);
  const [jdCustomIds, setJdCustomIds] = useState<{ [filename: string]: string }>({});
  
  // Wizard States for prompting per-JD Auto Req IDs
  const [isWizardOpen, setIsWizardOpen] = useState(false);
  const [wizardIndex, setWizardIndex] = useState(0);
  const [wizardTempIds, setWizardTempIds] = useState<{ [filename: string]: string }>({});

  // Processing States
  const [isProcessing, setIsProcessing] = useState(false);
  const [progressText, setProgressText] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  
  // Export Outputs
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);
  const [outputFilename, setOutputFilename] = useState<string>('');
  const [selectedResume, setSelectedResume] = useState<any>(null);
  const [showDetails, setShowDetails] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [authInitialized, setAuthInitialized] = useState(false);
  const [adminEmail, setAdminEmail] = useState("");
  const [adminAccess, setAdminAccess] = useState<AdminAccessFlags>(() => readAdminAccessFlags());
  const adminPermissions = adminAccess.permissions;
  const isSuperAdmin = adminAccess.isSuperAdmin;
  const canViewAllScreeningData = isSuperAdmin || adminPermissions.allScreeningData;
  const canManagePortalConfig = isSuperAdmin || adminPermissions.portalConfig;
  const canViewEmployeePortal = adminPermissions.employeePortal;
  const canChangePassword = adminPermissions.changePassword;
  // Frontend hint only; the backend tenant context is authoritative for bootcamp data.
  const isSlalomAdmin =
    adminEmail.trim().toLowerCase().endsWith("@slalom.com") ||
    (typeof window !== "undefined" && (window.sessionStorage.getItem("admin-client") || "").toLowerCase() === "slalom");
  const canManageBootcamp = isSlalomAdmin && adminPermissions.bootcampManagement;
  const [showAccessManager, setShowAccessManager] = useState(false);
  const [showEmployeePortalManager, setShowEmployeePortalManager] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [currentPasswordInput, setCurrentPasswordInput] = useState("");
  const [newPasswordInput, setNewPasswordInput] = useState("");
  const [confirmPasswordInput, setConfirmPasswordInput] = useState("");
  const [passwordModalError, setPasswordModalError] = useState("");
  const [passwordModalSaving, setPasswordModalSaving] = useState(false);
  const [adminPassword, setAdminPassword] = useState("");
  const [authError, setAuthError] = useState("");

  // Job Description states
  const [jds, setJds] = useState<any[]>([]);
  const [selectedJdId, setSelectedJdId] = useState<string>("");
  const [pinnedJdId, setPinnedJdId] = useState<string>("");
  const [editingJdId, setEditingJdId] = useState<string | null>(null);
  const [editingRmEmail, setEditingRmEmail] = useState<string>("");
  const [editingBrId, setEditingBrId] = useState<string | null>(null);
  const [editingBrValue, setEditingBrValue] = useState<string>("");
  const [editingTitleId, setEditingTitleId] = useState<string | null>(null);
  const [editingTitleValue, setEditingTitleValue] = useState<string>("");
  const [editingDateId, setEditingDateId] = useState<string | null>(null);
  const [editingDateValue, setEditingDateValue] = useState<string>("");
  const [editingSkillsId, setEditingSkillsId] = useState<string | null>(null);
  const [editingSkillsField, setEditingSkillsField] = useState<"mandatory" | "primary">("primary");
  const [editingSkillsValue, setEditingSkillsValue] = useState<string>("");
  const [editingEmployeeKey, setEditingEmployeeKey] = useState<string | null>(null);
  const [editingEmployeeValue, setEditingEmployeeValue] = useState<string>("");
  const [corpPoolListFilter, setCorpPoolListFilter] = useState<"all" | "shortlisted">("all");
  const employeesRef = useRef<any[]>([]);
  const shortlistIntentRef = useRef<Map<string, boolean>>(new Map());
  const shortlistFlushTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const shortlistFlushInFlightRef = useRef(false);
  const [undoStack, setUndoStack] = useState<any[]>([]);
  const [jdText, setJdText] = useState("");
  const [isJdLoading, setIsJdLoading] = useState(false);
  const [isJdEditing, setIsJdEditing] = useState(false);
  const [jdSavedText, setJdSavedText] = useState("");
  const jdFileInputRef = useRef<HTMLInputElement>(null);
  const isInitialLoadRef = useRef(true);
  const [dashboardReady, setDashboardReady] = useState(false);
  const emailsFetchSeqRef = useRef(0);
  const deletedEmailIdsRef = useRef<Set<string>>(new Set());
  const [isJdDragging, setIsJdDragging] = useState(false);

  // Invite Configuration Modal states
  const [inviteTargetResume, setInviteTargetResume] = useState<any | null>(null);
  const [inviteType, setInviteType] = useState<"technical" | "non-technical" | "both">("technical");
  
  // Tech section counts
  const [countOverlapping, setCountOverlapping] = useState(8);
  const [countGap, setCountGap] = useState(3);
  const [countProjects, setCountProjects] = useState(4);
  const [countCoding, setCountCoding] = useState(2);

  // Non-tech section counts
  const [countBehavioral, setCountBehavioral] = useState(5);
  const [countLeadership, setCountLeadership] = useState(5);
  const [countSoftSkills, setCountSoftSkills] = useState(5);

  // Upload JD Modal states
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [modalJdText, setModalJdText] = useState("");
  const [modalRmEmail, setModalRmEmail] = useState("");
  const [modalFile, setModalFile] = useState<File | null>(null);
  const [modalTab, setModalTab] = useState<"file" | "paste">("file");
  const [modalIsUploading, setModalIsUploading] = useState(false);
  const [modalError, setModalError] = useState("");

  // Reset candidate by email states
  const [resetEmailInput, setResetEmailInput] = useState("");
  const [isResettingEmail, setIsResettingEmail] = useState(false);

  // Delete supervisor verification states
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  const [deletePasswordInput, setDeletePasswordInput] = useState("");
  const [deleteModalError, setDeleteModalError] = useState<string | null>(null);

  // Reset candidate verification states
  const [resetTargetResume, setResetTargetResume] = useState<any | null>(null);
  const [resetEmailTarget, setResetEmailTarget] = useState<string | null>(null);

  // Bulk Upload states
  const fileInputRef = useRef<HTMLInputElement>(null);
  const unifiedFileInputRef = useRef<HTMLInputElement>(null);
  const matchScoreInputRef = useRef<HTMLInputElement>(null);
  const [isImportingMatchScores, setIsImportingMatchScores] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [uploadQueue, setUploadQueue] = useState<UploadFileStatus[]>([]);
  const [isBulkUploading, setIsBulkUploading] = useState(false);
  const [duplicateFiles, setDuplicateFiles] = useState<{ file: File; replace: boolean }[]>([]);
  const [showDuplicateModal, setShowDuplicateModal] = useState(false);

  const [resetLogs, setResetLogs] = useState<ResetLog[]>([]);
  const [isLogsLoading, setIsLogsLoading] = useState(false);
  const [showClearLogsModal, setShowClearLogsModal] = useState(false);
  const [confirmDialog, setConfirmDialog] = useState<{
    title: string;
    message: string;
    confirmLabel: string;
    onConfirm: () => void | Promise<void>;
    onCancel?: () => void;
  } | null>(null);

  // Tab state
  const [activeTab, setActiveTab] = useState<
    | "employee"
    | "suitable"
    | "unsuitable"
    | "outbox"
    | "requirements"
    | "logs"
    | "system-logs"
    | "candidate-analytics"
    | "employee-portal"
    | "ingestion"
    | "percentage"
    | "reset-candidate"
    | "portal-config"
    | "profile-name"
    | "profile-employee-id"
    | "profile-role"
    | "profile-designation"
    | "profile-experience"
    | "profile-department"
    | "profile-manager"
    | "profile-location"
    | "profile-contact"
    | "profile-org-chart"
    | "slalom-bootcamp"
    | null
  >(null);
  const [allTestResults, setAllTestResults] = useState<any[]>([]);
  const [resourcePortalEmployees, setResourcePortalEmployees] = useState<any[]>([]);
  const [resettingTestId, setResettingTestId] = useState<string | null>(null);
  const [deletingVideoTestId, setDeletingVideoTestId] = useState<string | null>(null);
  const [resetTargetEmployee, setResetTargetEmployee] = useState<{
    testId: string;
    employeeId: string;
    employeeName: string;
    testTitle: string;
  } | null>(null);
  // Exactly one live test can be selected per employee for a reset.
  const [selectedResetTestByEmployee, setSelectedResetTestByEmployee] = useState<Record<string, string>>({});
  const [resetPortalPasswordTarget, setResetPortalPasswordTarget] = useState<{
    employeeId: string;
    employeeName: string;
    email: string;
  } | null>(null);
  const [resettingPortalPasswordEmployeeId, setResettingPortalPasswordEmployeeId] = useState<string | null>(null);
  const [savingPortalEmployeeId, setSavingPortalEmployeeId] = useState<string | null>(null);
  const [testResultsSearch, setTestResultsSearch] = useState("");
  const [testResultsSearchDraft, setTestResultsSearchDraft] = useState("");
  const [testStatusFilter, setTestStatusFilter] = useState<PortalTestStatusFilter>("all");
  const [portalProductFilter, setPortalProductFilter] = useState<string>("all");
  const [portalDomainFilter, setPortalDomainFilter] = useState<string>("all");
  const [portalCompletedDateFilter, setPortalCompletedDateFilter] = useState<string>("all");
  const [portalPage, setPortalPage] = useState(1);
  const [adminListPageSize, setAdminListPageSize] = useState<number>(DEFAULT_ADMIN_LIST_PAGE_SIZE);
  const [portalCompletedDateMenu, setPortalCompletedDateMenu] = useState<PortalCompletedDateMenu>({
    type: "root",
  });
  const [portalCompletedDateOpen, setPortalCompletedDateOpen] = useState(false);
  const portalCompletedDateRef = useRef<HTMLDivElement | null>(null);
  const [expandedEmployees, setExpandedEmployees] = useState<Record<string, boolean>>({});
  const [expandedTestDetails, setExpandedTestDetails] = useState<Record<string, boolean>>({});
  const [expandedProctorFlags, setExpandedProctorFlags] = useState<Record<string, boolean>>({});
  const [testAttemptDetails, setTestAttemptDetails] = useState<
    Record<
      string,
      {
        loading: boolean;
        questions: Array<{
          question_index: number;
          question_text: string;
          options: string[];
          selected_option_index: number | null;
          selected_option_text: string | null;
          is_correct: boolean | null;
          submitted_at: string | null;
        }>;
        error?: string;
      }
    >
  >({});
  const [emails, setEmails] = useState<any[]>([]);
  const [selectedEmail, setSelectedEmail] = useState<any>(null);
  const [showEmailModal, setShowEmailModal] = useState(false);
  const [isEmailsLoading, setIsEmailsLoading] = useState(false);
  const [selectedResumeIds, setSelectedResumeIds] = useState<string[]>([]);
  const [selectedEmailIds, setSelectedEmailIds] = useState<string[]>([]);
  const [selectedEmployeeIds, setSelectedEmployeeIds] = useState<string[]>([]);
  const [selectedJdIds, setSelectedJdIds] = useState<string[]>([]);
  const [selectedPortalEmployeeIds, setSelectedPortalEmployeeIds] = useState<string[]>([]);

  const [employees, setEmployees] = useState<any[]>([]);
  const [isEmployeesLoading, setIsEmployeesLoading] = useState(false);
  const [isExportingPortal, setIsExportingPortal] = useState(false);
  const [isExportingPortalSummary, setIsExportingPortalSummary] = useState(false);
  const [isDispatchingMails, setIsDispatchingMails] = useState(false);
  const [portalMailSendingId, setPortalMailSendingId] = useState<string | null>(null);
  const [isBulkPortalMailing, setIsBulkPortalMailing] = useState(false);
  const [activeEmployee, setActiveEmployee] = useState<any>(null);
  const [showQuickSearch, setShowQuickSearch] = useState(false);
  const [employeeSearch, setEmployeeSearch] = useState("");
  const [employeeSearchDraft, setEmployeeSearchDraft] = useState("");
  const [corpPoolPage, setCorpPoolPage] = useState(1);
  const [qwenScoring, setQwenScoring] = useState(false);
  const [qwenProgress, setQwenProgress] = useState<{ done: number; total: number } | null>(null);
  const [selectedPool, setSelectedPool] = useState<{ ids: string[]; dateLabel: string } | null>(readStoredSelectedPool);
  const qwenScanSeqRef = useRef(0);
  const qwenScanIdRef = useRef("");
  const [requirementSearch, setRequirementSearch] = useState("");
  const [requirementSearchDraft, setRequirementSearchDraft] = useState("");
  const [requirementPage, setRequirementPage] = useState(1);
  const [requirementDateFilter, setRequirementDateFilter] = useState("all");
  const [requirementSkillFilter, setRequirementSkillFilter] = useState("all");
  const [candidateSearch, setCandidateSearch] = useState("");
  const [candidateSearchDraft, setCandidateSearchDraft] = useState("");
  const [candidatePage, setCandidatePage] = useState(1);
  const [candidateAnalyticsSearch, setCandidateAnalyticsSearch] = useState("");
  const [candidateAnalyticsResultsOpen, setCandidateAnalyticsResultsOpen] = useState(true);
  const [candidateAnalyticsCandidateId, setCandidateAnalyticsCandidateId] = useState("");
  const [candidateAnalyticsJdId, setCandidateAnalyticsJdId] = useState("");
  const [outboxSearch, setOutboxSearch] = useState("");
  const [outboxSearchDraft, setOutboxSearchDraft] = useState("");
  const [outboxPage, setOutboxPage] = useState(1);
  const [expandedJdId, setExpandedJdId] = useState<string | null>(null);

  const handleAdminListPageSizeChange = useCallback((pageSize: number) => {
    setAdminListPageSize(pageSize);
    setPortalPage(1);
    setRequirementPage(1);
    setCandidatePage(1);
    setCorpPoolPage(1);
    setOutboxPage(1);
  }, []);

  useEffect(() => {
    setCandidatePage(1);
  }, [activeTab]);

  const [portalSettings, setPortalSettings] = useState({
    showSystemLogsViewer: true,
  });
  const [isUpdatingSettings, setIsUpdatingSettings] = useState(false);
  const [showMonitor, setShowMonitor] = useState(false);
  const [systemLogsTotal, setSystemLogsTotal] = useState(0);
  const closeMonitor = useCallback(() => setShowMonitor(false), []);
  const [defaultDuration, setDefaultDuration] = useState(15);
  const [inviteDuration, setInviteDuration] = useState(15);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await adminFetch("/api/admin/interview_defaults");
        if (!res.ok) return;
        const data = await res.json();
        if (cancelled || typeof data.durationMinutes !== "number") return;
        setDefaultDuration(data.durationMinutes);
        setInviteDuration(data.durationMinutes);
      } catch {}
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Logs state
  const [systemLogs, setSystemLogs] = useState<any[]>([]);
  const [isSystemLogsLoading, setIsSystemLogsLoading] = useState(false);
  const [logsSearch, setLogsSearch] = useState("");
  const [logsModuleFilter, setLogsModuleFilter] = useState("all");
  const [logsStatusFilter, setLogsStatusFilter] = useState("all");
  const [logsLevelFilter, setLogsLevelFilter] = useState("all");
  const [logsUserFilter, setLogsUserFilter] = useState("");
  const [logsFromFilter, setLogsFromFilter] = useState("");
  const [logsToFilter, setLogsToFilter] = useState("");
  const [logsExportFormat, setLogsExportFormat] = useState("csv");
  const [logMetrics, setLogMetrics] = useState<Record<string, number>>({});

  // Ingestion status state
  const [pipelineStatus, setPipelineStatus] = useState("Ingestion: Idle");
  const [refreshingType, setRefreshingType] = useState<"requirements" | "candidates" | "employees" | "interviews" | "all" | null>(null);
  const [activityLogs, setActivityLogs] = useState<string[]>([]);
  const [uploadCategory, setUploadCategory] = useState("resume");

  useEffect(() => {
    try {
      if (!selectedPool?.ids.length) localStorage.setItem(SELECTED_POOL_STORAGE_KEY, "null");
      else localStorage.setItem(SELECTED_POOL_STORAGE_KEY, JSON.stringify(selectedPool));
    } catch {}
  }, [selectedPool]);

  // General Action Loading states
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [videoPreview, setVideoPreview] = useState<{
    url: string;
    title: string;
    testId: string;
    employeeId: string;
    employeeName?: string;
    mode: "stream" | "blob" | "cdn";
  } | null>(null);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const storedEmail = window.sessionStorage.getItem("admin-email");
      if (storedEmail) {
        setAdminEmail(storedEmail);
        setAuthenticated(true);
      }
      const flags = readAdminAccessFlags();
      setAdminAccess(flags);
      setPinnedJdId(readPinnedJdId());
    }
    setAuthInitialized(true);
  }, []);

  useEffect(() => {
    return () => {
      if (typeof window !== "undefined" && !window.location.pathname.startsWith("/admin")) {
        window.sessionStorage.removeItem("resume-admin-authenticated");
        window.sessionStorage.removeItem("admin-email");
        window.sessionStorage.removeItem("admin_token");
        clearAdminAccessFlags();
      }
    };
  }, []);

  useEffect(() => {
    if (!adminEmail) return;
    void (async () => {
      try {
        const res = await adminFetch(`/api/admin/auth/validate?email=${encodeURIComponent(adminEmail)}`);
        const data = await res.json().catch(() => ({}));
        if (!res.ok) return;
        const access = accessFlagsFromPayload(data);
        storeAdminAccessFlags(access);
        setAdminAccess(access);
      } catch {
        // Keep session flags if the access lookup fails.
      }
    })();
  }, [adminEmail]);

  useEffect(() => {
    if (!authenticated || !adminEmail) {
      setLoading(false);
      return;
    }

    loadInitialData(adminEmail);
  }, [authenticated, adminEmail]);

  const tabAllowed = useCallback(
    (tab: NonNullable<typeof activeTab>) => {
      switch (tab) {
        case "requirements": return adminPermissions.requirements;
        case "employee": return adminPermissions.corpPool;
        case "suitable":
        case "unsuitable": return adminPermissions.candidates;
        case "employee-portal": return adminPermissions.employeePortal;
        case "slalom-bootcamp": return canManageBootcamp;
        case "outbox": return adminPermissions.emailOutbox;
        case "ingestion":
        case "percentage":
        case "reset-candidate": return adminPermissions.adminControls;
        case "portal-config": return canManagePortalConfig;
        case "logs": return adminPermissions.systemLogs && portalSettings.showSystemLogsViewer;
        case "system-logs": return adminPermissions.systemLogs;
        case "candidate-analytics": return adminPermissions.candidates;
        case "profile-name":
        case "profile-employee-id":
        case "profile-role":
        case "profile-designation":
        case "profile-experience":
        case "profile-department":
        case "profile-manager":
        case "profile-location":
        case "profile-contact":
        case "profile-org-chart": return true;
      }
    },
    [adminPermissions, canManageBootcamp, canManagePortalConfig, portalSettings.showSystemLogsViewer]
  );

  useEffect(() => {
    if (!requestedWorkspace) {
      setActiveTab(null);
      return;
    }
    setActiveTab(requestedWorkspace as NonNullable<typeof activeTab>);
  }, [requestedWorkspace]);

  useEffect(() => {
    if (
      requestedWorkspace &&
      !tabAllowed(requestedWorkspace as NonNullable<typeof activeTab>)
    ) {
      router.replace("/admin");
    }
  }, [requestedWorkspace, router, tabAllowed]);

  const anyTabAllowed = (
    [
      "requirements",
      "employee",
      "suitable",
      "unsuitable",
      "employee-portal",
      "outbox",
      "ingestion",
      "percentage",
      "reset-candidate",
      "portal-config",
      "logs",
      "slalom-bootcamp",
      "system-logs",
      "candidate-analytics",
      "candidate-analytics",
    ] as const
  ).some(tabAllowed);

  useEffect(() => {
    if (activeTab === null) return;
    if (tabAllowed(activeTab)) return;
    const first = (
      [
        "requirements",
        "employee",
        "suitable",
        "unsuitable",
        "employee-portal",
        "outbox",
        "ingestion",
        "percentage",
        "reset-candidate",
        "portal-config",
        "logs",
        "slalom-bootcamp",
        "system-logs",
        "candidate-analytics",
        "candidate-analytics",
      ] as const
    ).find(tabAllowed);
    if (first) setActiveTab(first);
  }, [tabAllowed, activeTab]);

  useEffect(() => {
    if (authenticated && adminEmail) {
      if (isInitialLoadRef.current) {
        return;
      }
      loadLogs();
    }
  }, [logsModuleFilter, logsStatusFilter, logsSearch, logsLevelFilter, logsUserFilter, logsFromFilter, logsToFilter]);

  useEffect(() => {
    const flushPending = () => {
      if (shortlistFlushTimerRef.current) {
        clearTimeout(shortlistFlushTimerRef.current);
        shortlistFlushTimerRef.current = null;
      }
      const changes = Array.from(shortlistIntentRef.current.entries()).map(([employeeId, shortlisted]) => ({
        employeeId,
        shortlisted,
      }));
      if (!changes.length) return;
      shortlistIntentRef.current.clear();
      void adminFetch("/api/admin/employees", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ changes }),
      });
    };
    window.addEventListener("beforeunload", flushPending);
    return () => {
      window.removeEventListener("beforeunload", flushPending);
      flushPending();
    };
  }, []);

  const handleToggleResumeSelect = (id: string) => {
    setSelectedResumeIds(prev => 
      prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
    );
  };

  const closePasswordModal = () => {
    setShowPasswordModal(false);
    setCurrentPasswordInput("");
    setNewPasswordInput("");
    setConfirmPasswordInput("");
    setPasswordModalError("");
    setPasswordModalSaving(false);
  };

  const handleChangeAdminPassword = async () => {
    if (!canChangePassword) return;
    const currentPassword = currentPasswordInput.trim();
    const newPassword = newPasswordInput.trim();
    const confirmPassword = confirmPasswordInput.trim();

    if (!currentPassword || !newPassword || !confirmPassword) {
      setPasswordModalError("Fill in current password, new password, and confirm password.");
      return;
    }
    if (newPassword.length < 5) {
      setPasswordModalError("New password must be at least 5 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordModalError("New password and confirmation do not match.");
      return;
    }
    if (newPassword === currentPassword) {
      setPasswordModalError("New password must be different from the current password.");
      return;
    }

    setPasswordModalSaving(true);
    setPasswordModalError("");
    try {
      const res = await adminFetch("/api/admin/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: adminEmail,
          currentPassword,
          newPassword,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setPasswordModalError(data.error || "Failed to change password.");
        return;
      }
      closePasswordModal();
      setActionError(null);
      setActionSuccess("Password updated. Use the new password the next time you sign in.");
    } catch {
      setPasswordModalError("Failed to change password. Please try again.");
    } finally {
      setPasswordModalSaving(false);
    }
  };

  const handleToggleAllResumes = () => {
    const currentList = activeTab === "suitable" ? suitableCandidates : unsuitableCandidates;
    const currentListIds = currentList.map(r => r.id);
    const allSelected = currentListIds.every(id => selectedResumeIds.includes(id));
    if (allSelected) {
      setSelectedResumeIds(prev => prev.filter(id => !currentListIds.includes(id)));
    } else {
      setSelectedResumeIds(prev => Array.from(new Set([...prev, ...currentListIds])));
    }
  };

  const handleToggleEmailSelect = (id: string) => {
    setSelectedEmailIds(prev => 
      prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
    );
  };

  const handleToggleAllEmails = () => {
    const allEmailIds = emails.map(e => e.id);
    const allSelected = allEmailIds.every(id => selectedEmailIds.includes(id));
    if (allSelected) {
      setSelectedEmailIds([]);
    } else {
      setSelectedEmailIds(allEmailIds);
    }
  };

  const handleBulkDeleteResumes = () => {
    if (selectedResumeIds.length === 0) return;
    setDeleteTargetId("bulk");
    setDeletePasswordInput("");
    setDeleteModalError(null);
  };

  const handleBulkDeleteEmails = () => {
    if (selectedEmailIds.length === 0) return;
    setDeleteTargetId("bulk-emails");
    setDeletePasswordInput("");
    setDeleteModalError(null);
  };

  const handleToggleEmployeeSelect = (id: string) => {
    setSelectedEmployeeIds(prev => 
      prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
    );
  };

  const handleToggleAllEmployees = () => {
    const filtered = employees.filter(emp => {
      if (corpPoolListFilter === "shortlisted" && !emp.shortlisted) return false;
      if (!employeeSearch) return true;
      const term = employeeSearch.toLowerCase();
      return (
        emp.full_name?.toLowerCase().includes(term) ||
        emp.employee_id?.toLowerCase().includes(term) ||
        emp.skills?.toLowerCase().includes(term)
      );
    });
    const currentListIds = filtered.map(emp => emp.employee_id);
    const allSelected = currentListIds.every(id => selectedEmployeeIds.includes(id));
    if (allSelected) {
      setSelectedEmployeeIds(prev => prev.filter(id => !currentListIds.includes(id)));
    } else {
      setSelectedEmployeeIds(prev => Array.from(new Set([...prev, ...currentListIds])));
    }
  };

  const handleBulkDeleteEmployees = () => {
    if (selectedEmployeeIds.length === 0) return;
    setDeleteTargetId("bulk-employees-pool");
    setDeletePasswordInput("");
    setDeleteModalError(null);
  };

  const loadResumes = async (emailToUse?: string, opts?: { silent?: boolean }) => {
    const email = emailToUse || adminEmail;
    if (!opts?.silent) setLoading(true);
    try {
      const res = await fetch(`/api/admin/resumes?email=${encodeURIComponent(email)}`);
      const data = await res.json();
      if (Array.isArray(data.resumes)) {
        setResumes(data.resumes);
      } else {
        console.warn("[admin] resumes payload missing resumes[]; keeping prior state");
      }
    } catch (err) {
      console.error("Failed to fetch resumes", err);
    } finally {
      if (!opts?.silent) setLoading(false);
    }
  };

  const loadJobDescriptions = async (emailToUse?: string, opts?: { silent?: boolean }) => {
    const email = emailToUse || adminEmail;
    if (!opts?.silent) setIsJdLoading(true);
    try {
      const res = await fetch(`/api/admin/jd?email=${encodeURIComponent(email)}`);
      const data = await res.json();
      if (!Array.isArray(data.jds)) {
        console.warn("[admin] jd payload missing jds[]; keeping prior state");
        return;
      }
      setJds(data.jds);
      if (opts?.silent) return;
      if (data.jds.length > 0) {
          setSelectedJdId((prevId) => {
            const exists = data.jds.some((j: any) => j.id === prevId);
            if (exists && prevId && prevId !== "all") {
              const current = data.jds.find((j: any) => j.id === prevId);
              setJdSavedText(current.jdText);
              setJdText(current.jdText);
              return prevId;
            }

            // Default to most recent JD from Supabase (list is newest-first)
            const defaultJd = pickDefaultJd(data.jds);

            if (defaultJd) {
              setJdSavedText(defaultJd.jdText);
              setJdText(defaultJd.jdText);
              return defaultJd.id;
            }
            return "all";
          });
        } else {
          setSelectedJdId(canViewAllScreeningData ? "all" : "");
          setJdSavedText("");
          setJdText("");
        }
    } catch (err) {
      console.error("Failed to load JDs", err);
    } finally {
      if (!opts?.silent) setIsJdLoading(false);
    }
  };

  const applyEmails = (incoming: any[]) => {
    const hidden = deletedEmailIdsRef.current;
    if (hidden.size === 0) {
      setEmails(incoming);
      return;
    }
    const incomingIds = new Set(incoming.map((item) => String(item.id)));
    for (const id of Array.from(hidden)) {
      if (!incomingIds.has(id)) hidden.delete(id);
    }
    setEmails(incoming.filter((item) => !hidden.has(String(item.id))));
  };

  const loadEmails = async (emailToUse?: string, opts?: { silent?: boolean }) => {
    if (!readAdminAccessFlags().permissions.emailOutbox) return;
    const email = emailToUse || adminEmail;
    const seq = ++emailsFetchSeqRef.current;
    if (!opts?.silent) setIsEmailsLoading(true);
    try {
      const data = await fetchJsonWithRetry(`/api/admin/emails?email=${encodeURIComponent(email)}`, {
        timeoutMs: 45000,
        retries: 2,
        label: "emails",
      });
      if (seq !== emailsFetchSeqRef.current) return;
      if (Array.isArray(data?.emails)) {
        applyEmails(data.emails);
      } else {
        console.warn("[admin] emails payload missing emails[]; keeping prior state");
      }
    } catch (err) {
      console.error("Failed to fetch emails", err);
    } finally {
      if (!opts?.silent && seq === emailsFetchSeqRef.current) setIsEmailsLoading(false);
    }
  };

  const loadResetLogs = async () => {
    setIsLogsLoading(true);
    try {
      const data = await fetchJsonWithRetry("/api/admin/reset_logs", {
        timeoutMs: 30000,
        retries: 2,
        label: "reset_logs",
      });
      if (Array.isArray(data?.logs)) {
        setResetLogs(data.logs);
      } else {
        console.warn("[admin] reset_logs payload missing/timed out; keeping prior state");
      }
    } catch (err) {
      console.error("Failed to fetch reset logs", err);
    } finally {
      setIsLogsLoading(false);
    }
  };

  const loadEmployees = useCallback(async (opts?: { fresh?: boolean; silent?: boolean }) => {
    if (!opts?.silent) setIsEmployeesLoading(true);
    try {
      const sendJdId = selectedJdId && !selectedJdId.includes("@") ? selectedJdId : "all";
      const freshQuery = opts?.fresh ? "&fresh=1" : "";
      const emailQuery = adminEmail ? `&email=${encodeURIComponent(adminEmail)}` : "";
      const res = await fetch(
        `/api/admin/employees?activeJdId=${encodeURIComponent(sendJdId)}${freshQuery}${emailQuery}`
      );
      const data = await res.json();
      if (!res.ok) {
        console.warn("[admin] employees fetch failed; keeping prior state", data?.error);
        return;
      }
      // Never wipe prior roster/portal data on partial/empty error payloads
      if (Array.isArray(data.employees)) {
        const pending = shortlistIntentRef.current;
        setEmployees(
          pending.size
            ? data.employees.map((emp: any) =>
                pending.has(emp.employee_id)
                  ? { ...emp, shortlisted: Boolean(pending.get(emp.employee_id)) }
                  : emp
              )
            : data.employees
        );
      }
      if (Array.isArray(data.allTestResults)) {
        setAllTestResults(data.allTestResults);
      }
      if (Array.isArray(data.resourcePortalEmployees)) {
        setResourcePortalEmployees(data.resourcePortalEmployees);
      }
    } catch (err) {
      console.error("Failed to fetch employees", err);
    } finally {
      if (!opts?.silent) setIsEmployeesLoading(false);
    }
  }, [selectedJdId, adminEmail]);

  const pauseLiveSyncRef = useRef(false);
  pauseLiveSyncRef.current = Boolean(qwenScoring || refreshingType);
  const liveReloadRef = useRef({
    loadEmployees,
    loadResumes,
    loadEmails,
    loadJobDescriptions,
  });
  liveReloadRef.current = {
    loadEmployees,
    loadResumes,
    loadEmails,
    loadJobDescriptions,
  };

  useEffect(() => {
    if (!authenticated || !adminEmail) return;
    let cancelled = false;
    let seenRevision = -1;
    let wasActive = false;
    let inFlight = false;

    const pullRemoteChanges = async () => {
      if (cancelled || inFlight) return;
      if (typeof document !== "undefined" && document.visibilityState === "hidden") return;
      if (pauseLiveSyncRef.current || isInitialLoadRef.current) return;
      inFlight = true;
      try {
        const res = await adminFetch("/api/admin/sync");
        const data = await res.json().catch(() => ({}));
        if (!res.ok || cancelled) return;
        const revision = Number(data.revision) || 0;
        const active = Number(data.activeTests) || 0;
        const testsLive = active > 0 || wasActive;
        wasActive = active > 0;
        const changed = seenRevision >= 0 && revision !== seenRevision;
        const previousRevision = seenRevision;
        seenRevision = revision;
        if (!changed && !testsLive) return;
        if (changed && !testsLive && data.client && data.client === CLIENT_ID && revision === previousRevision + 1) return;
        const loaders = liveReloadRef.current;
        if (!changed) {
          await loaders.loadEmployees({ fresh: true, silent: true });
          return;
        }
        await Promise.all([
          loaders.loadEmployees({ fresh: true, silent: true }),
          loaders.loadResumes(adminEmail, { silent: true }),
          loaders.loadEmails(adminEmail, { silent: true }),
          loaders.loadJobDescriptions(adminEmail, { silent: true }),
        ]);
      } catch (err) {
        console.warn("[admin] live sync skipped:", err);
      } finally {
        inFlight = false;
      }
    };

    const intervalId = window.setInterval(() => {
      void pullRemoteChanges();
    }, 10000);
    const onVisibility = () => {
      if (document.visibilityState === "visible") void pullRemoteChanges();
    };
    document.addEventListener("visibilitychange", onVisibility);
    void pullRemoteChanges();
    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [authenticated, adminEmail]);

  useEffect(() => {
    if (authenticated && adminEmail) {
      if (isInitialLoadRef.current) {
        return;
      }
      loadEmployees();
    }
  }, [authenticated, adminEmail, selectedJdId, loadEmployees]);

  // Bootcamp edits can change assessment/assignment state shown in the portal; re-fetch it.
  useEffect(() => {
    const onBootcampChange = () => {
      void loadEmployees({ fresh: true, silent: true });
    };
    window.addEventListener(BOOTCAMP_DATA_CHANGED_EVENT, onBootcampChange);
    return () => window.removeEventListener(BOOTCAMP_DATA_CHANGED_EVENT, onBootcampChange);
  }, [loadEmployees]);

  const loadTestAttemptDetails = async (testId: string) => {
    let shouldFetch = true;
    setTestAttemptDetails((prev) => {
      const cached = prev[testId];
      if (cached?.loading || (cached?.questions?.length && !cached.error)) {
        shouldFetch = false;
        return prev;
      }
      return {
        ...prev,
        [testId]: { loading: true, questions: prev[testId]?.questions ?? [] },
      };
    });
    if (!shouldFetch) return;

    try {
      const res = await fetch(`/api/admin/employee-tests/${testId}/attempts`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to load answers");

      setTestAttemptDetails((prev) => ({
        ...prev,
        [testId]: { loading: false, questions: data.questions ?? [] },
      }));
    } catch (err: any) {
      setTestAttemptDetails((prev) => ({
        ...prev,
        [testId]: { loading: false, questions: [], error: err.message },
      }));
    }
  };

  const isDashboardBootstrapping = !dashboardReady;
  const isEmployeeDataPending =
    isDashboardBootstrapping ||
    loading ||
    isEmployeesLoading ||
    refreshingType === "employees" ||
    refreshingType === "all";
  const isTabContentLoading =
    activeTab === "slalom-bootcamp"
      ? false
      : isDashboardBootstrapping ||
        (activeTab === "employee"
          ? isEmployeeDataPending && employees.length === 0
          : activeTab === "employee-portal"
            ? isEmployeeDataPending && resourcePortalEmployees.length === 0
            : activeTab === "requirements"
              ? isJdLoading
              : activeTab === "outbox"
                ? isEmailsLoading
                : loading);

  const portalCompletedDateModel = useMemo(() => {
    const keys = new Set<string>();
    for (const account of resourcePortalEmployees) {
      const day = portalCompletedDayKey(portalPrimaryCompletedAt(account));
      if (day) keys.add(day);
    }
    return buildPortalCompletedFilterModel(Array.from(keys));
  }, [resourcePortalEmployees]);

  useEffect(() => {
    if (!portalCompletedDateOpen) return;
    const onPointerDown = (event: MouseEvent) => {
      const target = event.target as Node | null;
      if (
        portalCompletedDateRef.current &&
        target &&
        !portalCompletedDateRef.current.contains(target)
      ) {
        setPortalCompletedDateOpen(false);
        setPortalCompletedDateMenu(
          getPortalCompletedDateMenuForFilter(
            portalCompletedDateFilter,
            portalCompletedDateModel
          )
        );
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [portalCompletedDateOpen, portalCompletedDateFilter, portalCompletedDateModel]);

  useEffect(() => {
    if (portalCompletedDateFilter === "all") return;
    const validValues = new Set<string>([
      PORTAL_LAST_WEEK_FILTER,
      ...portalCompletedDateModel.currentWeekOptions.map((o) => o.value),
      ...portalCompletedDateModel.lastWeekOptions.map((o) => o.value),
      ...portalCompletedDateModel.olderWeeks.flatMap((week) => [
        week.weekFilterValue,
        ...week.dayKeys,
      ]),
    ]);
    if (!validValues.has(portalCompletedDateFilter)) {
      setPortalCompletedDateFilter("all");
      setPortalCompletedDateMenu({ type: "root" });
    }
  }, [portalCompletedDateFilter, portalCompletedDateModel]);

  const portalProductOptions = useMemo(() => {
    const seen = new Map<string, string>();
    let hasBlank = false;
    for (const account of resourcePortalEmployees) {
      const raw = String(account.product || "").trim();
      if (!raw) {
        hasBlank = true;
        continue;
      }
      const key = raw.toLowerCase();
      if (!seen.has(key)) seen.set(key, raw);
    }
    const options = Array.from(seen.values()).sort((a, b) =>
      formatProductDisplayName(a).localeCompare(formatProductDisplayName(b), undefined, {
        sensitivity: "base",
        numeric: true,
      })
    );
    return { options, hasBlank };
  }, [resourcePortalEmployees]);

  const portalDomainOptions = useMemo(() => {
    const seen = new Map<string, string>();
    let hasBlank = false;
    for (const account of resourcePortalEmployees) {
      const raw = String(account.domain || "").trim();
      if (!raw) {
        hasBlank = true;
        continue;
      }
      const key = raw.toLowerCase();
      if (!seen.has(key)) seen.set(key, raw);
    }
    const options = Array.from(seen.values()).sort((a, b) =>
      a.localeCompare(b, undefined, { sensitivity: "base", numeric: true })
    );
    return { options, hasBlank };
  }, [resourcePortalEmployees]);

  useEffect(() => {
    if (portalProductFilter === "all") return;
    if (portalProductFilter === "__none__") {
      if (!portalProductOptions.hasBlank) setPortalProductFilter("all");
      return;
    }
    const stillPresent = portalProductOptions.options.some(
      (product) => product.toLowerCase() === portalProductFilter
    );
    if (!stillPresent) setPortalProductFilter("all");
  }, [portalProductFilter, portalProductOptions]);

  useEffect(() => {
    if (portalDomainFilter === "all") return;
    if (portalDomainFilter === "__none__") {
      if (!portalDomainOptions.hasBlank) setPortalDomainFilter("all");
      return;
    }
    const stillPresent = portalDomainOptions.options.some(
      (domain) => domain.toLowerCase() === portalDomainFilter
    );
    if (!stillPresent) setPortalDomainFilter("all");
  }, [portalDomainFilter, portalDomainOptions]);

  const filteredPortalEmployees = useMemo(() => {
    const term = testResultsSearch.trim().toLowerCase();
    const productKey = portalProductFilter.trim().toLowerCase();
    const domainKey = portalDomainFilter.trim().toLowerCase();
    const filtered = resourcePortalEmployees.filter((account) => {
      if (!matchesPortalTestStatusFilter(account.test_status, testStatusFilter)) {
        return false;
      }
      if (portalCompletedDateFilter !== "all") {
        const day = portalCompletedDayKey(portalPrimaryCompletedAt(account));
        if (!matchesPortalCompletedDateFilter(day, portalCompletedDateFilter)) return false;
      }
      if (productKey && productKey !== "all") {
        const accountProduct = String(account.product || "").trim();
        if (productKey === "__none__") {
          if (accountProduct) return false;
        } else if (accountProduct.toLowerCase() !== productKey) {
          return false;
        }
      }
      if (domainKey && domainKey !== "all") {
        const accountDomain = String(account.domain || "").trim();
        if (domainKey === "__none__") {
          if (accountDomain) return false;
        } else if (accountDomain.toLowerCase() !== domainKey) {
          return false;
        }
      }
      if (!term) return true;
      return (
        account.full_name?.toLowerCase().includes(term) ||
        account.employee_id?.toLowerCase().includes(term) ||
        account.role?.toLowerCase().includes(term) ||
        account.domain?.toLowerCase().includes(term) ||
        account.product?.toLowerCase().includes(term) ||
        (term.includes("nds") && account.product?.toLowerCase() === "sdl") ||
        account.email?.toLowerCase().includes(term) ||
        account.ddh?.toLowerCase().includes(term)
      );
    });

    return filtered.sort((a, b) => {
      const nameCmp = portalEmployeeName(a).localeCompare(portalEmployeeName(b), undefined, {
        sensitivity: "base",
        numeric: true,
      });
      if (nameCmp !== 0) return nameCmp;
      return String(a.employee_id || "").localeCompare(String(b.employee_id || ""), undefined, { numeric: true });
    });
  }, [
    resourcePortalEmployees,
    testResultsSearch,
    testStatusFilter,
    portalCompletedDateFilter,
    portalProductFilter,
    portalDomainFilter,
  ]);
  const portalTestAverages = useMemo(() => {
    const totals = new Map<string, { sum: number; count: number }>();
    for (const account of resourcePortalEmployees) {
      const employeeKey = normalizeEmployeeId(account.employee_id);
      if (!employeeKey) continue;
      const tests = Array.isArray(account.tests) ? account.tests : [];
      for (const test of tests) {
        if (mapBackendTestStatus(test.status) !== "completed" || test.score == null) continue;
        const score = Number(test.score);
        const max = Number(test.scoreMax ?? test.totalQuestions ?? 25);
        if (!Number.isFinite(score) || !Number.isFinite(max) || max <= 0) continue;
        const percentage = portalScorePercent(score, max);
        if (percentage == null) continue;
        const total = totals.get(employeeKey) || { sum: 0, count: 0 };
        total.sum += percentage;
        total.count += 1;
        totals.set(employeeKey, total);
      }
    }
    const averages = new Map<string, number>();
    for (const [employeeKey, total] of totals) {
      averages.set(employeeKey, total.sum / total.count);
    }
    return averages;
  }, [resourcePortalEmployees]);
  const portalPageRows = useMemo(
    () => getPageItems(filteredPortalEmployees, portalPage, adminListPageSize),
    [filteredPortalEmployees, portalPage, adminListPageSize]
  );
  useEffect(() => {
    setPortalPage(1);
  }, [testStatusFilter, portalCompletedDateFilter, portalProductFilter, portalDomainFilter]);

  const portalDateOnlyMatchCount = useMemo(() => {
    if (portalCompletedDateFilter === "all") return 0;
    return resourcePortalEmployees.filter((account) =>
      matchesPortalCompletedDateFilter(
        portalCompletedDayKey(portalPrimaryCompletedAt(account)),
        portalCompletedDateFilter
      )
    ).length;
  }, [resourcePortalEmployees, portalCompletedDateFilter]);

  const hasActivePortalFilters =
    Boolean(testResultsSearch.trim()) ||
    testStatusFilter !== "all" ||
    portalCompletedDateFilter !== "all" ||
    portalProductFilter !== "all" ||
    portalDomainFilter !== "all";

  const clearPortalFilters = () => {
    setTestResultsSearch("");
    setTestResultsSearchDraft("");
    setPortalPage(1);
    setTestStatusFilter("all");
    setPortalProductFilter("all");
    setPortalDomainFilter("all");
    setPortalCompletedDateFilter("all");
    setPortalCompletedDateMenu({ type: "root" });
  };

  const handleTogglePortalEmployeeSelect = (id: string) => {
    setSelectedPortalEmployeeIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleToggleAllPortalEmployees = () => {
    const currentListIds = filteredPortalEmployees.map((account) => account.employee_id);
    const allSelected =
      currentListIds.length > 0 &&
      currentListIds.every((id) => selectedPortalEmployeeIds.includes(id));
    if (allSelected) {
      setSelectedPortalEmployeeIds((prev) => prev.filter((id) => !currentListIds.includes(id)));
    } else {
      setSelectedPortalEmployeeIds((prev) => Array.from(new Set([...prev, ...currentListIds])));
    }
  };

  const handleBulkDeletePortalEmployees = () => {
    if (selectedPortalEmployeeIds.length === 0) return;
    setDeleteTargetId("bulk-portal-employees");
    setDeletePasswordInput("");
    setDeleteModalError(null);
  };

  const buildPortalMailRecipients = (employeeIds: string[]) => {
    return employeeIds
      .map((id) => {
        const account = resourcePortalEmployees.find((entry) => entry.employee_id === id);
        if (!account?.email) return null;
        return {
          employee_id: account.employee_id,
          email: account.email,
          full_name: portalEmployeeName(account),
        };
      })
      .filter(Boolean) as Array<{ employee_id: string; email: string; full_name: string }>;
  };

  const handleSendPortalEmployeeMail = async (account: {
    employee_id: string;
    email?: string | null;
    full_name?: string | null;
  }) => {
    if (!account.email) {
      setActionError("Cannot send mail: this employee has no email address.");
      return;
    }
    setPortalMailSendingId(account.employee_id);
    setActionError(null);
    setActionSuccess(null);
    try {
      const response = await fetch("/api/admin/employees/dispatch_mail", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          adminEmail,
          portal: true,
          recipients: [
            {
              employee_id: account.employee_id,
              email: account.email,
              full_name: portalEmployeeName(account),
            },
          ],
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Failed to send assessment invitation.");
      }
      const row = Array.isArray(data.dispatched) ? data.dispatched[0] : null;
      const sendStatus = String(row?.status || "").toLowerCase();
      if (sendStatus === "sent") {
        setActionSuccess(
          `Assessment invitation sent to ${portalEmployeeName(account)} (${account.email}).`
        );
      } else if (sendStatus.includes("failed")) {
        setActionError(
          row?.error
            ? `Invite logged but SMTP send failed: ${row.error}`
            : "Invite logged but SMTP send failed. Check SMTP settings on the API host."
        );
      } else {
        setActionSuccess(
          `Assessment invitation recorded for ${account.email} (simulated — SMTP not configured).`
        );
      }
      await loadEmails();
    } catch (err: any) {
      setActionError(err.message || "Failed to send assessment invitation.");
    } finally {
      setPortalMailSendingId(null);
    }
  };

  const handleBulkSendPortalEmployeeMails = async () => {
    const recipients = buildPortalMailRecipients(selectedPortalEmployeeIds);
    if (recipients.length === 0) {
      setActionError("Selected employees have no email addresses to send mail to.");
      return;
    }
    setIsBulkPortalMailing(true);
    setActionError(null);
    setActionSuccess(null);
    try {
      const response = await fetch("/api/admin/employees/dispatch_mail", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          adminEmail,
          portal: true,
          recipients,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Failed to send assessment invitations.");
      }
      const rows = Array.isArray(data.dispatched) ? data.dispatched : [];
      const sent = rows.filter((r: { status?: string }) => String(r.status || "").toLowerCase() === "sent").length;
      const failed = rows.filter((r: { status?: string }) => String(r.status || "").toLowerCase().includes("failed")).length;
      if (failed && !sent) {
        setActionError(
          `SMTP send failed for ${failed} invite(s). Check SMTP settings on the API host.`
        );
      } else if (failed) {
        setActionSuccess(
          `Sent ${sent} invite(s); ${failed} failed SMTP delivery (logged in outbox).`
        );
      } else if (sent) {
        setActionSuccess(`Assessment invitation sent to ${sent} selected employee(s).`);
      } else {
        setActionSuccess(
          `Recorded ${data.count || rows.length} invite(s) as simulated — SMTP is not configured on the API.`
        );
      }
      await loadEmails();
    } catch (err: any) {
      setActionError(err.message || "Failed to send assessment invitations.");
    } finally {
      setIsBulkPortalMailing(false);
    }
  };

  const portalDashboardStats = useMemo(() => {
    const scored = resourcePortalEmployees.filter((e) => e.score !== null && e.score !== undefined);
    const completed = resourcePortalEmployees.filter(
      (e) =>
        e.test_status === "completed" ||
        (Array.isArray(e.tests) && e.tests.some((t: any) => t?.status === "completed"))
    ).length;
    const pending = resourcePortalEmployees.filter((e) =>
      e.test_status === "pending" ||
      e.test_status === "not_started" ||
      e.test_status === "in_progress"
    ).length;
    return {
      mapped: resourcePortalEmployees.length,
      assigned: resourcePortalEmployees.filter((e) => e.test_id || (e.assigned_question_count ?? 0) > 0).length,
      pending,
      completed,
      globalAvgScore:
        scored.length > 0
          ? Math.round(scored.reduce((acc, curr) => acc + (curr.score || 0), 0) / scored.length)
          : 0,
      scoreMax: 25,
    };
  }, [resourcePortalEmployees]);

  const handleResetEmployeeTestClick = (
    testId: string | null,
    employeeId: string,
    employeeName: string,
    testTitle: string
  ) => {
    if (!testId) {
      setActionError("No assigned test found for this employee.");
      return;
    }
    setResetTargetEmployee({ testId, employeeId, employeeName, testTitle });
  };

  const handleConfirmResetEmployeeTest = async () => {
    if (!resetTargetEmployee) return;

    const { testId, employeeId, testTitle } = resetTargetEmployee;
    setResetTargetEmployee(null);
    setResettingTestId(testId);
    setActionError(null);
    try {
      const res = await fetch("/api/admin/employees/reset-test", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ testId, employeeId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to reset test");
      setActionSuccess(`Previous attempt saved for review. ${testTitle} reset for employee ${employeeId}.`);
      setTestAttemptDetails((prev) => {
        const next = { ...prev };
        delete next[testId];
        return next;
      });
      setSelectedResetTestByEmployee((prev) => {
        const next = { ...prev };
        delete next[employeeId];
        return next;
      });
      await loadEmployees({ fresh: true });
    } catch (err: any) {
      setActionError(err.message || "Failed to reset test");
    } finally {
      setResettingTestId(null);
    }
  };

  const handleResetPortalEmployeePassword = (account: {
    employee_id: string;
    email?: string | null;
    full_name?: string | null;
  }) => {
    if (!account.email) {
      setActionError("Cannot reset this employee's password: no email address is on file.");
      return;
    }
    setResetPortalPasswordTarget({
      employeeId: account.employee_id,
      employeeName: portalEmployeeName(account),
      email: account.email,
    });
  };

  const handleConfirmResetPortalEmployeePassword = async () => {
    if (!resetPortalPasswordTarget) return;
    const target = resetPortalPasswordTarget;
    setResetPortalPasswordTarget(null);
    setResettingPortalPasswordEmployeeId(target.employeeId);
    setActionError(null);
    setActionSuccess(null);
    try {
      const response = await fetch(
        `/api/admin/employee-portal/users/${encodeURIComponent(target.employeeId)}/reset-password`,
        { method: "POST" }
      );
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Failed to reset employee password.");
      if (!data.emailSent) {
        setActionError(data.message || `Password reset, but the notification email could not be sent to ${target.email}.`);
        return;
      }
      setActionSuccess(`Password reset for ${target.employeeName}. A temporary password was emailed to ${target.email}.`);
    } catch (err: any) {
      setActionError(err.message || "Failed to reset employee password.");
    } finally {
      setResettingPortalPasswordEmployeeId(null);
    }
  };

  const handleUpdatePortalEmployee = async (
    employeeId: string,
    field: "name" | "email" | "designation" | "department" | "product",
    value: string
  ) => {
    const nextValue = value.trim();
    if (["name", "email", "product"].includes(field) && !nextValue) {
      setActionError(`${field === "name" ? "Name" : field === "email" ? "Email" : "Product"} cannot be empty.`);
      setTimeout(() => setActionError(null), 4000);
      return;
    }
    if (field === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(nextValue)) {
      setActionError("Enter a valid email address.");
      setTimeout(() => setActionError(null), 4000);
      return;
    }
    setSavingPortalEmployeeId(employeeId);
    setActionError(null);
    setActionSuccess(null);
    try {
      const response = await fetch(
        `/api/admin/employee-portal/users/${encodeURIComponent(employeeId)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ [field]: nextValue }),
        }
      );
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Failed to update employee details.");
      setEditingEmployeeKey(null);
      setActionSuccess(`Employee ${field} updated for ${employeeId}. Assessment scores were not changed.`);
      await loadEmployees({ fresh: true });
    } catch (err: any) {
      setActionError(err.message || "Failed to update employee details.");
    } finally {
      setSavingPortalEmployeeId(null);
    }
  };

  const renderPortalEditableCell = (
    account: any,
    field: "name" | "email" | "designation" | "department" | "product",
    value: string,
    display: React.ReactNode,
    className: string
  ) => {
    const employeeId = String(account.employee_id || "");
    const editorKey = `${employeeId}:portal:${field}`;
    if (editingEmployeeKey === editorKey) {
      return (
        <InlineCellEditor
          value={editingEmployeeValue}
          type={field === "email" ? "email" : "text"}
          className="w-full min-w-20 p-1 text-[10px] font-semibold rounded border border-indigo-200 bg-white text-slate-800 outline-none focus:ring-1 focus:ring-indigo-400 dark:bg-slate-900 dark:border-slate-800 dark:text-slate-200"
          onSave={(next) => handleUpdatePortalEmployee(employeeId, field, next)}
          onCancel={() => setEditingEmployeeKey(null)}
        />
      );
    }

    return (
      <div className="group flex min-w-0 items-center gap-1">
        <span className={`${className} min-w-0 truncate`} title={String(display || "")}>
          {display || "—"}
        </span>
        {account.product_qb_eligible ? (
          <button
            type="button"
            disabled={savingPortalEmployeeId === employeeId}
            onClick={() => {
              setEditingEmployeeKey(editorKey);
              setEditingEmployeeValue(value);
            }}
            className="shrink-0 rounded p-0.5 text-slate-400 opacity-0 transition-opacity group-hover:opacity-100 hover:text-indigo-600 disabled:opacity-40 dark:hover:text-indigo-400"
            title={`Edit ${field}`}
            aria-label={`Edit employee ${field}`}
          >
            {savingPortalEmployeeId === employeeId ? (
              <Loader2 className="h-3 w-3 animate-spin" />
            ) : (
              <Edit2 className="h-3 w-3" />
            )}
          </button>
        ) : null}
      </div>
    );
  };

  const handleDeleteEmployeeVideo = (
    testId: string,
    employeeId: string,
    employeeName: string
  ) => {
    setConfirmDialog({
      title: "Delete Proctoring Video",
      message: `Delete the proctoring video only for ${employeeName || employeeId}? This removes the recording from storage. Test score, status, and answers will not be changed.`,
      confirmLabel: "Delete Video",
      onConfirm: () => performDeleteEmployeeVideo(testId, employeeId, employeeName),
    });
  };

  const performDeleteEmployeeVideo = async (
    testId: string,
    employeeId: string,
    employeeName: string
  ) => {
    setDeletingVideoTestId(testId);
    setActionError(null);
    try {
      const res = await fetch("/api/admin/employees/delete-video", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ testId, employeeId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to delete video");
      setActionSuccess(
        `Proctoring video deleted for ${employeeName || employeeId}. Score and test status unchanged.`
      );
      if (videoPreview?.testId === testId) {
        setVideoPreview(null);
      }
      await loadEmployees({ fresh: true });
    } catch (err: any) {
      setActionError(err.message || "Failed to delete video");
    } finally {
      setDeletingVideoTestId(null);
    }
  };

  const fetchTestVideoBlob = async (
    testId: string,
    employeeId: string,
    employeeName?: string
  ) => {
    const fileName = portalVideoFileName(employeeId, employeeName || employeeId);
    const res = await adminFetch(
      `/api/admin/employee-tests/${testId}/video?filename=${encodeURIComponent(fileName)}&inline=1`
    );
    if (!res.ok) {
      let message = "Recording not available for this test.";
      try {
        const payload = await res.json();
        if (payload?.error) message = payload.error;
      } catch {
        // ignore
      }
      throw new Error(message);
    }
    const contentType = res.headers.get("content-type") || "";
    if (contentType.includes("application/json")) {
      throw new Error("Recording not available for this test.");
    }
    const arrayBuffer = await res.arrayBuffer();
    if (!arrayBuffer.byteLength) throw new Error("Recording file is empty.");
    if (arrayBuffer.byteLength < 512) throw new Error("Recording file is too small or incomplete.");
    const blob = new Blob([arrayBuffer], { type: "video/webm" });
    return { blob, fileName };
  };

  const buildVideoStreamUrl = (
    testId: string,
    fileName: string,
    token: string,
    opts?: { cdn?: boolean }
  ) => {
    const params = new URLSearchParams({
      inline: "1",
      filename: fileName,
      token,
    });
    if (opts?.cdn) params.set("cdn", "1");
    return `/api/admin/employee-tests/${testId}/video?${params.toString()}`;
  };

  const handleDownloadTestVideo = async (
    testId: string,
    employeeId: string,
    employeeName?: string
  ) => {
    try {
      const { blob, fileName } = await fetchTestVideoBlob(testId, employeeId, employeeName);
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      setActionSuccess(
        "Video downloaded. Open it in Chrome/Edge or VLC — Windows Media Player does not support WebM."
      );
    } catch (err: any) {
      setActionError(err.message || "Failed to download test recording");
    }
  };

  const handlePlayTestVideo = (
    testId: string,
    employeeId: string,
    employeeName?: string
  ) => {
    if (videoPreview?.url?.startsWith("blob:")) {
      URL.revokeObjectURL(videoPreview.url);
    }
    setActionError(null);
    const token =
      typeof window !== "undefined" ? window.sessionStorage.getItem("admin_token") : null;
    if (!token) {
      setActionError("Admin session expired. Please log in again.");
      return;
    }
    const fileName = portalVideoFileName(employeeId, employeeName || employeeId);
    setVideoPreview({
      url: buildVideoStreamUrl(testId, fileName, token),
      title: employeeName || employeeId || fileName,
      testId,
      employeeId,
      employeeName,
      mode: "stream",
    });
  };

  const handleVideoPlaybackError = async () => {
    if (!videoPreview) return;
    const { testId, employeeId, employeeName, mode, title } = videoPreview;

    if (mode === "stream") {
      try {
        const { blob } = await fetchTestVideoBlob(testId, employeeId, employeeName);
        if (videoPreview.url?.startsWith("blob:")) {
          URL.revokeObjectURL(videoPreview.url);
        }
        setVideoPreview({
          url: URL.createObjectURL(blob),
          title,
          testId,
          employeeId,
          employeeName,
          mode: "blob",
        });
        return;
      } catch {
        // fall through to CDN
      }
    }

    if (mode === "stream" || mode === "blob") {
      const token =
        typeof window !== "undefined" ? window.sessionStorage.getItem("admin_token") : null;
      if (token) {
        if (videoPreview.url?.startsWith("blob:")) {
          URL.revokeObjectURL(videoPreview.url);
        }
        const fileName = portalVideoFileName(employeeId, employeeName || employeeId);
        setVideoPreview({
          url: buildVideoStreamUrl(testId, fileName, token, { cdn: true }),
          title,
          testId,
          employeeId,
          employeeName,
          mode: "cdn",
        });
        return;
      }
    }

    setActionError(
      "Could not play this recording in the browser. Use Download and open the file in Chrome or VLC."
    );
  };

  const handleExportPortalData = async () => {
    if (isExportingPortal) return;
    setIsExportingPortal(true);
    setActionError(null);
    try {
      const res = await fetch(`/api/admin/employees/export-portal?email=${encodeURIComponent(adminEmail)}`);
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Export failed");
      }

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.setAttribute("href", url);
      link.setAttribute(
        "download",
        `employee_portal_test_results_${new Date().toISOString().split("T")[0]}.xlsx`
      );
      link.style.visibility = "hidden";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      setActionSuccess("Portal Excel export downloaded.");
      setTimeout(() => setActionSuccess(null), 3000);
    } catch (excelErr: any) {
      console.error("Failed to export Excel:", excelErr);
      setActionError(excelErr.message || "Failed to export portal data");
      setTimeout(() => setActionError(null), 5000);
    } finally {
      setIsExportingPortal(false);
    }
  };

  const handleExportPortalSummary = async () => {
    if (isExportingPortalSummary) return;
    setIsExportingPortalSummary(true);
    setActionError(null);
    try {
      const res = await fetch(
        `/api/admin/employees/export-portal-summary?email=${encodeURIComponent(adminEmail)}`
      );
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Summary export failed");
      }

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `employee_portal_summary_${new Date().toISOString().split("T")[0]}.xlsx`;
      link.style.visibility = "hidden";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      setActionSuccess("Portal summary downloaded.");
      setTimeout(() => setActionSuccess(null), 3000);
    } catch (summaryErr: any) {
      console.error("Failed to export portal summary:", summaryErr);
      setActionError(summaryErr.message || "Failed to export portal summary");
      setTimeout(() => setActionError(null), 5000);
    } finally {
      setIsExportingPortalSummary(false);
    }
  };

  const isCloudDocsIngest = process.env.NEXT_PUBLIC_CLOUD_DOCS_INGEST === "1";

  const loadLogs = async () => {
    if (!readAdminAccessFlags().permissions.systemLogs) return;
    setIsSystemLogsLoading(true);
    try {
      const params = new URLSearchParams({
        module: logsModuleFilter,
        status: logsStatusFilter,
        level: logsLevelFilter === "all" ? "" : logsLevelFilter,
        user: logsUserFilter,
        from: logsFromFilter,
        to: logsToFilter,
        search: logsSearch,
      });
      const [data, metrics] = await Promise.all([
        fetchJsonWithRetry(`/api/admin/logs?${params}`, { timeoutMs: 30000, retries: 2, label: "logs" }),
        fetchJsonWithRetry("/api/admin/logs/metrics", { timeoutMs: 30000, retries: 1, label: "log metrics" }),
      ]);
      if (Array.isArray(data?.logs)) {
        setSystemLogs(data.logs);
        setSystemLogsTotal(typeof data.total === "number" ? data.total : data.logs.length);
        if (metrics && typeof metrics === "object") setLogMetrics(metrics);
      } else {
        console.warn("[admin] logs payload missing/timed out; keeping prior state");
      }
    } catch (err) {
      console.error("Failed to fetch system logs", err);
    } finally {
      setIsSystemLogsLoading(false);
    }
  };

  const loadPortalSettings = async () => {
    try {
      const data = await fetchJsonWithRetry("/api/portal_settings", {
        timeoutMs: 20000,
        retries: 2,
        label: "portal_settings",
      });
      if (isPortalSettingsPayload(data)) {
        setPortalSettings({
          showSystemLogsViewer: data.showSystemLogsViewer !== false,
        });
      }
    } catch (err) {
      console.error("Failed to load portal settings:", err);
    }
  };

  const loadInitialData = async (emailToUse?: string) => {
    const email = emailToUse || adminEmail;
    setLoading(true);
    setIsJdLoading(true);
    setIsEmailsLoading(true);
    setIsEmployeesLoading(true);
    setIsLogsLoading(true);
    setIsSystemLogsLoading(true);

    let emailsRetrying = false;
    let logsRetrying = false;
    let resetLogsRetrying = false;

    try {
      const sendJdId =
        selectedJdId && !selectedJdId.includes("@") ? selectedJdId : "all";

      const startupPermissions = readAdminAccessFlags().permissions;
      const [jdData, resumesData, emailsData, employeesData, resetLogsData, logsData, settingsData] =
        await Promise.all([
          fetchJsonWithRetry(`/api/admin/jd?email=${encodeURIComponent(email)}`, {
            timeoutMs: 60000,
            retries: 1,
            label: "jd",
          }),
          fetchJsonWithRetry(`/api/admin/resumes?email=${encodeURIComponent(email)}`, {
            timeoutMs: 60000,
            retries: 1,
            label: "resumes",
          }),
          startupPermissions.emailOutbox
            ? fetchJsonWithRetry(`/api/admin/emails?email=${encodeURIComponent(email)}`, {
                timeoutMs: 45000,
                retries: 2,
                label: "emails",
              })
            : Promise.resolve(null),
          fetchJsonWithRetry(
            `/api/admin/employees?activeJdId=${encodeURIComponent(sendJdId)}&fresh=1&email=${encodeURIComponent(email)}`,
            { timeoutMs: 60000, retries: 1, label: "employees" }
          ),
          fetchJsonWithRetry("/api/admin/reset_logs", {
            timeoutMs: 30000,
            retries: 2,
            label: "reset_logs",
          }),
          startupPermissions.systemLogs
            ? fetchJsonWithRetry(
                `/api/admin/logs?module=${logsModuleFilter}&status=${logsStatusFilter}&search=${encodeURIComponent(logsSearch)}`,
                { timeoutMs: 30000, retries: 2, label: "logs" }
              )
            : Promise.resolve(null),
          fetchJsonWithRetry("/api/portal_settings", {
            timeoutMs: 20000,
            retries: 2,
            label: "portal_settings",
          }),
        ]);

      const fetchedJds = Array.isArray(jdData?.jds) ? jdData.jds : null;
      if (fetchedJds) {
        setJds(fetchedJds);

        let initialJdId = "all";
        let initialJdText = "";
        if (fetchedJds.length > 0) {
          const namedPinned = fetchedJds.find((j: any) => isNamedPinnedJd(j));
          if (namedPinned && !readPinnedJdId()) {
            try {
              localStorage.setItem(PINNED_JD_STORAGE_KEY, namedPinned.id);
            } catch {}
            setPinnedJdId(namedPinned.id);
          }
          const defaultJd = pickDefaultJd(fetchedJds);
          if (defaultJd) {
            initialJdId = defaultJd.id;
            initialJdText = defaultJd.jdText;
          }
          setSelectedJdId(initialJdId);
          setJdSavedText(initialJdText);
          setJdText(initialJdText);
        } else {
          setSelectedJdId(canViewAllScreeningData ? "all" : "");
          setJdSavedText("");
          setJdText("");
        }
      } else {
        console.warn("[admin] jd payload missing/timed out; retrying JD load");
        await loadJobDescriptions(email);
      }

      if (Array.isArray(resumesData?.resumes)) {
        setResumes(resumesData.resumes);
      } else {
        console.warn("[admin] resumes payload missing/timed out; keeping prior state");
      }

      if (Array.isArray(emailsData?.emails)) {
        applyEmails(emailsData.emails);
      } else {
        console.warn("[admin] emails payload missing/timed out; retrying");
        emailsRetrying = true;
        void loadEmails(email);
      }

      if (Array.isArray(employeesData?.employees)) {
        setEmployees(employeesData.employees);
      } else {
        console.warn("[admin] employees payload missing/timed out; retrying");
        void loadEmployees({ fresh: true });
      }

      if (Array.isArray(employeesData?.allTestResults)) {
        setAllTestResults(employeesData.allTestResults);
      }
      if (Array.isArray(employeesData?.resourcePortalEmployees)) {
        setResourcePortalEmployees(employeesData.resourcePortalEmployees);
      }

      if (Array.isArray(resetLogsData?.logs)) {
        setResetLogs(resetLogsData.logs);
      } else {
        console.warn("[admin] reset_logs payload missing/timed out; retrying");
        resetLogsRetrying = true;
        void loadResetLogs();
      }
      if (Array.isArray(logsData?.logs)) {
        setSystemLogs(logsData.logs);
        setSystemLogsTotal(typeof logsData.total === "number" ? logsData.total : logsData.logs.length);
      } else {
        console.warn("[admin] logs payload missing/timed out; retrying");
        logsRetrying = true;
        void loadLogs();
      }

      if (isPortalSettingsPayload(settingsData)) {
        setPortalSettings({
          showSystemLogsViewer: settingsData.showSystemLogsViewer !== false,
        });
      } else {
        console.warn("[admin] portal_settings payload missing/timed out; retrying");
        void loadPortalSettings();
      }
    } catch (err) {
      console.error("Failed to load initial data", err);
    } finally {
      isInitialLoadRef.current = false;
      setDashboardReady(true);
      setLoading(false);
      setIsJdLoading(false);
      if (!emailsRetrying) setIsEmailsLoading(false);
      setIsEmployeesLoading(false);
      if (!resetLogsRetrying) setIsLogsLoading(false);
      if (!logsRetrying) setIsSystemLogsLoading(false);
    }
  };

  const handleTogglePortalSetting = async (key: "showSystemLogsViewer") => {
    setIsUpdatingSettings(true);
    const updatedVal = !portalSettings[key];
    const newSettings = {
      ...portalSettings,
      [key]: updatedVal
    };
    
    // Optimistic UI update
    setPortalSettings(newSettings);
    
    try {
      const token = typeof window !== "undefined" ? window.sessionStorage.getItem("admin_token") || "" : "";
      const res = await fetch("/api/admin/portal_settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token,
          settings: newSettings,
          adminEmail
        })
      });
      const result = await res.json();
      if (!res.ok) {
        throw new Error(result.error || "Failed to update portal settings.");
      }
      setActionSuccess("Employee portal configuration updated successfully.");
      setTimeout(() => setActionSuccess(null), 3000);
    } catch (err: any) {
      // Revert optimistic update
      setPortalSettings(portalSettings);
      setActionError(err.message || "Failed to update settings.");
      setTimeout(() => setActionError(null), 3000);
    } finally {
      setIsUpdatingSettings(false);
    }
  };

  const refreshInFlightRef = useRef(false);

  const handleRefresh = async (type: "requirements" | "candidates" | "employees" | "interviews" | "all") => {
    if (refreshInFlightRef.current || refreshingType) return;
    refreshInFlightRef.current = true;
    setRefreshingType(type);
    const steps =
      type === "all"
        ? (["requirements", "candidates", "employees", "interviews"] as const)
        : ([type] as const);
    setPipelineStatus(`Ingestion: Scanning & refreshing ${type}...`);
    setActivityLogs(prev => [`[${new Date().toLocaleTimeString()}] Starting folder scan and refresh for ${type}...`, ...prev]);
    try {
      const sendJdId = (selectedJdId && !selectedJdId.includes("@")) ? selectedJdId : "all";
      const jdQuery = `&activeJdId=${encodeURIComponent(sendJdId)}`;
      const emailQuery = adminEmail ? `&email=${encodeURIComponent(adminEmail)}` : "";
      for (const step of steps) {
        setPipelineStatus(`Ingestion: Scanning & refreshing ${step}...`);
        const res = await adminFetch(`/api/admin/refresh?type=${step}${jdQuery}${emailQuery}`, {
          method: "POST"
        });
        const result = await res.json();
        if (!res.ok || !result.success) {
          throw new Error(result.error || `Failed to refresh ${step}`);
        }
      }
      const reloads: Array<Promise<unknown>> = [];
      if (steps.includes("requirements" as never)) reloads.push(loadJobDescriptions());
      if (steps.some((step) => step === "candidates" || step === "interviews")) reloads.push(loadResumes());
      if (steps.includes("employees" as never)) reloads.push(loadEmployees({ fresh: true }));
      if (type === "all") reloads.push(loadEmails());
      reloads.push(loadLogs());
      await Promise.all(reloads);
      setPipelineStatus(`Ingestion: Idle (Last scan: ${new Date().toLocaleTimeString()})`);
      setActivityLogs(prev => [`[${new Date().toLocaleTimeString()}] Scan & refresh for ${type} completed.`, ...prev]);
      setActionSuccess(
        type === "all"
          ? "Scan & refresh of all sources completed successfully."
          : `Scan & refresh of ${type} completed successfully.`
      );
      setTimeout(() => setActionSuccess(null), 3000);
    } catch (err: any) {
      setPipelineStatus("Ingestion: Error");
      setActivityLogs(prev => [`[${new Date().toLocaleTimeString()}] Scan & refresh for ${type} failed: ${err.message}`, ...prev]);
      void loadLogs();
      setActionError(`Scan & refresh of ${type} failed: ${err.message}`);
      setTimeout(() => setActionError(null), 5000);
    } finally {
      refreshInFlightRef.current = false;
      setRefreshingType(null);
    }
  };

  const isCorpPoolRosterFileName = (filename: string) => {
    const n = String(filename || "").toLowerCase().replace(/[_'`’]/g, " ");
    if (!/\.(xlsx|xls|csv)$/i.test(n)) return false;
    return n.includes("corp pool") || n.includes("active list") || n.includes("employee list");
  };

  const inferUnifiedCategory = (file: File, selected: string) => {
    const name = file.name.toLowerCase();
    const collapsed = name.replace(/\s+/g, "_");
    if (selected === "interview") return "employee";
    if (/\d+\s*br\.(docx|doc|pdf|txt|html|htm)$/i.test(name)) return "jd";
    if (/\.(xlsx|xls|csv)$/i.test(name) && (/\d+\s*br/i.test(name) || /br_rawdata/i.test(collapsed))) {
      return "br";
    }
    if (selected === "br") return "br";
    if (selected === "jd") return "jd";
    if (isPortalMappingFileName(file.name)) return "portal-mapping";
    if (selected === "portal-mapping") return "portal-mapping";
    if (isCorpPoolRosterFileName(file.name)) return "employee";
    if (name.endsWith(".csv")) return "employee";
    return selected;
  };

  const ingestUnifiedFile = async (file: File) => {
    let category = inferUnifiedCategory(file, uploadCategory);
    const isResumeDoc = /\.(pdf|docx|doc)$/i.test(file.name);
    const isExplicitResume = uploadCategory === "resume" && isResumeDoc;
    const askPlace = !isExplicitResume && /\.(xlsx|xls|csv|pdf|docx|doc|txt|html|htm)$/i.test(file.name);

    if (askPlace) {
      setPipelineStatus(`Ingestion: Placing ${file.name}…`);
      try {
        const formData = new FormData();
        formData.append("file", file);
        const placeRes = await adminFetch("/api/admin/files/llm-place", { method: "POST", body: formData });
        const placeJson = await placeRes.json();
        if (placeRes.ok && placeJson.placement?.category) {
          const p = placeJson.placement;
          const accepted = await new Promise<boolean>((resolve) => {
            setConfirmDialog({
              title: "Where this file goes",
              message: `${file.name}\n\nPlace in: ${p.placeIn}\n${p.why}${
                p.columns?.emp_no ? `\nEmp No column: ${p.columns.emp_no}` : ""
              }${p.columns?.skills ? `\nSkills column: ${p.columns.skills}` : ""}${
                p.suggestedTitle ? `\nJD title: ${p.suggestedTitle}` : ""
              }`,
              confirmLabel: "Upload there",
              onConfirm: () => resolve(true),
              onCancel: () => resolve(false),
            });
          });
          if (!accepted) {
            setPipelineStatus("Ingestion: Idle");
            return;
          }
          category = p.category;
          setUploadCategory(category === "employee" ? "employee" : category === "jd" || category === "br" ? "jd" : uploadCategory);
        }
      } catch (err: any) {
        setActivityLogs((prev) => [
          `[${new Date().toLocaleTimeString()}] File classify skipped: ${err.message}`,
          ...prev,
        ]);
      }
    }

    if (category === "employee" && uploadCategory !== "employee") {
      setUploadCategory("employee");
    }
    if (category === "portal-mapping" && uploadCategory !== "portal-mapping") {
      setUploadCategory("portal-mapping");
    }

    setPipelineStatus(`Ingestion: Uploading ${file.name}...`);
    setActivityLogs(prev => [`[${new Date().toLocaleTimeString()}] Uploading ${file.name} to ${category}...`, ...prev]);

    const formData = new FormData();
    formData.append("file", file);
    formData.append("category", category);
    if (adminEmail) formData.append("actorEmail", adminEmail);
    const sendJdId = (selectedJdId && !selectedJdId.includes("@")) ? selectedJdId : "";
    if (sendJdId) {
      formData.append("activeJdId", sendJdId);
    }

    try {
        const res = await adminFetch("/api/admin/upload_unified", {
        method: "POST",
        body: formData
      });
      const result = await res.json();
      if (result.success) {
        setPipelineStatus(`Ingestion: Idle`);
        setActivityLogs(prev => [`[${new Date().toLocaleTimeString()}] Successfully uploaded and parsed ${file.name}`, ...prev]);

        const usedCategory = result.category || category;
        if (usedCategory === "resume") {
          await loadResumes();
        } else if (usedCategory === "jd" || usedCategory === "br") {
          await loadJobDescriptions();
        } else if (usedCategory === "employee") {
          if (Array.isArray(result.refreshResult?.employees)) {
            setEmployees(result.refreshResult.employees);
          } else {
            await loadEmployees({ fresh: true });
          }
        } else if (usedCategory === "portal-mapping") {
          await loadEmployees({ fresh: true });
        }
        await loadLogs();

        const loaded = Number(result.refreshResult?.loaded);
        const added = Number(result.refreshResult?.added);
        const convertedJDs = Number(result.refreshResult?.convertedJDs);
        const incomingBrRows = Number(result.refreshResult?.incomingBrRows);
        setActionSuccess(
          usedCategory === "employee" && Number.isFinite(added) && added > 0
            ? `Added ${added} ${added === 1 ? "person" : "people"} to Corp Pool (${loaded} total).`
            : usedCategory === "employee" && Number.isFinite(loaded)
              ? `Corp Pool now has ${loaded} people.`
            : usedCategory === "portal-mapping"
              ? `Stored ${file.name} in shared Portal Mapping. Live questions still use the current snapshot.`
            : usedCategory === "jd" && Number.isFinite(convertedJDs) && convertedJDs > 0
              ? `Added ${convertedJDs} requirement${convertedJDs === 1 ? "" : "s"} from ${file.name}.`
              : usedCategory === "br" && Number.isFinite(incomingBrRows) && incomingBrRows > 0
                ? `Loaded ${incomingBrRows} requirement row${incomingBrRows === 1 ? "" : "s"} from ${file.name}.`
                : `Upload and automated ingestion of ${file.name} successful.`
        );
        setTimeout(() => setActionSuccess(null), 3000);
      } else {
        throw new Error(result.error || "Failed to process upload");
      }
    } catch (err: any) {
      setPipelineStatus("Ingestion: Error");
      setActivityLogs(prev => [`[${new Date().toLocaleTimeString()}] Unified upload failed: ${err.message}`, ...prev]);
      setActionError(`Upload failed: ${err.message}`);
      setTimeout(() => setActionError(null), 5000);
    }
  };

  const handleUnifiedUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      await ingestUnifiedFile(file);
    } finally {
      if (e.target) e.target.value = "";
    }
  };

  employeesRef.current = employees;

  const flushShortlistIntent = () => {
    if (shortlistFlushInFlightRef.current) {
      scheduleShortlistFlush();
      return;
    }
    const changes = Array.from(shortlistIntentRef.current.entries()).map(([employeeId, shortlisted]) => ({
      employeeId,
      shortlisted,
    }));
    shortlistIntentRef.current.clear();
    if (!changes.length) return;

    shortlistFlushInFlightRef.current = true;
    void adminFetch("/api/admin/employees", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ changes }),
    })
      .then(async (res) => {
        const result = await res.json().catch(() => ({}));
        if (!res.ok || !result.success) {
          throw new Error(result.error || "Failed");
        }
      })
      .catch((err: any) => {
        setActionError(`Shortlist save failed: ${err.message}`);
        setTimeout(() => setActionError(null), 4000);
        void loadEmployees({ fresh: true });
      })
      .finally(() => {
        shortlistFlushInFlightRef.current = false;
        if (shortlistIntentRef.current.size > 0) {
          scheduleShortlistFlush();
        }
      });
  };

  const scheduleShortlistFlush = () => {
    if (shortlistFlushTimerRef.current) clearTimeout(shortlistFlushTimerRef.current);
    shortlistFlushTimerRef.current = setTimeout(() => {
      shortlistFlushTimerRef.current = null;
      flushShortlistIntent();
    }, 280);
  };

  const applyShortlistValues = (nextById: Map<string, boolean>) => {
    for (const [id, value] of nextById) {
      shortlistIntentRef.current.set(id, value);
    }
    employeesRef.current = employeesRef.current.map((emp) =>
      nextById.has(emp.employee_id) ? { ...emp, shortlisted: Boolean(nextById.get(emp.employee_id)) } : emp
    );
    setEmployees((prev) =>
      prev.map((emp) =>
        nextById.has(emp.employee_id) ? { ...emp, shortlisted: Boolean(nextById.get(emp.employee_id)) } : emp
      )
    );
    setActiveEmployee((prev: any) =>
      prev && nextById.has(prev.employee_id)
        ? { ...prev, shortlisted: Boolean(nextById.get(prev.employee_id)) }
        : prev
    );
    scheduleShortlistFlush();
  };

  const handleShortlistEmployee = (employeeId: string, currentlyShortlisted?: boolean) => {
    const pending = shortlistIntentRef.current.get(employeeId);
    const previousValue =
      typeof pending === "boolean"
        ? pending
        : typeof currentlyShortlisted === "boolean"
          ? currentlyShortlisted
          : Boolean(employeesRef.current.find((emp) => emp.employee_id === employeeId)?.shortlisted);
    const next = !previousValue;
    applyShortlistValues(new Map([[employeeId, next]]));
  };

  const handleBulkShortlistEmployees = (shortlisted: boolean, ids?: string[]) => {
    const targetIds = ids?.length ? ids : selectedEmployeeIds;
    if (!targetIds.length) return;
    applyShortlistValues(new Map(targetIds.map((id) => [id, shortlisted])));
    setActionSuccess(
      shortlisted
        ? `Shortlisted ${targetIds.length} ${targetIds.length === 1 ? "person" : "people"}.`
        : `Removed ${targetIds.length} from the shortlist.`
    );
    setTimeout(() => setActionSuccess(null), 2500);
  };

  const handleUpdateCorpPoolEmployee = async (
    employeeId: string,
    field: "full_name" | "employee_id" | "department" | "skills" | "designation",
    value: string
  ) => {
    const updates: Record<string, string> = { [field]: value.trim() };
    if (field !== "skills" && field !== "department" && !updates[field]) {
      setActionError("This field cannot be empty.");
      setTimeout(() => setActionError(null), 4000);
      return;
    }
    try {
      const res = await adminFetch("/api/admin/employees", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ employeeId, updates }),
      });
      const result = await res.json();
      if (!res.ok || !result.success) throw new Error(result.error || "Failed to update employee");
      const saved = result.employee;
      setEmployees((prev) =>
        prev.map((emp) => (emp.employee_id === employeeId ? { ...emp, ...saved } : emp))
      );
      setActiveEmployee((prev: any) =>
        prev?.employee_id === employeeId ? { ...prev, ...saved } : prev
      );
      if (field === "employee_id" && saved?.employee_id && saved.employee_id !== employeeId) {
        setSelectedEmployeeIds((prev) =>
          prev.map((id) => (id === employeeId ? saved.employee_id : id))
        );
      }
      setEditingEmployeeKey(null);
      setActionSuccess("Corp Pool row updated.");
      setTimeout(() => setActionSuccess(null), 2500);
    } catch (err: any) {
      setActionError(err.message || "Failed to update Corp Pool row");
      setTimeout(() => setActionError(null), 4000);
    }
  };

  const handleExportEmployees = async () => {
    const sendJdId = (selectedJdId && !selectedJdId.includes("@")) ? selectedJdId : "all";
    const jdQuery = `activeJdId=${encodeURIComponent(sendJdId)}`;
    try {
      const res = await adminFetch(`/api/admin/employees?export=true&${jdQuery}`);
      if (!res.ok) throw new Error("Export failed");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "corp-pool-export.csv";
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (err: any) {
      setActionError(err.message || "Failed to export Corp Pool.");
      setTimeout(() => setActionError(null), 4000);
    }
  };

  const handleUploadMatchScores = async (files: File[]) => {
    const picked = files.filter((f) => f && f.size > 0);
    if (!picked.length) return;
    setIsImportingMatchScores(true);
    setActionError(null);
    try {
      const body = new FormData();
      for (const file of picked) body.append("files", file);
      const res = await adminFetch("/api/admin/employees/percentage-matching", { method: "POST", body });
      const contentType = res.headers.get("content-type") || "";
      if (!res.ok || contentType.includes("application/json")) {
        const result = await res.json().catch(() => ({}));
        throw new Error(result.error || "Failed to build Percentage summary.");
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "Percentage summary.xlsx";
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setActionSuccess(`Built Percentage summary from ${picked.length} JD/BR match file${picked.length === 1 ? "" : "s"}.`);
      setTimeout(() => setActionSuccess(null), 6000);
    } catch (err: any) {
      setActionError(err.message || "Failed to build Percentage summary.");
      setTimeout(() => setActionError(null), 5000);
    } finally {
      setIsImportingMatchScores(false);
      if (matchScoreInputRef.current) matchScoreInputRef.current.value = "";
    }
  };

  const handleDispatchEmployeeMails = async () => {
    const selectedShortlistedIds = selectedEmployeeIds.filter((id) =>
      employees.some((emp) => emp.employee_id === id && emp.shortlisted)
    );
    const mailAllShortlisted = selectedEmployeeIds.length === 0;
    if (!mailAllShortlisted && !selectedShortlistedIds.length) {
      setActionError("Only shortlisted people can be sent mail. Shortlist them first.");
      setTimeout(() => setActionError(null), 4000);
      return;
    }

    const token = typeof window !== "undefined" ? window.sessionStorage.getItem("admin_token") || "" : "";
    setIsDispatchingMails(true);
    setActionError(null);
    setActionSuccess(null);
    try {
      const response = await fetch("/api/admin/employees/dispatch_mail", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(
          mailAllShortlisted
            ? { token, adminEmail }
            : { token, adminEmail, employeeIds: selectedShortlistedIds }
        ),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Failed to dispatch email invitations.");
      }
      const skipped = mailAllShortlisted ? 0 : selectedEmployeeIds.length - selectedShortlistedIds.length;
      setActionSuccess(
        skipped > 0
          ? `Sent mail to ${data.count} shortlisted ${data.count === 1 ? "person" : "people"}. ${skipped} not shortlisted ${skipped === 1 ? "was" : "were"} skipped.`
          : `Successfully dispatched assessment invitation to ${data.count} shortlisted ${data.count === 1 ? "person" : "people"}.`
      );
      if (!mailAllShortlisted) setSelectedEmployeeIds([]);
      await loadEmails();
    } catch (err: any) {
      console.error(err);
      setActionError(err.message || "Failed to dispatch emails.");
    } finally {
      setIsDispatchingMails(false);
    }
  };

  const handleDownloadSystemLogs = async () => {
    try {
      const res = await adminFetch(
        `/api/admin/logs?module=${encodeURIComponent(logsModuleFilter)}&format=${logsExportFormat}&status=${logsStatusFilter}&level=${logsLevelFilter === "all" ? "" : logsLevelFilter}&user=${encodeURIComponent(logsUserFilter)}&from=${logsFromFilter}&to=${logsToFilter}&search=${encodeURIComponent(logsSearch)}`
      );
      if (!res.ok) throw new Error("Download failed");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `system-logs-${logsModuleFilter}.${logsExportFormat}`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (err: any) {
      setActionError(err.message || "Failed to download system logs.");
      setTimeout(() => setActionError(null), 4000);
    }
  };

  const handleExportInterviews = async () => {
    const shortlisted = scoredEmployees.filter((emp) => emp.shortlisted);
    if (!shortlisted.length) {
      setActionError("Shortlist at least one person in Corp Pool before exporting interviews.");
      setTimeout(() => setActionError(null), 4000);
      return;
    }

    try {
      const activeId =
        selectedJdId && selectedJdId !== "all" && !String(selectedJdId).includes("@")
          ? selectedJdId
          : pickDefaultJd(jds)?.id;
      const currentJd = jds.find((j) => j.id === activeId);
      const exportFileName = interviewExportFileName(currentJd?.fileName, currentJd?.jdText);

      const res = await fetch("/api/admin/employees/export-shortlisted", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fileName: exportFileName,
          employees: shortlisted.map((emp) => ({
            employee_id: emp.employee_id,
            full_name: emp.full_name,
            email: emp.email,
            designation: emp.designation,
            department: emp.department,
            grade: emp.grade,
            skills: emp.skills,
            score: emp.score,
            matchDecision: emp.matchDecision,
            matchingSkills: emp.matchingSkills,
            status: emp.status,
          })),
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Export failed");
      }

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = exportFileName;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      setActionSuccess(
        `Downloaded Excel for ${shortlisted.length} shortlisted ${shortlisted.length === 1 ? "person" : "people"}.`
      );
      setTimeout(() => setActionSuccess(null), 3000);
    } catch (err: any) {
      setActionError(err.message || "Failed to export interviews.");
      setTimeout(() => setActionError(null), 4000);
    }
  };

  const handleClearSystemLogs = () => {
    setConfirmDialog({
      title: "Clear System Logs",
      message: "Are you sure you want to clear all system logs? This cannot be undone.",
      confirmLabel: "Clear Logs",
      onConfirm: () => performClearSystemLogs(),
    });
  };

  const performClearSystemLogs = async () => {
    try {
      const res = await fetch("/api/admin/logs", {
        method: "DELETE"
      });
      const result = await res.json();
      if (result.success) {
        setSystemLogs([]);
        setActionSuccess("System logs cleared successfully.");
        setTimeout(() => setActionSuccess(null), 3000);
      }
    } catch (err: any) {
      console.error("Failed to clear system logs:", err);
    }
  };

  const handleConfirmClearLogs = async () => {
    setShowClearLogsModal(false);
    try {
      await fetch("/api/admin/reset_logs", { method: "DELETE" });
      setResetLogs([]);
      setActionSuccess("Reset log activity history cleared successfully.");
      setTimeout(() => setActionSuccess(null), 3000);
    } catch (err) {
      console.error("Failed to clear logs", err);
      setActionError("Failed to clear reset logs.");
      setTimeout(() => setActionError(null), 3000);
    }
  };

  const handleResetEmailSessionClick = () => {
    const email = resetEmailInput.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setActionError("Please enter a valid candidate email address to reset.");
      return;
    }
    setResetEmailTarget(email);
  };

  const handleConfirmEmailReset = async () => {
    if (!resetEmailTarget) return;
    const email = resetEmailTarget;

    setResetEmailTarget(null);
    setIsResettingEmail(true);
    setActionError(null);
    setActionSuccess(null);

    try {
      const response = await fetch("/api/admin/resumes/reset_by_email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, adminEmail }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || data.message || "Failed to reset session");

      setActionSuccess(`Session for candidate ${email} has been reset and reactivated.`);
      setTimeout(() => setActionSuccess(null), 5000);
      setResetEmailInput("");
      await loadResumes(adminEmail);
      await loadResetLogs();
    } catch (error: any) {
      setActionError(error.message || "Failed to reset session.");
    } finally {
      setIsResettingEmail(false);
    }
  };

  const handleClearOutbox = () => {
    setDeleteTargetId("clear-outbox");
    setDeletePasswordInput("");
    setDeleteModalError(null);
  };

  const handleSaveJd = async () => {
    if (!jdText.trim()) return;
    setIsJdLoading(true);
    setActionError(null);
    try {
      const sendJdId = (selectedJdId && !selectedJdId.includes("@")) ? selectedJdId : undefined;
      const currentJd = sendJdId ? jds.find((j) => j.id === sendJdId) : undefined;
      const rmEmailToUse = currentJd ? currentJd.rmEmail : (selectedJdId.includes("@") ? selectedJdId : adminEmail);

      const response = await fetch("/api/admin/jd", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jd: jdText.trim(),
          rmEmail: rmEmailToUse,
          jdId: sendJdId || undefined
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Failed to save Job Description");

      if (data.jd) {
        setJdSavedText(data.jd.jdText);
        setJdText(data.jd.jdText);
      }
      setIsJdEditing(false);
      setActionSuccess("Job Description saved successfully.");
      setTimeout(() => setActionSuccess(null), 3000);
      await loadJobDescriptions(adminEmail);
    } catch (error: any) {
      setActionError(error.message || "Failed to save Job Description.");
    } finally {
      setIsJdLoading(false);
    }
  };

  const handleJdFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setModalFile(e.target.files[0]);
      setModalTab("file");
      setModalRmEmail(adminEmail);
      setModalError("");
      setShowUploadModal(true);
      if (jdFileInputRef.current) jdFileInputRef.current.value = "";
    }
  };

  const handleJdDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsJdDragging(true);
  };

  const handleJdDragLeave = () => {
    setIsJdDragging(false);
  };

  const handleJdDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setIsJdDragging(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      setModalFile(e.dataTransfer.files[0]);
      setModalTab("file");
      setModalRmEmail(adminEmail);
      setModalError("");
      setShowUploadModal(true);
    }
  };

  const handleModalUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalError("");
    
    const emailToTag = modalRmEmail.trim().toLowerCase();
    if (!emailToTag) {
      setModalError("RM Email is required.");
      return;
    }
    if (!emailToTag.endsWith("@infinite.com") && !emailToTag.endsWith("@slalom.com")) {
      setModalError("RM Email must end with @infinite.com or @slalom.com");
      return;
    }

    setModalIsUploading(true);

    try {
      if (modalTab === "file") {
        if (!modalFile) {
          setModalError("Please select a file to upload.");
          setModalIsUploading(false);
          return;
        }

        const formData = new FormData();
        formData.append("file", modalFile);
        formData.append("rmEmail", emailToTag);

        const response = await fetch("/api/admin/jd", {
          method: "POST",
          body: formData,
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Failed to parse Job Description file");

        setActionSuccess("Job Description uploaded and parsed successfully.");
        setTimeout(() => setActionSuccess(null), 3000);
        
        await loadJobDescriptions(adminEmail);
        
        if (data.jd?.id) {
          setSelectedJdId(data.jd.id);
          setJdSavedText(data.jd.jdText);
          setJdText(data.jd.jdText);
        }
      } else {
        if (!modalJdText.trim()) {
          setModalError("Please paste the job description text.");
          setModalIsUploading(false);
          return;
        }

        const response = await fetch("/api/admin/jd", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            jd: modalJdText.trim(),
            rmEmail: emailToTag
          }),
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Failed to save Job Description text");

        setActionSuccess("Job Description saved successfully.");
        setTimeout(() => setActionSuccess(null), 3000);

        await loadJobDescriptions(adminEmail);

        if (data.jd?.id) {
          setSelectedJdId(data.jd.id);
          setJdSavedText(data.jd.jdText);
          setJdText(data.jd.jdText);
        }
      }

      setShowUploadModal(false);
      setModalFile(null);
      setModalJdText("");
      setModalError("");
    } catch (error: any) {
      setModalError(error.message || "An error occurred.");
    } finally {
      setModalIsUploading(false);
    }
  };

  const handleDeleteJd = (id: string) => {
    if (!id) return;
    setConfirmDialog({
      title: "Delete Job Description",
      message: "Are you sure you want to delete this Job Description?",
      confirmLabel: "Delete",
      onConfirm: () => performDeleteJd(id),
    });
  };

  const performDeleteJd = async (id: string) => {
    setIsJdLoading(true);
    setActionError(null);
    try {
      const originalJd = jds.find((j) => j.id === id);
      const duplicateIds = Array.isArray((originalJd as { duplicateIds?: string[] } | undefined)?.duplicateIds)
        ? (originalJd as { duplicateIds: string[] }).duplicateIds
        : [];
      const ids = Array.from(new Set([id, ...duplicateIds].filter(Boolean)));
      const response = await fetch("/api/admin/jd", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Failed to delete Job Description");

      if (originalJd) {
        setUndoStack((prev) => [
          ...prev,
          {
            type: "delete",
            jd: { ...originalJd }
          }
        ]);
      }

      setActionSuccess("Job Description deleted successfully.");
      setTimeout(() => setActionSuccess(null), 3000);
      
      await loadJobDescriptions(adminEmail);
    } catch (error: any) {
      setActionError(error.message || "Failed to delete Job Description.");
    } finally {
      setIsJdLoading(false);
    }
  };

  const handleUpdateRmEmail = async (jdId: string, currentJdText: string, newRmEmail: string, currentFileName: string) => {
    if (!newRmEmail.trim()) {
      setActionError("Creator/RM email cannot be empty.");
      setTimeout(() => setActionError(null), 4000);
      return;
    }
    setIsJdLoading(true);
    try {
      const originalJd = jds.find((j) => j.id === jdId);
      const response = await adminFetch("/api/admin/jd", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jdId: jdId,
          jd: currentJdText,
          rmEmail: newRmEmail.trim().toLowerCase(),
          fileName: currentFileName,
          createdAt: originalJd?.createdAt
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Failed to update Creator/RM email");

      if (originalJd) {
        setUndoStack((prev) => [
          ...prev,
          {
            type: "update",
            jd: { ...originalJd }
          }
        ]);
      }
      
      setActionSuccess("Creator/RM updated successfully.");
      setTimeout(() => setActionSuccess(null), 3000);
      
      await loadJobDescriptions(adminEmail);
      setEditingJdId(null);
    } catch (err: any) {
      console.error(err);
      setActionError(err.message || "Failed to update Creator/RM email");
      setTimeout(() => setActionError(null), 4000);
    } finally {
      setIsJdLoading(false);
    }
  };

  const handleUpdateBrId = async (jdId: string, currentJdText: string, currentFileName: string, newBrId: string, currentRmEmail: string) => {
    if (!newBrId.trim()) {
      setActionError("BR ID cannot be empty.");
      setTimeout(() => setActionError(null), 4000);
      return;
    }
    
    const { filename: filenamePart } = requirementFileParts(currentFileName);
    const newFileName = composeRequirementFileName(newBrId.trim(), filenamePart);
    
    setIsJdLoading(true);
    try {
      const originalJd = jds.find((j) => j.id === jdId);
      const response = await adminFetch("/api/admin/jd", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jdId: jdId,
          jd: currentJdText,
          rmEmail: currentRmEmail,
          fileName: newFileName,
          createdAt: originalJd?.createdAt
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Failed to update BR ID");

      if (originalJd) {
        setUndoStack((prev) => [
          ...prev,
          {
            type: "update",
            jd: { ...originalJd }
          }
        ]);
      }
      
      setActionSuccess("BR ID updated successfully.");
      setTimeout(() => setActionSuccess(null), 3000);
      
      await loadJobDescriptions(adminEmail);
      setEditingBrId(null);
    } catch (err: any) {
      console.error(err);
      setActionError(err.message || "Failed to update BR ID");
      setTimeout(() => setActionError(null), 4000);
    } finally {
      setIsJdLoading(false);
    }
  };

  const handleUpdateJobTitle = async (jdId: string, currentJdText: string, currentFileName: string, newTitle: string, currentRmEmail: string) => {
    if (!newTitle.trim()) {
      setActionError("Title cannot be empty.");
      setTimeout(() => setActionError(null), 4000);
      return;
    }
    const updatedJdText = applyJobTitleToJd(currentJdText, newTitle);
    setIsJdLoading(true);
    try {
      const originalJd = jds.find((j) => j.id === jdId);
      const response = await adminFetch("/api/admin/jd", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jdId,
          jd: updatedJdText,
          rmEmail: currentRmEmail,
          fileName: currentFileName,
          createdAt: originalJd?.createdAt
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Failed to update title");
      if (originalJd) {
        setUndoStack((prev) => [...prev, { type: "update", jd: { ...originalJd } }]);
      }
      setActionSuccess("Title updated successfully.");
      setTimeout(() => setActionSuccess(null), 3000);
      await loadJobDescriptions(adminEmail);
      setEditingTitleId(null);
    } catch (err: any) {
      setActionError(err.message || "Failed to update title");
      setTimeout(() => setActionError(null), 4000);
    } finally {
      setIsJdLoading(false);
    }
  };

  const handleUpdateCreatedDate = async (jdId: string, currentJdText: string, currentFileName: string, currentRmEmail: string, dateValue: string) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateValue)) {
      setActionError("Enter a valid date.");
      setTimeout(() => setActionError(null), 4000);
      return;
    }
    const originalJd = jds.find((j) => j.id === jdId);
    const createdAt = dateInputToCreatedAt(dateValue, originalJd?.createdAt);
    setIsJdLoading(true);
    try {
      const response = await adminFetch("/api/admin/jd", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jdId,
          jd: currentJdText,
          rmEmail: currentRmEmail,
          fileName: currentFileName,
          createdAt
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Failed to update date");
      if (originalJd) {
        setUndoStack((prev) => [...prev, { type: "update", jd: { ...originalJd } }]);
      }
      setActionSuccess("Created date updated successfully.");
      setTimeout(() => setActionSuccess(null), 3000);
      await loadJobDescriptions(adminEmail);
      setEditingDateId(null);
    } catch (err: any) {
      setActionError(err.message || "Failed to update date");
      setTimeout(() => setActionError(null), 4000);
    } finally {
      setIsJdLoading(false);
    }
  };

  const handleUpdateSkills = async (
    jdId: string,
    currentJdText: string,
    currentFileName: string,
    newSkillsString: string,
    currentRmEmail: string,
    field: "mandatory" | "primary" = "primary"
  ) => {
    const label = field === "mandatory" ? "Mandatory Skills" : "Primary Skills";
    const updatedJdText = applyLabeledSkillsToJd(currentJdText, label, newSkillsString);
      
    setIsJdLoading(true);
    try {
      const originalJd = jds.find((j) => j.id === jdId);
      const response = await adminFetch("/api/admin/jd", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jdId: jdId,
          jd: updatedJdText,
          rmEmail: currentRmEmail,
          fileName: currentFileName,
          createdAt: originalJd?.createdAt
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Failed to update skills");

      if (originalJd) {
        setUndoStack((prev) => [
          ...prev,
          {
            type: "update",
            jd: { ...originalJd }
          }
        ]);
      }
      
      setActionSuccess("Skills updated successfully.");
      setTimeout(() => setActionSuccess(null), 3000);
      
      await loadJobDescriptions(adminEmail);
      setEditingSkillsId(null);
    } catch (err: any) {
      console.error(err);
      setActionError(err.message || "Failed to update skills");
      setTimeout(() => setActionError(null), 4000);
    } finally {
      setIsJdLoading(false);
    }
  };

  const handleUndo = async () => {
    if (undoStack.length === 0) return;
    const lastAction = undoStack[undoStack.length - 1];
    setIsJdLoading(true);
    try {
      const response = await adminFetch("/api/admin/jd", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jdId: lastAction.jd.id,
          jd: lastAction.jd.jdText,
          rmEmail: lastAction.jd.rmEmail,
          fileName: lastAction.jd.fileName,
          createdAt: lastAction.jd.createdAt
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Failed to undo last action");
      
      setActionSuccess(`Undo successful: Restored ${lastAction.type === 'delete' ? 'deleted' : 'previous'} requirement.`);
      setTimeout(() => setActionSuccess(null), 3000);
      
      await loadJobDescriptions(adminEmail);
      setUndoStack((prev) => prev.slice(0, -1));
    } catch (err: any) {
      console.error(err);
      setActionError(err.message || "Failed to undo action");
      setTimeout(() => setActionError(null), 4000);
    } finally {
      setIsJdLoading(false);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const filesArray = Array.from(e.target.files);
      
      let finalFiles: File[] = [];
      
      for (const file of filesArray) {
        const isZip = file.name.endsWith('.zip') || file.type === 'application/zip' || file.type === 'application/x-zip-compressed';
        if (isZip) {
          try {
            const JSZip = (await import("jszip")).default;
            const zip = new JSZip();
            const contents = await zip.loadAsync(file);
            
            const zipFiles: File[] = [];
            
            // Loop through each entry in the zip file
            for (const [relativePath, entry] of Object.entries(contents.files)) {
              if (entry.dir) continue;
              
              // Skip OS metadata/hidden files
              const baseName = relativePath.split('/').pop() || relativePath;
              if (baseName.startsWith('.') || relativePath.startsWith('__MACOSX')) continue;
              
              const ext = baseName.split('.').pop()?.toLowerCase() || '';
              if (!['pdf', 'doc', 'docx', 'txt'].includes(ext)) continue;
              
              const fileData = await entry.async("blob");
              
              // Map extension to mime type
              let mimeType = 'text/plain';
              if (ext === 'pdf') mimeType = 'application/pdf';
              else if (ext === 'docx') mimeType = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
              else if (ext === 'doc') mimeType = 'application/msword';
              
              const extractedFile = new File([fileData], baseName, { type: mimeType });
              zipFiles.push(extractedFile);
            }
            
            finalFiles = [...finalFiles, ...zipFiles];
          } catch (zipError) {
            console.error("Error reading zip file client-side:", zipError);
            setActionError(`Failed to unzip file: ${file.name}`);
            setTimeout(() => setActionError(null), 4000);
          }
        } else {
          finalFiles.push(file);
        }
      }
      
      if (finalFiles.length > 20) {
        setActionError("Maximum 20 CVs can be uploaded at the same time.");
        setTimeout(() => setActionError(null), 4000);
        return;
      }
      
      setSelectedFiles(finalFiles);
      setUploadQueue(
        finalFiles.map((f) => ({
          name: f.name,
          status: "pending",
        }))
      );
    }
  };

  const handleBulkUpload = async () => {
    if (selectedFiles.length === 0) return;

    // Identify duplicates in selected files
    const duplicates = selectedFiles.filter(file => resumes.some(r => r.filename === file.name));
    
    if (duplicates.length > 0) {
      setDuplicateFiles(duplicates.map(file => ({ file, replace: true }))); // default to true (Replace)
      setShowDuplicateModal(true);
    } else {
      startUploadExecution([]);
    }
  };

  const handleConfirmDuplicateModal = () => {
    setShowDuplicateModal(false);
    const choices = duplicateFiles.map(d => ({ name: d.file.name, replace: d.replace }));
    startUploadExecution(choices);
  };

  const handleCancelDuplicateModal = () => {
    setShowDuplicateModal(false);
    setDuplicateFiles([]);
    setSelectedFiles([]);
    setIsBulkUploading(false);
  };

  const startUploadExecution = async (replaceChoices: { name: string; replace: boolean }[]) => {
    setIsBulkUploading(true);
    setActionError(null);

    const choiceMap = new Map<string, boolean>();
    replaceChoices.forEach(c => choiceMap.set(c.name, c.replace));

    // Process files sequentially to show individual progress and avoid server timeouts
    for (let i = 0; i < selectedFiles.length; i++) {
      const file = selectedFiles[i];
      
      const isDuplicate = resumes.some((r) => r.filename === file.name);
      const shouldReplace = choiceMap.get(file.name) ?? false;
      const skipUpload = isDuplicate && !shouldReplace;
      const forceReplace = isDuplicate && shouldReplace;

      if (skipUpload) {
        setUploadQueue((prev) => {
          const copy = [...prev];
          copy[i].status = "completed";
          const existing = resumes.find(r => r.filename === file.name);
          copy[i].score = existing?.report?.jdMatchScore ?? existing?.analysis?.overallScore ?? 70;
          copy[i].suitability = existing?.report?.suitability ?? "suitable";
          return copy;
        });
        continue;
      }

      setUploadQueue((prev) => {
        const copy = [...prev];
        copy[i].status = "uploading";
        return copy;
      });

      const formData = new FormData();
      formData.append("file", file);
      const sendJdId = (selectedJdId && !selectedJdId.includes("@")) ? selectedJdId : "";
      if (sendJdId) formData.append("jdId", sendJdId);
      formData.append("rmEmail", adminEmail);
      if (jdText) formData.append("jdText", jdText);
      if (forceReplace) formData.append("forceReplace", "true");

      try {
        const res = await fetch("/api/admin/resumes/upload_bulk", {
          method: "POST",
          body: formData,
        });
        const data = await res.json();

        if (!res.ok) {
          throw new Error(data.error || "Parsing failed");
        }

        if (data.isZip && data.resumes) {
          const zipResumesQueue = data.resumes.map((r: any) => ({
            name: r.filename,
            status: "completed" as const,
            score: r.report?.jdMatchScore ?? r.analysis?.overallScore ?? 70,
            suitability: r.report?.suitability ?? "suitable",
          }));

          setUploadQueue((prev) => {
            const copy = [...prev];
            copy.splice(i, 1, ...zipResumesQueue);
            return copy;
          });
        } else {
          setUploadQueue((prev) => {
            const copy = [...prev];
            copy[i].status = "completed";
            copy[i].score = data.resume?.report?.jdMatchScore ?? data.resume?.analysis?.overallScore ?? 70;
            copy[i].suitability = data.resume?.report?.suitability ?? "suitable";
            return copy;
          });
        }
      } catch (err: any) {
        setUploadQueue((prev) => {
          const copy = [...prev];
          copy[i].status = "failed";
          copy[i].error = err.message || "Upload failed";
          return copy;
        });
      }
    }

    // Refresh candidate resumes
    await loadResumes(adminEmail);
    setIsBulkUploading(false);
    setSelectedFiles([]);
  };

  const handleOverrideSuitability = async (resumeId: string, currentSuitability: string) => {
    const nextSuitability = currentSuitability === "suitable" ? "unsuitable" : "suitable";
    setActionLoading(resumeId);
    setActionError(null);
    try {
      const activeJdIdToSend = (selectedJdId && selectedJdId !== "all" && !selectedJdId.includes("@")) ? selectedJdId : null;
      const res = await fetch(`/api/admin/resumes/${resumeId}/suitability`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ suitability: nextSuitability, activeJdId: activeJdIdToSend }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Override failed");

      // Update locally
      setResumes((prev) =>
        prev.map((r) => {
          if (r.id === resumeId) {
            return {
              ...r,
              report: {
                ...r.report,
                suitability: nextSuitability,
                suitabilityOverridden: true,
                ...(activeJdIdToSend ? { jdId: activeJdIdToSend } : {})
              },
            };
          }
          return r;
        })
      );
      setActionSuccess("Suitability category overridden successfully.");
      setTimeout(() => setActionSuccess(null), 3000);
    } catch (e: any) {
      setActionError(e.message || "Failed to update category.");
      setTimeout(() => setActionError(null), 5000);
    } finally {
      setActionLoading(null);
    }
  };

  const handleResetSessionClick = (resume: any) => {
    setResetTargetResume(resume);
  };

  const handleConfirmReset = async () => {
    if (!resetTargetResume) return;

    const resumeId = resetTargetResume.id;
    const resetEmail = resetTargetResume.parsed?.personal?.email || "";
    setActionLoading(resumeId);
    setActionError(null);

    // Close modal (but keep email variable)
    setResetTargetResume(null);

    try {
      const res = await fetch(`/api/admin/resumes/${resumeId}/reset`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ adminEmail }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Reset failed");

      // Update locally to clear completed badge and proctoring info
      setResumes((prev) =>
        prev.map((r) => {
          if (r.id === resumeId) {
            const updatedReport = r.report ? { ...r.report } : {};
            delete updatedReport.videoUrl;
            delete updatedReport.proctoring;

            return {
              ...r,
              interview_attempts: [],
              isConcluded: false,
              report: updatedReport,
              reset: true,
            };
          }
          return r;
        })
      );

      // Remove any sent invitation email for this candidate
      setEmails((prev) => prev.filter((e) => e.to !== resetEmail));
      setActionSuccess("Candidate interview session has been reset and reactivated.");
      setTimeout(() => setActionSuccess(null), 3000);
      await loadResetLogs();
    } catch (e: any) {
      setActionError(e.message || "Failed to reset candidate session.");
      setTimeout(() => setActionError(null), 5000);
    } finally {
      setActionLoading(null);
    }
  };

  const handleResetCandidatePassword = async (resume: any) => {
    const email = String(resume.parsed?.personal?.email || "").trim();
    if (!email || !window.confirm(`Email a new 12-character temporary password to ${email}? Their current password will stop working.`)) {
      return;
    }

    setActionLoading(`reset-password-${resume.id}`);
    setActionError(null);
    setActionSuccess(null);
    try {
      const response = await fetch(`/api/admin/resumes/${resume.id}/reset-password`, { method: "POST" });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Failed to reset candidate password.");
      await loadEmails();
      setActionSuccess(`A new temporary password was emailed to ${email}.`);
      setTimeout(() => setActionSuccess(null), 5000);
    } catch (error: any) {
      setActionError(error.message || "Failed to reset candidate password.");
      setTimeout(() => setActionError(null), 5000);
    } finally {
      setActionLoading(null);
    }
  };

  const handleConfirmSendInvite = async () => {
    if (!inviteTargetResume) return;
    const resume = inviteTargetResume;
    const email = resume.parsed?.personal?.email;
    if (!email) {
      setActionError("Cannot send invite: No email address detected in candidate's resume.");
      return;
    }

    setActionLoading(resume.id);
    setActionError(null);
    setActionSuccess(null);
    setInviteTargetResume(null);

    try {
      const interviewConfig = {
        interviewType: inviteType,
        ...(inviteDuration !== defaultDuration ? { durationMinutes: Math.max(5, Math.min(180, inviteDuration)) } : {}),
        sections:
          inviteType === "technical"
            ? {
                overlapping: countOverlapping,
                gap: countGap,
                projects: countProjects,
                coding: countCoding,
              }
            : inviteType === "non-technical"
              ? {
                  behavioral: countBehavioral,
                  leadership: countLeadership,
                  softskills: countSoftSkills,
                }
              : {
                  overlapping: countOverlapping,
                  gap: countGap,
                  projects: countProjects,
                  coding: countCoding,
                  behavioral: countBehavioral,
                  leadership: countLeadership,
                  softskills: countSoftSkills,
                },
      };

      const response = await fetch(`/api/admin/resumes/${resume.id}/invite`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ interviewConfig })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Failed to dispatch invite email");

      if (String(data.status || "").toLowerCase() === "sent") {
        setResumes((prev) => prev.map((item) =>
          item.id === resume.id
            ? { ...item, report: { ...(item.report || {}), inviteEmailStatus: "sent" } }
            : item
        ));
      }
      await loadEmails();
      const sendStatus = String(data.status || "").toLowerCase();
      if (sendStatus === "sent") {
        setActionSuccess(`Invitation email sent to ${email}. Secure assessment access is unlocked.`);
      } else if (sendStatus.includes("failed")) {
        setActionError(
          data.error
            ? `Invite logged but SMTP send failed for ${email}: ${data.error}`
            : `Invite logged but SMTP send failed for ${email}. Check SMTP settings on the API host.`
        );
      } else {
        setActionSuccess(
          `Invitation recorded for ${email} (simulated — SMTP is not configured on the API).`
        );
      }
      setTimeout(() => {
        setActionSuccess(null);
        setActionError(null);
      }, 6000);
    } catch (error: any) {
      setActionError(error.message || "Failed to dispatch invite email.");
      setTimeout(() => setActionError(null), 5000);
    } finally {
      setActionLoading(null);
    }
  };

  const handleSendInvite = (resume: any) => {
    const email = resume.parsed?.personal?.email;
    if (!email) {
      setActionError("Cannot send invite: No email address detected in candidate's resume.");
      return;
    }
    setInviteTargetResume(resume);
    setInviteDuration(defaultDuration);
    setInviteType("technical");
    setCountOverlapping(8);
    setCountGap(3);
    setCountProjects(4);
    setCountCoding(2);
    setCountBehavioral(5);
    setCountLeadership(5);
    setCountSoftSkills(5);
  };

  const handleDeleteRecordClick = (resumeId: string) => {
    setDeleteTargetId(resumeId);
    setDeletePasswordInput("");
    setDeleteModalError(null);
  };

  const handleConfirmDelete = async () => {
    if (!deleteTargetId) return;

    const trimmedPassword = deletePasswordInput.trim();
    if (!trimmedPassword) {
      setDeleteModalError("Supervisor password is required.");
      return;
    }

    try {
      const verifyRes = await adminFetch("/api/admin/auth/verify-supervisor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: trimmedPassword }),
      });
      const verifyData = await verifyRes.json().catch(() => ({}));
      if (!verifyRes.ok) {
        setDeleteModalError(verifyData.error || "Invalid supervisor password.");
        return;
      }
    } catch {
      setDeleteModalError("Failed to verify supervisor password. Please try again.");
      return;
    }

    const targetId = deleteTargetId;

    // Close modal
    setDeleteTargetId(null);
    setDeletePasswordInput("");
    setDeleteModalError(null);

    if (targetId === "bulk") {
      setActionLoading("bulk-resumes");
      setActionError(null);
      try {
        const response = await fetch("/api/admin/resumes", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ids: selectedResumeIds })
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Failed to delete records");

        const removedIds = new Set(selectedResumeIds.map(String));
        setResumes((prev) => prev.filter((resume) => !removedIds.has(String(resume.id))));
        setActionSuccess(`${selectedResumeIds.length} candidate record(s) deleted successfully.`);
        setSelectedResumeIds([]);
        setTimeout(() => setActionSuccess(null), 3000);
      } catch (error: any) {
        setActionError(error.message || "Failed to delete records.");
      } finally {
        setActionLoading(null);
      }
      return;
    }

    if (targetId === "bulk-employees-pool") {
      setActionLoading("bulk-employees-pool");
      setActionError(null);
      try {
        const response = await fetch("/api/admin/employees", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ids: selectedEmployeeIds })
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Failed to delete selected employees");

        const removedIds = new Set(selectedEmployeeIds.map(String));
        if (Array.isArray(data.employees)) {
          setEmployees(data.employees);
        } else {
          setEmployees((prev) => prev.filter((emp) => !removedIds.has(String(emp.employee_id))));
        }
        setActionSuccess(`${selectedEmployeeIds.length} employee record(s) deleted successfully.`);
        setSelectedEmployeeIds([]);
        setTimeout(() => setActionSuccess(null), 3000);
      } catch (error: any) {
        setActionError(error.message || "Failed to delete employee records.");
      } finally {
        setActionLoading(null);
      }
      return;
    }

    if (targetId === "bulk-jds") {
      setActionLoading("bulk-jds");
      setActionError(null);
      try {
        const idsToDelete = Array.from(new Set(selectedJdIds.flatMap((id) => {
          const row = jds.find((j) => j.id === id) as { duplicateIds?: string[] } | undefined;
          return [id, ...(Array.isArray(row?.duplicateIds) ? row.duplicateIds : [])];
        }).filter(Boolean)));
        const response = await fetch("/api/admin/jd", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ids: idsToDelete }),
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Failed to delete selected requirements");

        if (selectedJdId && idsToDelete.includes(selectedJdId)) {
          setSelectedJdId("all");
          setJdSavedText("");
          setJdText("");
        }
        if (pinnedJdId && idsToDelete.includes(pinnedJdId)) {
          try {
            localStorage.removeItem(PINNED_JD_STORAGE_KEY);
          } catch {}
          setPinnedJdId("");
        }

        setActionSuccess(`${idsToDelete.length} requirement(s) deleted successfully.`);
        setSelectedJdIds([]);
        setJds((prev) => prev.filter((jd) => !idsToDelete.includes(jd.id)));
        setTimeout(() => setActionSuccess(null), 3000);
      } catch (error: any) {
        setActionError(error.message || "Failed to delete requirements.");
      } finally {
        setActionLoading(null);
      }
      return;
    }

    if (targetId === "bulk-emails") {
      setActionLoading("bulk-emails");
      setActionError(null);
      try {
        const idsToDelete = [...selectedEmailIds];
        const response = await fetch("/api/admin/emails", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ids: idsToDelete })
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Failed to delete emails");

        emailsFetchSeqRef.current += 1;
        idsToDelete.forEach((id) => deletedEmailIdsRef.current.add(String(id)));
        if (Array.isArray(data.emails)) {
          applyEmails(data.emails);
        } else {
          setEmails((prev) => prev.filter((item) => !idsToDelete.includes(item.id)));
        }
        setActionSuccess(`${idsToDelete.length} outbox log(s) deleted successfully.`);
        setSelectedEmailIds([]);
        setTimeout(() => setActionSuccess(null), 3000);
      } catch (error: any) {
        setActionError(error.message || "Failed to delete email logs.");
      } finally {
        setActionLoading(null);
      }
      return;
    }

    if (targetId === "bulk-portal-employees") {
      setActionLoading("bulk-portal-employees");
      setActionError(null);
      try {
        const idsToDelete = [...selectedPortalEmployeeIds];
        const response = await fetch("/api/admin/employees/portal", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ employeeIds: idsToDelete }),
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Failed to delete selected employees");
        setActionSuccess(`${data.deleted} employee portal account(s) and linked data deleted successfully.`);
        setSelectedPortalEmployeeIds([]);
        setTimeout(() => setActionSuccess(null), 4000);
        await loadEmployees({ fresh: true });
      } catch (error: any) {
        setActionError(error.message || "Failed to delete selected employees.");
      } finally {
        setActionLoading(null);
      }
      return;
    }

    if (targetId === "clear-outbox") {
      setIsEmailsLoading(true);
      setActionError(null);
      try {
        const response = await fetch("/api/admin/emails", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ids: [] }),
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Failed to clear outbox");

        emailsFetchSeqRef.current += 1;
        deletedEmailIdsRef.current = new Set();
        setEmails([]);
        setSelectedEmailIds([]);
        setActionSuccess("Outbox logs cleared successfully.");
        setTimeout(() => setActionSuccess(null), 3000);
      } catch (error: any) {
        setActionError(error.message || "Failed to clear outbox logs.");
      } finally {
        setIsEmailsLoading(false);
      }
      return;
    }

    if (targetId.startsWith("outbox-log:")) {
      const emailId = targetId.slice("outbox-log:".length);
      setActionLoading(targetId);
      setActionError(null);
      try {
        const response = await fetch("/api/admin/emails", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ids: [emailId] })
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Failed to delete email log");

        emailsFetchSeqRef.current += 1;
        deletedEmailIdsRef.current.add(String(emailId));
        if (Array.isArray(data.emails)) {
          applyEmails(data.emails);
        } else {
          setEmails((prev) => prev.filter((item) => item.id !== emailId));
        }
        setActionSuccess("Invitation email log deleted successfully.");
        setTimeout(() => setActionSuccess(null), 3000);
      } catch (error: any) {
        setActionError(error.message || "Failed to delete email log.");
      } finally {
        setActionLoading(null);
      }
      return;
    }

    if (targetId.startsWith("emp-")) {
      const empId = targetId.substring(4);
      setActionLoading(targetId);
      setActionError(null);
      try {
        const response = await fetch("/api/admin/employees", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ employeeId: empId })
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Failed to delete employee record");

        setEmployees((prev) => prev.filter((emp) => emp.employee_id !== empId));
        setActionSuccess("Employee record deleted successfully.");
        setTimeout(() => setActionSuccess(null), 3000);
      } catch (error: any) {
        setActionError(error.message || "Failed to delete employee record.");
      } finally {
        setActionLoading(null);
      }
      return;
    }

    setActionLoading(targetId);
    setActionError(null);

    try {
      const response = await fetch(`/api/admin/resumes/${targetId}`, { method: "DELETE" });
      const body = await response.json();
      if (!response.ok) {
        throw new Error(body?.error || "Failed to delete record");
      }

      setResumes((prev) => prev.filter((resume) => resume.id !== targetId));
      setActionSuccess("Resume record and candidate session deleted successfully.");
      setTimeout(() => setActionSuccess(null), 3000);
    } catch (error: any) {
      setActionError(error.message || "Failed to delete record");
    } finally {
      setActionLoading(null);
    }
  };

  const handleShowDetails = (resume: any) => {
    setSelectedResume(resume);
    setShowDetails(true);
  };

  const handleDownloadCV = async (resumeId: string, filename: string) => {
    try {
      const res = await adminFetch(`/api/admin/resumes/${resumeId}/download`);
      if (!res.ok) throw new Error("Download failed");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = filename || "resume.txt";
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (err: any) {
      setActionError(err.message || "Failed to download CV.");
      setTimeout(() => setActionError(null), 4000);
    }
  };

  // Drag and drop handlers for JDs in JD-to-BR converter
  const handleJdToBrDrag = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleJdToBrDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files) {
      const files = Array.from(e.dataTransfer.files).filter(f => 
        f.name.endsWith('.docx') || f.name.endsWith('.pdf')
      );
      setJdToBrFiles(prev => [...prev, ...files]);
      resetJdToBrStatus();
    }
  };

  const handleJdToBrSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const files = Array.from(e.target.files).filter(f => 
        f.name.endsWith('.docx') || f.name.endsWith('.pdf')
      );
      setJdToBrFiles(prev => [...prev, ...files]);
      resetJdToBrStatus();
    }
  };

  const removeJdToBrFile = (idx: number) => {
    const targetFile = jdToBrFiles[idx];
    if (targetFile) {
      setJdCustomIds(prev => {
        const copy = { ...prev };
        delete copy[targetFile.name];
        return copy;
      });
    }
    setJdToBrFiles(prev => prev.filter((_, i) => i !== idx));
    resetJdToBrStatus();
  };

  // Excel template handler for JD-to-BR converter
  const handleJdToBrExcelSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      if (file.name.endsWith('.xlsx')) {
        setExcelTemplate(file);
        resetJdToBrStatus();
      } else {
        setErrorMessage('Please upload a valid Excel spreadsheet template (.xlsx)');
      }
    }
  };

  const resetJdToBrStatus = () => {
    setDownloadUrl(null);
    setErrorMessage(null);
    setProgressText('');
  };

  const handleJdIdChange = (filename: string, val: string) => {
    setJdCustomIds(prev => ({
      ...prev,
      [filename]: val
    }));
  };

  // Submit and process JDs + Excel
  const generateUpdatedExcel = async (customIdsOverride?: { [filename: string]: string }) => {
    if (jdToBrFiles.length === 0) {
      setErrorMessage('Please upload at least one Job Description (.docx or .pdf) file.');
      return;
    }
    if (!excelTemplate) {
      setErrorMessage('Please upload one Excel template (.xlsx) file.');
      return;
    }

    setIsProcessing(true);
    setErrorMessage(null);
    setDownloadUrl(null);
    setProgressText('Extracting JD text and running AI NLP models...');

    const formData = new FormData();
    jdToBrFiles.forEach(file => {
      formData.append('jds', file);
    });
    formData.append('template', excelTemplate);

    // Conjoin JDs custom IDs mapping
    const activeIds = customIdsOverride || jdCustomIds;
    const mapping: { [filename: string]: string } = {};
    jdToBrFiles.forEach(file => {
      if (activeIds[file.name]) {
        mapping[file.name] = activeIds[file.name];
      }
    });
    formData.append('jdReqIdsMapping', JSON.stringify(mapping));

    try {
      const progressTimer = setTimeout(() => {
        setProgressText('Mapping fields and cloning cell-level borders/styles...');
      }, 2000);

      const res = await fetch('/api/admin/jd-to-br', {
        method: 'POST',
        body: formData
      });

      clearTimeout(progressTimer);

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.detail || 'Spreadsheet processing failed.');
      }

      // Read response as binary blob attachment
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      
      const outName = `updated_${excelTemplate.name}`;
      setDownloadUrl(url);
      setOutputFilename(outName);
      
      setProgressText('');
    } catch (err: any) {
      console.error(err);
      setErrorMessage(err.message || 'FastAPI parser server connection failed.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleGenerateClick = () => {
    if (jdToBrFiles.length === 0) {
      setErrorMessage('Please upload at least one Job Description (.docx or .pdf) file.');
      return;
    }
    if (!excelTemplate) {
      setErrorMessage('Please upload one Excel template (.xlsx) file.');
      return;
    }

    if (jdToBrFiles.length > 1) {
      setWizardTempIds({ ...jdCustomIds });
      setWizardIndex(0);
      setIsWizardOpen(true);
    } else {
      generateUpdatedExcel();
    }
  };

  const handleWizardNext = () => {
    if (wizardIndex < jdToBrFiles.length - 1) {
      setWizardIndex(prev => prev + 1);
    } else {
      setJdCustomIds({ ...wizardTempIds });
      setIsWizardOpen(false);
      generateUpdatedExcel(wizardTempIds);
    }
  };

  const isJdSet = !!jdSavedText.trim();
  // Default RM identity follows the signed-in admin's client environment.
  const defaultRmEmail = (adminEmail || "admin@infinite.com").toLowerCase().trim();

  const selectedSelectValue = (() => {
    if (!selectedJdId || selectedJdId === "all") return "all";
    if (selectedJdId.includes("@")) return selectedJdId;
    const currentJd = jds.find(j => j.id === selectedJdId);
    if (currentJd) {
      return (currentJd.rmEmail || defaultRmEmail).toLowerCase().trim();
    }
    return "all";
  })();

  // Categorize candidate list against the selected JD / BR
  const jdIsActiveForScoring = Boolean(
    jdSavedText.trim() &&
    selectedJdId &&
    selectedJdId !== "all" &&
    !String(selectedJdId).includes("@")
  );

  const activeJdResumes = useMemo(() => {
    return resumes.filter((r) => {
      if (selectedJdId && selectedJdId !== "all" && String(selectedJdId).includes("@")) {
        const emailJds = jds.filter(j => (j.rmEmail || defaultRmEmail).toLowerCase().trim() === selectedJdId.toLowerCase().trim());
        const emailJdIds = emailJds.map(j => j.id);
        const emailJdDuplicateIds = emailJds.flatMap(j => Array.isArray(j.duplicateIds) ? j.duplicateIds.map(resolveJdId) : []);
        const candidateJdId = resolveJdId(r.report?.jdId);
        return emailJdIds.includes(candidateJdId) || emailJdDuplicateIds.includes(candidateJdId);
      }
      return true;
    });
  }, [resumes, selectedJdId, jds]);

  const scoredResumes = useMemo(() => {
    const jdText = jdSavedText.trim();
    return activeJdResumes.map((row) => {
      if (!jdIsActiveForScoring) {
        return {
          ...row,
          score: row.report?.jdMatchScore ?? row.analysis?.overallScore ?? 0,
          matchingSkills: [] as string[],
          matchedCount: 0,
          requiredCount: 0,
          matchDecision: undefined as string | undefined,
          matchRationale: row.report?.jdMatchRationale || "",
        };
      }
      const result = calculateCandidateMatch(row, jdText);
      return {
        ...row,
        score: Number(result.score) || 0,
        matchingSkills: result.matchingSkills,
        matchedCount: result.matchedCount,
        requiredCount: result.requiredCount,
        matchDecision: result.decision,
        matchRationale: result.rationale,
      };
    });
  }, [activeJdResumes, jdIsActiveForScoring, jdSavedText]);

  const filteredJds = jds.filter((j) => {
    if (selectedJdId && selectedJdId !== "all") {
      if (selectedJdId.includes("@")) {
        return (j.rmEmail || defaultRmEmail).toLowerCase().trim() === selectedJdId.toLowerCase().trim();
      }
      const activeJd = jds.find(item => item.id === selectedJdId);
      const activeRmEmail = activeJd?.rmEmail || defaultRmEmail;
      if (activeRmEmail.toLowerCase().trim() === defaultRmEmail) {
        return true;
      }
      return (j.rmEmail || defaultRmEmail).toLowerCase().trim() === activeRmEmail.toLowerCase().trim();
    }
    return true;
  });

  const visibleRequirementRows = useMemo(() => {
    const baseJds = [...filteredJds].filter((j) => {
      const searchLower = requirementSearch.toLowerCase();
      const displayName = j.fileName || "";
      const email = j.rmEmail || "";
      const text = j.jdText || "";
      const matchesSearch =
        !searchLower ||
        displayName.toLowerCase().includes(searchLower) ||
        email.toLowerCase().includes(searchLower) ||
        text.toLowerCase().includes(searchLower);
      if (!matchesSearch) return false;

      if (requirementDateFilter !== "all") {
        if (requirementCreatedDayKey(j.createdAt) !== requirementDateFilter) return false;
      }

      if (requirementSkillFilter !== "all") {
        const skills = [
          ...extractJdMandatorySkills(j.jdText),
          ...extractJdPrimarySkills(j.jdText),
        ].map((s) => s.toLowerCase());
        if (!skills.includes(requirementSkillFilter.toLowerCase())) return false;
      }

      return true;
    });

    const textGroups: { [key: string]: any[] } = {};
    baseJds.forEach((j) => {
      const groupKey = requirementDuplicateKey(j);
      if (!textGroups[groupKey]) {
        textGroups[groupKey] = [];
      }
      textGroups[groupKey].push(j);
    });

    const ogJds: any[] = [];
    const duplicatesMap = new Map<string, any[]>();
    Object.values(textGroups).forEach((group) => {
      group.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
      const og = group[0];
      ogJds.push(og);
      if (group.length > 1) {
        duplicatesMap.set(og.id, group.slice(1, 2));
      }
    });

    ogJds.sort((a, b) => {
      const aPinned = a.id === pinnedJdId || isNamedPinnedJd(a) ? 1 : 0;
      const bPinned = b.id === pinnedJdId || isNamedPinnedJd(b) ? 1 : 0;
      if (bPinned !== aPinned) return bPinned - aPinned;

      const aTime = new Date(a.createdAt || 0).getTime();
      const bTime = new Date(b.createdAt || 0).getTime();
      if (bTime !== aTime) return bTime - aTime;

      const aSkills = extractJdMandatorySkills(a.jdText).length + extractJdPrimarySkills(a.jdText).length;
      const bSkills = extractJdMandatorySkills(b.jdText).length + extractJdPrimarySkills(b.jdText).length;
      if (aSkills === 0 && bSkills > 0) return 1;
      if (bSkills === 0 && aSkills > 0) return -1;
      return bSkills - aSkills;
    });

    const orderedJds: { jd: any; isDuplicate: boolean; ogJd?: any }[] = [];
    ogJds.forEach((og) => {
      orderedJds.push({ jd: og, isDuplicate: false });
      const dups = duplicatesMap.get(og.id);
      if (dups) {
        dups.forEach((dup) => {
          orderedJds.push({ jd: dup, isDuplicate: true, ogJd: og });
        });
      }
    });
    return orderedJds;
  }, [filteredJds, requirementSearch, requirementDateFilter, requirementSkillFilter, pinnedJdId]);

  const requirementPageRows = useMemo(
    () => getPageItems(visibleRequirementRows, requirementPage, adminListPageSize),
    [visibleRequirementRows, requirementPage, adminListPageSize]
  );
  const visibleRequirementIds = visibleRequirementRows.map((row) => row.jd.id);

  const requirementUploadGroups = useMemo(() => {
    const groups = new Map<string, typeof requirementPageRows>();
    for (const row of requirementPageRows) {
      const key = uploadGroupKey(row.isDuplicate && row.ogJd ? row.ogJd : row.jd);
      const list = groups.get(key) || [];
      list.push(row);
      groups.set(key, list);
    }
    const keys = Array.from(groups.keys()).sort((a, b) => uploadGroupSortTime(b) - uploadGroupSortTime(a));
    const labels = labelUploadGroups(keys);
    return keys.map((key) => ({
      key,
      label: labels.get(key) || uploadGroupDayLabel(key),
      rows: groups.get(key) || [],
    }));
  }, [requirementPageRows]);

  const requirementRowStripeById = useMemo(() => {
    const stripes = new Map<string, "odd" | "even">();
    let rowIndex = 0;
    for (const group of requirementUploadGroups) {
      for (const row of group.rows) {
        stripes.set(row.jd.id, rowIndex % 2 === 0 ? "odd" : "even");
        rowIndex += 1;
      }
    }
    return stripes;
  }, [requirementUploadGroups]);

  const handleToggleJdSelect = (id: string) => {
    setSelectedJdIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleToggleAllJds = () => {
    const allSelected =
      visibleRequirementIds.length > 0 &&
      visibleRequirementIds.every((id) => selectedJdIds.includes(id));
    if (allSelected) {
      setSelectedJdIds((prev) => prev.filter((id) => !visibleRequirementIds.includes(id)));
    } else {
      setSelectedJdIds((prev) => Array.from(new Set([...prev, ...visibleRequirementIds])));
    }
  };

  const handleBulkDeleteJds = () => {
    if (selectedJdIds.length === 0) return;
    setDeleteTargetId("bulk-jds");
    setDeletePasswordInput("");
    setDeleteModalError(null);
  };

  const requirementFilterOptions = useMemo(() => {
    const dates = new Map<string, string>();
    const skills = new Map<string, string>();
    for (const j of filteredJds) {
      const dayKey = requirementCreatedDayKey(j.createdAt);
      if (dayKey) dates.set(dayKey, formatRequirementDayLabel(dayKey));
      for (const skill of [...extractJdMandatorySkills(j.jdText), ...extractJdPrimarySkills(j.jdText)]) {
        const label = String(skill || "").trim();
        if (!label) continue;
        const key = label.toLowerCase();
        if (!skills.has(key)) skills.set(key, label);
      }
    }
    return {
      dates: Array.from(dates.entries())
        .sort((a, b) => b[0].localeCompare(a[0]))
        .map(([value, label]) => ({ value, label })),
      skills: Array.from(skills.entries())
        .sort((a, b) => a[1].localeCompare(b[1]))
        .map(([value, label]) => ({ value, label })),
    };
  }, [filteredJds]);

  useEffect(() => {
    if (
      requirementDateFilter !== "all" &&
      !requirementFilterOptions.dates.some((d) => d.value === requirementDateFilter)
    ) {
      setRequirementDateFilter("all");
    }
    if (
      requirementSkillFilter !== "all" &&
      !requirementFilterOptions.skills.some(
        (s) => s.value === requirementSkillFilter.toLowerCase()
      )
    ) {
      setRequirementSkillFilter("all");
    }
  }, [requirementFilterOptions, requirementDateFilter, requirementSkillFilter]);

  const defaultJd = pickDefaultJd(jds);
  const activeJdIdForHighlight = (selectedJdId && selectedJdId !== "all" && !selectedJdId.includes("@")) ? selectedJdId : (defaultJd?.id || "");

  const getScore = (r: any) => {
    const scored = scoredResumes.find((row) => row.id === r.id);
    if (scored) return Number(scored.score) || 0;
    if (jdIsActiveForScoring) {
      return calculateCandidateMatch(r, jdSavedText).score;
    }
    return r.report?.jdMatchScore ?? r.analysis?.overallScore ?? 0;
  };

  const getSuitability = (r: any) => {
    if (
      r.report?.suitabilityOverridden &&
      r.report?.suitability &&
      (!jdIsActiveForScoring || !r.report?.jdId || r.report.jdId === selectedJdId)
    ) {
      return r.report.suitability;
    }
    if (jdIsActiveForScoring) {
      return getScore(r) >= QUALIFIED_COVERAGE_PERCENT ? "suitable" : "unsuitable";
    }
    return r.report?.suitability ?? "suitable";
  };

  const suitableCandidates = scoredResumes
    .filter((r) => getSuitability(r) === "suitable")
    .sort((a, b) => {
      const scoreDelta = getScore(b) - getScore(a);
      if (scoreDelta !== 0) return scoreDelta;
      return (b.matchingSkills?.length || 0) - (a.matchingSkills?.length || 0);
    });

  const unsuitableCandidates = scoredResumes
    .filter((r) => getSuitability(r) === "unsuitable")
    .sort((a, b) => {
      const scoreDelta = getScore(b) - getScore(a);
      if (scoreDelta !== 0) return scoreDelta;
      return (b.matchingSkills?.length || 0) - (a.matchingSkills?.length || 0);
    });

  const rawCandidates = activeTab === "suitable" ? suitableCandidates : unsuitableCandidates;

  const candidatesToRender = rawCandidates.filter(c => {
    if (!candidateSearch) return true;
    const term = candidateSearch.toLowerCase();
    const fullName = c.parsed?.personal?.fullName || "";
    const email = c.parsed?.personal?.email || "";
    const filename = c.filename || "";
    const skills = (c.parsed?.skills?.technical || []).join(" ");
    return (
      fullName.toLowerCase().includes(term) ||
      email.toLowerCase().includes(term) ||
      filename.toLowerCase().includes(term) ||
      skills.toLowerCase().includes(term)
    );
  });
  const candidatePageRows = useMemo(
    () => getPageItems(candidatesToRender, candidatePage, adminListPageSize),
    [candidatesToRender, candidatePage, adminListPageSize]
  );

  const analyticsCandidates = scoredResumes.filter((candidate) => {
    const query = candidateAnalyticsSearch.trim().toLowerCase();
    if (!query) return true;
    return [
      candidate.parsed?.personal?.fullName,
      candidate.parsed?.personal?.email,
      candidate.filename,
      ...(candidate.parsed?.skills?.technical || []),
    ].some((value) => String(value || "").toLowerCase().includes(query));
  });
  const analyticsCandidate =
    analyticsCandidates.find((candidate) => String(candidate.id) === candidateAnalyticsCandidateId) ||
    analyticsCandidates[0] ||
    null;
  const analyticsJd =
    jds.find((jd) => jd.id === candidateAnalyticsJdId) ||
    jds.find((jd) => jd.id === selectedJdId) ||
    jds[0] ||
    null;
  const analyticsMatch = analyticsCandidate && analyticsJd?.jdText
    ? calculateSkillMatch(candidateMatchText(analyticsCandidate), analyticsJd.jdText)
    : null;
  const analyticsExperienceYears = analyticsCandidate
    ? (analyticsCandidate.parsed?.experience || []).reduce((total: number, entry: any) => {
        const start = new Date(String(entry.startDate || ""));
        const end = entry.current || !entry.endDate ? new Date() : new Date(String(entry.endDate));
        if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end < start) return total;
        return total + (end.getTime() - start.getTime()) / (365.25 * 24 * 60 * 60 * 1000);
      }, 0)
    : 0;
  const analyticsExpectedYears = String(analyticsJd?.jdText || "").match(
    /(\d+(?:\.\d+)?)\s*\+?\s*(?:years?|yrs?)(?:\s+of)?/i
  )?.[1];
  const analyticsCertifications = analyticsCandidate?.parsed?.certifications || [];
  const analyticsProjects = analyticsCandidate?.parsed?.projects || [];
  const analyticsAssessmentValue =
    analyticsCandidate?.analysis?.overallScore ?? analyticsCandidate?.report?.jdMatchScore;
  const analyticsAssessment =
    analyticsAssessmentValue === null || analyticsAssessmentValue === undefined || analyticsAssessmentValue === ""
      ? Number.NaN
      : Number(analyticsAssessmentValue);
  const analyticsHasAssessment = Number.isFinite(analyticsAssessment);
  const analyticsRequiresCertification = /certification|certified|license|licensure/i.test(
    String(analyticsJd?.jdText || "")
  );
  const analyticsRequiresProjects = /\bprojects?\b/i.test(String(analyticsJd?.jdText || ""));
  const analyticsComparison = [
    ...(analyticsMatch ? [{ dimension: "Skills match", candidate: analyticsMatch.score, roleTarget: 100 }] : []),
    ...(analyticsExpectedYears
      ? [{ dimension: "Experience", candidate: Math.min(100, (analyticsExperienceYears / Number(analyticsExpectedYears)) * 100), roleTarget: 100 }]
      : []),
    ...(analyticsRequiresCertification
      ? [{ dimension: "Certifications", candidate: analyticsCertifications.length ? 100 : 0, roleTarget: 100 }]
      : []),
    ...(analyticsRequiresProjects
      ? [{ dimension: "Projects", candidate: analyticsProjects.length ? 100 : 0, roleTarget: 100 }]
      : []),
    ...(analyticsHasAssessment
      ? [{ dimension: "Assessment", candidate: Math.max(0, Math.min(100, analyticsAssessment)), roleTarget: 70 }]
      : []),
  ];

  const compiledSelectedJd = useMemo(() => {
    const jdText = jdSavedText.trim();
    const jdIsActive =
      Boolean(jdText) &&
      Boolean(selectedJdId) &&
      selectedJdId !== "all" &&
      !selectedJdId.includes("@");
    if (!jdIsActive) return null;
    return compileJdForMatch(jdText);
  }, [jdSavedText, selectedJdId]);

  const scoredEmployees = useMemo(() => {
    if (!compiledSelectedJd) return employees;
    return employees.map((emp) => {
      const profileText = employeeMatchText(emp);
      const years = profileExperienceYears(
        emp.experience,
        emp.yearsExperience ?? emp.years_experience,
        profileText
      );
      const result = calculateSkillMatch(
        profileText,
        compiledSelectedJd.jdText,
        compiledSelectedJd,
        years
      );
      const computed = Number(result.score) || 0;
      const override = scoreOverrideForJd(emp, selectedJdId);
      const overridden = override != null;
      const score = overridden
        ? result.strictRequirementsPassed
          ? override
          : Math.min(override, computed)
        : computed;
      return {
        ...emp,
        score,
        matchingSkills: result.matchingSkills,
        matchedCount: result.matchedCount,
        requiredCount: result.requiredCount,
        matchDecision: overridden ? decisionFromScore(score) : result.decision,
        matchRationale: overridden
          ? `${!result.strictRequirementsPassed && override > computed ? `Admin score override capped at ${computed}% by JD hard requirements. ` : `Admin score ${score}%. `}${emp.llm_rationale || result.rationale}${emp.llm_best_jd ? ` Best seat: ${emp.llm_best_jd}.` : ""}`
          : result.rationale,
        familyRelation: result.familyRelation,
      };
    });
  }, [employees, compiledSelectedJd, selectedJdId]);

  const jdCoverageQualifiedCount = scoredEmployees.filter((e) => {
    const score = Number(e.score);
    return Number.isFinite(score) && score >= QUALIFIED_COVERAGE_PERCENT;
  }).length;

  const employeeMatchReport = useMemo(() => {
    if (!activeEmployee) return null;
    const jdText = jdSavedText.trim();
    const jdIsActive =
      Boolean(jdText) &&
      Boolean(selectedJdId) &&
      selectedJdId !== "all" &&
      !selectedJdId.includes("@");
    const personSkills = personSkillChips(activeEmployee);
    if (!jdIsActive) {
      return {
        personSkills,
        matched: [] as string[],
        missing: [] as string[],
        required: [] as string[],
        score: Number(activeEmployee.score) || 0,
        decision: "",
        rationale: "Select a specific requirement to see a JD match report.",
        matchedCount: 0,
        requiredCount: 0,
        familyRelation: "",
        personFamily: "",
        jdFamily: "",
        skillBreakdown: [] as SkillBreakdownItem[],
        bonusSkills: [] as string[],
        scoreParts: null as ScoreParts | null,
      };
    }
    const profileText = employeeMatchText(activeEmployee);
    const years = profileExperienceYears(
      activeEmployee.experience,
      activeEmployee.yearsExperience ?? activeEmployee.years_experience,
      profileText
    );
    const result = calculateSkillMatch(profileText, jdText, undefined, years);
    const required = result.skillBreakdown.map((row) => row.skill);
    const matched = result.skillBreakdown
      .filter((row) => row.scoring && (row.status === "strong" || row.status === "solid"))
      .map((row) => row.skill);
    const missing = result.skillBreakdown
      .filter((row) => row.scoring && (row.status === "missing" || row.status === "weak"))
      .map((row) => row.skill);
    const overriddenScore = scoreOverrideForJd(activeEmployee, selectedJdId);
    const overridden = overriddenScore != null;
    const computedScore = Number(result.score) || 0;
    const score = overridden
      ? result.strictRequirementsPassed
        ? overriddenScore
        : Math.min(overriddenScore, computedScore)
      : computedScore;
    return {
      personSkills,
      matched,
      missing,
      required,
      score,
      decision: overridden ? decisionFromScore(score) : result.decision,
      rationale: overridden
        ? `${!result.strictRequirementsPassed && overriddenScore > computedScore ? `Admin score override capped at ${computedScore}% by JD hard requirements. ` : `Admin score ${score}%. `}${result.rationale}`
        : result.rationale,
      matchedCount: result.matchedCount,
      requiredCount: result.requiredCount,
      familyRelation: result.familyRelation,
      personFamily: result.personFamily,
      jdFamily: result.jdFamily,
      skillBreakdown: result.skillBreakdown,
      bonusSkills: result.bonusSkills,
      scoreParts: result.scoreParts,
    };
  }, [activeEmployee, jdSavedText, selectedJdId]);

  const filteredEmployees = scoredEmployees
    .filter(emp => {
      if (corpPoolListFilter === "shortlisted" && !emp.shortlisted) return false;
      if (!employeeSearch) return true;
      const term = employeeSearch.toLowerCase();
      return (
        emp.full_name?.toLowerCase().includes(term) ||
        emp.employee_id?.toLowerCase().includes(term) ||
        emp.skills?.toLowerCase().includes(term)
      );
    })
    .sort((a, b) => {
      if (Boolean(a.shortlisted) !== Boolean(b.shortlisted)) {
        return a.shortlisted ? -1 : 1;
      }
      return compareMatchRank(a, b);
    });

  const selectedPoolIdSet = useMemo(() => new Set(selectedPool?.ids || []), [selectedPool]);

  const corpPoolOrderedEmployees = useMemo(() => {
    if (!selectedPoolIdSet.size) return filteredEmployees;
    return [
      ...filteredEmployees.filter((emp) => selectedPoolIdSet.has(emp.employee_id)),
      ...filteredEmployees.filter((emp) => !selectedPoolIdSet.has(emp.employee_id)),
    ];
  }, [filteredEmployees, selectedPoolIdSet]);
  const corpPoolPageEmployees = useMemo(
    () => getPageItems(corpPoolOrderedEmployees, corpPoolPage, adminListPageSize),
    [corpPoolOrderedEmployees, corpPoolPage, adminListPageSize]
  );
  const corpPoolEmployeeGroups = useMemo(() => {
    const poolEmployees = selectedPoolIdSet.size
      ? corpPoolPageEmployees.filter((emp) => selectedPoolIdSet.has(emp.employee_id))
      : [];
    const restEmployees = selectedPoolIdSet.size
      ? corpPoolPageEmployees.filter((emp) => !selectedPoolIdSet.has(emp.employee_id))
      : corpPoolPageEmployees;
    const groups = new Map<string, typeof corpPoolPageEmployees>();
    for (const emp of restEmployees) {
      const key = uploadGroupKey(emp);
      const list = groups.get(key) || [];
      list.push(emp);
      groups.set(key, list);
    }
    const keys = Array.from(groups.keys()).sort((a, b) => uploadGroupSortTime(b) - uploadGroupSortTime(a));
    const labels = labelUploadGroups(keys);
    const restGroups = keys.map((key) => ({
      key,
      label: labels.get(key) || uploadGroupDayLabel(key),
      employees: groups.get(key) || [],
      tinted: false,
    }));
    if (poolEmployees.length && selectedPool) {
      return [
        {
          key: "selected-pool",
          label: `Selected pool · ${selectedPool.dateLabel}`,
          employees: poolEmployees,
          tinted: true,
        },
        ...restGroups,
      ];
    }
    return restGroups;
  }, [corpPoolPageEmployees, selectedPool, selectedPoolIdSet]);

  const corpPoolRowStripeById = useMemo(() => {
    const stripes = new Map<string, "odd" | "even">();
    let rowIndex = 0;
    for (const group of corpPoolEmployeeGroups) {
      for (const employee of group.employees) {
        stripes.set(employee.employee_id, rowIndex % 2 === 0 ? "odd" : "even");
        rowIndex += 1;
      }
    }
    return stripes;
  }, [corpPoolEmployeeGroups]);

  const shortlistedCount = scoredEmployees.filter((emp) => emp.shortlisted).length;
  const selectedUnshortlistedIds = selectedEmployeeIds.filter((id) =>
    scoredEmployees.some((emp) => emp.employee_id === id && !emp.shortlisted)
  );
  const selectedShortlistedIds = selectedEmployeeIds.filter((id) =>
    scoredEmployees.some((emp) => emp.employee_id === id && emp.shortlisted)
  );
  const jdIsSelectedForFit =
    Boolean(selectedJdId) && selectedJdId !== "all" && Boolean(jdSavedText.trim());

  const runQwenScanForJd = async (jdId: string, employeeIds: string[]) => {
    if (!jdId || jdId === "all" || jdId.includes("@")) {
      setActionError("Select one requirement first.");
      setTimeout(() => setActionError(null), 4000);
      return;
    }
    const poolIds = Array.from(new Set(employeeIds.map((id) => String(id || "").trim()).filter(Boolean)));
    if (!poolIds.length) {
      setActionError("Tick people, click Select pool, then Analyze.");
      setTimeout(() => setActionError(null), 4000);
      return;
    }
    const seq = qwenScanSeqRef.current + 1;
    qwenScanSeqRef.current = seq;
    const scanId = `${jdId}-${Date.now()}`;
    qwenScanIdRef.current = scanId;
    const totalGuess = poolIds.length;
    setQwenScoring(true);
    setQwenProgress({ done: 0, total: totalGuess });
    setPipelineStatus(`Ranking ${totalGuess} people vs this JD…`);
    try {
      let total = totalGuess;
      let scoredCount = 0;
      let failedCount = 0;
      let jdFileName = "";
      const applyHits = (result: any) => {
        jdFileName = result.jdFileName || jdFileName;
        total = Number(result.total) || total;
        scoredCount += Number(result.scored) || 0;
        failedCount += Number(result.failed) || 0;
        setEmployees((prev) =>
          prev.map((emp) => {
            const hit = (result.results || []).find((r: any) => r.employee_id === emp.employee_id);
            if (!hit) return emp;
            return {
              ...emp,
              score: hit.score,
              score_override: hit.score,
              score_override_jd_id: jdId,
              llm_rationale: hit.rationale,
              llm_best_jd: hit.bestJdFileName,
              llm_best_jd_why: hit.bestJdWhy,
            };
          })
        );
      };
      const CHUNK = 250;
      let offset = 0;
      let elapsedMs = 0;
      while (offset < poolIds.length) {
        if (seq !== qwenScanSeqRef.current) return;
        const res = await adminFetch("/api/admin/employees/llm-evaluate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            jdId,
            force: true,
            offset,
            limit: CHUNK,
            scanId,
            employeeIds: poolIds,
          }),
        });
        const result = await res.json();
        if (!res.ok || !result.success) {
          throw new Error(result.error || "Analyze failed");
        }
        if (result.aborted) return;
        applyHits(result);
        elapsedMs += Number(result.elapsedMs) || 0;
        offset = Number(result.nextOffset) || offset + CHUNK;
        total = Number(result.total) || total;
        setQwenProgress({ done: Math.min(offset, total), total });
        setPipelineStatus(`Ranking ${Math.min(offset, total)} / ${total}…`);
        if (result.done) break;
      }
      if (seq !== qwenScanSeqRef.current) return;
      const secs = Math.max(1, Math.round(elapsedMs / 1000));
      setActionSuccess(
        `Ranked ${total} people vs ${jdFileName || "this JD"} in ~${secs}s.${
          failedCount ? ` ${failedCount} failed — click Analyze to retry.` : ""
        }`
      );
      setTimeout(() => setActionSuccess(null), 6000);
      setPipelineStatus("Ingestion: Idle");
    } catch (err: any) {
      if (seq !== qwenScanSeqRef.current) return;
      setActionError(err.message || "Analyze failed.");
      setTimeout(() => setActionError(null), 8000);
      setPipelineStatus("Ingestion: Idle");
    } finally {
      if (seq === qwenScanSeqRef.current) {
        setQwenScoring(false);
        setQwenProgress(null);
      }
    }
  };

  const handleQwenScoreCorpPool = () => runQwenScanForJd(selectedJdId, selectedPool?.ids || []);

  const handleSelectPool = () => {
    const poolIds = selectedPool?.ids ?? [];
    const tickedAreCurrentPool =
      poolIds.length > 0 &&
      selectedEmployeeIds.length > 0 &&
      selectedEmployeeIds.length === poolIds.length &&
      selectedEmployeeIds.every((id) => poolIds.includes(id));
    if (tickedAreCurrentPool || (poolIds.length > 0 && selectedEmployeeIds.length === 0)) {
      setSelectedPool(null);
      return;
    }
    if (!selectedEmployeeIds.length) {
      setActionError("Tick the people you want in the pool first.");
      setTimeout(() => setActionError(null), 3000);
      return;
    }
    const dateLabel = new Date().toLocaleDateString("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
    setSelectedPool({ ids: [...selectedEmployeeIds], dateLabel });
  };

  const bestMatch = scoredEmployees.length > 0
    ? scoredEmployees.reduce((best, current) => (current.score || 0) > (best.score || 0) ? current : best, scoredEmployees[0])
    : null;

  const dashboardTabs = [
    {
      id: "requirements" as const,
      label: "Requirements (BR / JD)",
      icon: faClipboardList,
      count: isDashboardBootstrapping || isJdLoading ? "…" : filteredJds.length,
      allowed: adminPermissions.requirements,
    },
    {
      id: "employee" as const,
      label: "Corp Pool",
      icon: faUsers,
      count: isDashboardBootstrapping && employees.length === 0 ? "…" : employees.length,
      allowed: adminPermissions.corpPool,
    },
    {
      id: "suitable" as const,
      label: "Suitable Candidates",
      icon: faUserCheck,
      count: isDashboardBootstrapping || loading ? "…" : suitableCandidates.length,
      allowed: adminPermissions.candidates,
    },
    {
      id: "unsuitable" as const,
      label: "Non-Suitable Candidates",
      icon: faUserXmark,
      count: isDashboardBootstrapping || loading ? "…" : unsuitableCandidates.length,
      allowed: adminPermissions.candidates,
    },
    {
      id: "employee-portal" as const,
      label: "Employee Portal",
      icon: faGraduationCap,
      count: isDashboardBootstrapping && resourcePortalEmployees.length === 0
        ? "…"
        : resourcePortalEmployees.length || Array.from(new Set(allTestResults.map((t) => t.employeeId))).length,
      allowed: adminPermissions.employeePortal,
    },
    {
      id: "slalom-bootcamp" as const,
      label: "Bootcamp Management",
      icon: faClipboardList,
      allowed: canManageBootcamp,
    },
    {
      id: "outbox" as const,
      label: "Email Outbox",
      icon: faEnvelope,
      count: isDashboardBootstrapping || isEmailsLoading ? "…" : emails.length,
      allowed: adminPermissions.emailOutbox,
    },
    { id: "ingestion" as const, label: "Ingestion Pipeline", icon: faGear, allowed: adminPermissions.adminControls },
    { id: "percentage" as const, label: "Percentage Matching", icon: faPercent, allowed: adminPermissions.adminControls },
    { id: "logs" as const, label: "System Logs", icon: faChartLine, allowed: adminPermissions.systemLogs && portalSettings.showSystemLogsViewer },
  ].filter((tab) => tab.allowed);

  const popularAdminLinks = [
    ...(adminPermissions.systemLogs
      ? [{ id: "system-logs" as const, label: "System Logs" }]
      : []),
    ...(canManagePortalConfig
      ? [{ id: "portal-config" as const, label: "Portal Config", icon: faGear }]
      : []),
    ...(adminPermissions.candidates
      ? [{ id: "candidate-analytics" as const, label: "Candidate Analytics", icon: faUserCheck }]
      : []),
  ];

  const adminProfileTabs = [
    { id: "profile-name" as const, label: "Admin Name", value: "Not provided", icon: faCircleUser },
    { id: "profile-employee-id" as const, label: "Employee ID", value: "Not provided", icon: faIdBadge },
    { id: "profile-role" as const, label: "Role", value: isSuperAdmin ? "Super Admin" : "Admin", icon: faUserTie },
    { id: "profile-designation" as const, label: "Designation", value: "Not provided", icon: faBriefcase },
    { id: "profile-experience" as const, label: "Years of Experience", value: "Not provided", icon: faAward },
    { id: "profile-department" as const, label: "Department", value: "Not provided", icon: faBuilding },
    { id: "profile-manager" as const, label: "Reporting Manager", value: "Not provided", icon: faUserTie },
    { id: "profile-location" as const, label: "Location", value: "Not provided", icon: faLocationDot },
    { id: "profile-contact" as const, label: "Contact Information", value: adminEmail || "Not provided", icon: faAddressCard },
    { id: "profile-org-chart" as const, label: "Org Chart", value: "Organization reporting view", icon: faSitemap },
  ];

  const isMainDataTab =
    activeTab === "requirements" ||
    activeTab === "employee" ||
    activeTab === "suitable" ||
    activeTab === "unsuitable" ||
    activeTab === "employee-portal" ||
    activeTab === "slalom-bootcamp" ||
    activeTab === "outbox";

  const activeProfileTab = adminProfileTabs.find((item) => item.id === activeTab);
  const activeDashboardTab = dashboardTabs.find((item) => item.id === activeTab);
  const activePopularLink = popularAdminLinks.find((item) => item.id === activeTab);
  const activeViewTitle = activeProfileTab?.label || activeDashboardTab?.label || activePopularLink?.label || "Admin Controls";

  const emailsToRender = emails.filter((email) => {
    if (!outboxSearch) return true;
    const term = outboxSearch.toLowerCase();
    const fullName = email.fullName || "";
    const to = email.to || "";
    const subject = email.subject || "";
    const status = email.status || "";
    return (
      fullName.toLowerCase().includes(term) ||
      to.toLowerCase().includes(term) ||
      subject.toLowerCase().includes(term) ||
      status.toLowerCase().includes(term)
    );
  });
  const outboxPageRows = useMemo(
    () => getPageItems(emailsToRender, outboxPage, adminListPageSize),
    [emailsToRender, outboxPage, adminListPageSize]
  );

  if (!authInitialized) {
    return <CenteredPageLoading label="Loading admin gateway" />;
  }

  if (!authenticated) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-slate-500 font-medium">Redirecting to login…</div>
      </div>
    );
  }

  return (
      <div
        className={`admin-dashboard-shell min-h-screen font-sans text-foreground transition-colors duration-300${isDedicatedWorkspace ? " admin-dashboard-dedicated-view" : ""}`}
        data-workspace={isDedicatedWorkspace ? requestedWorkspace : undefined}
      >
      <nav className="admin-dashboard-nav app-nav px-5">
        <div className="max-w-full mx-auto relative flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="admin-dashboard-brand-mark">
              <ClipboardList className="w-5 h-5" />
            </div>
            <div className="leading-tight">
              <p className="text-sm md:text-base font-bold tracking-tight text-foreground admin-dashboard-brand-name">
                TalentScope
              </p>
              <p className="text-[11px] text-muted-foreground font-medium hidden sm:block admin-dashboard-brand-subtitle">
                Talent screening & assessment
              </p>
            </div>
          </div>
          <div className="admin-dashboard-actions flex items-center gap-2 md:gap-3 flex-wrap ml-auto">
            {adminEmail && (
              <div className="admin-dashboard-user min-w-0">
                <FontAwesomeIcon icon={faCircleUser} aria-hidden="true" />
                <span className="truncate" title={adminEmail}>{adminEmail}</span>
              </div>
            )}
            {canChangePassword && (
              <Button
                variant="outline"
                size="sm"
                className="gap-1.5 md:gap-2 text-xs"
                onClick={() => {
                  setPasswordModalError("");
                  setShowPasswordModal(true);
                }}
              >
                <KeyRound className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Change password</span>
                <span className="inline sm:hidden">Password</span>
              </Button>
            )}
            {adminPermissions.systemMonitor && (
            <Button
              variant="outline"
              size="sm"
              className="gap-1.5 md:gap-2 text-xs"
              onClick={() => setShowMonitor(true)}
              title="Database and server monitor"
            >
              <Activity className="w-3.5 h-3.5" />
              Monitor
            </Button>
            )}
            <div className="admin-theme-toggle">
              <ThemeToggle />
            </div>
            <Link href="/">
              <Button variant="outline" size="sm" className="gap-1.5 md:gap-2 text-xs">
                <ArrowLeft className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Candidate Portal</span>
                <span className="inline sm:hidden">Portal</span>
              </Button>
            </Link>
          </div>
        </div>
      </nav>

      {showMonitor && adminPermissions.systemMonitor && <SystemMonitor open={showMonitor} onClose={closeMonitor} fetcher={adminFetch} />}
      {showAccessManager && canManagePortalConfig && (
        <AdminAccessManager onClose={() => setShowAccessManager(false)} fetcher={adminFetch} />
      )}
      {showEmployeePortalManager && canViewEmployeePortal && (canManagePortalConfig || canManageBootcamp) && (
        <EmployeePortalManager
          onClose={() => {
            setShowEmployeePortalManager(false);
            void loadEmployees({ fresh: true, silent: true });
          }}
          fetcher={adminFetch}
        />
      )}

      <main className="admin-dashboard-layout">
        <aside className="admin-dashboard-sidebar">
          <div className="admin-sidebar-role">
            <FontAwesomeIcon icon={faHandshake} aria-hidden="true" />
            <span>HR Partner</span>
          </div>
          <section className="admin-sidebar-links admin-sidebar-operations" aria-label="Talent Operations Hub">
            <h2>
              <FontAwesomeIcon icon={faLink} aria-hidden="true" />
              Talent Operations Hub
            </h2>
            <div className="admin-sidebar-link-list admin-sidebar-admin-links">
              {popularAdminLinks.map(({ id, label }) => (
                <button
                  key={id}
                  type="button"
                  aria-current={activeTab === id ? "page" : undefined}
                  onClick={() => {
                    setActiveTab(id);
                    router.push(`/admin?workspace=${encodeURIComponent(id)}`, { scroll: false });
                  }}
                  className={activeTab === id ? "is-active" : ""}
                >
                  {label}
                </button>
              ))}
            </div>
          </section>
          <details className="admin-sidebar-support">
            <summary>
              <span>Help &amp; Support</span>
              <ChevronDown aria-hidden="true" />
            </summary>
            <div className="admin-sidebar-support-links">
              <a href="mailto:TalentScope-Support@infinite.com">
                TalentScope-Support@infinite.com
              </a>
              <div>TalentCare: talentcare@infinite.com | +91 98765 43210</div>
            </div>
          </details>
          <div className="admin-sidebar-profile">
            <FontAwesomeIcon icon={faCircleUser} aria-hidden="true" />
            <div className="min-w-0">
              <span className="admin-sidebar-eyebrow">Signed in</span>
              <span className="admin-sidebar-email" title={adminEmail || "Admin"}>
                {adminEmail || "Admin"}
              </span>
            </div>
          </div>
        </aside>

        <section className="admin-dashboard-content">
        <div className="admin-view-heading admin-dashboard-heading">
          <div className="min-w-0">
            <p className="admin-view-eyebrow">TalentScope / Administration</p>
            <h1 className="admin-view-title">
              {activeTab === null ? "Screening Dashboard" : activeViewTitle}
            </h1>
            <p className="admin-view-description">
              {activeTab === null
                ? "Choose a workspace from the launcher or Talent Operations Hub."
                : activeProfileTab
                  ? "Administrator profile information"
                  : "Dashboard workspace"}
            </p>
          </div>
          {isDedicatedWorkspace ? (
            <Button
              type="button"
              variant="outline"
              onClick={() => router.push("/admin", { scroll: false })}
              className="shrink-0 gap-2 font-semibold"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Admin Dashboard
            </Button>
          ) : activeTab !== null ? (
            <button
              type="button"
              className="admin-view-close"
              onClick={() => setActiveTab(null)}
              aria-label={`Close ${activeViewTitle}`}
              title="Close current view"
            >
              <X className="h-4 w-4" />
            </button>
          ) : null}
        </div>

        {/* Global Action Toasts */}
        {actionSuccess && (
          <div className="rounded-2xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-emerald-700 font-semibold flex items-center gap-2 shadow-sm animate-fade-in">
            <CheckCircle2 className="w-5 h-5 text-emerald-500" /> {actionSuccess}
          </div>
        )}
        {actionError && (
          <div className="rounded-2xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-600 font-semibold flex items-center gap-2 shadow-sm animate-fade-in">
            <AlertCircle className="w-5 h-5 text-red-500" /> {actionError}
          </div>
        )}

        {/* SCREENING RESULTS TAB CONTAINER */}
        <Card
          className="admin-launcher-surface border-border/70 shadow-card bg-card rounded-2xl overflow-hidden flex flex-col"
          style={{ display: activeProfileTab ? "none" : undefined }}
        >
              
              {/* Tab Header Navigation */}
              <div
                role="tablist"
                aria-label="Admin dashboard sections"
                className="admin-launcher-grid grid w-full shrink-0 gap-2 p-2 sm:gap-2 sm:p-2"
              >
                {dashboardTabs.map(({ id, label, icon: Icon, count }) => {
                  const isActive = activeTab === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      aria-controls="admin-dashboard-tab-content"
                      onClick={() => {
                        setActiveTab(id);
                        router.push(`/admin?workspace=${encodeURIComponent(id)}`, { scroll: false });
                      }}
                      className="admin-launcher-tile relative flex min-h-[104px] flex-col items-center justify-center gap-1.5 rounded-md border px-2 py-2 text-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
                    >
                      <span className="admin-launcher-icon relative flex h-14 w-14 items-center justify-center">
                        <FontAwesomeIcon
                          icon={Icon}
                          className="admin-launcher-glyph admin-launcher-glyph-shadow"
                          aria-hidden="true"
                        />
                        <FontAwesomeIcon
                          icon={Icon}
                          className="admin-launcher-glyph admin-launcher-glyph-main"
                          aria-hidden="true"
                        />
                        {count !== undefined && isActive && (
                          <Badge className={`absolute -right-1.5 -top-1.5 min-w-5 justify-center border-0 px-1.5 py-0.5 text-[10px] ${
                            isActive ? "bg-primary text-primary-foreground" : "bg-card text-muted-foreground shadow-sm"
                          }`}>
                            {count}
                          </Badge>
                        )}
                      </span>
                      <span className="max-w-full text-xs font-semibold leading-tight sm:text-sm">{label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Candidates List Container */}
              <div
                id="admin-dashboard-tab-content"
                role="tabpanel"
                className="p-6"
                style={{ display: isMainDataTab || !anyTabAllowed ? undefined : "none" }}
              >
                {!anyTabAllowed ? (
                  <div className="py-16 text-center text-sm text-muted-foreground">
                    Your account has not been given access to any dashboard tabs yet. Ask the main admin to tick the sections you need under Portal Config.
                  </div>
                ) : activeTab === null || !isMainDataTab ? null : isTabContentLoading ? (
                  <ScreeningTableSkeleton
                    variant={
                      activeTab === "requirements"
                        ? "requirements"
                        : activeTab === "employee"
                          ? "corp-pool"
                          : activeTab === "employee-portal"
                            ? "portal"
                            : "table"
                    }
                  />
                ) : activeTab === "requirements" ? (
                  <div className="space-y-4">
                    {/* Search + filters */}
                    <div className="flex flex-col xl:flex-row gap-3 justify-between items-stretch xl:items-center shrink-0">
                      <form
                        className="w-full xl:flex-1 min-w-0 flex gap-2"
                        onSubmit={(event) => {
                          event.preventDefault();
                          setRequirementSearch(requirementSearchDraft.trim());
                          setRequirementPage(1);
                        }}
                      >
                        <div className="relative min-w-0 flex-1">
                          <input
                            type="text"
                            placeholder="Search Requirements (BR / JD)..."
                            value={requirementSearchDraft}
                            onChange={(e) => setRequirementSearchDraft(e.target.value)}
                            className="w-full rounded-xl border border-border bg-slate-50/50 dark:bg-slate-950 p-2.5 pl-3 pr-8 text-xs font-semibold text-slate-700 dark:text-slate-200 outline-none focus:ring-2 focus:ring-indigo-200"
                          />
                          {(requirementSearchDraft || requirementSearch) && (
                            <button
                              type="button"
                              onClick={() => {
                                setRequirementSearch("");
                                setRequirementSearchDraft("");
                                setRequirementPage(1);
                              }}
                              className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                              aria-label="Clear requirements search"
                              title="Clear search"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                        <Button type="submit" size="sm" className="h-auto rounded-xl px-3 text-xs">
                          Search
                        </Button>
                      </form>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 w-full xl:w-auto xl:min-w-[24rem]">
                        <select
                          value={requirementDateFilter}
                          onChange={(e) => {
                            setRequirementDateFilter(e.target.value);
                            setRequirementPage(1);
                          }}
                          className="w-full rounded-xl border border-border bg-slate-50/50 dark:bg-slate-950 p-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 outline-none focus:ring-2 focus:ring-indigo-200"
                          aria-label="Filter requirements by created date"
                        >
                          <option value="all">Date: All</option>
                          {requirementFilterOptions.dates.map((d) => (
                            <option key={d.value} value={d.value}>
                              {d.label}
                            </option>
                          ))}
                        </select>
                        <select
                          value={requirementSkillFilter}
                          onChange={(e) => {
                            setRequirementSkillFilter(e.target.value);
                            setRequirementPage(1);
                          }}
                          className="w-full rounded-xl border border-border bg-slate-50/50 dark:bg-slate-950 p-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 outline-none focus:ring-2 focus:ring-indigo-200"
                          aria-label="Filter requirements by skill"
                        >
                          <option value="all">Skills: All</option>
                          {requirementFilterOptions.skills.map((skill) => (
                            <option key={`skill-${skill.value}`} value={skill.value}>
                              {skill.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {selectedJdIds.length > 0 && (
                      <div className="flex items-center justify-between p-3.5 bg-indigo-50/50 dark:bg-slate-900/40 border border-border/80 rounded-2xl shadow-sm animate-fade-in shrink-0">
                        <span className="text-xs font-bold text-indigo-900 dark:text-indigo-200">
                          {selectedJdIds.length} requirement{selectedJdIds.length > 1 ? "s" : ""} selected for bulk actions
                        </span>
                        <Button
                          variant="destructive"
                          size="sm"
                          disabled={actionLoading === "bulk-jds"}
                          onClick={handleBulkDeleteJds}
                          className="h-8 text-xs font-bold rounded-xl flex items-center gap-1.5 px-3 bg-red-600 hover:bg-red-700 text-white shadow-sm shadow-red-500/25"
                        >
                          {actionLoading === "bulk-jds" ? (
                            <>
                              <Loader2 className="w-3.5 h-3.5 animate-spin" /> Deleting...
                            </>
                          ) : (
                            <>
                              <Trash2 className="w-3.5 h-3.5" /> Delete Selected
                            </>
                          )}
                        </Button>
                      </div>
                    )}

                    {/* Requirements Table */}
                    <div className="border border-border rounded-2xl overflow-hidden">
                      <div className="requirements-table-scroll overflow-auto max-h-[500px]">
                        <table className="admin-grid-table requirements-table min-w-[1420px] w-full text-left border-collapse">
                          <thead>
                            <tr className="bg-slate-100/90 dark:bg-slate-950/90 backdrop-blur-md border-b border-border text-slate-500 font-extrabold uppercase tracking-wider text-[10px] sticky top-0 z-10">
                              <th className="p-3 w-10 text-center">
                                <input
                                  type="checkbox"
                                  checked={
                                    visibleRequirementIds.length > 0 &&
                                    visibleRequirementIds.every((id) => selectedJdIds.includes(id))
                                  }
                                  onChange={handleToggleAllJds}
                                  className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 border-slate-300 dark:border-slate-700 cursor-pointer"
                                />
                              </th>
                              <th className="p-3 w-8"></th>
                              <th className="p-3 w-20">BR ID</th>
                              <th className="p-3 w-1/5">Requirement / File</th>
                              <th className="p-3 w-1/5 min-w-[15rem]">Mandatory Skills</th>
                              <th className="p-3 w-1/5 min-w-[15rem]">Primary Skills</th>
                              <th className="p-3 w-64 min-w-[16rem]">Creator / RM</th>
                              <th className="p-3 w-28">Created Date</th>
                              <th className="p-3 w-40 text-center">Actions</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-indigo-50/50 dark:divide-slate-800/50">
                            {requirementUploadGroups.map((group, groupIndex) => (
                              <React.Fragment key={group.key}>
                                {group.rows.length > 0 && (
                                  <UploadDateHeaderRow
                                    label={group.label}
                                    colSpan={9}
                                    showDivider={groupIndex > 0}
                                    groupIds={group.rows.map((row) => row.jd.id)}
                                    selectedIds={selectedJdIds}
                                    onToggleGroup={() =>
                                      setSelectedJdIds((prev) =>
                                        toggleIdGroup(prev, group.rows.map((row) => row.jd.id))
                                      )
                                    }
                                  />
                                )}
                                {group.rows.map(({ jd: j, isDuplicate, ogJd }) => {
                                const { brNo, filename } = requirementFileParts(j.fileName);
                                const jobTitle = extractJobTitleFromJd(j.jdText, filename);
                                const isActive = activeJdIdForHighlight === j.id;
                                const isExpanded = expandedJdId === j.id;
                                const mandatorySkills = extractJdMandatorySkills(j.jdText);
                                const primarySkills = extractJdPrimarySkills(j.jdText);
                                const skills = [...mandatorySkills, ...primarySkills];
                                const createdDayKey = requirementCreatedDayKey(j.createdAt);
                                const createdDateLabel = createdDayKey ? formatRequirementDayLabel(createdDayKey) : "—";
                                const creatorEmail = String(j.rmEmail || "").trim() || "—";

                                let ogBrNo = "";
                                if (isDuplicate && ogJd) {
                                  const ogFileName = ogJd.fileName || "";
                                  if (ogFileName.includes(" | ")) {
                                    ogBrNo = ogFileName.split(" | ")[0];
                                  } else if (ogFileName.match(/^\d+BR$/i)) {
                                    ogBrNo = ogFileName;
                                  } else {
                                    ogBrNo = ogFileName.substring(0, 15) + (ogFileName.length > 15 ? "..." : "");
                                  }
                                }

                                return (
                                  <React.Fragment key={j.id}>
                                    <tr
                                      data-row-shade={requirementRowStripeById.get(j.id)}
                                      data-row-highlighted={
                                        selectedJdIds.includes(j.id) || isActive || isDuplicate
                                      }
                                      data-selected={selectedJdIds.includes(j.id)}
                                      data-active={isActive}
                                      data-duplicate={isDuplicate}
                                      className={`admin-data-row hover:bg-slate-50/50 dark:hover:bg-slate-900/30 transition-colors duration-150 ${
                                      selectedJdIds.includes(j.id) ? "bg-indigo-50/20 dark:bg-indigo-950/20" : ""
                                    } ${
                                      isActive ? "bg-indigo-50/10 dark:bg-indigo-950/10" : ""
                                    } ${
                                      isDuplicate ? "bg-amber-50/5 dark:bg-amber-950/5 border-l-2 border-amber-400 dark:border-amber-550" : ""
                                    }`}>
                                      <td className="p-3 text-center">
                                        <input
                                          type="checkbox"
                                          checked={selectedJdIds.includes(j.id)}
                                          onChange={() => handleToggleJdSelect(j.id)}
                                          className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 border-slate-300 dark:border-slate-700 cursor-pointer"
                                        />
                                      </td>
                                      <td className="p-3 text-center">
                                        <button
                                          onClick={() => setExpandedJdId(isExpanded ? null : j.id)}
                                          className="text-slate-400 hover:text-indigo-650 transition animate-fade-in"
                                        >
                                          {isExpanded ? (
                                            <ChevronUp className="w-4 h-4" />
                                          ) : (
                                            <ChevronDown className="w-4 h-4" />
                                          )}
                                        </button>
                                      </td>
                                      <td className={`p-3 font-black text-slate-800 dark:text-slate-200 whitespace-nowrap ${isDuplicate ? "pl-6" : ""}`}>
                                        <div className="flex items-center gap-1.5">
                                          {isDuplicate && <span className="text-amber-550 dark:text-amber-400 font-black text-xs">↳</span>}
                                          {editingBrId === j.id ? (
                                            <InlineCellEditor
                                              value={editingBrValue}
                                              placeholder="BR ID"
                                              className="w-20 p-1 text-[10px] font-bold rounded border border-indigo-200 bg-white text-slate-800 outline-none focus:ring-1 focus:ring-indigo-400 dark:bg-slate-900 dark:border-slate-800 dark:text-slate-200"
                                              onSave={(next) => handleUpdateBrId(j.id, j.jdText, j.fileName, next, j.rmEmail)}
                                              onCancel={() => setEditingBrId(null)}
                                            />
                                          ) : (
                                            <div className="flex items-center gap-1 group">
                                              {brNo !== "N/A" ? (
                                                <Badge className="bg-indigo-100 dark:bg-slate-800 text-indigo-700 dark:text-indigo-300 font-extrabold border-0 text-[10px] px-2 py-0.5">
                                                  {brNo}
                                                </Badge>
                                              ) : (
                                                <span className="text-slate-400 italic">No BR ID</span>
                                              )}
                                              <button
                                                onClick={() => {
                                                  setEditingBrId(j.id);
                                                  setEditingBrValue(brNo === "N/A" ? "" : brNo);
                                                }}
                                                className="p-0.5 rounded text-slate-400 hover:text-indigo-650 opacity-0 group-hover:opacity-100 transition-opacity duration-150"
                                                title="Edit BR ID"
                                              >
                                                <Edit2 className="w-3 h-3" />
                                              </button>
                                            </div>
                                          )}
                                        </div>
                                      </td>
                                      <td className={`p-3 ${isDuplicate ? "pl-6" : ""}`}>
                                        {editingTitleId === j.id ? (
                                          <InlineCellEditor
                                            value={editingTitleValue}
                                            placeholder="Job title"
                                            className="w-48 p-1 text-[10px] font-bold rounded border border-indigo-200 bg-white text-slate-800 outline-none focus:ring-1 focus:ring-indigo-400 dark:bg-slate-900 dark:border-slate-800 dark:text-slate-200"
                                            onSave={(next) => handleUpdateJobTitle(j.id, j.jdText, j.fileName, next, j.rmEmail)}
                                            onCancel={() => setEditingTitleId(null)}
                                          />
                                        ) : (
                                          <div className="flex items-center gap-1 group max-w-[220px]">
                                            <div className="font-bold text-slate-800 dark:text-slate-200 truncate" title={jobTitle}>
                                              {jobTitle}
                                            </div>
                                            <button
                                              type="button"
                                              onClick={() => {
                                                setEditingTitleId(j.id);
                                                setEditingTitleValue(jobTitle);
                                              }}
                                              className="p-0.5 rounded text-slate-400 hover:text-indigo-650 opacity-0 group-hover:opacity-100 transition-opacity duration-150 shrink-0"
                                              title="Edit title"
                                            >
                                              <Edit2 className="w-3 h-3" />
                                            </button>
                                          </div>
                                        )}
                                        <div className="text-[10px] text-slate-400 font-semibold max-w-[220px] truncate" title={filename}>
                                          {filename}
                                        </div>
                                        {isDuplicate && (
                                          <div className="mt-1.5">
                                            <Badge className="bg-amber-50 dark:bg-amber-950/30 text-amber-700 dark:text-amber-400 font-extrabold border border-amber-200/50 dark:border-amber-900/50 text-[9px] px-1.5 py-0.5 inline-flex items-center gap-1 shadow-sm">
                                              <AlertCircle className="w-2.5 h-2.5 text-amber-600 dark:text-amber-400 shrink-0" />
                                              <span>Duplicate of {ogBrNo || "Original"}</span>
                                            </Badge>
                                          </div>
                                        )}
                                      </td>
                                      <td className="p-3 min-w-[15rem]">
                                        <RequirementSkillChips
                                          skills={mandatorySkills}
                                          emptyLabel="No mandatory skills"
                                          isEditing={editingSkillsId === j.id && editingSkillsField === "mandatory"}
                                          editingValue={editingSkillsValue}
                                          onEditingChange={setEditingSkillsValue}
                                          onEdit={() => {
                                            setEditingSkillsId(j.id);
                                            setEditingSkillsField("mandatory");
                                            setEditingSkillsValue(mandatorySkills.join(", "));
                                          }}
                                          onSave={() =>
                                            handleUpdateSkills(
                                              j.id,
                                              j.jdText,
                                              j.fileName,
                                              editingSkillsValue,
                                              j.rmEmail,
                                              "mandatory"
                                            )
                                          }
                                          onCancel={() => setEditingSkillsId(null)}
                                          chipClassName="bg-indigo-100 dark:bg-indigo-950/50 border-0 text-indigo-800 dark:text-indigo-200 text-[9px] px-1.5 py-0 font-bold"
                                        />
                                      </td>
                                      <td className="p-3 min-w-[15rem]">
                                        <RequirementSkillChips
                                          skills={primarySkills}
                                          emptyLabel="No primary skills"
                                          isEditing={editingSkillsId === j.id && editingSkillsField === "primary"}
                                          editingValue={editingSkillsValue}
                                          onEditingChange={setEditingSkillsValue}
                                          onEdit={() => {
                                            setEditingSkillsId(j.id);
                                            setEditingSkillsField("primary");
                                            setEditingSkillsValue(primarySkills.join(", "));
                                          }}
                                          onSave={() =>
                                            handleUpdateSkills(
                                              j.id,
                                              j.jdText,
                                              j.fileName,
                                              editingSkillsValue,
                                              j.rmEmail,
                                              "primary"
                                            )
                                          }
                                          onCancel={() => setEditingSkillsId(null)}
                                          chipClassName="bg-secondary border-0 text-muted-foreground text-[9px] px-1.5 py-0 font-bold"
                                        />
                                      </td>
                                      <td className="p-3 min-w-[16rem]">
                                        {editingJdId === j.id ? (
                                          <div className="flex items-center gap-1">
                                            <input
                                              type="text"
                                              value={editingRmEmail}
                                              onChange={(e) => setEditingRmEmail(e.target.value)}
                                              className="w-56 p-1 text-[10px] font-bold rounded border border-indigo-200 bg-white text-slate-800 outline-none focus:ring-1 focus:ring-indigo-400 dark:bg-slate-900 dark:border-slate-800 dark:text-slate-200"
                                              placeholder="RM Email"
                                              autoFocus
                                            />
                                            <button
                                              onClick={() => handleUpdateRmEmail(j.id, j.jdText, editingRmEmail, j.fileName)}
                                              className="p-1 rounded text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/20"
                                              title="Save"
                                            >
                                              <CheckCircle2 className="w-4 h-4" />
                                            </button>
                                            <button
                                              onClick={() => setEditingJdId(null)}
                                              className="p-1 rounded text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                                              title="Cancel"
                                            >
                                              <X className="w-4 h-4" />
                                            </button>
                                          </div>
                                        ) : (
                                          <div className="flex items-center gap-1 group">
                                            <span className="whitespace-nowrap font-semibold text-slate-700 dark:text-slate-200" title={creatorEmail}>
                                              {creatorEmail}
                                            </span>
                                            <button
                                              onClick={() => {
                                                setEditingJdId(j.id);
                                                setEditingRmEmail(j.rmEmail || "");
                                              }}
                                              className="p-0.5 rounded text-slate-400 hover:text-indigo-650 opacity-0 group-hover:opacity-100 transition-opacity duration-150 shrink-0"
                                              title="Edit Creator / RM"
                                            >
                                              <Edit2 className="w-3 h-3" />
                                            </button>
                                          </div>
                                        )}
                                      </td>
                                      <td className="p-3 text-slate-500 font-medium whitespace-nowrap">
                                        {editingDateId === j.id ? (
                                          <InlineCellEditor
                                            type="date"
                                            value={editingDateValue}
                                            className="w-32 p-1 text-[10px] font-bold rounded border border-indigo-200 bg-white text-slate-800 outline-none focus:ring-1 focus:ring-indigo-400 dark:bg-slate-900 dark:border-slate-800 dark:text-slate-200"
                                            onSave={(next) => handleUpdateCreatedDate(j.id, j.jdText, j.fileName, j.rmEmail, next)}
                                            onCancel={() => setEditingDateId(null)}
                                          />
                                        ) : (
                                          <div className="flex items-center gap-1 group">
                                            <span title={j.createdAt ? new Date(j.createdAt).toLocaleString() : ""}>
                                              {createdDateLabel}
                                            </span>
                                            <button
                                              onClick={() => {
                                                setEditingDateId(j.id);
                                                setEditingDateValue(createdDayKey);
                                              }}
                                              className="p-0.5 rounded text-slate-400 hover:text-indigo-650 opacity-0 group-hover:opacity-100 transition-opacity duration-150"
                                              title="Edit created date"
                                            >
                                              <Edit2 className="w-3 h-3" />
                                            </button>
                                          </div>
                                        )}
                                      </td>
                                      <td className="p-3 text-center">
                                        <div className="flex items-center justify-center gap-1.5">
                                          <Button
                                            size="sm"
                                            variant="default"
                                            onClick={() => {
                                              qwenScanSeqRef.current += 1;
                                              setQwenScoring(false);
                                              setQwenProgress(null);
                                              setSelectedJdId(j.id);
                                              setJdSavedText(j.jdText);
                                              setJdText(j.jdText);
                                              setEmployeeSearch("");
                                              setEmployeeSearchDraft("");
                                              setCorpPoolPage(1);
                                              setActiveTab("employee");
                                              void fetch(
                                                `/api/admin/refresh?type=sync-selected&activeJdId=${encodeURIComponent(j.id)}`,
                                                { method: "POST" }
                                              ).catch(() => {});
                                            }}
                                            className="h-7 px-2.5 rounded-lg text-[10px] font-extrabold bg-violet-600 hover:bg-violet-500 text-white shadow-sm shadow-violet-500/25"
                                          >
                                            {isActive ? "Viewing Candidates" : "Select & Screen"}
                                          </Button>
                                          <button
                                            type="button"
                                            onClick={() => {
                                              const next = pinnedJdId === j.id ? "" : j.id;
                                              try {
                                                if (next) localStorage.setItem(PINNED_JD_STORAGE_KEY, next);
                                                else localStorage.removeItem(PINNED_JD_STORAGE_KEY);
                                              } catch {}
                                              setPinnedJdId(next);
                                              if (next) {
                                                setSelectedJdId(j.id);
                                                setJdSavedText(j.jdText);
                                                setJdText(j.jdText);
                                              }
                                            }}
                                            className={`h-7 w-7 rounded-lg flex items-center justify-center border ${
                                              pinnedJdId === j.id || isNamedPinnedJd(j)
                                                ? "bg-amber-950/40 border-amber-700 text-amber-400"
                                                : "border-border text-muted-foreground hover:text-amber-400 hover:border-amber-600"
                                            }`}
                                            title={pinnedJdId === j.id ? "Unpin job" : "Pin job to top"}
                                          >
                                            <Pin className="w-3.5 h-3.5" />
                                          </button>
                                          <Button
                                            variant="ghost"
                                            onClick={() => handleDeleteJd(j.id)}
                                            className="h-7 w-7 p-0 hover:bg-rose-50 text-rose-500 hover:text-rose-600 rounded-lg flex items-center justify-center border border-rose-100 dark:border-slate-800"
                                            title="Delete this Job Description"
                                          >
                                            <Trash2 className="w-3.5 h-3.5" />
                                          </Button>
                                        </div>
                                      </td>
                                    </tr>
                                    {isExpanded && (
                                      <tr className="bg-slate-50/40 dark:bg-slate-900/10">
                                        <td colSpan={9} className="p-4 border-t border-border/50 animate-fade-in">
                                          <div className="space-y-3 max-w-4xl mx-auto">
                                            <div>
                                              <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Full Job Description</h4>
                                              <pre className="text-xs text-slate-700 dark:text-slate-355 bg-slate-50/80 dark:bg-slate-950 p-4 rounded-2xl border border-indigo-50/60 dark:border-slate-800 max-h-60 overflow-y-auto whitespace-pre-wrap font-sans leading-relaxed">
                                                {j.jdText}
                                              </pre>
                                            </div>
                                            {mandatorySkills.length > 0 && (
                                              <div>
                                                <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Mandatory Skills ({mandatorySkills.length})</h4>
                                                <div className="flex flex-wrap gap-1.5">
                                                  {mandatorySkills.map((s, i) => (
                                                    <Badge key={`mand-${s}-${i}`} className="bg-indigo-100 dark:bg-indigo-950/50 border-0 text-indigo-800 dark:text-indigo-200 text-[10px] px-2.5 py-0.5 font-bold">
                                                      {s}
                                                    </Badge>
                                                  ))}
                                                </div>
                                              </div>
                                            )}
                                            {primarySkills.length > 0 && (
                                              <div>
                                                <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Primary Skills ({primarySkills.length})</h4>
                                                <div className="flex flex-wrap gap-1.5">
                                                  {primarySkills.map((s, i) => (
                                                    <Badge key={`prim-${s}-${i}`} className="bg-secondary border-0 text-indigo-700 dark:text-indigo-300 text-[10px] px-2.5 py-0.5 font-bold">
                                                      {s}
                                                    </Badge>
                                                  ))}
                                                </div>
                                              </div>
                                            )}
                                          </div>
                                        </td>
                                      </tr>
                                    )}
                                  </React.Fragment>
                                );
                                })}
                              </React.Fragment>
                            ))}
                            {visibleRequirementRows.length === 0 && (
                              <tr>
                                <td colSpan={9} className="text-center py-12 text-slate-400 italic">
                                  No Job Descriptions / BRs uploaded or scanned yet.
                                </td>
                              </tr>
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>
                    <AdminListPagination
                      page={requirementPage}
                      total={visibleRequirementRows.length}
                      pageSize={adminListPageSize}
                      onPageChange={setRequirementPage}
                      onPageSizeChange={handleAdminListPageSizeChange}
                    />
                  </div>
                ) : activeTab === "employee" ? (
                  <div className="space-y-4">
                      {/* Summary Metrics */}
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 shrink-0">
                        <div className="p-3 bg-secondary/40 border border-border rounded-2xl shadow-sm text-center">
                          <span className="text-[10px] font-black text-slate-500 uppercase tracking-wider block mb-1">Total in Corp Pool</span>
                          <span className="text-xl md:text-2xl font-black text-primary">{scoredEmployees.length}</span>
                        </div>
                        <div className="p-3 bg-secondary/40 border border-border rounded-2xl shadow-sm text-center flex flex-col items-center justify-center min-h-[70px]">
                          <span className="text-[10px] font-black text-slate-500 uppercase tracking-wider block mb-1">Recruiter fit ≥60%</span>
                          {selectedJdId && selectedJdId !== "all" && jdSavedText.trim() ? (
                            <div className="w-full">
                              <span className="text-xl md:text-2xl font-black text-emerald-600 dark:text-emerald-400 block leading-none">
                                {jdCoverageQualifiedCount}
                              </span>
                              <span className="text-[10px] font-bold text-muted-foreground block mt-1.5 leading-none">
                                Qualified for this req
                              </span>
                            </div>
                          ) : (
                            <span className="text-xl md:text-2xl font-black text-slate-400 block mt-1 leading-none">N/A</span>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => setCorpPoolListFilter(corpPoolListFilter === "shortlisted" ? "all" : "shortlisted")}
                          className="p-3 bg-secondary/40 border border-border rounded-2xl shadow-sm text-center hover:border-violet-400/50 dark:hover:border-violet-500 transition-colors"
                          title="Show shortlisted people"
                        >
                          <span className="text-[10px] font-black text-slate-500 uppercase tracking-wider block mb-1">Shortlisted</span>
                          <span className="text-xl md:text-2xl font-black text-violet-600 dark:text-fuchsia-400">
                            {shortlistedCount}
                          </span>
                        </button>
                        <div className="p-3 bg-secondary/40 border border-border rounded-2xl shadow-sm text-center">
                          <span className="text-[10px] font-black text-slate-500 uppercase tracking-wider block mb-1">Avg Match Score</span>
                          <span className="text-xl md:text-2xl font-black text-primary">
                            {scoredEmployees.length > 0 ? Math.round(scoredEmployees.reduce((acc, curr) => acc + (Number(curr.score) || 0), 0) / scoredEmployees.length) : 0}%
                          </span>
                        </div>
                      </div>

                      {/* Search and export controls */}
                      <div className="grid grid-cols-1 gap-3 items-start shrink-0 xl:grid-cols-[minmax(0,1fr)_auto]">
                        <div className="min-w-0 flex flex-col gap-2">
                          <form
                            className="flex w-full min-w-0 gap-2 sm:w-auto sm:self-start"
                            onSubmit={(event) => {
                              event.preventDefault();
                              setEmployeeSearch(employeeSearchDraft.trim());
                              setCorpPoolPage(1);
                            }}
                          >
                            <div className="relative min-w-0 flex-1 sm:w-[36rem] sm:flex-none sm:max-w-[calc(100vw-10rem)]">
                              <input
                                type="text"
                                placeholder="Search Corp Pool..."
                                value={employeeSearchDraft}
                                onChange={(e) => setEmployeeSearchDraft(e.target.value)}
                                className="w-full rounded-xl border border-border bg-slate-50/50 dark:bg-slate-950 p-2.5 pl-3 pr-8 text-xs font-semibold text-slate-700 dark:text-slate-200 outline-none focus:ring-2 focus:ring-indigo-200"
                              />
                              {employeeSearchDraft || employeeSearch ? (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEmployeeSearch("");
                                    setEmployeeSearchDraft("");
                                    setCorpPoolPage(1);
                                  }}
                                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                                  aria-label="Clear Corp Pool search"
                                  title="Clear search"
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              ) : null}
                            </div>
                            <Button type="submit" size="sm" className="h-auto rounded-xl px-3 text-xs">
                              Search
                            </Button>
                          </form>
                          <div className="flex flex-wrap items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                setCorpPoolListFilter("all");
                                setCorpPoolPage(1);
                              }}
                              className={`px-3 py-1.5 rounded-full text-[10px] font-black uppercase tracking-wider ${
                                corpPoolListFilter === "all"
                                  ? "bg-violet-600 text-white shadow-sm shadow-violet-500/30"
                                  : "text-muted-foreground hover:text-foreground"
                              }`}
                            >
                              All ({scoredEmployees.length})
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setCorpPoolListFilter("shortlisted");
                                setCorpPoolPage(1);
                              }}
                              className={`px-3 py-1.5 rounded-full text-[10px] font-black uppercase tracking-wider ${
                                corpPoolListFilter === "shortlisted"
                                  ? "bg-violet-600 text-white shadow-sm shadow-violet-500/30"
                                  : "text-muted-foreground hover:text-foreground"
                              }`}
                            >
                              Shortlisted ({shortlistedCount})
                            </button>
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() => setShowQuickSearch(true)}
                              className="h-8 rounded-xl px-2.5 text-[10px] font-bold whitespace-nowrap"
                            >
                              <Search className="mr-1 h-3.5 w-3.5" />
                              Quick Search
                            </Button>
                          </div>
                        </div>
                        <div className="flex w-full flex-wrap content-start justify-start gap-2 sm:w-auto sm:justify-end xl:max-w-[36rem] xl:border-l xl:border-border xl:pl-3 xl:justify-start">
                          {(selectedEmployeeIds.length > 0 || Boolean(selectedPool?.ids.length)) && (
                            <Button
                              size="sm"
                              onClick={handleSelectPool}
                              className="flex-1 sm:flex-none rounded-xl bg-sky-600 hover:bg-sky-700 text-white gap-1.5 font-bold text-xs"
                              title={
                                selectedPool?.ids.length &&
                                (selectedEmployeeIds.length === 0 ||
                                  (selectedEmployeeIds.length === selectedPool.ids.length &&
                                    selectedEmployeeIds.every((id) => selectedPool.ids.includes(id))))
                                  ? "Remove these people from the selected pool"
                                  : "Pin the ticked people to the top as the selected pool. Analyze scores only this pool."
                              }
                            >
                              {selectedPool?.ids.length &&
                              (selectedEmployeeIds.length === 0 ||
                                (selectedEmployeeIds.length === selectedPool.ids.length &&
                                  selectedEmployeeIds.every((id) => selectedPool.ids.includes(id))))
                                ? `Unselect pool (${selectedPool.ids.length})`
                                : `Select pool (${selectedEmployeeIds.length})`}
                            </Button>
                          )}
                          {selectedEmployeeIds.length > 0 && (
                            <Button
                              size="sm"
                              onClick={() => {
                                const allShortlisted = selectedShortlistedIds.length === selectedEmployeeIds.length;
                                handleBulkShortlistEmployees(
                                  !allShortlisted,
                                  allShortlisted ? selectedShortlistedIds : selectedUnshortlistedIds
                                );
                              }}
                              className="flex-1 sm:flex-none rounded-xl bg-violet-600 hover:bg-violet-700 text-white gap-1.5 font-bold text-xs"
                              title={
                                selectedShortlistedIds.length === selectedEmployeeIds.length
                                  ? "Remove the selected people from the shortlist"
                                  : "Shortlist the selected people"
                              }
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              {selectedShortlistedIds.length === selectedEmployeeIds.length
                                ? `Unshortlist (${selectedShortlistedIds.length})`
                                : `Shortlist (${selectedUnshortlistedIds.length || selectedEmployeeIds.length})`}
                            </Button>
                          )}
                          {jdIsSelectedForFit && (
                            <Button
                              size="sm"
                              disabled={qwenScoring || !selectedPool?.ids.length}
                              onClick={handleQwenScoreCorpPool}
                              className="flex-1 sm:flex-none rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white gap-1.5 font-bold text-xs"
                              title="Analyze the selected pool against this JD."
                            >
                              {qwenScoring ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <Sparkles className="w-3.5 h-3.5" />
                              )}
                              {qwenScoring
                                ? `Analyze ${qwenProgress?.done || 0}/${qwenProgress?.total || selectedPool?.ids.length || 0}…`
                                : "Analyze"}
                            </Button>
                          )}
                          {employees.filter(e => e.shortlisted).length > 0 && (
                            <Button
                              onClick={handleDispatchEmployeeMails}
                              disabled={isDispatchingMails}
                              className="flex-1 sm:flex-none rounded-xl bg-violet-600 hover:bg-violet-700 text-white gap-1.5 font-bold text-xs"
                              title={
                                selectedEmployeeIds.length > 0
                                  ? "Mail is sent only to shortlisted people in this selection"
                                  : "Mail is sent to all shortlisted people"
                              }
                            >
                              {isDispatchingMails ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <Mail className="w-3.5 h-3.5" />
                              )}
                              Dispatch Mail
                            </Button>
                          )}
                          {jdIsSelectedForFit && jdCoverageQualifiedCount > 0 && (
                            <Button
                              size="sm"
                              onClick={() => {
                                const ids = scoredEmployees
                                  .filter((emp) => Number(emp.score) >= QUALIFIED_COVERAGE_PERCENT)
                                  .map((emp) => emp.employee_id);
                                handleBulkShortlistEmployees(true, ids);
                              }}
                              className="flex-1 sm:flex-none rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white gap-1.5 font-bold text-xs shadow-sm shadow-emerald-500/25"
                              title="Shortlist everyone at or above 60% recruiter fit for this requirement"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Shortlist qualified ({jdCoverageQualifiedCount})
                            </Button>
                          )}
                          <Button
                            onClick={handleExportEmployees}
                            size="sm"
                            className="flex-1 sm:flex-none rounded-xl bg-violet-600 hover:bg-violet-500 text-white gap-1.5 font-bold text-xs shadow-sm shadow-violet-500/25"
                          >
                            <Download className="w-3.5 h-3.5" />
                            Export Pool
                          </Button>
                          <Button
                            onClick={handleExportInterviews}
                            size="sm"
                            className="flex-1 sm:flex-none rounded-xl bg-violet-600 hover:bg-violet-500 text-white gap-1.5 font-bold text-xs shadow-sm shadow-violet-500/25"
                          >
                            <Download className="w-3.5 h-3.5" />
                            Export Interviews
                          </Button>
                          {selectedEmployeeIds.length > 0 && (
                            <Button
                              variant="destructive"
                              size="sm"
                              disabled={actionLoading === "bulk-employees-pool"}
                              onClick={handleBulkDeleteEmployees}
                              className="flex-1 sm:flex-none rounded-xl bg-red-600 hover:bg-red-700 text-white gap-1.5 font-bold text-xs shadow-sm shadow-red-500/25"
                            >
                              {actionLoading === "bulk-employees-pool" ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <Trash2 className="w-3.5 h-3.5" />
                              )}
                              Delete Selected
                            </Button>
                          )}
                        </div>
                      </div>

                      <AdminListPagination
                        page={corpPoolPage}
                        total={filteredEmployees.length}
                        pageSize={adminListPageSize}
                        onPageChange={setCorpPoolPage}
                        onPageSizeChange={handleAdminListPageSizeChange}
                      />

                      {/* Employee Table */}
                      <div className="border border-border rounded-2xl overflow-hidden">
                        <div className="overflow-auto max-h-[500px]">
                          <table className="admin-grid-table corp-pool-table min-w-[1100px] w-full text-left border-collapse">
                            <thead>
                              <tr className="bg-slate-100/90 dark:bg-slate-950/90 backdrop-blur-md border-b border-border text-slate-500 font-extrabold uppercase tracking-wider text-[10px] sticky top-0 z-10">
                                <th className="p-3 w-10 text-center">
                                  <input
                                    type="checkbox"
                                    checked={filteredEmployees.length > 0 && filteredEmployees.every(emp => selectedEmployeeIds.includes(emp.employee_id))}
                                    onChange={handleToggleAllEmployees}
                                    className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 border-slate-300 dark:border-slate-700 cursor-pointer"
                                  />
                                </th>
                                <th className="p-3">Name</th>
                                <th className="p-3">Employee ID</th>
                                <th className="p-3">Department</th>
                                <th className="p-3">Skills</th>
                                <th
                                  className="p-3 text-center whitespace-nowrap"
                                  title="Average percentage across completed portal tests for the matching Employee ID."
                                >
                                  Employee Portal Tests (Avg)
                                </th>
                                <th className="p-3">Score</th>
                                <th className="p-3 text-center">Shortlist</th>
                                <th className="p-3 text-center">Actions</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-indigo-50/50 dark:divide-slate-800/50">
                              {corpPoolEmployeeGroups.map((group, groupIndex) => (
                                <React.Fragment key={group.key}>
                                  {group.employees.length > 0 && (
                                    <UploadDateHeaderRow
                                      label={group.label}
                                      colSpan={9}
                                      showDivider={groupIndex > 0}
                                      groupIds={group.employees.map((emp) => emp.employee_id)}
                                      selectedIds={selectedEmployeeIds}
                                      tinted={group.tinted}
                                      onToggleGroup={() =>
                                        setSelectedEmployeeIds((prev) =>
                                          toggleIdGroup(
                                            prev,
                                            group.employees.map((emp) => emp.employee_id)
                                          )
                                        )
                                      }
                                    />
                                  )}
                                  {group.employees.map(emp => {
                                const skillChips = personSkillChips(emp);
                                return (
                                  <tr
                                    data-row-shade={corpPoolRowStripeById.get(emp.employee_id)}
                                    data-row-highlighted={
                                      selectedPoolIdSet.has(emp.employee_id) ||
                                      Boolean(emp.shortlisted) ||
                                      selectedEmployeeIds.includes(emp.employee_id)
                                    }
                                    className={`admin-data-row hover:bg-slate-50/50 dark:hover:bg-slate-900/30 transition-colors duration-150 ${
                                    selectedPoolIdSet.has(emp.employee_id)
                                      ? "bg-sky-50/70 dark:bg-sky-950/25"
                                      : emp.shortlisted
                                      ? "bg-violet-50/70 dark:bg-violet-950/25"
                                      : selectedEmployeeIds.includes(emp.employee_id) ? "bg-indigo-50/20 dark:bg-indigo-950/20" : ""
                                  }`}>
                                    <td className="p-3 text-center">
                                      <input
                                        type="checkbox"
                                        checked={selectedEmployeeIds.includes(emp.employee_id)}
                                        onChange={() => handleToggleEmployeeSelect(emp.employee_id)}
                                        className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 border-slate-300 dark:border-slate-700 cursor-pointer"
                                      />
                                    </td>
                                    <td className="p-3 font-semibold">
                                      {editingEmployeeKey === `${emp.employee_id}:full_name` ? (
                                        <InlineCellEditor
                                          value={editingEmployeeValue}
                                          className="w-36 p-1 text-[10px] font-bold rounded border border-indigo-200 bg-white text-slate-800 outline-none focus:ring-1 focus:ring-indigo-400 dark:bg-slate-900 dark:border-slate-800 dark:text-slate-200"
                                          onSave={(next) => handleUpdateCorpPoolEmployee(emp.employee_id, "full_name", next)}
                                          onCancel={() => setEditingEmployeeKey(null)}
                                        />
                                      ) : (
                                        <div className="flex items-center gap-1 group">
                                          <div>{emp.full_name}</div>
                                          {emp.shortlisted && (
                                            <span className="text-[9px] font-black uppercase tracking-wider text-violet-700 dark:text-violet-300 bg-violet-100 dark:bg-violet-950/60 px-1.5 py-0.5 rounded-md">
                                              Shortlisted
                                            </span>
                                          )}
                                          <button
                                            type="button"
                                            onClick={() => {
                                              setEditingEmployeeKey(`${emp.employee_id}:full_name`);
                                              setEditingEmployeeValue(emp.full_name || "");
                                            }}
                                            className="p-0.5 rounded text-slate-400 hover:text-indigo-650 opacity-0 group-hover:opacity-100 transition-opacity duration-150"
                                            title="Edit name"
                                          >
                                            <Edit2 className="w-3 h-3" />
                                          </button>
                                        </div>
                                      )}
                                      {editingEmployeeKey === `${emp.employee_id}:designation` ? (
                                        <InlineCellEditor
                                          value={editingEmployeeValue}
                                          className="w-36 mt-1 p-1 text-[10px] font-bold rounded border border-indigo-200 bg-white text-slate-800 outline-none focus:ring-1 focus:ring-indigo-400 dark:bg-slate-900 dark:border-slate-800 dark:text-slate-200"
                                          onSave={(next) => handleUpdateCorpPoolEmployee(emp.employee_id, "designation", next)}
                                          onCancel={() => setEditingEmployeeKey(null)}
                                        />
                                      ) : (
                                        <div className="flex items-center gap-1 group">
                                          <div className="text-[10px] text-slate-400 font-medium">{emp.designation}</div>
                                          <button
                                            type="button"
                                            onClick={() => {
                                              setEditingEmployeeKey(`${emp.employee_id}:designation`);
                                              setEditingEmployeeValue(emp.designation || "");
                                            }}
                                            className="p-0.5 rounded text-slate-400 hover:text-indigo-650 opacity-0 group-hover:opacity-100 transition-opacity duration-150"
                                            title="Edit designation"
                                          >
                                            <Edit2 className="w-3 h-3" />
                                          </button>
                                        </div>
                                      )}
                                    </td>
                                    <td className="p-3 font-bold text-slate-500">
                                      {editingEmployeeKey === `${emp.employee_id}:employee_id` ? (
                                        <InlineCellEditor
                                          value={editingEmployeeValue}
                                          className="w-24 p-1 text-[10px] font-bold rounded border border-indigo-200 bg-white text-slate-800 outline-none focus:ring-1 focus:ring-indigo-400 dark:bg-slate-900 dark:border-slate-800 dark:text-slate-200"
                                          onSave={(next) => handleUpdateCorpPoolEmployee(emp.employee_id, "employee_id", next)}
                                          onCancel={() => setEditingEmployeeKey(null)}
                                        />
                                      ) : (
                                        <div className="flex items-center gap-1 group">
                                          <span>{emp.employee_id}</span>
                                          <button
                                            type="button"
                                            onClick={() => {
                                              setEditingEmployeeKey(`${emp.employee_id}:employee_id`);
                                              setEditingEmployeeValue(emp.employee_id || "");
                                            }}
                                            className="p-0.5 rounded text-slate-400 hover:text-indigo-650 opacity-0 group-hover:opacity-100 transition-opacity duration-150"
                                            title="Edit employee ID"
                                          >
                                            <Edit2 className="w-3 h-3" />
                                          </button>
                                        </div>
                                      )}
                                    </td>
                                    <td className="p-3 text-muted-foreground font-semibold">
                                      {editingEmployeeKey === `${emp.employee_id}:department` ? (
                                        <InlineCellEditor
                                          value={editingEmployeeValue}
                                          className="w-28 p-1 text-[10px] font-bold rounded border border-indigo-200 bg-white text-slate-800 outline-none focus:ring-1 focus:ring-indigo-400 dark:bg-slate-900 dark:border-slate-800 dark:text-slate-200"
                                          onSave={(next) => handleUpdateCorpPoolEmployee(emp.employee_id, "department", next)}
                                          onCancel={() => setEditingEmployeeKey(null)}
                                        />
                                      ) : (
                                        <div className="flex items-center gap-1 group">
                                          <span>{emp.department}</span>
                                          <button
                                            type="button"
                                            onClick={() => {
                                              setEditingEmployeeKey(`${emp.employee_id}:department`);
                                              setEditingEmployeeValue(emp.department || "");
                                            }}
                                            className="p-0.5 rounded text-slate-400 hover:text-indigo-650 opacity-0 group-hover:opacity-100 transition-opacity duration-150"
                                            title="Edit department"
                                          >
                                            <Edit2 className="w-3 h-3" />
                                          </button>
                                        </div>
                                      )}
                                    </td>
                                    <td className="p-3">
                                      {editingEmployeeKey === `${emp.employee_id}:skills` ? (
                                        <InlineCellEditor
                                          value={editingEmployeeValue}
                                          className="w-48 p-1 text-[10px] font-bold rounded border border-indigo-200 bg-white text-slate-800 outline-none focus:ring-1 focus:ring-indigo-400 dark:bg-slate-900 dark:border-slate-800 dark:text-slate-200"
                                          onSave={(next) => handleUpdateCorpPoolEmployee(emp.employee_id, "skills", next)}
                                          onCancel={() => setEditingEmployeeKey(null)}
                                        />
                                      ) : (
                                        <div className="flex items-center gap-1 group">
                                          <div className="flex flex-wrap gap-1 max-w-[220px]">
                                            {skillChips.length > 0 ? (
                                              skillChips.slice(0, 4).map((s: string, i: number) => (
                                                <Badge key={`${s}-${i}`} className="bg-slate-100 dark:bg-slate-800 border-0 text-slate-700 dark:text-slate-200 text-[9px] px-1.5 py-0">
                                                  {s}
                                                </Badge>
                                              ))
                                            ) : (
                                              <span className="text-slate-400 text-[10px]">No skills listed</span>
                                            )}
                                            {skillChips.length > 4 && (
                                              <span className="text-[9px] text-slate-400 font-bold">+{skillChips.length - 4} more</span>
                                            )}
                                          </div>
                                          <button
                                            type="button"
                                            onClick={() => {
                                              setEditingEmployeeKey(`${emp.employee_id}:skills`);
                                              setEditingEmployeeValue(emp.skills || skillChips.join(", "));
                                            }}
                                            className="p-0.5 rounded text-slate-400 hover:text-indigo-650 opacity-0 group-hover:opacity-100 transition-opacity duration-150 shrink-0"
                                            title="Edit skills"
                                          >
                                            <Edit2 className="w-3 h-3" />
                                          </button>
                                        </div>
                                      )}
                                    </td>
                                    <td className="p-3 text-center font-semibold text-slate-500 whitespace-nowrap">
                                      {portalTestAverages.has(normalizeEmployeeId(emp.employee_id))
                                        ? `${Math.round(portalTestAverages.get(normalizeEmployeeId(emp.employee_id)) || 0)}%`
                                        : "-"}
                                    </td>
                                    <td className="p-3">
                                      <span
                                        className={`font-black text-sm ${
                                          Number(emp.score) >= QUALIFIED_COVERAGE_PERCENT ? 'text-emerald-600 dark:text-emerald-400' : (Number(emp.score) >= 40 ? 'text-amber-500' : 'text-rose-500')
                                        }`}
                                        title={emp.matchRationale || (emp.requiredCount
                                            ? `${emp.matchedCount}/${emp.requiredCount} required JD skills`
                                            : undefined)}
                                      >
                                        {emp.score}%
                                      </span>
                                      {emp.matchDecision && (
                                        <div className="text-[9px] font-bold uppercase tracking-wider text-slate-400 mt-0.5">
                                          {emp.matchDecision}
                                        </div>
                                      )}
                                    </td>
                                    <td className="p-3">
                                      <div className="flex items-center justify-center">
                                        <ShortlistToggle
                                          shortlisted={Boolean(emp.shortlisted)}
                                          onClick={() => handleShortlistEmployee(emp.employee_id, Boolean(emp.shortlisted))}
                                        />
                                      </div>
                                    </td>
                                    <td className="p-3">
                                      <div className="flex items-center justify-center gap-1.5">
                                        <Button
                                          variant="ghost"
                                          size="sm"
                                          onClick={() => setActiveEmployee(emp)}
                                          className="h-7 text-[10px] font-bold text-muted-foreground hover:bg-slate-100"
                                        >
                                          View
                                        </Button>
                                        <Button
                                          variant="destructive"
                                          size="sm"
                                          disabled={actionLoading === `emp-${emp.employee_id}`}
                                          onClick={() => {
                                            setDeleteTargetId(`emp-${emp.employee_id}`);
                                            setDeletePasswordInput("");
                                            setDeleteModalError(null);
                                          }}
                                          className="h-7 px-2 rounded-xl text-white hover:bg-red-700"
                                          title="Delete Employee"
                                        >
                                          <Trash2 className="w-3.5 h-3.5" />
                                        </Button>
                                      </div>
                                    </td>
                                  </tr>
                                );
                                  })}
                                </React.Fragment>
                              ))}
                              {filteredEmployees.length === 0 && (
                                <tr>
                                  <td colSpan={9} className="text-center py-12 text-slate-400 italic">
                                    {corpPoolListFilter === "shortlisted"
                                      ? "No shortlisted people yet. Click Shortlist on a row."
                                      : "No people in Corp Pool match this search."}
                                  </td>
                                </tr>
                              )}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    </div>
                ) : activeTab === "employee-portal" && canViewEmployeePortal ? (
                  <div className="space-y-4">
                    <div className="rounded-2xl border border-indigo-100 dark:border-indigo-900/40 bg-indigo-50/60 dark:bg-indigo-950/20 px-4 py-3 text-xs text-indigo-800 dark:text-indigo-200">
                      Showing employee data from the portal mapping snapshot, merged with live portal test results.
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-5 gap-4 shrink-0">
                      <div className="p-3 bg-slate-50 dark:bg-slate-900 border border-border rounded-2xl shadow-sm text-center">
                        <span className="text-[10px] font-black text-slate-500 uppercase tracking-wider block mb-1">Mapped Employees</span>
                        <span className="text-xl md:text-2xl font-black text-primary">{portalDashboardStats.mapped}</span>
                      </div>
                      <div className="p-3 bg-slate-50 dark:bg-slate-900 border border-border rounded-2xl shadow-sm text-center">
                        <span className="text-[10px] font-black text-slate-500 uppercase tracking-wider block mb-1">Assigned Tests</span>
                        <span className="text-xl md:text-2xl font-black text-violet-600 dark:text-violet-400">
                          {portalDashboardStats.assigned}
                        </span>
                      </div>
                      <div className="p-3 bg-slate-50 dark:bg-slate-900 border border-border rounded-2xl shadow-sm text-center">
                        <span className="text-[10px] font-black text-slate-500 uppercase tracking-wider block mb-1">Tests Completed</span>
                        <span className="text-xl md:text-2xl font-black text-emerald-600 dark:text-emerald-400">
                          {portalDashboardStats.completed}
                        </span>
                      </div>
                      <div className="p-3 bg-slate-50 dark:bg-slate-900 border border-border rounded-2xl shadow-sm text-center">
                        <span className="text-[10px] font-black text-slate-500 uppercase tracking-wider block mb-1">Pending</span>
                        <span className="text-xl md:text-2xl font-black text-amber-600 dark:text-amber-400">
                          {portalDashboardStats.pending}
                        </span>
                      </div>
                      <div className="p-3 bg-slate-50 dark:bg-slate-900 border border-border rounded-2xl shadow-sm text-center">
                        <span className="text-[10px] font-black text-slate-500 uppercase tracking-wider block mb-1">Global Avg Score (/25)</span>
                        <span className="text-xl md:text-2xl font-black text-primary">
                          {formatPortalScore(portalDashboardStats.globalAvgScore, portalDashboardStats.scoreMax)}
                        </span>
                      </div>
                    </div>

                    <div className="grid min-w-0 grid-cols-1 items-end gap-3 shrink-0 2xl:grid-cols-[minmax(0,1fr)_auto]">
                      <div className="grid min-w-0 grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-[minmax(28rem,2fr)_repeat(4,minmax(9rem,1fr))]">
                        <form
                          className="min-w-0 flex gap-1.5 md:col-span-2 xl:col-span-1"
                          onSubmit={(event) => {
                            event.preventDefault();
                            setTestResultsSearch(testResultsSearchDraft.trim());
                            setPortalPage(1);
                          }}
                        >
                          <div className="relative min-w-0 flex-1">
                            <input
                              type="text"
                              placeholder="Search Employee Portal (name, ID, product, email)..."
                              value={testResultsSearchDraft}
                              onChange={(e) => setTestResultsSearchDraft(e.target.value)}
                              className="w-full rounded-xl border border-border bg-slate-50/50 dark:bg-slate-950 p-2.5 pl-3 pr-8 text-xs font-semibold text-slate-700 dark:text-slate-200 outline-none focus:ring-2 focus:ring-indigo-200"
                            />
                            {testResultsSearchDraft ? (
                              <button
                                type="button"
                                onClick={() => {
                                  setTestResultsSearch("");
                                  setTestResultsSearchDraft("");
                                  setPortalPage(1);
                                }}
                                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                                aria-label="Clear search"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            ) : null}
                          </div>
                          <Button type="submit" size="sm" className="h-auto rounded-xl px-3 text-xs">
                            Search
                          </Button>
                        </form>
                        <div className="min-w-0">
                          <select
                            value={portalProductFilter}
                            onChange={(e) => setPortalProductFilter(e.target.value)}
                            className="w-full rounded-xl border border-border bg-slate-50/50 dark:bg-slate-950 p-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 outline-none focus:ring-2 focus:ring-indigo-200"
                            aria-label="Product filter"
                          >
                            <option value="all">Product: All</option>
                            {portalProductOptions.options.map((product) => (
                              <option key={product.toLowerCase()} value={product.toLowerCase()}>
                                {formatProductDisplayName(product)}
                              </option>
                            ))}
                            {portalProductOptions.hasBlank ? (
                              <option value="__none__">No product</option>
                            ) : null}
                          </select>
                        </div>
                        <div className="min-w-0">
                          <select
                            value={portalDomainFilter}
                            onChange={(e) => setPortalDomainFilter(e.target.value)}
                            className="w-full rounded-xl border border-border bg-slate-50/50 dark:bg-slate-950 p-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 outline-none focus:ring-2 focus:ring-indigo-200"
                            aria-label="Domain filter"
                          >
                            <option value="all">Domain: All</option>
                            {portalDomainOptions.options.map((domain) => (
                              <option key={domain.toLowerCase()} value={domain.toLowerCase()}>
                                {domain}
                              </option>
                            ))}
                            {portalDomainOptions.hasBlank ? (
                              <option value="__none__">No domain</option>
                            ) : null}
                          </select>
                        </div>
                        <div className="relative min-w-0" ref={portalCompletedDateRef}>
                          <button
                            type="button"
                            onClick={() => {
                              setPortalCompletedDateOpen((open) => {
                                const next = !open;
                                if (next) {
                                  setPortalCompletedDateMenu(
                                    getPortalCompletedDateMenuForFilter(
                                      portalCompletedDateFilter,
                                      portalCompletedDateModel
                                    )
                                  );
                                }
                                return next;
                              });
                            }}
                            className="w-full rounded-xl border border-border bg-slate-50/50 dark:bg-slate-950 p-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 outline-none focus:ring-2 focus:ring-indigo-200 flex items-center justify-between gap-2"
                            aria-label="Completed On date filter"
                            aria-expanded={portalCompletedDateOpen}
                          >
                            <span className="truncate text-left">
                              {formatPortalCompletedFilterButtonLabel(portalCompletedDateFilter)}
                            </span>
                            <ChevronDown
                              className={`h-3.5 w-3.5 shrink-0 opacity-70 transition-transform ${
                                portalCompletedDateOpen ? "rotate-180" : ""
                              }`}
                            />
                          </button>
                          {portalCompletedDateOpen ? (
                            <div className="absolute z-50 mt-1 w-full min-w-[15rem] max-h-64 overflow-auto rounded-xl border border-border bg-white dark:bg-slate-950 shadow-lg py-1">
                              {portalCompletedDateMenu.type === "last-week" ? (
                                <>
                                  <button
                                    type="button"
                                    className="w-full px-3 py-2 text-left text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-900"
                                    onClick={() => setPortalCompletedDateMenu({ type: "root" })}
                                  >
                                    ← Back
                                  </button>
                                  <button
                                    type="button"
                                    className={`w-full px-3 py-2 text-left text-xs font-semibold hover:bg-indigo-50 dark:hover:bg-indigo-950/40 ${
                                      portalCompletedDateFilter === PORTAL_LAST_WEEK_FILTER
                                        ? "bg-indigo-100 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-200"
                                        : "text-slate-700 dark:text-slate-200"
                                    }`}
                                    onClick={() => {
                                      setPortalCompletedDateFilter(PORTAL_LAST_WEEK_FILTER);
                                      setPortalCompletedDateOpen(false);
                                    }}
                                  >
                                    Last Week: All dates
                                  </button>
                                  {portalCompletedDateModel.lastWeekOptions.map((option) => (
                                    <button
                                      key={option.value}
                                      type="button"
                                      className={`w-full px-3 py-2 text-left text-xs font-semibold hover:bg-indigo-50 dark:hover:bg-indigo-950/40 ${
                                        portalCompletedDateFilter === option.value
                                          ? "bg-indigo-100 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-200"
                                          : "text-slate-700 dark:text-slate-200"
                                      }`}
                                      onClick={() => {
                                        setPortalCompletedDateFilter(option.value);
                                        setPortalCompletedDateOpen(false);
                                      }}
                                    >
                                      {option.label}
                                    </button>
                                  ))}
                                </>
                              ) : portalCompletedDateMenu.type === "week" ? (
                                (() => {
                                  const olderWeek =
                                    portalCompletedDateModel.olderWeeks.find(
                                      (week) =>
                                        week.weekStartKey ===
                                        (portalCompletedDateMenu.type === "week"
                                          ? portalCompletedDateMenu.weekStartKey
                                          : "")
                                    ) ?? null;
                                  if (!olderWeek) return null;
                                  return (
                                    <>
                                      <button
                                        type="button"
                                        className="w-full px-3 py-2 text-left text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-900"
                                        onClick={() => setPortalCompletedDateMenu({ type: "root" })}
                                      >
                                        ← Back
                                      </button>
                                      <button
                                        type="button"
                                        className={`w-full px-3 py-2 text-left text-xs font-semibold hover:bg-indigo-50 dark:hover:bg-indigo-950/40 ${
                                          portalCompletedDateFilter === olderWeek.weekFilterValue
                                            ? "bg-indigo-100 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-200"
                                            : "text-slate-700 dark:text-slate-200"
                                        }`}
                                        onClick={() => {
                                          setPortalCompletedDateFilter(olderWeek.weekFilterValue);
                                          setPortalCompletedDateOpen(false);
                                        }}
                                      >
                                        {olderWeek.label}: All dates
                                      </button>
                                      {olderWeek.dayOptions.map((option) => (
                                        <button
                                          key={option.value}
                                          type="button"
                                          className={`w-full px-3 py-2 text-left text-xs font-semibold hover:bg-indigo-50 dark:hover:bg-indigo-950/40 ${
                                            portalCompletedDateFilter === option.value
                                              ? "bg-indigo-100 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-200"
                                              : "text-slate-700 dark:text-slate-200"
                                          }`}
                                          onClick={() => {
                                            setPortalCompletedDateFilter(option.value);
                                            setPortalCompletedDateOpen(false);
                                          }}
                                        >
                                          {option.label}
                                        </button>
                                      ))}
                                    </>
                                  );
                                })()
                              ) : (
                                <>
                                  <button
                                    type="button"
                                    className={`w-full px-3 py-2 text-left text-xs font-semibold hover:bg-indigo-50 dark:hover:bg-indigo-950/40 ${
                                      portalCompletedDateFilter === "all"
                                        ? "bg-indigo-100 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-200"
                                        : "text-slate-700 dark:text-slate-200"
                                    }`}
                                    onClick={() => {
                                      setPortalCompletedDateFilter("all");
                                      setPortalCompletedDateOpen(false);
                                    }}
                                  >
                                    Completed On: All
                                  </button>
                                  {portalCompletedDateModel.currentWeekOptions.map((option) => (
                                    <button
                                      key={option.value}
                                      type="button"
                                      className={`w-full px-3 py-2 text-left text-xs font-semibold hover:bg-indigo-50 dark:hover:bg-indigo-950/40 ${
                                        portalCompletedDateFilter === option.value
                                          ? "bg-indigo-100 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-200"
                                          : "text-slate-700 dark:text-slate-200"
                                      }`}
                                      onClick={() => {
                                        setPortalCompletedDateFilter(option.value);
                                        setPortalCompletedDateOpen(false);
                                      }}
                                    >
                                      {option.label}
                                    </button>
                                  ))}
                                  {portalCompletedDateModel.lastWeekOptions.length > 0 ? (
                                    <button
                                      type="button"
                                      className="w-full px-3 py-2 text-left text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-900 flex items-center justify-between"
                                      onClick={() =>
                                        setPortalCompletedDateMenu({ type: "last-week" })
                                      }
                                    >
                                      <span>Last Week</span>
                                      <span aria-hidden="true">▸</span>
                                    </button>
                                  ) : null}
                                  {portalCompletedDateModel.olderWeeks.map((week) => (
                                    <button
                                      key={week.weekFilterValue}
                                      type="button"
                                      className="w-full px-3 py-2 text-left text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-900 flex items-center justify-between"
                                      onClick={() =>
                                        setPortalCompletedDateMenu({
                                          type: "week",
                                          weekStartKey: week.weekStartKey,
                                        })
                                      }
                                    >
                                      <span>{week.label}</span>
                                      <span aria-hidden="true">▸</span>
                                    </button>
                                  ))}
                                </>
                              )}
                            </div>
                          ) : null}
                        </div>
                        <div className="min-w-0">
                          <select
                            value={testStatusFilter}
                            onChange={(e) => setTestStatusFilter(e.target.value as PortalTestStatusFilter)}
                            className="w-full rounded-xl border border-border bg-slate-50/50 dark:bg-slate-950 p-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 outline-none focus:ring-2 focus:ring-indigo-200"
                            aria-label="Test Status filter"
                          >
                            {PORTAL_TEST_STATUS_FILTER_OPTIONS.map((option) => (
                              <option key={option.value} value={option.value}>
                                {option.value === "all" ? "Test Status: All" : option.label}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                      <div className="flex w-full flex-col gap-2 sm:flex-row xl:w-auto">
                        <Button
                          onClick={handleExportPortalData}
                          disabled={isExportingPortal}
                          variant="outline"
                          size="sm"
                          className="w-full rounded-xl border-border text-primary hover:bg-secondary gap-1.5 font-bold text-xs xl:w-auto"
                        >
                          {isExportingPortal ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Download className="w-3.5 h-3.5" />
                          )}
                          {isExportingPortal ? "Exporting..." : "Export to Excel"}
                        </Button>
                        <Button
                          onClick={handleExportPortalSummary}
                          disabled={isExportingPortalSummary}
                          variant="outline"
                          size="sm"
                          className="w-full rounded-xl border-border text-primary hover:bg-secondary gap-1.5 font-bold text-xs xl:w-auto"
                        >
                          {isExportingPortalSummary ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Download className="w-3.5 h-3.5" />
                          )}
                          {isExportingPortalSummary ? "Exporting..." : "Export Summary"}
                        </Button>
                      </div>
                    </div>

                    {hasActivePortalFilters && (
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {testResultsSearch.trim() ? (
                          <button
                            type="button"
                            onClick={() => {
                              setTestResultsSearch("");
                              setTestResultsSearchDraft("");
                              setPortalPage(1);
                            }}
                            className="inline-flex items-center gap-1 rounded-full bg-indigo-100 dark:bg-indigo-950/50 text-indigo-800 dark:text-indigo-200 px-2.5 py-1 text-[10px] font-bold"
                          >
                            Search: {testResultsSearch.trim()}
                            <X className="w-3 h-3" />
                          </button>
                        ) : null}
                        {portalProductFilter !== "all" ? (
                          <button
                            type="button"
                            onClick={() => setPortalProductFilter("all")}
                            className="inline-flex items-center gap-1 rounded-full bg-indigo-100 dark:bg-indigo-950/50 text-indigo-800 dark:text-indigo-200 px-2.5 py-1 text-[10px] font-bold"
                          >
                            Product:{" "}
                            {portalProductFilter === "__none__"
                              ? "No product"
                              : formatProductDisplayName(
                                  portalProductOptions.options.find(
                                    (p) => p.toLowerCase() === portalProductFilter
                                  ) || portalProductFilter
                                )}
                            <X className="w-3 h-3" />
                          </button>
                        ) : null}
                        {portalDomainFilter !== "all" ? (
                          <button
                            type="button"
                            onClick={() => setPortalDomainFilter("all")}
                            className="inline-flex items-center gap-1 rounded-full bg-indigo-100 dark:bg-indigo-950/50 text-indigo-800 dark:text-indigo-200 px-2.5 py-1 text-[10px] font-bold"
                          >
                            Domain:{" "}
                            {portalDomainFilter === "__none__"
                              ? "No domain"
                              : portalDomainOptions.options.find(
                                  (d) => d.toLowerCase() === portalDomainFilter
                                ) || portalDomainFilter}
                            <X className="w-3 h-3" />
                          </button>
                        ) : null}
                        {portalCompletedDateFilter !== "all" ? (
                          <button
                            type="button"
                            onClick={() => {
                              setPortalCompletedDateFilter("all");
                              setPortalCompletedDateMenu({ type: "root" });
                            }}
                            className="inline-flex items-center gap-1 rounded-full bg-indigo-100 dark:bg-indigo-950/50 text-indigo-800 dark:text-indigo-200 px-2.5 py-1 text-[10px] font-bold"
                          >
                            {formatPortalCompletedFilterButtonLabel(portalCompletedDateFilter)}
                            <X className="w-3 h-3" />
                          </button>
                        ) : null}
                        {testStatusFilter !== "all" ? (
                          <button
                            type="button"
                            onClick={() => setTestStatusFilter("all")}
                            className="inline-flex items-center gap-1 rounded-full bg-indigo-100 dark:bg-indigo-950/50 text-indigo-800 dark:text-indigo-200 px-2.5 py-1 text-[10px] font-bold"
                          >
                            Status: {getPortalTestStatusLabel(testStatusFilter)}
                            <X className="w-3 h-3" />
                          </button>
                        ) : null}
                        <button
                          type="button"
                          onClick={clearPortalFilters}
                          className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400 underline"
                        >
                          Clear all
                        </button>
                      </div>
                    )}

                    {selectedPortalEmployeeIds.length > 0 && (
                      <div className="flex items-center justify-between gap-3 p-3.5 bg-indigo-50/50 dark:bg-slate-900/40 border border-border/80 rounded-2xl shadow-sm animate-fade-in shrink-0">
                        <span className="text-xs font-bold text-indigo-900 dark:text-indigo-200">
                          {selectedPortalEmployeeIds.length} employee
                          {selectedPortalEmployeeIds.length > 1 ? "s" : ""} selected
                        </span>
                        <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={isBulkPortalMailing}
                          onClick={handleBulkSendPortalEmployeeMails}
                          className="h-8 text-xs font-bold rounded-xl flex items-center gap-1.5 px-3 border-border text-primary hover:bg-secondary"
                        >
                          {isBulkPortalMailing ? (
                            <>
                              <Loader2 className="w-3.5 h-3.5 animate-spin" /> Sending...
                            </>
                          ) : (
                            <>
                              <Mail className="w-3.5 h-3.5" /> Send Mail
                            </>
                          )}
                        </Button>
                        <Button
                          variant="destructive"
                          size="sm"
                          disabled={
                            actionLoading === "bulk-portal-employees" ||
                            selectedPortalEmployeeIds.length === 0
                          }
                          onClick={handleBulkDeletePortalEmployees}
                          className="h-8 text-xs font-bold rounded-xl flex items-center gap-1.5 px-3 bg-red-600 hover:bg-red-700 text-white shadow-sm shadow-red-500/25"
                        >
                          {actionLoading === "bulk-portal-employees" ? (
                            <>
                              <Loader2 className="w-3.5 h-3.5 animate-spin" /> Deleting...
                            </>
                          ) : (
                            <>
                              <Trash2 className="w-3.5 h-3.5" /> Delete Selected Employees
                            </>
                          )}
                        </Button>
                        </div>
                      </div>
                    )}

                    <AdminListPagination
                      page={portalPage}
                      total={filteredPortalEmployees.length}
                      pageSize={adminListPageSize}
                      onPageChange={setPortalPage}
                      onPageSizeChange={handleAdminListPageSizeChange}
                    />

                    <div className="border border-border rounded-2xl overflow-hidden">
                      <div className="overflow-auto max-h-[600px]">
                        <table className="admin-grid-table employee-portal-table w-full text-left border-collapse min-w-[1430px]">
                          <thead>
                            <tr className="bg-slate-100/90 dark:bg-slate-950/90 backdrop-blur-md border-b border-border text-slate-500 font-extrabold uppercase tracking-wider text-[10px] sticky top-0 z-10">
                              <th className="p-3 w-10 text-center">
                                <input
                                  type="checkbox"
                                  checked={
                                    filteredPortalEmployees.length > 0 &&
                                    filteredPortalEmployees.every((account) =>
                                      selectedPortalEmployeeIds.includes(account.employee_id)
                                    )
                                  }
                                  onChange={handleToggleAllPortalEmployees}
                                  className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 border-slate-300 dark:border-slate-700 cursor-pointer"
                                  aria-label="Select all employees in portal table"
                                />
                              </th>
                              <th className="p-3 w-10"></th>
                              <th className="p-3">Employee Name</th>
                              <th className="p-3">Employee ID</th>
                              <th className="p-3">Role</th>
                              <th className="p-3">Domain</th>
                              <th className="p-3">Product</th>
                              <th className="p-3">Email</th>
                              <th className="p-3">Emp Status</th>
                              <th className="p-3">Assigned Qs</th>
                              <th className="p-3">Test Status</th>
                              <th className="p-3">Completed On</th>
                              <th className="p-3">Score</th>
                              <th className="p-3">Proctor Flags</th>
                              <th className="p-3">Actions</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-indigo-50/50 dark:divide-slate-800/50">
                            {portalPageRows
                              .map((account, accountIndex) => {
                                const isExpanded = !!expandedEmployees[account.employee_id];
                                const statusLabel = getPortalTestStatusLabel(account.test_status);
                                const videoTest = portalVideoTest(account);
                                const resettableTests = (account.tests ?? []).filter((test: any) => !isArchivedPortalTest(test));
                                const storedResetTestId = selectedResetTestByEmployee[account.employee_id] ?? "";
                                const selectedResetTestId = resettableTests.some((test: any) => test.id === storedResetTestId)
                                  ? storedResetTestId
                                  : resettableTests.length === 1
                                    ? resettableTests[0].id
                                    : "";
                                const selectedResetTest = resettableTests.find((test: any) => test.id === selectedResetTestId);

                                return (
                                  <React.Fragment key={account.employee_id}>
                                    <tr
                                      data-row-shade={accountIndex % 2 === 0 ? "odd" : "even"}
                                      data-row-highlighted={selectedPortalEmployeeIds.includes(account.employee_id)}
                                      className={`hover:bg-slate-50/50 dark:hover:bg-slate-900/30 transition-colors duration-150 ${
                                        selectedPortalEmployeeIds.includes(account.employee_id)
                                          ? "bg-indigo-50/20 dark:bg-indigo-950/20"
                                          : ""
                                      }`}
                                    >
                                      <td className="p-3 text-center">
                                        <input
                                          type="checkbox"
                                          checked={selectedPortalEmployeeIds.includes(account.employee_id)}
                                          onChange={() => handleTogglePortalEmployeeSelect(account.employee_id)}
                                          className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 border-slate-300 dark:border-slate-700 cursor-pointer"
                                          aria-label={`Select ${portalEmployeeName(account)}`}
                                        />
                                      </td>
                                      <td className="p-3 text-center">
                                        <button
                                          className="text-slate-500 hover:text-slate-800 dark:hover:text-white transition-colors duration-150"
                                          onClick={() => setExpandedEmployees(prev => ({
                                            ...prev,
                                            [account.employee_id]: !prev[account.employee_id]
                                          }))}
                                        >
                                          {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                                        </button>
                                      </td>
                                      <td className="p-3">
                                        {renderPortalEditableCell(
                                          account,
                                          "name",
                                          String(account.full_name || account.name || ""),
                                          portalEmployeeName(account),
                                          "font-semibold text-slate-800 dark:text-slate-200"
                                        )}
                                        {account.ddh ? (
                                          <div className="text-[10px] text-slate-400 font-medium">DDH: {account.ddh}</div>
                                        ) : null}
                                      </td>
                                      <td className="p-3 font-bold text-slate-700 dark:text-slate-300">{portalEmployeeId(account)}</td>
                                      <td className="p-3">
                                        {renderPortalEditableCell(
                                          account,
                                          "designation",
                                          String(account.designation || ""),
                                          account.designation || account.role || "—",
                                          "font-medium text-slate-600 dark:text-slate-400"
                                        )}
                                      </td>
                                      <td className="p-3">
                                        {renderPortalEditableCell(
                                          account,
                                          "department",
                                          String(account.department || account.domain || ""),
                                          account.domain || account.department || "—",
                                          "font-medium text-slate-500"
                                        )}
                                      </td>
                                      <td className="p-3 max-w-[160px]">
                                        {renderPortalEditableCell(
                                          account,
                                          "product",
                                          String(account.account_product || account.product || ""),
                                          formatProductDisplayName(account.product) || "—",
                                          "font-semibold text-slate-700 dark:text-slate-300"
                                        )}
                                      </td>
                                      <td className="p-3 max-w-[180px]">
                                        {renderPortalEditableCell(
                                          account,
                                          "email",
                                          String(account.email || ""),
                                          account.email || "—",
                                          "text-slate-500"
                                        )}
                                      </td>
                                      <td className="p-3">
                                        <Badge className="border-0 text-[10px] px-2 py-0.5 font-bold bg-indigo-100 text-indigo-800 dark:bg-indigo-950/35 dark:text-indigo-300">
                                          {account.emp_status || "—"}
                                        </Badge>
                                      </td>
                                      <td className="p-3">
                                        <Badge className="border-0 bg-secondary text-muted-foreground font-bold text-[10px] px-2 py-0.5">
                                          {account.assigned_question_count} Qs
                                        </Badge>
                                      </td>
                                      <td className="p-3">
                                        <Badge className={`border-0 text-[10px] px-2 py-0.5 font-bold ${getPortalTestStatusBadgeClass(account.test_status)}`}>
                                          {statusLabel}
                                        </Badge>
                                      </td>
                                      <td className="p-3 text-slate-500 font-medium whitespace-nowrap">
                                        {formatPortalCompletedAt(portalPrimaryCompletedAt(account))}
                                      </td>
                                      <td className="p-3">
                                        <span className={`font-black text-sm ${
                                          account.score !== null
                                            ? portalScoreColorClass(
                                                portalScorePercent(account.score, account.score_max ?? 25)
                                              )
                                            : "text-slate-400"
                                        }`}>
                                          {formatPortalScore(account.score, account.score_max ?? 25)}
                                        </span>
                                      </td>
                                      <td className="p-3">
                                        {(() => {
                                          const proctorInfo = getPortalPrimaryProctoring(account);
                                          if (!proctorInfo) return <span className="text-slate-400">—</span>;
                                          const showDetails = !!expandedProctorFlags[account.employee_id];
                                          return (
                                            <div className="flex flex-col gap-0.5">
                                              <div className="flex items-center gap-1.5">
                                                <span className="text-[10px] font-bold text-amber-600 dark:text-amber-400">
                                                  {proctorInfo.flagCount} flag{proctorInfo.flagCount !== 1 ? "s" : ""}
                                                </span>
                                                {proctorInfo.violations.length > 0 ? (
                                                  <button
                                                    type="button"
                                                    className="text-[9px] font-bold text-indigo-600 dark:text-indigo-400 underline"
                                                    onClick={() =>
                                                      setExpandedProctorFlags((prev) => ({
                                                        ...prev,
                                                        [account.employee_id]: !prev[account.employee_id],
                                                      }))
                                                    }
                                                  >
                                                    {showDetails ? "Hide" : "View"}
                                                  </button>
                                                ) : null}
                                              </div>
                                              {showDetails && proctorInfo.violations.length > 0 ? (
                                                <ul className="text-[9px] text-slate-500 dark:text-slate-400 max-w-[220px] list-disc list-inside leading-relaxed">
                                                  {proctorInfo.violations.map((v, idx) => (
                                                    <li key={`${v.type}-${v.timestamp ?? idx}`}>{v.type}</li>
                                                  ))}
                                                </ul>
                                              ) : null}
                                            </div>
                                          );
                                        })()}
                                      </td>
                                      <td className="p-3">
                                        <div className="grid min-w-[24rem] grid-cols-3 grid-rows-2 gap-1.5">
                                          <Button
                                            size="sm"
                                            variant="outline"
                                            disabled={!videoTest?.hasVideo}
                                            title={
                                              videoTest?.hasVideo
                                                ? "Play completed test recording in browser"
                                                : account.test_status === "completed"
                                                  ? "No valid recording saved for this attempt — use Reset Test and ask employee to retake"
                                                  : "Recording available after the test is completed"
                                            }
                                            onClick={() =>
                                              videoTest &&
                                              handlePlayTestVideo(
                                                videoTest.testId,
                                                portalEmployeeId(account),
                                                portalEmployeeName(account)
                                              )
                                            }
                                            className="w-full justify-center rounded-lg h-8 px-2 text-[10px] font-bold border-border"
                                          >
                                            <Play className="w-3.5 h-3.5 mr-1" />
                                            Play
                                          </Button>
                                          <Button
                                            size="sm"
                                            variant="outline"
                                            disabled={!videoTest?.hasVideo}
                                            title={
                                              videoTest?.hasVideo
                                                ? "Download completed test recording (open in Chrome/Edge/VLC)"
                                                : "Recording available after the test is completed"
                                            }
                                            onClick={() =>
                                              videoTest &&
                                              handleDownloadTestVideo(
                                                videoTest.testId,
                                                portalEmployeeId(account),
                                                portalEmployeeName(account)
                                              )
                                            }
                                            className="w-full justify-center rounded-lg h-8 px-2 text-[10px] font-bold border-border"
                                          >
                                            <Download className="w-3.5 h-3.5 mr-1" />
                                            Video
                                          </Button>
                                          <Button
                                            size="sm"
                                            variant="outline"
                                            disabled={!selectedResetTestId || resettingTestId === selectedResetTestId}
                                            title={
                                              resettingTestId === selectedResetTestId
                                                ? "Resetting the selected test..."
                                                : !selectedResetTestId
                                                  ? "Expand employee details and select one test to enable reset"
                                                  : `Reset ${portalTestTitle(selectedResetTest?.topicTitle)}`
                                            }
                                            onClick={() =>
                                              handleResetEmployeeTestClick(
                                                selectedResetTestId,
                                                account.employee_id,
                                                portalEmployeeName(account),
                                                portalTestTitle(selectedResetTest?.topicTitle)
                                              )
                                            }
                                            className="w-full justify-center rounded-lg h-8 px-2 text-[10px] font-bold border-border"
                                          >
                                            {resettingTestId === selectedResetTestId ? (
                                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                            ) : (
                                              <>
                                                <RefreshCcw className="w-3.5 h-3.5 mr-1" />
                                                Reset Test
                                              </>
                                            )}
                                          </Button>
                                          <Button
                                            size="sm"
                                            variant="outline"
                                            disabled={
                                              !account.email ||
                                              portalMailSendingId === account.employee_id ||
                                              isBulkPortalMailing
                                            }
                                            title={
                                              account.email
                                                ? `Send assessment invitation to ${account.email}`
                                                : "No email address on file"
                                            }
                                            onClick={() => handleSendPortalEmployeeMail(account)}
                                            className="w-full justify-center rounded-lg h-8 px-2 text-[10px] font-bold border-border"
                                          >
                                            {portalMailSendingId === account.employee_id ? (
                                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                            ) : (
                                              <>
                                                <Mail className="w-3.5 h-3.5 mr-1" />
                                                Send Mail
                                              </>
                                            )}
                                          </Button>
                                          {account.product_qb_eligible ? (
                                            <Button
                                              size="sm"
                                              variant="outline"
                                              disabled={
                                                !account.email ||
                                                resettingPortalPasswordEmployeeId === account.employee_id
                                              }
                                              title={
                                                account.email
                                                  ? `Reset password and email a temporary password to ${account.email}`
                                                  : "Cannot reset password: no email address on file"
                                              }
                                              onClick={() => handleResetPortalEmployeePassword(account)}
                                              className="w-full justify-center rounded-lg h-8 px-2 text-[10px] font-bold border-border"
                                            >
                                              {resettingPortalPasswordEmployeeId === account.employee_id ? (
                                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                              ) : (
                                                <>
                                                  <KeyRound className="w-3.5 h-3.5 mr-1" />
                                                  Reset Password
                                                </>
                                              )}
                                            </Button>
                                          ) : null}
                                          <Button
                                            size="sm"
                                            variant="outline"
                                            disabled={
                                              !videoTest?.hasVideo ||
                                              deletingVideoTestId === videoTest?.testId
                                            }
                                            title={
                                              videoTest?.hasVideo
                                                ? "Delete proctoring video from storage only (score unchanged)"
                                                : "No recording to delete"
                                            }
                                            onClick={() =>
                                              videoTest &&
                                              handleDeleteEmployeeVideo(
                                                videoTest.testId,
                                                portalEmployeeId(account),
                                                portalEmployeeName(account)
                                              )
                                            }
                                            className="w-full justify-center rounded-lg h-8 px-2 text-[10px] font-bold border-border text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950/30"
                                          >
                                            {deletingVideoTestId === videoTest?.testId ? (
                                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                            ) : (
                                              <>
                                                <Trash2 className="w-3.5 h-3.5 mr-1" />
                                                Delete Video
                                              </>
                                            )}
                                          </Button>
                                        </div>
                                      </td>
                                    </tr>
                                    {isExpanded && (
                                      <tr className="bg-slate-50/40 dark:bg-slate-900/10">
                                        <td colSpan={15} className="p-4 border-t border-b border-border/50">
                                          <div className="pl-6 space-y-4">
                                            {account.remarks && (
                                              <p className="text-[11px] text-amber-700 dark:text-amber-300 font-medium">
                                                Remarks: {account.remarks}
                                              </p>
                                            )}
                                            {account.tests?.length > 0 && (
                                              <div className="border border-indigo-50 dark:border-slate-850 rounded-xl overflow-hidden bg-white dark:bg-slate-950 shadow-inner">
                                                <table className="w-full text-left border-collapse text-xs">
                                                  <thead>
                                                    <tr className="bg-slate-50 dark:bg-slate-900 border-b border-indigo-50 dark:border-slate-850 text-slate-500 font-bold uppercase tracking-wider text-[9px]">
                                                      <th className="p-2.5">Reset</th>
                                                      <th className="p-2.5">Topic / Subject</th>
                                                      <th className="p-2.5">Difficulty</th>
                                                      <th className="p-2.5">Questions</th>
                                                      <th className="p-2.5">Score</th>
                                                      <th className="p-2.5">Recording</th>
                                                      <th className="p-2.5">Status</th>
                                                      <th className="p-2.5">Date / Time</th>
                                                    </tr>
                                                  </thead>
                                                  <tbody className="divide-y divide-indigo-50/50 dark:divide-slate-850/50">
                                                    {account.tests.map((test: any) => (
                                                      <React.Fragment key={test.id}>
                                                      <tr className="hover:bg-slate-50/30 dark:hover:bg-slate-900/20">
                                                        <td className="p-2.5">
                                                          {isArchivedPortalTest(test) ? (
                                                            <span className="text-[9px] text-slate-400" title="Archived previous attempt cannot be reset">—</span>
                                                          ) : (
                                                            <input
                                                              type="radio"
                                                              name={`reset-test-${account.employee_id}`}
                                                              checked={selectedResetTestId === test.id}
                                                              onChange={() =>
                                                                setSelectedResetTestByEmployee((prev) => ({ ...prev, [account.employee_id]: test.id }))
                                                              }
                                                              aria-label={`Select ${portalTestTitle(test.topicTitle)} for reset`}
                                                              className="h-3.5 w-3.5 cursor-pointer accent-indigo-600"
                                                            />
                                                          )}
                                                        </td>
                                                        <td className="p-2.5">
                                                          <div className="font-semibold text-slate-800 dark:text-slate-200">{portalTestTitle(test.topicTitle)}</div>
                                                          <div className="text-[9px] text-slate-400 font-medium">{test.subjectTitle}</div>
                                                          <Button
                                                            type="button"
                                                            size="sm"
                                                            variant="outline"
                                                            className="mt-1 h-7 rounded-md px-2 text-[9px] font-bold"
                                                            aria-expanded={Boolean(expandedTestDetails[test.id])}
                                                            onClick={() => {
                                                              const willExpand = !expandedTestDetails[test.id];
                                                              setExpandedTestDetails((prev) => ({ ...prev, [test.id]: willExpand }));
                                                              if (willExpand) void loadTestAttemptDetails(test.id);
                                                            }}
                                                          >
                                                            {expandedTestDetails[test.id] ? "Hide Details" : "Show Details"}
                                                          </Button>
                                                        </td>
                                                        <td className="p-2.5 capitalize text-slate-600 dark:text-slate-400 font-medium">{test.difficulty}</td>
                                                        <td className="p-2.5 text-slate-500 font-medium">{test.totalQuestions} Qs</td>
                                                        <td className="p-2.5">
                                                          <span className={`font-black ${portalScoreColorClass(portalScorePercent(test.score, test.scoreMax ?? 25))}`}>
                                                            {test.status === "completed"
                                                              ? formatPortalScore(test.score, test.scoreMax ?? 25)
                                                              : "—"}
                                                          </span>
                                                          {test.proctoring?.warningCount ? (
                                                            <div className="text-[9px] text-amber-600 font-bold mt-0.5">
                                                              {test.proctoring.warningCount} proctor warnings
                                                              {test.proctoring.autoSubmitted ? " · auto-submitted" : ""}
                                                            </div>
                                                          ) : null}
                                                        </td>
                                                        <td className="p-2.5">
                                                          {test.status === "completed" && test.videoUrl ? (
                                                            <div className="flex flex-wrap gap-1">
                                                              <Button
                                                                size="sm"
                                                                variant="outline"
                                                                className="h-7 px-2 text-[9px] font-bold"
                                                                onClick={() =>
                                                                  handlePlayTestVideo(
                                                                    test.id,
                                                                    portalEmployeeId(account),
                                                                    portalEmployeeName(account)
                                                                  )
                                                                }
                                                              >
                                                                <Play className="w-3 h-3 mr-1" />
                                                                Play
                                                              </Button>
                                                              <Button
                                                                size="sm"
                                                                variant="outline"
                                                                className="h-7 px-2 text-[9px] font-bold"
                                                                onClick={() =>
                                                                  handleDownloadTestVideo(
                                                                    test.id,
                                                                    portalEmployeeId(account),
                                                                    portalEmployeeName(account)
                                                                  )
                                                                }
                                                              >
                                                                <Download className="w-3 h-3 mr-1" />
                                                                Download
                                                              </Button>
                                                            </div>
                                                          ) : (
                                                            <span className="text-[9px] text-slate-400">—</span>
                                                          )}
                                                        </td>
                                                        <td className="p-2.5">
                                                          <Badge className={`border-0 text-[9px] px-1.5 py-0.5 font-bold ${getPortalTestStatusBadgeClass(mapBackendTestStatus(test.status))}`}>
                                                            {getPortalTestStatusLabel(mapBackendTestStatus(test.status))}
                                                          </Badge>
                                                        </td>
                                                        <td className="p-2.5 text-slate-550 font-medium">
                                                          <div>
                                                            Assigned: {test.createdAt ? new Date(test.createdAt).toLocaleString() : "—"}
                                                          </div>
                                                          {test.startedAt && (
                                                            <div className="mt-0.5 text-[10px] text-slate-400">
                                                              Started: {new Date(test.startedAt).toLocaleString()}
                                                            </div>
                                                          )}
                                                          {test.completedAt && (
                                                            <div className="mt-0.5 text-[10px] text-slate-400">
                                                              Completed: {new Date(test.completedAt).toLocaleString()}
                                                            </div>
                                                          )}
                                                        </td>
                                                      </tr>
                                                      {expandedTestDetails[test.id] && (
                                                        <tr className="bg-white dark:bg-slate-950/60">
                                                          <td colSpan={8} className="px-4 py-4 border-b border-indigo-50 dark:border-slate-850">
                                                            {(() => {
                                                              const attemptData = testAttemptDetails[test.id];
                                                              if (attemptData?.loading) {
                                                                return (
                                                                  <div className="flex items-center gap-2 text-[11px] text-slate-500">
                                                                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                                                    Loading assigned questions and answers...
                                                                  </div>
                                                                );
                                                              }
                                                              if (attemptData?.error) {
                                                                return (
                                                                  <p className="text-[11px] text-rose-500 font-medium">
                                                                    Could not load test details: {attemptData.error}
                                                                  </p>
                                                                );
                                                              }
                                                              if (!attemptData?.questions?.length) {
                                                                return (
                                                                  <p className="text-[11px] text-slate-400 italic">
                                                                    No questions were found for this test.
                                                                  </p>
                                                                );
                                                              }
                                                              return (
                                                                <div className="space-y-4">
                                                                  <section>
                                                                    <h4 className="mb-2 font-extrabold text-[11px] uppercase tracking-wider text-slate-600 dark:text-slate-300">
                                                                      Assigned Questions and Answers
                                                                    </h4>
                                                                    <ol className="list-decimal pl-5 space-y-3 text-[11px] text-slate-600 dark:text-slate-300">
                                                                      {attemptData.questions.map((q) => (
                                                                        <li key={q.question_index} className="space-y-1">
                                                                          <div>{q.question_text}</div>
                                                                          <div className="pl-1">
                                                                            {q.selected_option_text ? (
                                                                              <span className={`font-semibold ${q.is_correct ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"}`}>
                                                                                Answer: {q.selected_option_text}
                                                                                {q.is_correct === false ? " (Incorrect)" : q.is_correct ? " (Correct)" : ""}
                                                                              </span>
                                                                            ) : (
                                                                              <span className="text-slate-400 font-medium italic">No answer submitted</span>
                                                                            )}
                                                                            {q.submitted_at && (
                                                                              <div className="mt-0.5 text-[10px] text-slate-400">
                                                                                Submitted: {formatPortalTimestamp(q.submitted_at)}
                                                                              </div>
                                                                            )}
                                                                          </div>
                                                                        </li>
                                                                      ))}
                                                                    </ol>
                                                                  </section>
                                                                  <section className="border-t border-border pt-3">
                                                                    <h4 className="mb-2 font-extrabold text-[11px] uppercase tracking-wider text-amber-800 dark:text-amber-300">
                                                                      Proctoring Anomalies
                                                                    </h4>
                                                                    {test.proctoring?.violations?.length ? (
                                                                      <div className="overflow-x-auto rounded-lg border border-amber-100 dark:border-amber-950/40">
                                                                        <table className="w-full text-left border-collapse text-xs">
                                                                          <thead>
                                                                            <tr className="bg-amber-50/70 dark:bg-amber-950/20 text-slate-500 font-bold uppercase tracking-wider text-[9px]">
                                                                              <th className="p-2">Timestamp</th>
                                                                              <th className="p-2">Anomaly</th>
                                                                              <th className="p-2">Category</th>
                                                                              <th className="p-2">Severity</th>
                                                                              <th className="p-2">Detail</th>
                                                                            </tr>
                                                                          </thead>
                                                                          <tbody className="divide-y divide-border">
                                                                            {test.proctoring.violations.map((v: any, idx: number) => (
                                                                              <tr key={`${test.id}-${idx}-${v.timestamp || idx}`}>
                                                                                <td className="p-2 whitespace-nowrap">{formatPortalTimestamp(v.timestamp) || "—"}</td>
                                                                                <td className="p-2 font-semibold">{v.type}</td>
                                                                                <td className="p-2 capitalize">{v.category || "—"}</td>
                                                                                <td className="p-2 capitalize">{v.severity || "low"}</td>
                                                                                <td className="p-2">{v.detail || "—"}</td>
                                                                              </tr>
                                                                            ))}
                                                                          </tbody>
                                                                        </table>
                                                                      </div>
                                                                    ) : (
                                                                      <p className="text-[11px] text-slate-400 italic">No anomalies recorded for this test.</p>
                                                                    )}
                                                                  </section>
                                                                </div>
                                                              );
                                                            })()}
                                                          </td>
                                                        </tr>
                                                      )}
                                                      </React.Fragment>
                                                    ))}
                                                  </tbody>
                                                </table>
                                              </div>
                                            )}
                                          </div>
                                        </td>
                                      </tr>
                                    )}
                                  </React.Fragment>
                                );
                              })}
                            {filteredPortalEmployees.length === 0 && (
                              <tr>
                                <td colSpan={15} className="text-center py-12 text-slate-400">
                                  {resourcePortalEmployees.length === 0 ? (
                                    <span className="italic">
                                      No employee mapping data found. Upload Resource_Question_Mapping.xlsx as Portal Mapping, or keep the current snapshot in place.
                                    </span>
                                  ) : (
                                    <div className="flex flex-col items-center gap-2 px-6">
                                      <p className="italic">
                                        {testResultsSearch.trim() && portalCompletedDateFilter !== "all"
                                          ? `No employees match search “${testResultsSearch.trim()}” for ${formatPortalCompletedFilterButtonLabel(portalCompletedDateFilter).replace(/^Completed On: /, "")}.`
                                          : testResultsSearch.trim()
                                            ? `No employees match search “${testResultsSearch.trim()}”.`
                                            : portalCompletedDateFilter !== "all"
                                              ? `No employees completed on ${formatPortalCompletedFilterButtonLabel(portalCompletedDateFilter).replace(/^Completed On: /, "")}.`
                                              : testStatusFilter !== "all"
                                                ? `No employees match test status “${getPortalTestStatusLabel(testStatusFilter)}”.`
                                                : portalDomainFilter !== "all"
                                                  ? `No employees match domain “${
                                                      portalDomainFilter === "__none__"
                                                        ? "No domain"
                                                        : portalDomainOptions.options.find(
                                                            (d) => d.toLowerCase() === portalDomainFilter
                                                          ) || portalDomainFilter
                                                    }”.`
                                                  : "No employees match the current filters."}
                                      </p>
                                      {testResultsSearch.trim() && portalDateOnlyMatchCount > 0 ? (
                                        <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                                          {portalDateOnlyMatchCount} employee{portalDateOnlyMatchCount > 1 ? "s" : ""} completed on that date
                                          {testResultsSearch.trim() ? " — clear search to see them." : "."}
                                        </p>
                                      ) : null}
                                      {hasActivePortalFilters ? (
                                        <Button
                                          type="button"
                                          variant="outline"
                                          size="sm"
                                          onClick={clearPortalFilters}
                                          className="mt-1 h-8 text-xs font-bold rounded-xl"
                                        >
                                          Clear filters
                                        </Button>
                                      ) : null}
                                    </div>
                                  )}
                                </td>
                              </tr>
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                ) : activeTab === "slalom-bootcamp" && canManageBootcamp ? (
                  <SlalomBootcampManager
                    fetcher={adminFetch}
                    onOpenEmployeePortalManager={
                      canViewEmployeePortal && (canManagePortalConfig || canManageBootcamp)
                        ? () => setShowEmployeePortalManager(true)
                        : undefined
                    }
                  />
                ) : activeTab === "outbox" ? (
                  isEmailsLoading ? (
                    <PageLoadingSkeleton label="Loading outbox logs" variant="panel" className="py-6" />
                  ) : emails.length === 0 ? (
                    <div className="flex-1 flex flex-col items-center justify-center py-24 text-center space-y-2">
                      <div className="w-12 h-12 bg-slate-100 rounded-full flex items-center justify-center text-slate-500">
                        <Mail className="w-6 h-6" />
                      </div>
                      <h3 className="font-bold text-slate-800 text-sm">No Emails Sent</h3>
                      <p className="text-xs text-slate-500 max-w-sm leading-relaxed">
                        No invitation emails have been dispatched yet. Mark a candidate suitable and click "Send Invite Mail" to send an invitation.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {/* Search Bar for Outbox */}
                      <form
                        className="flex shrink-0 gap-2"
                        onSubmit={(event) => {
                          event.preventDefault();
                          setOutboxSearch(outboxSearchDraft.trim());
                          setOutboxPage(1);
                        }}
                      >
                        <div className="relative min-w-0 flex-1">
                          <input
                            type="text"
                            placeholder="Search Email Outbox..."
                            value={outboxSearchDraft}
                            onChange={(e) => setOutboxSearchDraft(e.target.value)}
                            className="w-full rounded-xl border border-border bg-slate-50/50 dark:bg-slate-950 p-2.5 pr-8 text-xs font-semibold text-slate-700 dark:text-slate-200 outline-none focus:ring-2 focus:ring-indigo-200"
                          />
                          {(outboxSearchDraft || outboxSearch) && (
                            <button
                              type="button"
                              onClick={() => {
                                setOutboxSearch("");
                                setOutboxSearchDraft("");
                                setOutboxPage(1);
                              }}
                              className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                              aria-label="Clear email outbox search"
                              title="Clear search"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                        <Button type="submit" size="sm" className="shrink-0 rounded-xl px-3 text-xs">
                          Search
                        </Button>
                      </form>

                      <div className="flex items-center justify-between pb-2 border-b border-border shrink-0">
                        <div className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={emailsToRender.length > 0 && emailsToRender.every(e => selectedEmailIds.includes(e.id))}
                            onChange={() => {
                              const ids = emailsToRender.map(e => e.id);
                              const allSel = ids.every(id => selectedEmailIds.includes(id));
                              if (allSel) {
                                setSelectedEmailIds(prev => prev.filter(x => !ids.includes(x)));
                              } else {
                                setSelectedEmailIds(prev => Array.from(new Set([...prev, ...ids])));
                              }
                            }}
                            className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 border-slate-300 dark:border-slate-700 cursor-pointer"
                          />
                          <span className="text-xs font-bold text-muted-foreground">
                            {selectedEmailIds.length > 0
                              ? `${selectedEmailIds.length} selected`
                              : `Showing ${emailsToRender.length} invitation email${emailsToRender.length !== 1 ? "s" : ""}`
                            }
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          {selectedEmailIds.length > 0 && (
                            <Button
                              variant="destructive"
                              size="sm"
                              disabled={actionLoading === "bulk-emails"}
                              onClick={handleBulkDeleteEmails}
                              className="h-8 text-xs font-bold rounded-xl flex items-center gap-1.5 px-3 bg-red-650 hover:bg-red-750 text-white"
                            >
                              {actionLoading === "bulk-emails" ? (
                                <>
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" /> Deleting...
                                </>
                              ) : (
                                <>
                                  <Trash2 className="w-3.5 h-3.5" /> Delete Selected
                                </>
                              )}
                            </Button>
                          )}
                        </div>
                      </div>

                      <AdminListPagination
                        page={outboxPage}
                        total={emailsToRender.length}
                        pageSize={adminListPageSize}
                        onPageChange={setOutboxPage}
                        onPageSizeChange={handleAdminListPageSizeChange}
                      />

                      <div className="space-y-3 max-h-[550px] overflow-y-auto pr-1">
                        {emailsToRender.length === 0 ? (
                          <div className="flex flex-col items-center justify-center py-12 text-center space-y-2">
                            <HelpCircle className="w-8 h-8 text-slate-400" />
                            <h4 className="font-bold text-slate-700 text-xs">No matching outbox emails found</h4>
                          </div>
                        ) : (
                          outboxPageRows.map((email) => {
                            return (
                            <Card
                              key={email.id}
                              className={`p-2.5 border-border bg-card/60 hover:border-indigo-300 dark:hover:border-slate-700 hover:shadow-soft transition-all duration-200 flex items-start gap-2 ${
                                selectedEmailIds.includes(email.id) ? "border-indigo-400 dark:border-indigo-800 bg-indigo-50/10 dark:bg-indigo-950/10" : ""
                              }`}
                            >
                            <input
                              type="checkbox"
                              checked={selectedEmailIds.includes(email.id)}
                              onChange={() => handleToggleEmailSelect(email.id)}
                              className="mt-1 w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 border-slate-300 dark:border-slate-700 cursor-pointer"
                            />
                            <div className="flex-1 flex flex-col gap-2">
                              <div className="flex items-start justify-between gap-3">
                                <div className="min-w-0 space-y-0.5">
                                  <h4 className="font-black text-foreground text-xs flex items-center gap-1.5">
                                    {email.fullName}
                                    {(() => {
                                      const badge = outboxStatusBadge(email.status);
                                      return (
                                        <Badge className={`${badge.className} font-bold text-[8px] px-1.5 py-0`}>
                                          {badge.label}
                                        </Badge>
                                      );
                                    })()}
                                  </h4>
                                  <div className="text-[10px] text-muted-foreground font-semibold">
                                    To: <span className="text-primary font-bold">{email.to}</span>
                                  </div>
                                  <div className="truncate text-[10px] text-muted-foreground font-medium">
                                    Subject: {email.subject}
                                  </div>
                                  <div className="text-[10px] text-muted-foreground font-medium">
                                    Sent via login: <span className="font-semibold text-foreground">{email.rmEmail || "Unknown"}</span>
                                  </div>
                                </div>
                                <div className="shrink-0 text-right flex flex-col items-end gap-0.5">
                                  <span className="text-[9px] text-muted-foreground font-semibold">
                                    {new Date(email.dispatchedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                  </span>
                                  <span className="text-[8px] text-muted-foreground font-medium">
                                    {new Date(email.dispatchedAt).toLocaleDateString()}
                                  </span>
                                </div>
                              </div>

                              <div className="flex items-center justify-end gap-1.5 border-t border-slate-100 pt-1.5 dark:border-slate-800">
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => {
                                    setSelectedEmail(email);
                                    setShowEmailModal(true);
                                  }}
                                  className="h-7 text-[10px] font-bold border-border text-primary hover:bg-secondary rounded-lg flex items-center gap-1 px-2"
                                >
                                  <Eye className="w-3.5 h-3.5" /> View HTML Invite
                                </Button>
                                <Button
                                  size="sm"
                                  variant="destructive"
                                  disabled={actionLoading === `outbox-log:${email.id}`}
                                  onClick={() => {
                                    setDeleteTargetId(`outbox-log:${email.id}`);
                                    setDeletePasswordInput("");
                                    setDeleteModalError(null);
                                  }}
                                  className="h-7 text-[10px] font-bold bg-red-600 hover:bg-red-700 text-white rounded-lg flex items-center gap-1 px-2"
                                  title="Delete Email Log"
                                >
                                  <Trash2 className="w-3.5 h-3.5" /> Delete Log
                                </Button>
                              </div>
                            </div>
                          </Card>
                            );
                          })
                        )}
                      </div>
                    </div>
                  ) ) : (
                    <div className="space-y-4">
                      {jdIsActiveForScoring && (
                        <div className="rounded-xl border border-border bg-slate-50/60 dark:bg-slate-950/40 px-3 py-2 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                          Graded against{" "}
                          <span className="font-black text-slate-800 dark:text-slate-100">
                            {extractJobTitleFromJd(
                              jdSavedText,
                              jds.find((j) => j.id === selectedJdId)?.fileName || "selected requirement"
                            )}
                          </span>
                          {" "}with the same recruiter fit used in Corp Pool. Suitable = {QUALIFIED_COVERAGE_PERCENT}%+.
                        </div>
                      )}
                      {/* Candidate Search Bar */}
                      {(suitableCandidates.length > 0 || unsuitableCandidates.length > 0 || candidateSearch) && (
                        <form
                          className="flex shrink-0 gap-2"
                          onSubmit={(event) => {
                            event.preventDefault();
                            setCandidateSearch(candidateSearchDraft.trim());
                            setCandidatePage(1);
                          }}
                        >
                          <div className="relative min-w-0 flex-1">
                            <input
                              type="text"
                              placeholder={`Search ${activeTab === 'suitable' ? 'Suitable' : 'Non-Suitable'} Candidates...`}
                              value={candidateSearchDraft}
                              onChange={(e) => setCandidateSearchDraft(e.target.value)}
                              className="w-full rounded-xl border border-border bg-slate-50/50 dark:bg-slate-950 p-2.5 pr-8 text-xs font-semibold text-slate-700 dark:text-slate-200 outline-none focus:ring-2 focus:ring-indigo-200"
                            />
                            {(candidateSearchDraft || candidateSearch) && (
                              <button
                                type="button"
                                onClick={() => {
                                  setCandidateSearch("");
                                  setCandidateSearchDraft("");
                                  setCandidatePage(1);
                                }}
                                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                                aria-label="Clear candidate search"
                                title="Clear search"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                          <Button type="submit" size="sm" className="shrink-0 rounded-xl px-3 text-xs">
                            Search
                          </Button>
                        </form>
                      )}

                      {candidatesToRender.length === 0 ? (
                        <div className="flex-1 flex flex-col items-center justify-center py-24 text-center space-y-2 bg-card/60 border border-border rounded-2xl">
                          <div className="w-12 h-12 bg-secondary rounded-full flex items-center justify-center text-slate-500">
                            <HelpCircle className="w-6 h-6" />
                          </div>
                          <h3 className="font-bold text-slate-800 dark:text-slate-200 text-sm">No Candidates Found</h3>
                          <p className="text-xs text-muted-foreground max-w-sm leading-relaxed">
                            {candidateSearch 
                              ? "No candidates match your search filter."
                              : (activeTab === "suitable"
                                  ? "No CVs match the job criteria yet. Review the Job Description or check unsuitable candidates."
                                  : "No candidates classified as non-suitable yet.")
                            }
                          </p>
                        </div>
                      ) : (
                        <div className="space-y-4">
                    <div className="flex items-center justify-between pb-2 border-b border-border shrink-0">
                      <div className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={candidatesToRender.length > 0 && candidatesToRender.every(c => selectedResumeIds.includes(c.id))}
                          onChange={handleToggleAllResumes}
                          className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 border-slate-300 dark:border-slate-700 cursor-pointer"
                        />
                        <span className="text-xs font-bold text-muted-foreground">
                          {selectedResumeIds.length > 0
                            ? `${selectedResumeIds.length} of ${candidatesToRender.length} selected`
                            : `Select All Candidates`
                          }
                        </span>
                      </div>
                      {selectedResumeIds.length > 0 && (
                        <Button
                          variant="destructive"
                          size="sm"
                          disabled={actionLoading === "bulk-resumes"}
                          onClick={handleBulkDeleteResumes}
                          className="h-8 text-xs font-bold rounded-xl flex items-center gap-1.5 px-3 bg-red-650 hover:bg-red-750 text-white"
                        >
                          {actionLoading === "bulk-resumes" ? (
                            <>
                              <Loader2 className="w-3.5 h-3.5 animate-spin" /> Deleting...
                            </>
                          ) : (
                            <>
                              <Trash2 className="w-3.5 h-3.5" /> Delete Selected
                            </>
                          )}
                        </Button>
                      )}
                    </div>
                    <AdminListPagination
                      page={candidatePage}
                      total={candidatesToRender.length}
                      pageSize={adminListPageSize}
                      onPageChange={setCandidatePage}
                      onPageSizeChange={handleAdminListPageSizeChange}
                    />
                    <div className="space-y-4 max-h-[550px] overflow-y-auto pr-1">
                      {candidatePageRows.map((row) => {
                      const isInterviewComplete = row.isConcluded || (row.interview_attempts && row.interview_attempts.length > 0);
                      const hasVideoRecording = !!row.report?.videoUrl;
                      const candidateEmail = String(row.parsed?.personal?.email || "").trim().toLowerCase();
                      const hasSentInvite = row.report?.inviteEmailStatus === "sent" || emails.some(e =>
                        String(e.to || "").trim().toLowerCase() === candidateEmail &&
                        String(e.status || "").toLowerCase() === "sent"
                      );

                      return (
                        <Card 
                          key={row.id} 
                          className={`p-5 border-border bg-card/60 hover:border-indigo-300 dark:hover:border-slate-700 hover:shadow-soft transition-all duration-300 flex items-start gap-4 ${
                            selectedResumeIds.includes(row.id) ? "border-indigo-400 dark:border-indigo-800 bg-indigo-50/10 dark:bg-indigo-950/10" : ""
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={selectedResumeIds.includes(row.id)}
                            onChange={() => handleToggleResumeSelect(row.id)}
                            className="mt-1.5 w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 border-slate-300 dark:border-slate-700 cursor-pointer"
                          />
                          <div className="flex-1 flex flex-col space-y-4">
                            {/* Top Row: Info & Scores */}
                            <div className="flex items-start justify-between gap-4">
                              <div>
                                <h3 className="font-black text-foreground text-sm flex flex-wrap items-center gap-1.5">
                                   {row.parsed?.personal?.fullName || row.filename || "Candidate"}
                                   {row.report?.proctoring?.autoSubmitted && (
                                     <Badge className="bg-red-50 dark:bg-rose-950/20 text-red-650 dark:text-red-400 border border-red-100 dark:border-red-900/50 font-black text-[9px] px-2 py-0">
                                       🚨 AUTO-SUBMITTED
                                     </Badge>
                                   )}
                                   {!row.report?.proctoring?.autoSubmitted && (row.report?.proctoring?.warningCount ?? 0) > 0 && (
                                     <Badge className="bg-amber-50 dark:bg-amber-950/20 text-amber-700 dark:text-amber-300 border border-amber-100 dark:border-amber-900/50 font-black text-[9px] px-2 py-0">
                                       ⚠️ WARNING: {row.report.proctoring.warningCount}/3
                                     </Badge>
                                   )}
                                   {hasVideoRecording && (
                                     <Badge
                                       title="Interview recording saved and available."
                                       className="bg-rose-50 dark:bg-rose-950/20 text-rose-600 dark:text-rose-400 border border-rose-100 dark:border-rose-900/50 font-black text-[9px] px-2 py-0 flex items-center gap-1 hover:bg-rose-100/50"
                                     >
                                       <Video className="w-3 h-3 text-rose-500" /> RECORDING SAVED
                                     </Badge>
                                   )}
                                   {row.reset && (
                                     <Badge className="bg-amber-100 dark:bg-amber-950/20 text-amber-700 dark:text-amber-300 border-0 font-bold text-[9px] px-2 py-0 ml-2">
                                       Test Reset
                                     </Badge>
                                   )}
                                   {hasSentInvite && (
                                     <Badge className="bg-emerald-50 dark:bg-emerald-950/20 text-emerald-700 dark:text-emerald-300 border-0 font-bold text-[9px] px-2 py-0.5 ml-2">
                                       Mail Sent
                                     </Badge>
                                   )}
                                 </h3>
                                <p className="text-xs text-muted-foreground font-semibold break-all mt-0.5">
                                  {row.parsed?.personal?.email || "No email provided"}
                                </p>
                                {/* If this candidate was reset, show a subtle note */}
                                {row.reset && (
                                  <p className="text-xs text-amber-600 dark:text-amber-300 font-semibold mt-1">
                                    Test session has been reset.
                                  </p>
                                )}
                                <p className="text-[10px] text-muted-foreground font-semibold mt-1 flex items-center flex-wrap gap-1">
                                  <span>File: {row.filename} | Submitted: {new Date(row.createdAt).toLocaleDateString()}</span>
                                  {(() => {
                                    const assoc = jds.find(j => j.id === resolveJdId(row.report?.jdId));
                                    if (assoc && assoc.fileName && assoc.fileName.includes(" | ")) {
                                      const brNo = assoc.fileName.split(" | ")[0];
                                      return (
                                        <span className="ml-1 bg-secondary text-indigo-700 dark:text-indigo-300 px-1.5 py-0.5 rounded font-black text-[9px] uppercase tracking-wider inline-block">
                                          Req: {brNo}
                                        </span>
                                      );
                                    }
                                    return null;
                                  })()}
                                </p>

                                {/* Dynamic skills match list */}
                                {(() => {
                                  const skills = row.matchingSkills || (
                                    selectedJdId && selectedJdId !== "all" && jdSavedText
                                      ? calculateCandidateMatch(row, jdSavedText).matchingSkills
                                      : []
                                  );
                                  if (skills.length > 0) {
                                    return (
                                      <div className="flex flex-wrap gap-1 mt-2">
                                        {skills.slice(0, 5).map((s: string, i: number) => (
                                          <Badge key={`${s}-${i}`} className="bg-indigo-50 border-0 text-indigo-700 text-[9px] px-1.5 py-0 font-bold">
                                            {s}
                                          </Badge>
                                        ))}
                                        {skills.length > 5 && (
                                          <span className="text-[9px] text-slate-400 font-bold">+{skills.length - 5} more</span>
                                        )}
                                      </div>
                                    );
                                  }
                                  return null;
                                })()}
                              </div>

                              {/* Match score Badge */}
                              <div className="text-right">
                                <span className="text-[10px] text-muted-foreground uppercase tracking-widest font-black block mb-1">
                                  JD Match
                                </span>
                                {(() => {
                                  const matchInfo = jdIsActiveForScoring
                                    ? {
                                        score: Number(row.score) || 0,
                                        rationale: row.matchRationale,
                                        requiredCount: row.requiredCount,
                                        matchedCount: row.matchedCount,
                                        decision: row.matchDecision,
                                      }
                                    : null;
                                  const score = matchInfo?.score ?? getScore(row);
                                  const colorClass =
                                    score >= QUALIFIED_COVERAGE_PERCENT
                                      ? "bg-emerald-100 dark:bg-emerald-950/35 text-emerald-800 dark:text-emerald-300"
                                      : score >= 40
                                        ? "bg-amber-100 dark:bg-amber-950/35 text-amber-800 dark:text-amber-300"
                                        : "bg-rose-100 dark:bg-rose-950/35 text-rose-800 dark:text-rose-300";
                                  return (
                                    <>
                                      <Badge
                                        className={`border-0 font-extrabold text-xs px-3 py-1 ${colorClass}`}
                                        title={
                                          matchInfo?.rationale
                                            || (matchInfo?.requiredCount
                                            ? `${matchInfo.matchedCount}/${matchInfo.requiredCount} required JD skills`
                                            : undefined)
                                        }
                                      >
                                        {score}%
                                      </Badge>
                                      {matchInfo?.decision && (
                                        <span className="block text-[9px] font-bold uppercase tracking-wider text-slate-400 mt-1">
                                          {matchInfo.decision}
                                        </span>
                                      )}
                                    </>
                                  );
                                })()}
                              </div>
                            </div>

                            {/* Middle Row: Rationale Quote */}
                            <div className="bg-muted/50 border border-indigo-50/50 dark:border-slate-800/80 rounded-2xl p-4 text-xs text-muted-foreground font-medium leading-relaxed">
                              <strong className="text-slate-800 dark:text-slate-200">Rationale:</strong> {
                                jdIsActiveForScoring
                                  ? (row.matchRationale || (row.requiredCount
                                      ? `Matched ${row.matchedCount}/${row.requiredCount} required JD skills (${row.score}% recruiter fit).`
                                      : "No required JD skills to score against."))
                                  : (row.report?.jdMatchRationale || "Matches profile requirements.")
                              }
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                              
                              {/* Interview completion badge */}
                              <div className="flex flex-wrap gap-2 items-center">
                                {isInterviewComplete ? (
                                  <Badge className="bg-emerald-500 text-white font-bold shadow-sm shadow-emerald-500/25">
                                    Interview Completed
                                  </Badge>
                                ) : (
                                  <Badge className="bg-red-500 text-white border-0 font-bold shadow-sm shadow-red-500/25">
                                    Interview Pending
                                  </Badge>
                                )}
                                {row.report?.proctoring?.autoSubmitted && (
                                  <Badge className="bg-rose-100 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-900/40 font-bold text-xs shadow-sm">
                                    🚨 Auto-Submitted (Integrity Lock)
                                  </Badge>
                                )}
                                {!row.report?.proctoring?.autoSubmitted && (row.report?.proctoring?.warningCount ?? 0) > 0 && (
                                  <Badge className="bg-amber-100 dark:bg-amber-955/50 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-900/40 font-bold text-xs shadow-sm">
                                    ⚠️ {row.report.proctoring.warningCount} Warnings
                                  </Badge>
                                )}
                              </div>

                              {/* Action Buttons */}
                              <div className="flex flex-wrap items-center gap-2">
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => handleShowDetails(row)}
                                  className="h-8 text-[11px] font-bold border-indigo-100 text-indigo-600 hover:bg-indigo-50 rounded-xl"
                                >
                                  <Eye className="w-3 h-3 mr-1" /> Details
                                </Button>

                                {getSuitability(row) === "suitable" && (
                                  <Button
                                    size="sm"
                                    disabled={actionLoading === row.id || isInterviewComplete}
                                    onClick={() => handleSendInvite(row)}
                                    className="h-8 text-[11px] font-bold bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl flex items-center gap-1 shadow-sm transition-all"
                                  >
                                    {actionLoading === row.id ? (
                                      <>
                                        <Loader2 className="w-3.5 h-3.5 animate-spin" /> Dispatching...
                                      </>
                                    ) : (
                                      <>
                                        <Mail className="w-3.5 h-3.5" /> Send Invite Mail
                                      </>
                                    )}
                                  </Button>
                                )}

                                {getSuitability(row) === "suitable" && !isInterviewComplete && hasSentInvite && (
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    disabled={actionLoading === `reset-password-${row.id}`}
                                    onClick={() => handleResetCandidatePassword(row)}
                                    className="h-8 text-[11px] font-bold border-indigo-100 text-indigo-600 hover:bg-indigo-50 rounded-xl flex items-center gap-1"
                                  >
                                    {actionLoading === `reset-password-${row.id}` ? (
                                      <>
                                        <Loader2 className="w-3.5 h-3.5 animate-spin" /> Resetting...
                                      </>
                                    ) : (
                                      <>
                                        <KeyRound className="w-3.5 h-3.5" /> Reset Password
                                      </>
                                    )}
                                  </Button>
                                )}

                                {isInterviewComplete && (
                                  <Link href={`/admin/resumes/${row.id}`}>
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      className="h-8 text-[11px] font-bold border-indigo-100 text-indigo-600 hover:bg-indigo-50 rounded-xl"
                                    >
                                      <ClipboardList className="w-3 h-3 mr-1" /> Review Answers
                                    </Button>
                                  </Link>
                                )}

                                <Button
                                  size="sm"
                                  variant="outline"
                                  disabled={actionLoading === row.id}
                                  onClick={() => handleOverrideSuitability(row.id, getSuitability(row))}
                                  className="h-8 text-[11px] font-bold border-indigo-100 text-indigo-600 hover:bg-indigo-50 rounded-xl"
                                >
                                  {getSuitability(row) === "suitable" ? "Mark Unsuitable" : "Mark Suitable"}
                                </Button>

                                {isInterviewComplete && (
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    disabled={actionLoading === row.id}
                                    onClick={() => handleResetSessionClick(row)}
                                    className="h-8 text-[11px] font-bold border-amber-200 text-amber-700 hover:bg-amber-50 rounded-xl"
                                  >
                                    <RefreshCcw className="w-3 h-3 mr-1" /> Reset Test
                                  </Button>
                                )}

                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => handleDownloadCV(row.id, row.filename)}
                                  className="h-8 px-2 border-indigo-100 text-indigo-600 hover:bg-indigo-50 rounded-xl"
                                  title="Download CV"
                                >
                                  <Download className="w-3.5 h-3.5" />
                                </Button>

                                <Button
                                  size="sm"
                                  variant="destructive"
                                  disabled={actionLoading === row.id}
                                  onClick={() => handleDeleteRecordClick(row.id)}
                                  className="h-8 px-2 rounded-xl text-white hover:bg-red-700"
                                  title="Delete Candidate Record"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </Button>
                              </div>

                            </div>
                          </div>
                        </Card>
                      );
                    })}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </Card>

        {activeTab === "candidate-analytics" && (
          <section className="space-y-5" aria-label="Candidate analytics dashboard">
            <Card className="p-5 border-border bg-card shadow-sm">
              <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(240px,360px)] md:items-end">
                <div className="space-y-2">
                  <label htmlFor="candidate-analytics-search" className="text-xs font-bold text-muted-foreground">
                    Search candidates
                  </label>
                  <input
                    id="candidate-analytics-search"
                    type="search"
                    value={candidateAnalyticsSearch}
                    onFocus={() => setCandidateAnalyticsResultsOpen(true)}
                    onChange={(event) => {
                      setCandidateAnalyticsSearch(event.target.value);
                      setCandidateAnalyticsResultsOpen(true);
                    }}
                    placeholder="Search by name, email, resume, or skill"
                    className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-foreground outline-none focus:ring-2 focus:ring-primary/30"
                  />
                  {candidateAnalyticsResultsOpen && (
                  <div className="overflow-hidden rounded-lg border border-border/70">
                    <div className="flex items-center justify-between border-b border-border/70 bg-muted/40 px-3 py-1.5">
                      <span className="text-[11px] font-semibold text-muted-foreground">Matching candidates</span>
                      <button
                        type="button"
                        onClick={() => setCandidateAnalyticsResultsOpen(false)}
                        aria-label="Close candidate search results"
                        title="Close search results"
                        className="inline-flex h-6 w-6 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <div className="max-h-36 overflow-y-auto" role="listbox" aria-label="Matching candidates">
                    {analyticsCandidates.slice(0, 6).map((candidate) => {
                      const candidateId = String(candidate.id);
                      const isSelected = analyticsCandidate?.id === candidate.id;
                      const candidateName = candidate.parsed?.personal?.fullName || candidate.filename || "Unnamed candidate";
                      return (
                        <button
                          key={candidateId}
                          type="button"
                          role="option"
                          aria-selected={isSelected}
                          onClick={() => setCandidateAnalyticsCandidateId(candidateId)}
                          className={`flex w-full items-center justify-between gap-3 border-b border-border/60 px-3 py-2 text-left last:border-0 ${isSelected ? "bg-primary/10" : "hover:bg-muted/60"}`}
                        >
                          <span className="min-w-0">
                            <span className="block truncate text-sm font-semibold text-foreground">{candidateName}</span>
                            <span className="block truncate text-xs text-muted-foreground">{candidate.parsed?.personal?.email || candidate.filename || "Resume profile"}</span>
                          </span>
                          {isSelected && <span className="shrink-0 text-xs font-semibold text-primary">Selected</span>}
                        </button>
                      );
                    })}
                    {analyticsCandidates.length === 0 && (
                      <p className="px-3 py-4 text-sm text-muted-foreground">No candidates match this search.</p>
                    )}
                  </div>
                  </div>
                  )}
                </div>
                <div className="space-y-2">
                  <label htmlFor="candidate-analytics-role" className="text-xs font-bold text-muted-foreground">Target role</label>
                  <select
                    id="candidate-analytics-role"
                    value={analyticsJd?.id || ""}
                    onChange={(event) => setCandidateAnalyticsJdId(event.target.value)}
                    className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-foreground"
                    disabled={jds.length === 0}
                  >
                    {jds.length === 0 ? (
                      <option value="">No job descriptions available</option>
                    ) : jds.map((jd) => (
                      <option key={jd.id} value={jd.id}>
                        {jd.fileName || extractJobTitleFromJd(jd.jdText || "", "Untitled role")}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </Card>

            {analyticsCandidate ? (
              <>
                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
                  {[
                    { label: "Skills match", value: analyticsMatch ? `${analyticsMatch.score}%` : "—", detail: analyticsMatch ? `${analyticsMatch.matchedCount} of ${analyticsMatch.requiredCount} role skills matched` : "Select a role with skill criteria" },
                    { label: "Experience", value: `${analyticsExperienceYears.toFixed(1)} yrs`, detail: analyticsExpectedYears ? `Role target: ${analyticsExpectedYears}+ yrs` : "Role does not specify years" },
                    { label: "Certifications", value: String(analyticsCertifications.length), detail: analyticsRequiresCertification ? "Certification requested by role" : "No certification requirement stated" },
                    { label: "Projects", value: String(analyticsProjects.length), detail: analyticsRequiresProjects ? "Projects requested by role" : "No project requirement stated" },
                    { label: "Assessment", value: analyticsHasAssessment ? `${Math.round(analyticsAssessment)}%` : "—", detail: analyticsHasAssessment ? "Existing resume assessment score" : "No assessment score recorded" },
                  ].map((metric) => (
                    <Card key={metric.label} className="p-4 border-border bg-card shadow-sm">
                      <p className="text-xs font-semibold text-muted-foreground">{metric.label}</p>
                      <p className="mt-1 text-2xl font-bold text-foreground">{metric.value}</p>
                      <p className="mt-1 text-[11px] leading-snug text-muted-foreground">{metric.detail}</p>
                    </Card>
                  ))}
                </div>

                <Card className="p-5 border-border bg-card shadow-sm">
                  <div className="mb-4">
                    <h2 className="text-base font-bold text-foreground">Candidate vs role expectations</h2>
                    <p className="mt-1 text-xs text-muted-foreground">Percentages compare resume evidence with requirements stated in the selected job description. Unspecified criteria are omitted.</p>
                  </div>
                  {analyticsComparison.length ? (
                    <div className="h-[320px] w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={analyticsComparison} margin={{ top: 12, right: 20, bottom: 8, left: 8 }} barCategoryGap="28%" barGap={5}>
                          <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                          <XAxis dataKey="dimension" tick={{ fill: "var(--foreground)", fontSize: 12 }} tickLine={false} axisLine={{ stroke: "var(--border)" }} />
                          <YAxis type="number" domain={[0, 100]} unit="%" tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} axisLine={false} />
                          <Tooltip formatter={(value) => [`${Number(value).toFixed(0)}%`, ""]} contentStyle={{ background: "var(--card)", borderColor: "var(--border)", borderRadius: 8, color: "var(--foreground)" }} />
                          <Legend
                            verticalAlign="top"
                            align="right"
                            wrapperStyle={{ paddingBottom: 14, fontSize: 12 }}
                            formatter={(value) => <span className="font-semibold text-foreground">{value}</span>}
                          />
                          <Bar dataKey="candidate" name="Candidate Performance" fill="#0f766e" barSize={32} radius={[8, 8, 0, 0]} />
                          <Bar dataKey="roleTarget" name="Expected Performance" fill="#d97706" barSize={32} radius={[8, 8, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  ) : (
                    <p className="py-12 text-center text-sm text-muted-foreground">Choose a role with available requirements or assessment data to compare.</p>
                  )}
                </Card>

                {analyticsMatch?.skillBreakdown?.length ? (
                  <Card className="p-5 border-border bg-card shadow-sm">
                    <h2 className="mb-3 text-base font-bold text-foreground">Role skill evidence</h2>
                    <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
                      {analyticsMatch.skillBreakdown.map((skill) => (
                        <div key={skill.skill} className="flex items-center justify-between gap-3 rounded-lg border border-border/70 px-3 py-2">
                          <span className="truncate text-sm font-medium text-foreground">{skill.skill}</span>
                          <span className="shrink-0 text-xs font-semibold text-muted-foreground">{Math.round(skill.credit * 100)}% match</span>
                        </div>
                      ))}
                    </div>
                  </Card>
                ) : null}
              </>
            ) : (
              <Card className="p-10 text-center text-sm text-muted-foreground">No candidate profiles are available for analytics.</Card>
            )}
          </section>
        )}

        {activeProfileTab && (
          <Card className="admin-profile-view">
            <div className="admin-profile-view-heading">
              <span className="admin-profile-view-icon">
                <FontAwesomeIcon icon={activeProfileTab.icon} aria-hidden="true" />
              </span>
              <div>
                <p className="admin-view-eyebrow">Admin Profile</p>
                <h2>{activeProfileTab.label}</h2>
              </div>
            </div>
            {activeProfileTab.id === "profile-org-chart" ? (
              <div className="admin-org-chart" aria-label="Administrator organization chart">
                <div className="admin-org-chart-node admin-org-chart-current">
                  <FontAwesomeIcon icon={faCircleUser} aria-hidden="true" />
                  <span>{adminEmail || "Signed-in administrator"}</span>
                  <small>{isSuperAdmin ? "Super Admin" : "Admin"}</small>
                </div>
                <div className="admin-org-chart-connector" aria-hidden="true" />
                <div className="admin-org-chart-branches">
                  <div className="admin-org-chart-node">
                    <FontAwesomeIcon icon={faUserTie} aria-hidden="true" />
                    <span>Reporting Manager</span>
                    <small>Not provided</small>
                  </div>
                  <div className="admin-org-chart-node">
                    <FontAwesomeIcon icon={faUsers} aria-hidden="true" />
                    <span>Team / Department</span>
                    <small>Not provided</small>
                  </div>
                </div>
                <p className="admin-org-chart-note">
                  Reporting relationships are not available in the current administrator profile data.
                </p>
              </div>
            ) : (
              <dl className="admin-profile-detail">
                <dt>{activeProfileTab.label}</dt>
                <dd>{activeProfileTab.value}</dd>
              </dl>
            )}
          </Card>
        )}

        {/* Admin Controls Section */}
        {((adminPermissions.adminControls &&
          (activeTab === "ingestion" ||
            activeTab === "percentage" ||
            activeTab === "reset-candidate")) ||
          (canManagePortalConfig && activeTab === "portal-config")) && (
        <div className="mt-8 space-y-4">
          <div className="flex items-center gap-3 px-1">
            <div className="h-px flex-1 bg-gradient-to-r from-cyan-400 via-violet-500 to-fuchsia-400" />
            <span className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Admin Controls</span>
            <div className="h-px flex-1 bg-gradient-to-r from-fuchsia-400 via-violet-500 to-cyan-400" />
          </div>

          <div className="grid grid-cols-1 gap-6 items-stretch">
          {/* INGESTION PIPELINE CONTROL CARD */}
          <Card
            id="admin-control-ingestion"
            role="tabpanel"
            hidden={activeTab !== "ingestion"}
            style={{ display: activeTab === "ingestion" ? undefined : "none" }}
            className="p-5 border-indigo-150 dark:border-slate-800 shadow-md bg-card rounded-3xl relative overflow-hidden flex flex-col h-full"
          >
            <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-indigo-500 via-violet-500 to-fuchsia-500" />
            
            <div className="flex justify-between items-start gap-3 pb-4 border-b border-border mb-4">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-indigo-100 dark:bg-indigo-950/50 flex items-center justify-center shrink-0">
                  <Settings className="w-4 h-4 text-primary" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-black text-slate-855 dark:text-slate-100 leading-none">Ingestion Pipeline</h3>
                  <p className="text-[10px] text-slate-400 font-semibold mt-1">Folder-driven automation panel</p>
                </div>
              </div>
              <div className="flex flex-col items-end gap-1 shrink-0">
                <Badge
                  className={`border-0 font-extrabold uppercase tracking-wider text-[9px] px-2 py-0.5 ${
                    pipelineStatus.includes("Error")
                      ? "bg-rose-100 text-rose-800 dark:bg-rose-900/30 dark:text-rose-400"
                      : pipelineStatus.includes("Idle")
                        ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400"
                        : "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400 animate-pulse"
                  }`}
                  title={pipelineStatus}
                >
                  {pipelineStatus.includes("Error")
                    ? "Error"
                    : pipelineStatus.includes("Idle")
                      ? "Idle"
                      : "Scanning"}
                </Badge>
                <span className="max-w-[180px] text-right text-[9px] font-semibold leading-snug text-slate-400" title={pipelineStatus}>
                  {pipelineStatus}
                </span>
              </div>
            </div>

            {activityLogs.length > 0 && (
              <div className="mb-3 max-h-24 overflow-y-auto rounded-xl bg-slate-950 px-3 py-2 font-mono text-[10px] leading-4 text-slate-300">
                {activityLogs.slice(0, 6).map((line, index) => (
                  <div key={`${line}-${index}`}>{line}</div>
                ))}
              </div>
            )}

            <div className="space-y-4 flex-1 flex flex-col">
              {jds.length > 0 && (
                <div className="space-y-1.5">
                  <label className="block text-[10px] font-black text-slate-500 uppercase tracking-wider">
                    Active Requirement (JD / BR)
                  </label>
                  <div className="flex gap-2">
                    {canViewAllScreeningData ? (
                      <select
                        value={selectedSelectValue}
                        onChange={(e) => {
                          const val = e.target.value;
                          setSelectedJdId(val);
                          if (val === "all") {
                            setJdSavedText("");
                            setJdText("");
                          } else {
                            const firstJd = jds.find(j => (j.rmEmail || defaultRmEmail).toLowerCase().trim() === val.toLowerCase().trim());
                            if (firstJd) {
                              setJdSavedText(firstJd.jdText);
                              setJdText(firstJd.jdText);
                            } else {
                              setJdSavedText("");
                              setJdText("");
                            }
                          }
                        }}
                        className="w-0 flex-1 min-w-0 rounded-xl border border-border bg-slate-50/50 dark:bg-slate-950 p-2 text-[11px] font-bold text-slate-755 dark:text-slate-200 outline-none focus:ring-2 focus:ring-indigo-200 truncate"
                      >
                        <option value="all">📁 All Job Descriptions (View All Candidates)</option>
                        {(() => {
                          const seenEmails = new Set();
                          return jds.reduce((acc: any[], j) => {
                            const email = (j.rmEmail || defaultRmEmail).toLowerCase().trim();
                            if (email !== defaultRmEmail && !seenEmails.has(email)) {
                              seenEmails.add(email);
                              acc.push(
                                <option key={email} value={email} title={email}>
                                  {email}
                                </option>
                              );
                            }
                            return acc;
                          }, []);
                        })()}
                      </select>
                    ) : (
                      <div className="flex-1 min-w-0 rounded-lg border border-border bg-slate-50/50 dark:bg-slate-950 px-2.5 py-2 text-[10px] font-bold text-slate-755 dark:text-slate-200 truncate select-none cursor-default">
                        {adminEmail}
                      </div>
                    )}
                    {selectedJdId && selectedJdId !== "all" && canViewAllScreeningData && (
                      <Button
                        variant="ghost"
                        onClick={() => handleDeleteJd(selectedJdId)}
                        className="h-8 w-8 p-0 hover:bg-rose-50 text-rose-500 hover:text-rose-600 rounded-lg flex items-center justify-center border border-rose-100 dark:border-slate-800"
                        title="Delete this Job Description"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    )}
                  </div>
                </div>
              )}

              <div className="space-y-2">
                <div>
                  <label className="block text-[10px] font-black text-slate-500 uppercase tracking-wider">
                    Automated Folder Scanning
                  </label>
                  <p className="text-[9px] text-slate-400 font-medium mt-0.5">
                    {isCloudDocsIngest
                      ? "Scans the uploaded documents and refreshes dashboard data"
                      : "Scans local /docs folders and refreshes dashboard data"}
                  </p>
                  {isCloudDocsIngest && (
                    <Badge className="mt-1 border-0 text-[8px] px-1.5 py-0 font-bold bg-sky-100 text-sky-800 dark:bg-sky-950/40 dark:text-sky-300">
                      Cloud storage mode
                    </Badge>
                  )}
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <Button
                    variant="outline"
                    disabled={refreshingType !== null}
                    onClick={() => handleRefresh("requirements")}
                    className="flex flex-col items-center justify-center px-1.5 py-2 h-auto rounded-xl border-border hover:bg-indigo-50/30 dark:hover:bg-slate-950/40 gap-0.5 text-center group transition-all duration-200 disabled:opacity-60"
                  >
                    {refreshingType === "requirements" ? (
                      <Loader2 className="w-3.5 h-3.5 text-primary animate-spin" />
                    ) : (
                      <ClipboardList className="w-3.5 h-3.5 text-primary group-hover:scale-110 transition duration-200" />
                    )}
                    <span className="text-[9px] font-extrabold text-slate-855 dark:text-slate-200">Scan & Refresh Requirements</span>
                    <span className="text-[7px] text-slate-400 font-semibold uppercase">/docs/BR & JD</span>
                  </Button>
                  <Button
                    variant="outline"
                    disabled={refreshingType !== null}
                    onClick={() => handleRefresh("candidates")}
                    className="flex flex-col items-center justify-center px-1.5 py-2 h-auto rounded-xl border-border hover:bg-indigo-50/30 dark:hover:bg-slate-950/40 gap-0.5 text-center group transition-all duration-200 disabled:opacity-60"
                  >
                    {refreshingType === "candidates" ? (
                      <Loader2 className="w-3.5 h-3.5 text-primary animate-spin" />
                    ) : (
                      <FileText className="w-3.5 h-3.5 text-primary group-hover:scale-110 transition duration-200" />
                    )}
                    <span className="text-[9px] font-extrabold text-slate-855 dark:text-slate-200">Scan & Refresh Candidates</span>
                    <span className="text-[7px] text-slate-400 font-semibold uppercase">/docs/Resumes</span>
                  </Button>
                  <Button
                    variant="outline"
                    disabled={refreshingType !== null}
                    onClick={() => handleRefresh("employees")}
                    className="flex flex-col items-center justify-center px-1.5 py-2 h-auto rounded-xl border-border hover:bg-indigo-50/30 dark:hover:bg-slate-950/40 gap-0.5 text-center group transition-all duration-200 disabled:opacity-60"
                  >
                    {refreshingType === "employees" ? (
                      <Loader2 className="w-3.5 h-3.5 text-primary animate-spin" />
                    ) : (
                      <Users className="w-3.5 h-3.5 text-primary group-hover:scale-110 transition duration-200" />
                    )}
                    <span className="text-[9px] font-extrabold text-slate-855 dark:text-slate-200">Scan & Refresh Employees</span>
                    <span className="text-[7px] text-slate-400 font-semibold uppercase">/docs/Corp Pool</span>
                  </Button>
                  <Button
                    variant="outline"
                    disabled={refreshingType !== null}
                    onClick={() => handleRefresh("interviews")}
                    className="flex flex-col items-center justify-center px-1.5 py-2 h-auto rounded-xl border-border hover:bg-indigo-50/30 dark:hover:bg-slate-950/40 gap-0.5 text-center group transition-all duration-200 disabled:opacity-60"
                  >
                    {refreshingType === "interviews" ? (
                      <Loader2 className="w-3.5 h-3.5 text-primary animate-spin" />
                    ) : (
                      <Video className="w-3.5 h-3.5 text-primary group-hover:scale-110 transition duration-200" />
                    )}
                    <span className="text-[9px] font-extrabold text-slate-855 dark:text-slate-200">Sync & Refresh Interviews</span>
                    <span className="text-[7px] text-slate-400 font-semibold uppercase">Database & CSV</span>
                  </Button>
                  <Button
                    variant="outline"
                    disabled={refreshingType !== null}
                    onClick={() => handleRefresh("employees")}
                    className="flex flex-col items-center justify-center px-1.5 py-2 h-auto rounded-xl border-border hover:bg-indigo-50/30 dark:hover:bg-slate-950/40 gap-0.5 text-center group transition-all duration-200 disabled:opacity-60"
                  >
                    {refreshingType === "employees" ? (
                      <Loader2 className="w-3.5 h-3.5 text-primary animate-spin" />
                    ) : (
                      <RefreshCcw className="w-3.5 h-3.5 text-primary group-hover:scale-110 transition duration-200" />
                    )}
                    <span className="text-[9px] font-extrabold text-slate-855 dark:text-slate-200">Scan & Refresh Portal</span>
                    <span className="text-[7px] text-slate-400 font-semibold uppercase">Mapping & live tests</span>
                  </Button>
                  <Button
                    variant="outline"
                    disabled={refreshingType !== null}
                    onClick={() => handleRefresh("all")}
                    className="flex flex-col items-center justify-center px-1.5 py-2 h-auto rounded-xl border-border hover:bg-indigo-50/30 dark:hover:bg-slate-950/40 gap-0.5 text-center group transition-all duration-200 disabled:opacity-60"
                  >
                    {refreshingType === "all" ? (
                      <Loader2 className="w-3.5 h-3.5 text-primary animate-spin" />
                    ) : (
                      <Layers className="w-3.5 h-3.5 text-primary group-hover:scale-110 transition duration-200" />
                    )}
                    <span className="text-[9px] font-extrabold text-slate-855 dark:text-slate-200">Scan & Refresh All</span>
                    <span className="text-[7px] text-slate-400 font-semibold uppercase">All sources + outbox</span>
                  </Button>
                </div>
              </div>

              <div className="space-y-2 mt-auto pt-1">
                <label className="block text-[10px] font-black text-slate-500 uppercase tracking-wider">
                  Unified File Upload
                </label>
                <select
                  value={uploadCategory === "interview" ? "employee" : uploadCategory}
                  onChange={(e) => setUploadCategory(e.target.value)}
                  className="w-full rounded-xl border border-border bg-slate-50/50 dark:bg-slate-950 p-2 text-[11px] font-bold text-slate-755 dark:text-slate-200 outline-none focus:ring-2 focus:ring-indigo-200 truncate"
                >
                  <option value="resume">📄 Candidate Resume</option>
                  <option value="jd">💼 Job Description (JD)</option>
                  <option value="br">📊 Business Requirement (BR)</option>
                  <option value="employee">👥 Corp Pool</option>
                  <option value="portal-mapping">🗂️ Portal Mapping</option>
                </select>

                <div
                  onClick={() => unifiedFileInputRef.current?.click()}
                  onDragOver={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                  }}
                  onDrop={async (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    const file = e.dataTransfer.files?.[0];
                    if (file) await ingestUnifiedFile(file);
                  }}
                  className="border-2 border-dashed border-border hover:border-indigo-400/50 dark:hover:border-slate-600 bg-slate-50/30 dark:bg-slate-950/30 hover:bg-indigo-50/10 dark:hover:bg-slate-900/20 rounded-xl p-4 text-center cursor-pointer transition-all duration-200 flex flex-col items-center justify-center gap-1 group min-h-[88px]"
                >
                  <Upload className="w-5 h-5 text-primary group-hover:scale-110 transition-transform duration-200" />
                  <span className="text-[10px] font-bold text-slate-750 dark:text-slate-250">Click or drop a file to upload</span>
                  <span className="text-[9px] text-slate-400 font-semibold leading-snug">
                    {uploadCategory === 'resume' && "Resumes, or drop a Corp Pool Excel/CSV to send it straight to Corp Pool"}
                    {uploadCategory === 'jd' && "Accepts Word, PDF, TXT, or HTML. Converts JD → BR row in BR_RawData 3.xlsx & saves to backend"}
                    {uploadCategory === 'br' && "Appends BR rows into BR_RawData 3.xlsx & saves to backend"}
                    {uploadCategory === 'employee' && "Excel/CSV lists and resumes are added to Corp Pool. Deleted employees never come back."}
                    {uploadCategory === 'portal-mapping' && "Stores Resource_Question_Mapping.xlsx in shared docs. Does not upload credential workbooks."}
                  </span>
                  <input
                    type="file"
                    ref={unifiedFileInputRef}
                    onChange={handleUnifiedUpload}
                    className="hidden"
                    accept={
                      uploadCategory === 'resume' ? acceptTypes('pdf', 'word', 'zip', 'csv', 'xlsx', 'xls') :
                      uploadCategory === 'jd' ? acceptTypes('pdf', 'word', 'txt', 'html') :
                      uploadCategory === 'br' ? acceptTypes('xlsx', 'csv') :
                      uploadCategory === 'portal-mapping' ? acceptTypes('xlsx', 'xls') :
                      acceptTypes('csv', 'xlsx', 'xls', 'pdf', 'word', 'zip')
                    }
                  />
                </div>
              </div>
            </div>
          </Card>

          <div
            className="flex flex-col gap-4 h-full"
            style={{
              display:
                activeTab === "percentage" ||
                activeTab === "reset-candidate" ||
                activeTab === "portal-config"
                  ? undefined
                  : "none",
            }}
          >
          {/* PERCENTAGE MATCHING */}
          <Card
            id="admin-control-percentage"
            role="tabpanel"
            hidden={activeTab !== "percentage"}
            style={{ display: activeTab === "percentage" ? undefined : "none" }}
            className="p-5 border-border shadow-md bg-card rounded-3xl relative overflow-hidden"
          >
            <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-cyan-500 to-indigo-500" />

            <div className="flex items-center gap-2.5 pb-4 border-b border-border mb-4">
              <div className="w-9 h-9 rounded-xl bg-cyan-100 dark:bg-cyan-950/40 flex items-center justify-center shrink-0">
                <Percent className="w-4 h-4 text-cyan-700 dark:text-cyan-400" />
              </div>
              <div>
                <h3 className="text-sm font-black text-slate-855 dark:text-slate-100 leading-none">Percentage matching</h3>
                <p className="text-[10px] text-slate-400 font-semibold mt-1">
                  Upload one or more JD/BR vs Corp Pool score files. Bucket counts are taken from each file’s Match Score column. Demand is left blank.
                </p>
              </div>
            </div>

            <div className="flex gap-2">
              <select
                aria-label="Log export format"
                value={logsExportFormat}
                onChange={(e) => setLogsExportFormat(e.target.value)}
                className="h-8 rounded-xl border border-border bg-background px-2 text-[10px] font-bold"
              >
                <option value="csv">CSV</option>
                <option value="xlsx">Excel</option>
                <option value="json">JSON</option>
              </select>
              <Button
                onClick={() => matchScoreInputRef.current?.click()}
                disabled={isImportingMatchScores}
                className="w-full h-10 bg-gradient-to-r from-cyan-600 to-indigo-600 hover:from-cyan-700 hover:to-indigo-700 text-white rounded-xl font-bold shadow-md shadow-indigo-500/20 flex items-center justify-center gap-2 text-xs"
              >
                {isImportingMatchScores ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Upload className="w-3.5 h-3.5" />
                )}
                {isImportingMatchScores ? "Uploading…" : "Upload"}
              </Button>
              <input
                type="file"
                ref={matchScoreInputRef}
                className="hidden"
                multiple
                accept={acceptTypes('xlsx', 'xls', 'csv')}
                onChange={(e) => {
                  const files = Array.from(e.target.files || []);
                  if (files.length) void handleUploadMatchScores(files);
                }}
              />
            </div>
          </Card>

          <div
            className={`grid grid-cols-1 ${canManagePortalConfig ? "sm:grid-cols-2" : ""} gap-4 flex-1 items-stretch`}
            style={{
              display:
                activeTab === "reset-candidate" || activeTab === "portal-config"
                  ? undefined
                  : "none",
            }}
          >
          {/* RESET CANDIDATE SESSION CARD */}
          <Card
            hidden={activeTab !== "reset-candidate"}
            style={{ display: activeTab === "reset-candidate" ? undefined : "none" }}
            className="p-5 border-border shadow-md bg-card rounded-3xl relative overflow-hidden flex flex-col"
          >
            <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-amber-500 to-orange-500" />

            <div className="flex items-center gap-2.5 pb-4 border-b border-border mb-4">
              <div className="w-9 h-9 rounded-xl bg-amber-100 dark:bg-amber-950/40 flex items-center justify-center shrink-0">
                <RefreshCcw className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              </div>
              <div>
                <h3 className="text-sm font-black text-slate-855 dark:text-slate-100 leading-none">Reset Candidate</h3>
                <p className="text-[10px] text-slate-400 font-semibold mt-1">Clear interview progress for a candidate</p>
              </div>
            </div>

            <div className="space-y-4 flex-1 flex flex-col">
              <div className="space-y-2">
                <label className="block text-[10px] font-black text-slate-500 uppercase tracking-wider">
                  Candidate Email Address
                </label>
                <p className="text-[10px] text-slate-500 font-semibold leading-relaxed">
                  Enter the candidate&apos;s email to reset their interview progress and allow them to take the evaluation again.
                </p>
                <input
                  type="email"
                  placeholder="e.g. candidate@domain.com"
                  value={resetEmailInput}
                  onChange={(e) => setResetEmailInput(e.target.value)}
                  className="w-full rounded-xl border border-border bg-slate-50/50 dark:bg-slate-950 px-3 py-2.5 text-xs font-bold text-slate-700 dark:text-slate-200 outline-none focus:ring-2 focus:ring-amber-200/50"
                />
              </div>

              <Button
                onClick={handleResetEmailSessionClick}
                disabled={isResettingEmail || !resetEmailInput.trim()}
                className="w-full h-10 bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-700 hover:to-orange-700 text-white rounded-xl font-bold shadow-md shadow-orange-500/20 flex items-center justify-center gap-2 text-xs mt-auto"
              >
                {isResettingEmail ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" /> Resetting Session…
                  </>
                ) : (
                  "Reset Test Session"
                )}
              </Button>
            </div>
          </Card>

          {/* PORTAL TAB CONFIGURATION CARD */}
          {canManagePortalConfig && (
          <Card
            id="admin-control-portal-config"
            role="tabpanel"
            hidden={activeTab !== "portal-config"}
            style={{ display: activeTab === "portal-config" ? undefined : "none" }}
            className="p-5 border-border shadow-md bg-card rounded-3xl relative overflow-hidden flex flex-col"
          >
            <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-violet-500 to-indigo-500" />

            <div className="flex items-center gap-2.5 pb-4 border-b border-border mb-4">
              <div className="w-9 h-9 rounded-xl bg-violet-100 dark:bg-indigo-950/50 flex items-center justify-center shrink-0">
                <Settings className="w-4 h-4 text-violet-600 dark:text-violet-400" />
              </div>
              <div>
                <h3 className="text-sm font-black text-slate-855 dark:text-slate-100 leading-none">Portal Config</h3>
                <p className="text-[10px] text-slate-400 font-semibold mt-1">Employee portal feature toggles</p>
              </div>
            </div>

            <div className="space-y-3 flex-1 flex flex-col justify-center">
              <div className="flex items-center justify-between gap-3 p-3 border border-slate-100 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-950/30 rounded-xl">
                <div className="space-y-0.5 min-w-0">
                  <div className="text-xs font-bold text-foreground">System Logs Viewer</div>
                  <div className="text-[9px] text-slate-400 font-medium leading-snug">Show logging panel at the bottom of this page</div>
                </div>
                <Button
                  onClick={() => handleTogglePortalSetting("showSystemLogsViewer")}
                  disabled={isUpdatingSettings}
                  size="sm"
                  className={`h-7 px-3 text-[10px] font-black rounded-lg border shrink-0 ${
                    portalSettings.showSystemLogsViewer
                      ? "bg-emerald-500 hover:bg-emerald-600 text-white border-emerald-500"
                      : "bg-secondary hover:bg-slate-200 text-slate-500 border-slate-200 dark:border-slate-700"
                  }`}
                >
                  {portalSettings.showSystemLogsViewer ? "ENABLED" : "DISABLED"}
                </Button>
              </div>
              <div className="flex items-center justify-between gap-3 p-3 border border-slate-100 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-950/30 rounded-xl">
                <div className="space-y-0.5 min-w-0">
                  <div className="text-xs font-bold text-foreground">Admin Panel Access</div>
                  <div className="text-[9px] text-slate-400 font-medium leading-snug">Add admin emails and tick what each one can see</div>
                </div>
                <Button
                  onClick={() => setShowAccessManager(true)}
                  size="sm"
                  className="h-7 px-3 text-[10px] font-black rounded-lg border shrink-0 bg-violet-600 hover:bg-violet-700 text-white border-violet-600"
                >
                  MANAGE
                </Button>
              </div>
              <div className="flex items-center justify-between gap-3 p-3 border border-slate-100 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-950/30 rounded-xl">
                <div className="space-y-0.5 min-w-0">
                  <div className="text-xs font-bold text-foreground">Employee Accounts & Questions</div>
                  <div className="text-[9px] text-slate-400 font-medium leading-snug">Configure question banks, add employees, or bulk upload a roster</div>
                </div>
                <Button
                  onClick={() => setShowEmployeePortalManager(true)}
                  size="sm"
                  className="h-7 px-3 text-[10px] font-black rounded-lg border shrink-0 bg-violet-600 hover:bg-violet-700 text-white border-violet-600"
                >
                  MANAGE
                </Button>
              </div>
            </div>
          </Card>
          )}
          </div>
          </div>
          </div>
        </div>
        )}

        {/* System Logs Section */}
        {((activeTab === "logs" && portalSettings.showSystemLogsViewer) || activeTab === "system-logs") && adminPermissions.systemLogs && (
        <Card className="p-6 border-indigo-150 dark:border-slate-800 shadow-md bg-card rounded-3xl relative overflow-hidden mt-8">
          <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-indigo-500 via-violet-500 to-fuchsia-500" />
          
          <div className="space-y-4">
            {/* Header/Actions row */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-2 border-b border-border shrink-0">
              <div>
                <h3 className="text-sm font-black text-slate-855 dark:text-slate-100 leading-none">System Logs & Ingestion Pipeline Viewer</h3>
                <p className="text-[10px] text-slate-400 font-semibold mt-1">
                  Sign-ins, admin actions, employee tests, candidate interviews, emails, and ingestion scans. Use Ingestion pipeline to see folder scans and uploads.
                  {systemLogsTotal > systemLogs.length ? ` · showing the newest ${systemLogs.length} of ${systemLogsTotal}` : ""}
                </p>
              </div>
              
              <div className="flex gap-2">
                <Button
                  onClick={handleDownloadSystemLogs}
                  variant="outline"
                  size="sm"
                  className="rounded-xl border-border text-primary hover:bg-secondary gap-1.5 font-bold text-[10px] h-8"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download Logs
                </Button>
                <Button
                  onClick={handleClearSystemLogs}
                  variant="outline"
                  size="sm"
                  className="rounded-xl border-rose-100 dark:border-slate-800 text-rose-600 hover:bg-rose-50 dark:hover:bg-slate-850 gap-1.5 font-bold text-[10px] h-8"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Clear Logs
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {[
                ["Requests", logMetrics.totalRequests],
                ["Successful", logMetrics.successfulRequests],
                ["Failed", logMetrics.failedRequests],
                ["Slow APIs", logMetrics.slowApis],
                ["DB errors", logMetrics.databaseErrors],
                ["AI errors", logMetrics.aiServiceErrors],
                ["Security events", logMetrics.securityEvents],
                ["Active users", logMetrics.activeUsers],
              ].map(([label, value]) => (
                <div key={label} className="rounded-xl border border-border bg-muted/30 px-3 py-2">
                  <p className="text-[9px] font-bold uppercase text-muted-foreground">{label}</p>
                  <p className="text-sm font-black text-foreground">{Number(value || 0).toLocaleString()}</p>
                </div>
              ))}
            </div>

            {/* Filters Row */}
            <div className="flex flex-col gap-3 shrink-0">
              <div className="w-full sm:flex-1 relative">
                <input
                  type="text"
                  placeholder="Search log activity & details..."
                  value={logsSearch}
                  onChange={(e) => setLogsSearch(e.target.value)}
                  className="w-full rounded-xl border border-border bg-slate-50/50 dark:bg-slate-950 p-2 pr-8 text-xs font-semibold text-slate-700 dark:text-slate-200 outline-none focus:ring-2 focus:ring-indigo-200"
                />
                {logsSearch && (
                  <button
                    type="button"
                    onClick={() => setLogsSearch("")}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                    aria-label="Clear log search"
                    title="Clear search"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
              <div className="grid grid-cols-2 lg:grid-cols-5 gap-2">
                <select
                  value={logsModuleFilter}
                  onChange={(e) => setLogsModuleFilter(e.target.value)}
                  className="flex-1 sm:flex-none rounded-xl border border-border bg-slate-50/50 dark:bg-slate-950 px-3 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 outline-none focus:ring-2 focus:ring-indigo-200"
                >
                  <option value="all">📂 All Modules</option>
                  <option value="candidate-processing">📄 Candidates</option>
                  <option value="requirements">💼 Requirements</option>
                  <option value="employee">👥 Employee Pool</option>
                  <option value="interview">📝 Interviews Sync</option>
                  <option value="email">✉️ Emails outbox</option>
                  <option value="ingestion">📥 Ingestion pipeline</option>
                  <option value="auth">🔐 Sign-in</option>
                  <option value="audit">🛡️ Admin actions</option>
                  <option value="error">⚠️ System Errors</option>
                  <option value="http">🌐 API Requests</option>
                  <option value="database">🗄️ Database</option>
                  <option value="ai">✨ AI Service</option>
                  <option value="security">🔒 Security</option>
                </select>

                <select
                  value={logsStatusFilter}
                  onChange={(e) => setLogsStatusFilter(e.target.value)}
                  className="flex-1 sm:flex-none rounded-xl border border-border bg-slate-50/50 dark:bg-slate-950 px-3 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 outline-none focus:ring-2 focus:ring-indigo-200"
                >
                  <option value="all">🔄 All Statuses</option>
                  <option value="success">✅ Success</option>
                  <option value="failed">❌ Failed</option>
                  <option value="warning">⚠️ Warning</option>
                </select>
                <select
                  value={logsLevelFilter}
                  onChange={(e) => setLogsLevelFilter(e.target.value)}
                  aria-label="Filter logs by level"
                  className="rounded-xl border border-border bg-slate-50/50 dark:bg-slate-950 px-3 py-2 text-xs font-bold text-slate-700 dark:text-slate-200"
                >
                  <option value="all">All levels</option>
                  <option value="DEBUG">Debug</option>
                  <option value="INFO">Info</option>
                  <option value="WARNING">Warning</option>
                  <option value="ERROR">Error</option>
                  <option value="CRITICAL">Critical</option>
                </select>
                <div className="relative min-w-0">
                  <input
                    type="search"
                    placeholder="Filter user"
                    aria-label="Filter logs by user"
                    value={logsUserFilter}
                    onChange={(e) => setLogsUserFilter(e.target.value)}
                    className="w-full rounded-xl border border-border bg-slate-50/50 dark:bg-slate-950 px-3 py-2 pr-8 text-xs"
                  />
                  {logsUserFilter && (
                    <button
                      type="button"
                      onClick={() => setLogsUserFilter("")}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                      aria-label="Clear user filter"
                      title="Clear filter"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                <div className="flex gap-2">
                  <input
                    type="date"
                    aria-label="Logs from date"
                    value={logsFromFilter}
                    onChange={(e) => setLogsFromFilter(e.target.value)}
                    className="min-w-0 w-full rounded-xl border border-border bg-slate-50/50 dark:bg-slate-950 px-2 py-2 text-xs"
                  />
                  <input
                    type="date"
                    aria-label="Logs to date"
                    value={logsToFilter}
                    onChange={(e) => setLogsToFilter(e.target.value)}
                    className="min-w-0 w-full rounded-xl border border-border bg-slate-50/50 dark:bg-slate-950 px-2 py-2 text-xs"
                  />
                </div>
              </div>
            </div>

            {/* Log Terminal Screen */}
            <div className="rounded-2xl border border-slate-900 bg-slate-950 text-slate-300 p-4 font-mono text-[10px] leading-relaxed shadow-inner flex flex-col">
              {isSystemLogsLoading ? (
                <PageLoadingSkeleton label="Loading system logs" variant="panel" className="py-4" />
              ) : systemLogs.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-20 text-slate-500 font-semibold">
                  <span>No pipeline log entries matching current criteria.</span>
                </div>
              ) : (
                <div className="overflow-y-auto max-h-[350px] space-y-2 pr-1 scrollbar-thin scrollbar-thumb-slate-800">
                  {systemLogs.map((log, idx) => {
                    const status = String(log.status || "success").toLowerCase();
                    const isError = status === "failed" || status === "error";
                    const isWarning = status === "warning";
                    const when = log.timestamp ? new Date(log.timestamp) : null;
                    const whenLabel = when && !Number.isNaN(when.getTime()) ? when.toLocaleString() : "time not recorded";

                    return (
                      <div key={`${log.timestamp}-${log.action}-${idx}`} className="flex flex-col sm:flex-row items-start sm:items-center justify-between border-b border-slate-900/60 pb-1.5 last:border-0 last:pb-0 gap-1.5 sm:gap-4 hover:bg-slate-900/20 px-1 py-0.5 rounded transition-all">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-slate-650 font-bold shrink-0">
                            [{whenLabel}]
                          </span>
                          <span className={`px-1.5 py-0.5 rounded text-[8px] font-black uppercase tracking-wider shrink-0 ${
                            isError ? "bg-red-955/65 text-red-400 border border-red-900/50" :
                            isWarning ? "bg-amber-955/65 text-amber-400 border border-amber-900/50" :
                            "bg-slate-900 text-slate-400 border border-slate-800/80"
                          }`}>
                            {log.module}
                          </span>
                          <span
                            className={`shrink-0 font-bold ${log.actor ? "text-sky-400" : "text-slate-600 italic"}`}
                            title={log.ip ? `IP ${log.ip}` : undefined}
                          >
                            {log.actor ? `👤 ${log.actor}` : "👤 not recorded"}
                            {log.ip ? <span className="text-slate-600 font-normal"> ({log.ip})</span> : null}
                          </span>
                          <span className="text-slate-200 font-black shrink-0">
                            {log.action}
                          </span>
                          {log.status_code != null && (
                            <span className="text-slate-400 shrink-0">HTTP {log.status_code}</span>
                          )}
                          {log.execution_time != null && (
                            <span className="text-slate-400 shrink-0">{log.execution_time} ms</span>
                          )}
                          {log.table_name && (
                            <span className="text-indigo-300 shrink-0">
                              {log.db_operation} {log.table_name}
                            </span>
                          )}
                          {log.model && (
                            <span className="text-violet-300 shrink-0">
                              {log.model}
                              {log.input_tokens != null ? ` · ${log.input_tokens} in` : ""}
                              {log.output_tokens != null ? ` / ${log.output_tokens} out` : ""}
                            </span>
                          )}
                          <span className={`shrink-0 ${
                            isError ? "text-rose-500 font-extrabold" :
                            isWarning ? "text-amber-500 font-extrabold" :
                            "text-emerald-500"
                          }`}>
                            {isError ? "[FAILED]" : isWarning ? "[WARNING]" : "[SUCCESS]"}
                          </span>
                          <span className="text-slate-450 whitespace-pre-wrap break-all">
                            {log.details}
                          </span>
                          {log.request_id && (
                            <span className="text-slate-500 shrink-0">request {log.request_id}</span>
                          )}
                          {log.endpoint && (
                            <span className="basis-full text-slate-400 break-all">{log.endpoint}</span>
                          )}
                          {(log.error_message || log.stack_trace || log.request_payload || log.response_payload) && (
                            <details className="basis-full text-slate-400">
                              <summary className="cursor-pointer">Safe payload / error details</summary>
                              <pre className="mt-1 whitespace-pre-wrap break-all text-[9px] text-slate-400">
                                {JSON.stringify({
                                  requestPayload: log.request_payload,
                                  responsePayload: log.response_payload,
                                  error: log.error_message,
                                  stackTrace: log.stack_trace,
                                  userAgent: log.user_agent,
                                }, null, 2)}
                              </pre>
                            </details>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Reset Activity Log */}
            <div className="pt-4 border-t border-border space-y-3">
              <div className="flex justify-between items-center">
                <div>
                  <Badge className="bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-0 font-extrabold uppercase tracking-wider text-[9px] px-2.5 py-0.5">
                    Reset Activity Log
                  </Badge>
                  <p className="text-[10px] text-slate-400 font-semibold mt-1">Candidate session reset history</p>
                </div>
                {resetLogs.length > 0 && (
                  <Button
                    variant="ghost"
                    onClick={() => setShowClearLogsModal(true)}
                    className="h-7 text-xs text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-955/20 rounded-lg px-2 font-bold"
                  >
                    Clear History
                  </Button>
                )}
              </div>

              {isLogsLoading ? (
                <div className="flex justify-center items-center py-6">
                  <Loader2 className="w-5 h-5 animate-spin text-orange-500" />
                </div>
              ) : resetLogs.length === 0 ? (
                <div className="text-center py-6 border border-dashed border-border rounded-2xl">
                  <p className="text-xs text-slate-500 font-semibold">No reset activity logged yet.</p>
                </div>
              ) : (
                <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1">
                  {resetLogs.map((log) => (
                    <div
                      key={log.id}
                      className="p-3 border border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40 rounded-xl space-y-1.5 hover:border-slate-200 dark:hover:border-slate-700 transition-all duration-200"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-xs font-bold text-foreground break-all select-all">
                          {log.candidateEmail}
                        </span>
                        <Badge
                          className={`border-0 text-[8px] font-black uppercase tracking-wider px-1.5 py-0.5 flex-shrink-0 ${
                            log.source === "Reset Form"
                              ? "bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300"
                              : "bg-indigo-100 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300"
                          }`}
                        >
                          {log.source}
                        </Badge>
                      </div>

                      <div className="flex items-center justify-between text-[10px] text-muted-foreground font-semibold">
                        <span>
                          By: <span className="text-primary">{log.resetBy}</span>
                        </span>
                        <span className="text-slate-400 dark:text-slate-550">
                          {new Date(log.createdAt).toLocaleString([], {
                            month: "short",
                            day: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </Card>
        )}
        </section>
      </main>

      {showDetails && selectedResume && (
        <AdminResumeDetails
          data={selectedResume}
          onClose={() => {
            setShowDetails(false);
            setSelectedResume(null);
          }}
        />
      )}

      {showEmailModal && selectedEmail && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
          <Card className="w-full max-w-2xl bg-slate-50 border border-indigo-150 shadow-2xl rounded-3xl overflow-hidden animate-scale-up">
            {/* Header window control style */}
            <div className="bg-primary text-white px-6 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Mail className="w-5 h-5 text-white" />
                <span className="font-bold text-sm tracking-wide truncate max-w-md">
                  {selectedEmail.subject}
                </span>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setShowEmailModal(false);
                  setSelectedEmail(null);
                }}
                className="h-8 w-8 p-0 text-white/80 hover:text-white hover:bg-white/10 rounded-xl"
              >
                ✕
              </Button>
            </div>

            {/* Email Meta Details */}
            <div className="bg-card border-b border-border px-6 py-4 space-y-2">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between text-xs gap-1">
                <div>
                  <span className="text-slate-400 font-bold uppercase tracking-wider text-[10px] w-12 inline-block">From:</span>
                  <span className="text-slate-800 dark:text-slate-200 font-semibold">BizX HR Team</span>
                  <span className="text-slate-400 font-medium ml-1">&lt;noreply@bizx.io&gt;</span>
                </div>
                <div className="text-slate-400 font-semibold text-[11px]">
                  {new Date(selectedEmail.dispatchedAt).toLocaleString(undefined, {
                    dateStyle: "medium",
                    timeStyle: "short",
                  })}
                </div>
              </div>
              <div>
                <span className="text-slate-400 font-bold uppercase tracking-wider text-[10px] w-12 inline-block">To:</span>
                <span className="text-slate-800 dark:text-slate-200 font-bold">{selectedEmail.fullName}</span>
                <span className="text-primary font-semibold ml-1.5">&lt;{selectedEmail.to}&gt;</span>
              </div>
              <div>
                <span className="text-slate-400 font-bold uppercase tracking-wider text-[10px]">Sent via login:</span>
                <span className="text-slate-800 dark:text-slate-200 font-semibold ml-2">{selectedEmail.rmEmail || "Unknown"}</span>
              </div>
              <div>
                <span className="text-slate-400 font-bold uppercase tracking-wider text-[10px] w-12 inline-block">Subject:</span>
                <span className="text-slate-800 dark:text-slate-200 font-semibold">{selectedEmail.subject}</span>
              </div>
            </div>

            {/* Email Body Content */}
            <div className="p-6 bg-slate-100 dark:bg-slate-950 flex flex-col">
              <div className="bg-card border border-border rounded-2xl overflow-hidden shadow-inner max-h-[50vh]">
                <iframe
                  title="Email preview"
                  sandbox=""
                  referrerPolicy="no-referrer"
                  srcDoc={`<!DOCTYPE html><html><head><meta charset="utf-8"><base target="_blank" rel="noopener noreferrer"><style>body{font-family:system-ui,sans-serif;font-size:14px;line-height:1.5;color:#0f172a;margin:16px;word-break:break-word;}img{max-width:100%;height:auto;}</style></head><body>${String(selectedEmail.htmlBody || "").replace(/<\/script/gi, "<\\/script")}</body></html>`}
                  className="w-full min-h-[40vh] border-0 bg-white"
                />
              </div>
            </div>

            {/* Modal Actions Footer */}
            <div className="bg-card border-t border-slate-100 dark:border-slate-800 px-6 py-4 flex justify-end">
              <Button
                onClick={() => {
                  setShowEmailModal(false);
                  setSelectedEmail(null);
                }}
                className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold shadow-md shadow-indigo-500/20"
              >
                Close Preview
              </Button>
            </div>
          </Card>
        </div>
      )}

      {confirmDialog && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in text-foreground">
          <Card className="w-full max-w-md bg-card border border-indigo-150 dark:border-slate-800 shadow-2xl rounded-3xl overflow-hidden animate-scale-up">
            <div className="bg-gradient-to-r from-red-600 to-rose-600 text-white px-6 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Trash2 className="w-5 h-5 text-white" />
                <span className="font-bold text-sm tracking-wide">{confirmDialog.title}</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  confirmDialog.onCancel?.();
                  setConfirmDialog(null);
                }}
                className="text-white/80 hover:text-white font-bold"
              >
                ✕
              </button>
            </div>
            <div className="p-6">
              <p className="text-xs text-muted-foreground font-semibold leading-relaxed whitespace-pre-wrap">
                {confirmDialog.message}
              </p>
            </div>
            <div className="bg-slate-50 dark:bg-slate-950/20 border-t border-slate-100 dark:border-slate-800 px-6 py-4 flex justify-end gap-2">
              <Button
                variant="ghost"
                onClick={() => {
                  confirmDialog.onCancel?.();
                  setConfirmDialog(null);
                }}
                className="rounded-xl font-bold text-xs"
              >
                Cancel
              </Button>
              <Button
                onClick={() => {
                  const action = confirmDialog.onConfirm;
                  setConfirmDialog(null);
                  void action();
                }}
                className="bg-red-600 hover:bg-red-700 text-white rounded-xl font-bold shadow-md shadow-red-500/20 text-xs"
              >
                {confirmDialog.confirmLabel}
              </Button>
            </div>
          </Card>
        </div>
      )}

      {deleteTargetId && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in text-foreground">
          <Card className="w-full max-w-md bg-card border border-indigo-150 dark:border-slate-800 shadow-2xl rounded-3xl overflow-hidden animate-scale-up">
            <div className="bg-gradient-to-r from-red-600 to-rose-600 text-white px-6 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Trash2 className="w-5 h-5 text-white" />
                <span className="font-bold text-sm tracking-wide">
                  {deleteTargetId === "bulk" ? "Delete Selected Records" : 
                   deleteTargetId === "bulk-emails" ? "Delete Selected Email Logs" :
                   deleteTargetId === "bulk-employees-pool" ? "Delete Selected Employees" :
                   deleteTargetId === "bulk-jds" ? "Delete Selected Requirements" :
                   deleteTargetId === "bulk-portal-employees" ? "Delete Selected Employee Portal Accounts" :
                   deleteTargetId === "clear-outbox" ? "Clear Email Outbox" :
                   deleteTargetId.startsWith("outbox-log:") ? "Delete Email Log" : 
                   deleteTargetId.startsWith("emp-") ? "Delete Employee Record" : "Delete Candidate Record"}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setDeleteTargetId(null)}
                className="text-white/80 hover:text-white font-bold"
              >
                ✕
              </button>
            </div>

            <div className="p-6 space-y-4">
              <p className="text-xs text-muted-foreground font-semibold leading-relaxed">
                {deleteTargetId === "bulk"
                  ? `This action is permanent and will delete the ${selectedResumeIds.length} selected candidate resume analyses, test answers, and active sessions.`
                  : deleteTargetId === "bulk-emails"
                  ? `This action is permanent and will delete the ${selectedEmailIds.length} selected invitation email outbox logs.`
                  : deleteTargetId === "bulk-employees-pool"
                  ? `This action is permanent and will delete the ${selectedEmployeeIds.length} selected corporate pool employee records and their stored resumes.`
                  : deleteTargetId === "bulk-jds"
                  ? `This action is permanent and will delete the ${selectedJdIds.length} selected job requirements (BR / JD).`
                  : deleteTargetId === "bulk-portal-employees"
                  ? `This action is permanent and will delete ${selectedPortalEmployeeIds.length} selected employee portal account(s), including their assessments, answers, and stored videos.`
                  : deleteTargetId === "clear-outbox"
                  ? "This action is permanent and will clear all invitation email logs from the outbox."
                  : deleteTargetId.startsWith("outbox-log:")
                  ? "This action is permanent and will delete this invitation email log."
                  : deleteTargetId.startsWith("emp-")
                  ? "This action is permanent and will delete the employee record and stored resume from Corp Pool."
                  : "This action is permanent and will delete the candidate's resume analysis, test answers, and active session."}
                {" "}Please enter the supervisor password to authorize this action:
              </p>

              <div className="space-y-1">
                <input
                  type="password"
                  value={deletePasswordInput}
                  onChange={(e) => setDeletePasswordInput(e.target.value)}
                  placeholder="Enter supervisor password"
                  className="w-full rounded-xl border border-border bg-slate-50/50 dark:bg-slate-950 p-3 text-xs font-bold text-slate-850 dark:text-slate-100 outline-none focus:ring-2 focus:ring-rose-400/50"
                  autoFocus
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      handleConfirmDelete();
                    }
                  }}
                />
                {deleteModalError && (
                  <p className="text-[10px] text-red-500 font-bold mt-1.5 flex items-center gap-1">
                    ⚠️ {deleteModalError}
                  </p>
                )}
              </div>
            </div>

            <div className="bg-slate-50 dark:bg-slate-950/20 border-t border-slate-100 dark:border-slate-800 px-6 py-4 flex justify-end gap-2">
              <Button
                variant="ghost"
                onClick={() => setDeleteTargetId(null)}
                className="rounded-xl font-bold text-xs"
              >
                Cancel
              </Button>
              <Button
                onClick={handleConfirmDelete}
                className="bg-red-600 hover:bg-red-700 text-white rounded-xl font-bold shadow-md shadow-red-500/20 text-xs"
              >
                Confirm Delete
              </Button>
            </div>
          </Card>
        </div>
      )}

      {showClearLogsModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in text-foreground">
          <Card className="w-full max-w-md bg-card border border-indigo-150 dark:border-slate-800 shadow-2xl rounded-3xl overflow-hidden animate-scale-up">
            <div className="bg-gradient-to-r from-red-500 to-rose-600 text-white px-6 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Trash2 className="w-5 h-5 text-white" />
                <span className="font-bold text-sm tracking-wide">Clear Reset Activity Log</span>
              </div>
              <button
                type="button"
                onClick={() => setShowClearLogsModal(false)}
                className="text-white/80 hover:text-white font-bold"
              >
                ✕
              </button>
            </div>

            <div className="p-6 space-y-4">
              <p className="text-xs text-slate-605 dark:text-slate-300 leading-relaxed font-semibold">
                Are you sure you want to clear the reset log activity history? This action is permanent and cannot be undone.
              </p>
            </div>

            <div className="bg-slate-50 dark:bg-slate-950/20 border-t border-slate-100 dark:border-slate-800 px-6 py-4 flex justify-end gap-2">
              <Button
                variant="ghost"
                onClick={() => setShowClearLogsModal(false)}
                className="rounded-xl font-bold text-xs"
              >
                Cancel
              </Button>
              <Button
                onClick={handleConfirmClearLogs}
                className="bg-red-600 hover:bg-red-700 text-white rounded-xl font-bold shadow-md shadow-red-500/20 text-xs"
              >
                Clear History
              </Button>
            </div>
          </Card>
        </div>
      )}

      {videoPreview && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-sm animate-fade-in text-foreground">
          <Card className="w-full max-w-4xl bg-card border border-indigo-150 dark:border-slate-800 shadow-2xl rounded-3xl animate-scale-up overflow-visible">
            <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between rounded-t-3xl">
              <div className="flex items-center gap-2 min-w-0">
                <Video className="w-5 h-5 shrink-0" />
                <span className="font-bold text-sm tracking-wide truncate">
                  Proctoring video — {videoPreview.title}
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (videoPreview?.url?.startsWith("blob:")) {
                    URL.revokeObjectURL(videoPreview.url);
                  }
                  setVideoPreview(null);
                }}
                className="text-white/80 hover:text-white font-bold"
                aria-label="Close video player"
              >
                ✕
              </button>
            </div>
            <div className="bg-black rounded-b-3xl">
              <PlyrVideoPlayer
                key={`${videoPreview.url}-${videoPreview.mode}`}
                src={videoPreview.url}
                title={videoPreview.title}
                autoPlay
                onError={() => {
                  void handleVideoPlaybackError();
                }}
              />
            </div>
          </Card>
        </div>
      )}

      {resetTargetEmployee && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in text-foreground">
          <Card className="w-full max-w-md bg-card border border-indigo-150 dark:border-slate-800 shadow-2xl rounded-3xl overflow-hidden animate-scale-up">
            <div className="bg-gradient-to-r from-amber-500 to-orange-600 text-white px-6 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <RefreshCcw className="w-5 h-5 text-white" />
                <span className="font-bold text-sm tracking-wide">Reset Employee Test</span>
              </div>
              <button
                type="button"
                onClick={() => setResetTargetEmployee(null)}
                className="text-white/80 hover:text-white font-bold"
              >
                ✕
              </button>
            </div>

            <div className="p-6 space-y-4">
              <p className="text-xs text-slate-605 dark:text-slate-300 leading-relaxed font-semibold">
                Reset <span className="text-primary font-bold">{resetTargetEmployee.testTitle}</span> for{" "}
                <span className="text-primary font-bold">{resetTargetEmployee.employeeName}</span>{" "}
                (Emp ID: <span className="text-primary font-bold">{resetTargetEmployee.employeeId}</span>)?
                The current attempt is saved in full so they can still review it. They can then retake the live test.
              </p>
            </div>

            <div className="bg-slate-50 dark:bg-slate-950/20 border-t border-slate-100 dark:border-slate-800 px-6 py-4 flex justify-end gap-2">
              <Button
                variant="ghost"
                onClick={() => setResetTargetEmployee(null)}
                className="rounded-xl font-bold text-xs"
              >
                Cancel
              </Button>
              <Button
                onClick={handleConfirmResetEmployeeTest}
                className="bg-amber-600 hover:bg-amber-700 text-white rounded-xl font-bold shadow-md shadow-amber-500/20 text-xs"
              >
                Confirm Reset
              </Button>
            </div>
          </Card>
        </div>
      )}

      {resetPortalPasswordTarget && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in text-foreground">
          <Card className="w-full max-w-md bg-card border border-indigo-150 dark:border-slate-800 shadow-2xl rounded-3xl overflow-hidden animate-scale-up">
            <div className="bg-gradient-to-r from-indigo-600 to-violet-600 text-white px-6 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <KeyRound className="w-5 h-5 text-white" />
                <span className="font-bold text-sm tracking-wide">Reset Employee Password</span>
              </div>
              <button
                type="button"
                onClick={() => setResetPortalPasswordTarget(null)}
                className="text-white/80 hover:text-white font-bold"
                aria-label="Close password reset confirmation"
              >
                ✕
              </button>
            </div>

            <div className="p-6">
              <p className="text-xs text-muted-foreground font-semibold leading-relaxed">
                Reset the Employee Portal password for{" "}
                <span className="text-primary font-bold">{resetPortalPasswordTarget.employeeName}</span>{" "}
                ({resetPortalPasswordTarget.employeeId})? Their temporary password will be set to their Employee ID and emailed to{" "}
                <span className="text-primary font-bold">{resetPortalPasswordTarget.email}</span>.
              </p>
            </div>

            <div className="bg-slate-50 dark:bg-slate-950/20 border-t border-slate-100 dark:border-slate-800 px-6 py-4 flex justify-end gap-2">
              <Button
                variant="ghost"
                onClick={() => setResetPortalPasswordTarget(null)}
                className="rounded-xl font-bold text-xs"
              >
                Cancel
              </Button>
              <Button
                onClick={handleConfirmResetPortalEmployeePassword}
                className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold shadow-md shadow-indigo-500/20 text-xs"
              >
                Reset Password
              </Button>
            </div>
          </Card>
        </div>
      )}

      {resetTargetResume && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in text-foreground">
          <Card className="w-full max-w-md bg-card border border-indigo-150 dark:border-slate-800 shadow-2xl rounded-3xl overflow-hidden animate-scale-up">
            <div className="bg-gradient-to-r from-amber-500 to-orange-600 text-white px-6 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <RefreshCcw className="w-5 h-5 text-white" />
                <span className="font-bold text-sm tracking-wide">Reset Candidate Session</span>
              </div>
              <button
                type="button"
                onClick={() => setResetTargetResume(null)}
                className="text-white/80 hover:text-white font-bold"
              >
                ✕
              </button>
            </div>

            <div className="p-6 space-y-4">
              <p className="text-xs text-slate-605 dark:text-slate-300 leading-relaxed font-semibold">
                Are you sure you want to reset the assessment session for candidate <span className="text-primary font-bold">{resetTargetResume.parsed?.personal?.email || resetTargetResume.filename || "selected candidate"}</span>? 
                This will delete all their recorded interview attempts and permit them to log in to re-attempt the test.
              </p>
            </div>

            <div className="bg-slate-50 dark:bg-slate-950/20 border-t border-slate-100 dark:border-slate-800 px-6 py-4 flex justify-end gap-2">
              <Button
                variant="ghost"
                onClick={() => setResetTargetResume(null)}
                className="rounded-xl font-bold text-xs"
              >
                Cancel
              </Button>
              <Button
                onClick={handleConfirmReset}
                className="bg-amber-600 hover:bg-amber-700 text-white rounded-xl font-bold shadow-md shadow-amber-500/20 text-xs"
              >
                Confirm Reset
              </Button>
            </div>
          </Card>
        </div>
      )}

      {resetEmailTarget && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in text-foreground">
          <Card className="w-full max-w-md bg-card border border-indigo-150 dark:border-slate-800 shadow-2xl rounded-3xl overflow-hidden animate-scale-up">
            <div className="bg-gradient-to-r from-amber-500 to-orange-600 text-white px-6 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <RefreshCcw className="w-5 h-5 text-white" />
                <span className="font-bold text-sm tracking-wide">Reset Candidate Session</span>
              </div>
              <button
                type="button"
                onClick={() => setResetEmailTarget(null)}
                className="text-white/80 hover:text-white font-bold"
              >
                ✕
              </button>
            </div>

            <div className="p-6 space-y-4">
              <p className="text-xs text-slate-605 dark:text-slate-300 leading-relaxed font-semibold">
                Are you sure you want to reset the assessment session for candidate <span className="text-indigo-650 dark:text-violet-400 font-bold">{resetEmailTarget}</span>? 
                This will delete all their recorded interview attempts and permit them to log in to re-attempt the test.
              </p>
            </div>

            <div className="bg-slate-50 dark:bg-slate-950/20 border-t border-slate-100 dark:border-slate-800 px-6 py-4 flex justify-end gap-2">
              <Button
                variant="ghost"
                onClick={() => setResetEmailTarget(null)}
                className="rounded-xl font-bold text-xs"
              >
                Cancel
              </Button>
              <Button
                onClick={handleConfirmEmailReset}
                className="bg-amber-600 hover:bg-amber-700 text-white rounded-xl font-bold shadow-md shadow-amber-500/20 text-xs"
              >
                Confirm Reset
              </Button>
            </div>
          </Card>
        </div>
      )}

      {activeEmployee && employeeMatchReport && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in text-foreground">
          <Card className="w-full max-w-3xl max-h-[90vh] bg-card border border-indigo-150 shadow-2xl rounded-3xl overflow-hidden animate-scale-up flex flex-col">
            <div className="bg-primary text-white px-6 py-4 flex items-center justify-between shrink-0">
              <span className="font-bold text-sm tracking-wide">Match Report</span>
              <button
                type="button"
                onClick={() => setActiveEmployee(null)}
                className="text-white/80 hover:text-white font-bold"
              >
                ✕
              </button>
            </div>

            <div className="p-6 space-y-4 overflow-y-auto">
              <div className="flex items-center gap-3 border-b border-border pb-4">
                <div className="h-12 w-12 rounded-full bg-indigo-100 dark:bg-slate-800 flex items-center justify-center text-primary font-black text-lg">
                  {activeEmployee.full_name?.charAt(0) || "E"}
                </div>
                <div className="min-w-0">
                  <h3 className="text-base font-black text-slate-850 dark:text-slate-100">{activeEmployee.full_name}</h3>
                  <p className="text-xs text-slate-400 font-semibold">{activeEmployee.designation || "No Designation"}</p>
                  <p className="text-[11px] text-slate-500 font-medium">{activeEmployee.employee_id} · {activeEmployee.email || "No email"}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <div className="rounded-2xl border border-border bg-slate-50/80 dark:bg-slate-950/40 p-3">
                  <span className="text-[10px] text-slate-400 font-black uppercase tracking-wider block mb-1">Fit score</span>
                  <span className={`font-black text-xl ${
                    employeeMatchReport.score >= QUALIFIED_COVERAGE_PERCENT ? "text-emerald-600 dark:text-emerald-400" : (employeeMatchReport.score >= 40 ? "text-amber-500" : "text-rose-500")
                  }`}>
                    {employeeMatchReport.score}%
                  </span>
                </div>
                <div className="rounded-2xl border border-border bg-slate-50/80 dark:bg-slate-950/40 p-3">
                  <span className="text-[10px] text-slate-400 font-black uppercase tracking-wider block mb-1">Decision</span>
                  <span className="font-black text-sm uppercase tracking-wide">{employeeMatchReport.decision || "—"}</span>
                </div>
                <div className="rounded-2xl border border-border bg-slate-50/80 dark:bg-slate-950/40 p-3">
                  <span className="text-[10px] text-slate-400 font-black uppercase tracking-wider block mb-1">JD coverage</span>
                  <span className="font-black text-sm">{employeeMatchReport.matchedCount}/{employeeMatchReport.requiredCount || employeeMatchReport.required.length} skills</span>
                </div>
                <div className="rounded-2xl border border-border bg-slate-50/80 dark:bg-slate-950/40 p-3">
                  <span className="text-[10px] text-slate-400 font-black uppercase tracking-wider block mb-1">Role fit</span>
                  <span className="font-bold text-xs capitalize">{employeeMatchReport.personFamily || "—"} → {employeeMatchReport.jdFamily || "JD"}</span>
                  {employeeMatchReport.familyRelation ? (
                    <div className="text-[10px] text-slate-400 font-semibold mt-0.5 capitalize">{employeeMatchReport.familyRelation}</div>
                  ) : null}
                </div>
              </div>

              {employeeMatchReport.rationale ? (
                <div className="rounded-2xl border border-border bg-indigo-50/50 dark:bg-indigo-950/20 p-3">
                  <span className="text-[10px] text-slate-400 font-black uppercase tracking-wider block mb-1">Why this score</span>
                  <p className="text-xs font-semibold text-slate-700 dark:text-slate-200 leading-relaxed">{employeeMatchReport.rationale}</p>
                </div>
              ) : null}

              {employeeMatchReport.scoreParts ? (
                <div className="rounded-2xl border border-border bg-slate-50/80 dark:bg-slate-950/40 p-3 space-y-2.5">
                  <span className="text-[10px] text-slate-400 font-black uppercase tracking-wider block">How the score is built</span>
                  <ScorePartRow
                    label="Technical skills"
                    points={employeeMatchReport.scoreParts.weighted.coverage}
                    max={50}
                    hint={`${employeeMatchReport.scoreParts.coveragePct}% of JD tech skills`}
                  />
                  <ScorePartRow
                    label="Role family"
                    points={employeeMatchReport.scoreParts.weighted.family}
                    max={25}
                    hint={`${employeeMatchReport.personFamily || "—"} → ${employeeMatchReport.jdFamily || "JD"}`}
                  />
                  <ScorePartRow
                    label="Non-technical"
                    points={employeeMatchReport.scoreParts.weighted.stack}
                    max={15}
                    hint="JIRA, Agile, domain — cannot replace missing tech"
                  />
                  <ScorePartRow
                    label="Level"
                    points={employeeMatchReport.scoreParts.weighted.level}
                    max={10}
                    hint={[
                      employeeMatchReport.scoreParts.years != null ? `${employeeMatchReport.scoreParts.years} yrs` : null,
                      employeeMatchReport.scoreParts.grade != null ? `E${employeeMatchReport.scoreParts.grade}` : null,
                    ].filter(Boolean).join(" · ") || undefined}
                  />
                </div>
              ) : null}

              <div className="space-y-1.5">
                <span className="text-[10px] text-slate-400 font-black uppercase tracking-wider block">Each JD skill</span>
                {employeeMatchReport.skillBreakdown.length > 0 ? (
                  <div className="rounded-2xl border border-border overflow-hidden">
                    <table className="w-full text-left">
                      <thead className="bg-slate-50 dark:bg-slate-950/60 text-[10px] font-black uppercase tracking-wider text-slate-400">
                        <tr>
                          <th className="px-3 py-2 font-black">Skill</th>
                          <th className="px-3 py-2 font-black">Result</th>
                          <th className="px-3 py-2 font-black hidden sm:table-cell">Credit</th>
                          <th className="px-3 py-2 font-black">Evidence</th>
                        </tr>
                      </thead>
                      <tbody>
                        {employeeMatchReport.skillBreakdown.map((row) => {
                          const badge = skillMatchBadge(row);
                          return (
                            <tr key={row.skill} className="border-t border-border align-top">
                              <td className="px-3 py-2 text-xs font-bold text-slate-800 dark:text-slate-100 whitespace-nowrap">
                                {row.skill}
                                {!row.scoring ? (
                                  <div className="text-[9px] font-semibold text-slate-400 uppercase tracking-wide">Table-stakes</div>
                                ) : null}
                              </td>
                              <td className="px-3 py-2">
                                <span className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-black ${badge.className}`}>
                                  {badge.label}
                                </span>
                              </td>
                              <td className="px-3 py-2 text-xs font-bold text-slate-600 dark:text-slate-300 hidden sm:table-cell whitespace-nowrap">
                                {row.scoring ? `${Math.round(row.credit * 100)}%` : "—"}
                                {row.years != null ? (
                                  <span className="block text-[9px] font-semibold text-slate-400">{row.years}+ yrs</span>
                                ) : null}
                              </td>
                              <td className="px-3 py-2 text-[11px] font-semibold text-slate-600 dark:text-slate-300 leading-snug">
                                {row.evidence}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <span className="text-slate-400 text-xs font-semibold">Select a requirement to compare each JD skill.</span>
                )}
              </div>

              {employeeMatchReport.bonusSkills.length > 0 ? (
                <div className="space-y-1.5">
                  <span className="text-[10px] text-slate-400 font-black uppercase tracking-wider block">Also on this profile</span>
                  <div className="flex flex-wrap gap-1">
                    {employeeMatchReport.bonusSkills.map((s: string) => (
                      <Badge key={`bonus-${s}`} className="bg-sky-50 dark:bg-sky-950/40 border-0 text-sky-800 dark:text-sky-300 text-[10px] px-2 py-0.5">
                        {s}
                      </Badge>
                    ))}
                  </div>
                </div>
              ) : null}

              <div className="space-y-1.5">
                <span className="text-[10px] text-slate-400 font-black uppercase tracking-wider block">Person skills</span>
                <div className="flex flex-wrap gap-1">
                  {employeeMatchReport.personSkills.length > 0 ? (
                    employeeMatchReport.personSkills.map((s: string, i: number) => {
                      const hit = employeeMatchReport.skillBreakdown.some((row) => {
                        if (row.status === "missing") return false;
                        const chip = s.toLowerCase();
                        return (
                          row.skill.toLowerCase() === chip ||
                          (row.foundAs && row.foundAs.toLowerCase() === chip) ||
                          chip.includes(row.skill.toLowerCase())
                        );
                      });
                      return (
                        <Badge
                          key={`person-${s}-${i}`}
                          className={`border-0 text-[10px] px-2 py-0.5 ${
                            hit
                              ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300"
                              : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200"
                          }`}
                        >
                          {s}
                        </Badge>
                      );
                    })
                  ) : (
                    <span className="text-slate-400 text-xs font-semibold">No skills extracted from this profile.</span>
                  )}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setActiveEmployee(null)}
                  className="rounded-xl font-bold text-xs"
                >
                  Close
                </Button>
                <ShortlistToggle
                  shortlisted={Boolean(activeEmployee.shortlisted)}
                  compact={false}
                  onClick={() => handleShortlistEmployee(activeEmployee.employee_id, Boolean(activeEmployee.shortlisted))}
                />
              </div>
            </div>
          </Card>
        </div>
      )}

      {undoStack.length > 0 && (
        <div className="fixed bottom-6 right-6 z-[90] transition-all duration-300 transform scale-100">
          <div className="bg-slate-950/90 dark:bg-slate-900/90 backdrop-blur-md text-white px-4 py-3 rounded-2xl shadow-2xl flex items-center gap-3 border border-indigo-500/20">
            <span className="text-xs font-semibold text-slate-300">Action logged.</span>
            <button
              onClick={handleUndo}
              className="bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 text-white text-xs font-bold px-3 py-1.5 rounded-xl flex items-center gap-1 transition-all duration-150 shadow-md shadow-indigo-500/20"
            >
              <RefreshCcw className="w-3.5 h-3.5 animate-spin-reverse" /> Undo Last Action ({undoStack.length})
            </button>
          </div>
        </div>
      )}

      {showUploadModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in text-foreground animate-fade-in">
          <Card className="w-full max-w-lg bg-card border border-indigo-150 shadow-2xl rounded-3xl overflow-hidden animate-scale-up">
            <div className="bg-primary text-white px-6 py-4 flex items-center justify-between">
              <span className="font-bold text-sm tracking-wide">Upload Job Description</span>
              <button
                type="button"
                onClick={() => setShowUploadModal(false)}
                className="text-white/80 hover:text-white font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleModalUploadSubmit} className="p-6 space-y-4">
              <div className="flex border-b border-border">
                <button
                  type="button"
                  onClick={() => setModalTab("file")}
                  className={`flex-1 pb-2 font-bold text-xs ${
                    modalTab === "file"
                      ? "border-b-2 border-indigo-600 text-primary"
                      : "text-slate-400 hover:text-slate-500"
                  }`}
                >
                  Upload File
                </button>
                <button
                  type="button"
                  onClick={() => setModalTab("paste")}
                  className={`flex-1 pb-2 font-bold text-xs ${
                    modalTab === "paste"
                      ? "border-b-2 border-indigo-600 text-primary"
                      : "text-slate-400 hover:text-slate-500"
                  }`}
                >
                  Paste JD Text
                </button>
              </div>

              {modalTab === "file" ? (
                <div className="space-y-2">
                  <label className="block text-xs font-bold text-muted-foreground">JD File</label>
                  <input
                    type="file"
                    accept={acceptTypes('pdf', 'word', 'txt', 'html')}
                    onChange={(e) => {
                      if (e.target.files && e.target.files[0]) {
                        setModalFile(e.target.files[0]);
                      }
                    }}
                    className="w-full text-xs text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100 dark:file:bg-slate-800 dark:file:text-slate-200"
                    required
                  />
                  <p className="text-[10px] text-muted-foreground">Accepts PDF, Word, TXT, or HTML (Max 10MB)</p>
                </div>
              ) : (
                <div className="space-y-2">
                  <label className="block text-xs font-bold text-muted-foreground">JD Text Content</label>
                  <textarea
                    rows={6}
                    value={modalJdText}
                    onChange={(e) => setModalJdText(e.target.value)}
                    placeholder="Paste job details (title, skills, experience...)"
                    className="w-full text-xs text-slate-800 dark:text-slate-200 bg-slate-50 dark:bg-slate-800 border border-indigo-100 dark:border-slate-700 rounded-xl p-3 outline-none resize-none font-medium"
                    required
                  />
                </div>
              )}

              <div className="space-y-1">
                <label className="block text-xs font-bold text-muted-foreground">
                  RM Mail tagged with the JD
                </label>
                <input
                  type="email"
                  value={modalRmEmail}
                  onChange={(e) => setModalRmEmail(e.target.value)}
                  placeholder="e.g. rm@infinite.com"
                  className="w-full rounded-xl border border-indigo-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2.5 text-xs text-foreground focus:border-indigo-500 outline-none"
                  required
                />
              </div>

              {modalError && (
                <div className="p-3 text-xs bg-red-50 dark:bg-red-900/30 text-red-600 dark:text-red-400 rounded-xl font-semibold">
                  {modalError}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setShowUploadModal(false)}
                  className="rounded-xl font-bold text-xs"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={modalIsUploading}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl px-5 font-bold text-xs flex items-center gap-1.5"
                >
                  {modalIsUploading ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" /> Saving...
                    </>
                  ) : (
                    "Save & Tag JD"
                  )}
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}

      {inviteTargetResume && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in text-foreground">
          <Card className="w-full max-w-xl bg-card border border-indigo-150 shadow-2xl rounded-3xl overflow-hidden animate-scale-up">
            <div className="bg-primary text-white px-6 py-4 flex items-center justify-between">
              <span className="font-bold text-sm tracking-wide flex items-center gap-2">
                <Settings className="w-4 h-4" /> Assessment Settings: {inviteTargetResume?.parsed?.personal?.fullName || "Candidate"}
              </span>
              <button
                type="button"
                onClick={() => setInviteTargetResume(null)}
                className="text-white/80 hover:text-white font-bold"
              >
                ✕
              </button>
            </div>

            <div className="p-6 space-y-6">
              {/* Interview Focus Type */}
              <div className="space-y-2">
                <label className="block text-xs font-black text-slate-500 uppercase tracking-widest">
                  Assessment Focus
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <button
                    type="button"
                    onClick={() => setInviteType("technical")}
                    className={`py-3 px-4 rounded-2xl border text-center font-bold text-xs transition-all flex flex-col items-center gap-1.5 ${
                      inviteType === "technical"
                        ? "border-indigo-600 bg-indigo-50/50 text-indigo-700 dark:bg-indigo-950/20 dark:text-violet-400"
                        : "border-border text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800"
                    }`}
                  >
                    <span className="font-extrabold">Technical</span>
                    <span className="text-[10px] opacity-75 font-normal">Only technical questions</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setInviteType("non-technical")}
                    className={`py-3 px-4 rounded-2xl border text-center font-bold text-xs transition-all flex flex-col items-center gap-1.5 ${
                      inviteType === "non-technical"
                        ? "border-indigo-600 bg-indigo-50/50 text-indigo-700 dark:bg-indigo-950/20 dark:text-violet-400"
                        : "border-border text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800"
                    }`}
                  >
                    <span className="font-extrabold">Non-Technical</span>
                    <span className="text-[10px] opacity-75 font-normal">Only non-technical questions</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setInviteType("both")}
                    className={`py-3 px-4 rounded-2xl border text-center font-bold text-xs transition-all flex flex-col items-center gap-1.5 ${
                      inviteType === "both"
                        ? "border-indigo-600 bg-indigo-50/50 text-indigo-700 dark:bg-indigo-950/20 dark:text-violet-400"
                        : "border-border text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800"
                    }`}
                  >
                    <span className="font-extrabold">Both</span>
                    <span className="text-[10px] opacity-75 font-normal">Technical + non-technical</span>
                  </button>
                </div>
              </div>

              {/* Dynamic Section Question Counts */}
              <div className="bg-slate-50 dark:bg-slate-950/40 border border-slate-100 dark:border-slate-850 rounded-2xl p-4 space-y-4">
                <span className="text-[10px] font-black text-slate-500 uppercase tracking-wider block">
                  Define Questions per Section
                </span>

                {(inviteType === "technical" || inviteType === "both") && (
                  <div className="space-y-3">
                    {inviteType === "both" && (
                      <span className="text-[11px] font-black text-slate-800 dark:text-slate-200 uppercase tracking-wider block">
                        Technical Questions
                      </span>
                    )}
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-350">
                          Overlapping (JD+CV)
                        </label>
                        <input
                          type="number"
                          min={0}
                          max={30}
                          value={countOverlapping}
                          onChange={(e) => setCountOverlapping(Math.max(0, parseInt(e.target.value) || 0))}
                          className="w-full rounded-xl border border-border bg-card px-3 py-2 text-xs text-slate-905 dark:text-slate-100 focus:border-indigo-500 outline-none font-bold"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-350">
                          JD Gaps Skill
                        </label>
                        <input
                          type="number"
                          min={0}
                          max={30}
                          value={countGap}
                          onChange={(e) => setCountGap(Math.max(0, parseInt(e.target.value) || 0))}
                          className="w-full rounded-xl border border-border bg-card px-3 py-2 text-xs text-slate-905 dark:text-slate-100 focus:border-indigo-500 outline-none font-bold"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-350">
                          CV Projects Skill
                        </label>
                        <input
                          type="number"
                          min={0}
                          max={30}
                          value={countProjects}
                          onChange={(e) => setCountProjects(Math.max(0, parseInt(e.target.value) || 0))}
                          className="w-full rounded-xl border border-border bg-card px-3 py-2 text-xs text-slate-905 dark:text-slate-100 focus:border-indigo-500 outline-none font-bold"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-350">
                          Coding Challenges (IDE)
                        </label>
                        <input
                          type="number"
                          min={0}
                          max={10}
                          value={countCoding}
                          onChange={(e) => setCountCoding(Math.max(0, parseInt(e.target.value) || 0))}
                          className="w-full rounded-xl border border-border bg-card px-3 py-2 text-xs text-slate-905 dark:text-slate-100 focus:border-indigo-500 outline-none font-bold"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {(inviteType === "non-technical" || inviteType === "both") && (
                  <div className={`space-y-3 ${inviteType === "both" ? "pt-2 border-t border-slate-200 dark:border-slate-800" : ""}`}>
                    {inviteType === "both" && (
                      <span className="text-[11px] font-black text-slate-800 dark:text-slate-200 uppercase tracking-wider block">
                        Non-Technical Questions
                      </span>
                    )}
                    <div className="grid grid-cols-1 gap-4">
                      <div className="flex items-center justify-between gap-4">
                        <label className="text-[11px] font-bold text-slate-700 dark:text-slate-350">
                          Behavioral Questions
                        </label>
                        <input
                          type="number"
                          min={0}
                          max={30}
                          value={countBehavioral}
                          onChange={(e) => setCountBehavioral(Math.max(0, parseInt(e.target.value) || 0))}
                          className="w-[120px] rounded-xl border border-border bg-card px-3 py-2 text-xs text-slate-905 dark:text-slate-100 focus:border-indigo-500 outline-none font-bold"
                        />
                      </div>
                      <div className="flex items-center justify-between gap-4">
                        <label className="text-[11px] font-bold text-slate-700 dark:text-slate-350">
                          Leadership & Collaboration
                        </label>
                        <input
                          type="number"
                          min={0}
                          max={30}
                          value={countLeadership}
                          onChange={(e) => setCountLeadership(Math.max(0, parseInt(e.target.value) || 0))}
                          className="w-[120px] rounded-xl border border-border bg-card px-3 py-2 text-xs text-slate-905 dark:text-slate-100 focus:border-indigo-500 outline-none font-bold"
                        />
                      </div>
                      <div className="flex items-center justify-between gap-4">
                        <label className="text-[11px] font-bold text-slate-700 dark:text-slate-350">
                          Problem Solving & Soft Skills
                        </label>
                        <input
                          type="number"
                          min={0}
                          max={30}
                          value={countSoftSkills}
                          onChange={(e) => setCountSoftSkills(Math.max(0, parseInt(e.target.value) || 0))}
                          className="w-[120px] rounded-xl border border-border bg-card px-3 py-2 text-xs text-slate-905 dark:text-slate-100 focus:border-indigo-500 outline-none font-bold"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div className="bg-slate-50 dark:bg-slate-950/40 border border-slate-100 dark:border-slate-850 rounded-2xl p-4 flex items-center justify-between gap-4">
                <div className="space-y-0.5">
                  <label htmlFor="invite-duration" className="text-[10px] font-black text-slate-500 uppercase tracking-wider block">
                    Interview duration (minutes)
                  </label>
                  <span className="text-[10px] text-slate-400 font-semibold">Portal default: {defaultDuration} min</span>
                </div>
                <input
                  id="invite-duration"
                  type="number"
                  min={5}
                  max={180}
                  value={inviteDuration}
                  onChange={(e) => setInviteDuration(Math.max(0, parseInt(e.target.value) || 0))}
                  className="w-[120px] rounded-xl border border-border bg-card px-3 py-2 text-xs text-slate-905 dark:text-slate-100 focus:border-indigo-500 outline-none font-bold"
                />
              </div>

              {/* Action Buttons */}
              <div className="flex justify-end gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setInviteTargetResume(null)}
                  className="rounded-2xl font-bold text-xs"
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  onClick={handleConfirmSendInvite}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl px-6 font-bold text-xs flex items-center gap-1.5 shadow-sm shadow-indigo-500/20"
                >
                  <Mail className="w-3.5 h-3.5" /> Dispatch Assessment Email
                </Button>
              </div>
            </div>
          </Card>
        </div>
      )}

      {showDuplicateModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in text-foreground">
          <Card className="w-full max-w-lg bg-card border border-indigo-150 shadow-2xl rounded-3xl overflow-hidden animate-scale-up">
            <div className="bg-primary text-white px-6 py-4 flex items-center justify-between">
              <span className="font-bold text-sm tracking-wide">Duplicate Candidates Detected</span>
              <button
                type="button"
                onClick={handleCancelDuplicateModal}
                className="text-white/80 hover:text-white font-bold"
              >
                ✕
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="space-y-2">
                <p className="text-xs font-semibold text-muted-foreground leading-relaxed">
                  The following candidate CVs have already been processed and screened. Choose whether you want to re-screen and replace them or keep the existing screening version:
                </p>
              </div>

              <div className="max-h-[200px] overflow-y-auto border border-slate-100 dark:border-slate-800 rounded-2xl p-2 bg-slate-50/50 dark:bg-slate-800/30 space-y-2 pr-1">
                {duplicateFiles.map((dup, idx) => (
                  <div key={dup.file.name} className="flex items-center justify-between p-3 bg-card border border-border/50 rounded-xl hover:border-indigo-100 transition-colors">
                    <span className="text-xs font-bold text-muted-foreground truncate max-w-[280px]" title={dup.file.name}>
                      {dup.file.name}
                    </span>
                    <label className="flex items-center gap-2 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={dup.replace}
                        onChange={(e) => {
                          setDuplicateFiles(prev => {
                            const copy = [...prev];
                            copy[idx] = { ...copy[idx], replace: e.target.checked };
                            return copy;
                          });
                        }}
                        className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 border-slate-300 dark:border-slate-700"
                      />
                      <span className="text-[11px] font-bold text-primary">Replace</span>
                    </label>
                  </div>
                ))}
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={handleCancelDuplicateModal}
                  className="rounded-xl font-bold text-xs"
                >
                  Cancel Upload
                </Button>
                <Button
                  type="button"
                  onClick={handleConfirmDuplicateModal}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl px-5 font-bold text-xs"
                >
                  Confirm & Screen
                </Button>
              </div>
            </div>
          </Card>
        </div>
      )}

      {showJdToBrModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in text-foreground">
          <Card className="w-full max-w-2xl bg-card border border-indigo-150 dark:border-slate-800 shadow-2xl rounded-3xl overflow-hidden animate-scale-up">
            
            {/* Header */}
            <div className="bg-primary text-white px-6 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-white" />
                <span className="font-bold text-sm tracking-wide">Convert JD to BR</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowJdToBrModal(false);
                  setJdToBrFiles([]);
                  setExcelTemplate(null);
                  setJdCustomIds({});
                  resetJdToBrStatus();
                }}
                className="text-white/80 hover:text-white font-bold"
              >
                ✕
              </button>
            </div>

            {/* Error Alert Display */}
            {errorMessage && (
              <div className="mx-6 mt-4 bg-rose-50 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-400 p-4 rounded-xl flex items-start gap-3 text-xs leading-relaxed">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <div className="flex-1">
                  <span className="font-bold">Execution Error:</span> {errorMessage}
                </div>
                <button onClick={() => setErrorMessage(null)} className="text-rose-500 hover:text-rose-400">
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}

            <div className="p-6 md:p-8 space-y-6 max-h-[70vh] overflow-y-auto">
              
              {/* SECTION 1: UPLOAD JOB DESCRIPTIONS */}
              <section className="space-y-3">
                <h2 className="text-xs font-bold text-muted-foreground uppercase tracking-widest flex items-center gap-2">
                  <span className="h-4 w-1 bg-indigo-500 rounded-full" />
                  Upload Job Descriptions
                </h2>
                
                {/* Dropzone */}
                <div 
                  onDragOver={handleJdToBrDrag}
                  onDrop={handleJdToBrDrop}
                  onClick={() => document.getElementById('jd-to-br-selector')?.click()}
                  className="border-2 border-dashed border-border hover:border-indigo-500/60 dark:hover:border-violet-500/60 bg-slate-50/50 dark:bg-slate-950/40 hover:bg-indigo-50/10 dark:hover:bg-slate-900/10 rounded-2xl p-6 text-center cursor-pointer transition duration-300 relative group flex flex-col items-center justify-center gap-2"
                >
                  <input 
                    type="file" 
                    id="jd-to-br-selector" 
                    multiple 
                    accept={acceptTypes('word', 'pdf')} 
                    className="hidden" 
                    onChange={handleJdToBrSelect}
                    onClick={(e) => e.stopPropagation()}
                  />
                  <Upload className="h-8 w-8 text-primary group-hover:text-indigo-400 transition" />
                  <div>
                    <span className="text-xs font-bold text-muted-foreground block">Drag & Drop JDs or click to select</span>
                    <span className="text-[10px] text-muted-foreground mt-1 block">Accepts Word (.docx) and PDF (.pdf) files</span>
                  </div>
                </div>

                {/* JD files listing */}
                {jdToBrFiles.length > 0 && (
                  <div className="space-y-2 max-h-[180px] overflow-y-auto pr-1">
                    {jdToBrFiles.map((file, idx) => (
                      <div key={idx} className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs bg-slate-50 dark:bg-slate-950/80 border border-slate-200 dark:border-slate-900/60 p-3 rounded-xl">
                        <div className="flex items-center gap-2 truncate text-muted-foreground font-medium flex-1">
                          <FileText className="h-4 w-4 text-primary shrink-0" />
                          <span className="truncate max-w-[220px]">{file.name}</span>
                          <span className="text-[10px] text-slate-500 font-mono">({(file.size / 1024).toFixed(0)} KB)</span>
                        </div>
                        
                        <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto">
                          <div className="relative rounded-xl overflow-hidden border border-border focus-within:border-indigo-500 bg-card/40 flex items-center w-[140px]">
                            <input
                              type="text"
                              placeholder="Auto Req ID"
                              value={jdCustomIds[file.name] || ''}
                              onChange={(e) => handleJdIdChange(file.name, e.target.value)}
                              className="w-full bg-transparent px-3 py-1.5 text-[11px] font-mono font-bold text-slate-700 dark:text-slate-200 focus:outline-none placeholder-slate-400 dark:placeholder-slate-600"
                            />
                          </div>
                          
                          <button 
                            onClick={() => removeJdToBrFile(idx)} 
                            className="p-1.5 hover:bg-rose-50 dark:hover:bg-rose-950/20 text-slate-400 hover:text-rose-500 rounded-lg cursor-pointer transition font-bold"
                          >
                            ✕
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              {/* SECTION 2: UPLOAD EXCEL TEMPLATE */}
              <section className="space-y-3">
                <h2 className="text-xs font-bold text-muted-foreground uppercase tracking-widest flex items-center gap-2">
                  <span className="h-4 w-1 bg-indigo-500 rounded-full" />
                  Upload Excel Template
                </h2>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="md:col-span-2">
                    <input 
                      type="file" 
                      id="jd-to-br-excel-selector" 
                      accept={acceptTypes('xlsx')} 
                      className="hidden" 
                      onChange={handleJdToBrExcelSelect}
                    />
                    <label 
                      htmlFor="jd-to-br-excel-selector"
                      className="flex items-center gap-3 border border-border bg-slate-50/50 dark:bg-slate-950/40 hover:bg-indigo-50/20 dark:hover:bg-slate-900/10 px-4 py-4 rounded-2xl cursor-pointer text-xs font-medium text-muted-foreground hover:border-emerald-500/40 dark:hover:border-emerald-500/40 transition group"
                    >
                      <div className="h-9 w-9 bg-card border border-border group-hover:border-emerald-500/20 group-hover:bg-emerald-600/10 rounded-xl flex items-center justify-center transition">
                        <FileText className={`h-4.5 w-4.5 ${excelTemplate ? 'text-emerald-500' : 'text-slate-400'}`} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <span className="block font-bold truncate">
                          {excelTemplate ? 'Replace Excel Template' : 'Choose Excel Template File'}
                        </span>
                        <span className="text-[10px] text-muted-foreground mt-0.5 block truncate">
                          {excelTemplate ? excelTemplate.name : 'Select demand sheet template (.xlsx)'}
                        </span>
                      </div>
                    </label>
                  </div>

                  {/* Template Status Indicator */}
                  <div className="bg-slate-50 dark:bg-slate-950/80 border border-slate-100 dark:border-slate-900 rounded-2xl p-4 flex flex-col justify-center text-xs space-y-1">
                    <span className="text-muted-foreground font-semibold block uppercase text-[9px] tracking-wider">Template Status</span>
                    <span className={`font-bold text-xs ${excelTemplate ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-500'}`}>
                      {excelTemplate ? 'Ready to Append' : 'Missing File'}
                    </span>
                  </div>
                </div>
              </section>

              {/* SECTION 3: GENERATE & DOWNLOAD */}
              <section className="pt-4 border-t border-slate-100 dark:border-slate-850 space-y-4">
                
                {!downloadUrl ? (
                  <Button 
                    onClick={handleGenerateClick}
                    disabled={isProcessing || jdToBrFiles.length === 0 || !excelTemplate}
                    className="w-full h-12 bg-primary hover:from-indigo-700 hover:to-violet-700 disabled:from-slate-200 disabled:to-slate-200 disabled:dark:from-slate-800 disabled:dark:to-slate-800 text-white disabled:text-slate-400 disabled:dark:text-slate-500 font-bold rounded-2xl text-xs transition shadow-md shadow-indigo-500/10 flex items-center justify-center gap-2"
                  >
                    {isProcessing ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Generating spreadsheet...
                      </>
                    ) : (
                      <>
                        <Sparkles className="h-4 w-4" />
                        Generate Updated Excel
                      </>
                    )}
                  </Button>
                ) : (
                  <div className="space-y-4 animate-fade-in">
                    {/* Success notification */}
                    <div className="bg-emerald-50 dark:bg-emerald-950/10 border border-emerald-100 dark:border-emerald-900 text-emerald-700 dark:text-emerald-400 p-4.5 rounded-2xl flex items-start gap-3 text-xs leading-relaxed">
                      <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-500 mt-0.5" />
                      <div>
                        <span className="font-bold block text-slate-800 dark:text-slate-200">Generation Complete!</span>
                        <span>Extracted JD data rows have been mapped and successfully appended into the Excel template. styles, formatting, hidden sheets and borders have been fully preserved.</span>
                      </div>
                    </div>

                    {/* Download & Reset actions */}
                    <div className="flex flex-col sm:flex-row gap-3">
                      <a 
                        href={downloadUrl}
                        download={outputFilename}
                        className="flex-1 h-12 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold rounded-2xl text-xs transition shadow-lg shadow-emerald-500/15 flex items-center justify-center gap-2 active:scale-95 text-center"
                      >
                        <Download className="h-4 w-4" />
                        Download Updated Excel
                      </a>

                      <Button 
                        onClick={resetJdToBrStatus}
                        variant="ghost"
                        className="h-12 border border-border text-muted-foreground font-semibold px-6 rounded-2xl text-xs active:scale-95"
                      >
                        Start Over
                      </Button>
                    </div>
                  </div>
                )}

                {/* Loading Progress Text indicator */}
                {isProcessing && progressText && (
                  <div className="flex items-center justify-center gap-2 text-xs text-primary animate-pulse font-medium">
                    <span>{progressText}</span>
                  </div>
                )}
              </section>

            </div>
          </Card>
        </div>
      )}

      {/* Interactive Step-by-Step Auto Req ID Wizard Modal */}
      {isWizardOpen && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md transition-all duration-300 text-foreground">
          <div className="relative w-full max-w-lg bg-card border border-border rounded-3xl p-6 md:p-8 shadow-2xl space-y-6 animate-scale-up">
            
            {/* Close button */}
            <button 
              onClick={() => setIsWizardOpen(false)}
              className="absolute top-4 right-4 p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-200 rounded-xl transition cursor-pointer font-bold"
            >
              ✕
            </button>

            {/* Header & Step progress */}
            <div className="space-y-2 relative">
              <span className="text-[10px] font-bold text-primary dark:text-violet-400 uppercase tracking-widest block font-black">
                Auto Req ID Wizard
              </span>
              <h3 className="text-base font-black text-foreground flex items-center gap-2 tracking-tight">
                <span>Set ID for JD {wizardIndex + 1} of {jdToBrFiles.length}</span>
              </h3>
              
              {/* Progress visual bar */}
              <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-950 rounded-full overflow-hidden flex gap-0.5 mt-2">
                {jdToBrFiles.map((_, idx) => (
                  <div 
                    key={idx}
                    className={`h-full flex-1 transition-all duration-300 ${
                      idx === wizardIndex 
                        ? 'bg-indigo-600' 
                        : idx < wizardIndex 
                          ? 'bg-emerald-50' 
                          : 'bg-slate-200 dark:bg-slate-800'
                    }`}
                  />
                ))}
              </div>
            </div>

            {/* JD File details */}
            <div className="bg-slate-50 dark:bg-slate-950/60 border border-slate-150 dark:border-slate-900/60 rounded-2xl p-4 flex items-center gap-3">
              <div className="h-10 w-10 bg-indigo-50 dark:bg-violet-500/10 border border-indigo-100 dark:border-violet-500/20 rounded-xl flex items-center justify-center shrink-0">
                <FileText className="h-5 w-5 text-primary" />
              </div>
              <div className="min-w-0 flex-1">
                <span className="text-[10px] text-muted-foreground font-bold block uppercase tracking-wider">Current File</span>
                <span className="text-xs font-bold text-slate-700 dark:text-slate-200 block truncate">
                  {jdToBrFiles[wizardIndex]?.name}
                </span>
                <span className="text-[9px] text-slate-500 font-mono">
                  {jdToBrFiles[wizardIndex] ? (jdToBrFiles[wizardIndex].size / 1024).toFixed(0) : 0} KB
                </span>
              </div>
            </div>

            {/* Input box */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-muted-foreground block">
                Enter Auto Req ID:
              </label>
              
              <div className="relative rounded-2xl overflow-hidden border border-border focus-within:border-indigo-500 bg-white dark:bg-slate-950 flex items-center pr-4 shadow-sm">
                <input
                  key={wizardIndex}
                  type="text"
                  placeholder="e.g. 45091"
                  value={wizardTempIds[jdToBrFiles[wizardIndex]?.name] || ''}
                  onChange={(e) => {
                    const val = e.target.value;
                    setWizardTempIds(prev => ({
                      ...prev,
                      [jdToBrFiles[wizardIndex].name]: val
                    }));
                  }}
                  autoFocus
                  className="w-full bg-transparent px-4 py-3 text-sm font-mono font-bold text-foreground focus:outline-none placeholder-slate-300 dark:placeholder-slate-700 tracking-wider"
                />
              </div>
              <p className="text-[10px] text-muted-foreground leading-normal">
                Provide an Auto Req ID. Leave empty/skip to auto-generate sequentially from the Excel sheet's last value.
              </p>
            </div>

            {/* Actions */}
            <div className="flex items-center gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
              {wizardIndex > 0 && (
                <Button
                  type="button"
                  onClick={() => setWizardIndex(prev => prev - 1)}
                  variant="ghost"
                  className="flex-1 border border-border text-muted-foreground font-semibold py-3 rounded-xl text-xs"
                >
                  Back
                </Button>
              )}
              
              <Button
                type="button"
                onClick={() => {
                  setWizardTempIds(prev => {
                    const copy = { ...prev };
                    delete copy[jdToBrFiles[wizardIndex].name];
                    return copy;
                  });
                  handleWizardNext();
                }}
                variant="ghost"
                className="flex-1 text-muted-foreground font-semibold py-3 rounded-xl text-xs"
              >
                Skip / Auto-gen
              </Button>

              <Button
                type="button"
                onClick={handleWizardNext}
                className="flex-1 bg-primary hover:from-indigo-700 hover:to-violet-700 text-white font-bold py-3 rounded-xl text-xs shadow-md shadow-indigo-500/10"
              >
                {wizardIndex === jdToBrFiles.length - 1 ? 'Finish & Generate' : 'Next File'}
              </Button>
            </div>

          </div>
        </div>
      )}

      {showPasswordModal && canChangePassword && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in text-foreground">
          <Card className="w-full max-w-md bg-card border border-indigo-150 dark:border-slate-800 shadow-2xl rounded-3xl overflow-hidden animate-scale-up">
            <div className="bg-gradient-to-r from-indigo-600 to-violet-600 text-white px-6 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <KeyRound className="w-5 h-5 text-white" />
                <span className="font-bold text-sm tracking-wide">Change password</span>
              </div>
              <button
                type="button"
                onClick={closePasswordModal}
                className="text-white/80 hover:text-white font-bold"
              >
                ✕
              </button>
            </div>

            <div className="p-6 space-y-4">
              <p className="text-xs text-muted-foreground font-semibold leading-relaxed">
                Update the admin password for {adminEmail}. You will use the new password the next time you sign in.
              </p>
              <div className="space-y-3">
                <input
                  type="password"
                  value={currentPasswordInput}
                  onChange={(e) => setCurrentPasswordInput(e.target.value)}
                  placeholder="Current password"
                  className="w-full rounded-xl border border-border bg-slate-50/50 dark:bg-slate-950 p-3 text-xs font-bold text-slate-850 dark:text-slate-100 outline-none focus:ring-2 focus:ring-indigo-400/50"
                  autoFocus
                />
                <input
                  type="password"
                  value={newPasswordInput}
                  onChange={(e) => setNewPasswordInput(e.target.value)}
                  placeholder="New password (min 5 characters)"
                  className="w-full rounded-xl border border-border bg-slate-50/50 dark:bg-slate-950 p-3 text-xs font-bold text-slate-850 dark:text-slate-100 outline-none focus:ring-2 focus:ring-indigo-400/50"
                />
                <input
                  type="password"
                  value={confirmPasswordInput}
                  onChange={(e) => setConfirmPasswordInput(e.target.value)}
                  placeholder="Confirm new password"
                  className="w-full rounded-xl border border-border bg-slate-50/50 dark:bg-slate-950 p-3 text-xs font-bold text-slate-850 dark:text-slate-100 outline-none focus:ring-2 focus:ring-indigo-400/50"
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !passwordModalSaving) {
                      handleChangeAdminPassword();
                    }
                  }}
                />
                {passwordModalError && (
                  <p className="text-[10px] text-red-500 font-bold mt-1.5 flex items-center gap-1">
                    ⚠️ {passwordModalError}
                  </p>
                )}
              </div>
            </div>

            <div className="bg-slate-50 dark:bg-slate-950/20 border-t border-slate-100 dark:border-slate-800 px-6 py-4 flex justify-end gap-2">
              <Button
                variant="ghost"
                onClick={closePasswordModal}
                disabled={passwordModalSaving}
                className="rounded-xl font-bold text-xs"
              >
                Cancel
              </Button>
              <Button
                onClick={handleChangeAdminPassword}
                disabled={passwordModalSaving}
                className="bg-primary hover:from-indigo-700 hover:to-violet-700 text-white rounded-xl font-bold shadow-md shadow-indigo-500/20 text-xs gap-2"
              >
                {passwordModalSaving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Save password
              </Button>
            </div>
          </Card>
        </div>
      )}

      {showQuickSearch && (
        <QuickSearchModal
          employees={employees}
          candidates={resumes}
          jds={jds}
          initialJdId={
            selectedJdId && selectedJdId !== "all" && !selectedJdId.includes("@")
              ? selectedJdId
              : ""
          }
          onClose={() => setShowQuickSearch(false)}
        />
      )}
    </div>
  );
}

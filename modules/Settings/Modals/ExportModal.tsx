import { SettingsStagger } from "@/components/animations/SettingsCardEntrance";
import { workspaceRepository } from "@/modules/Core/Repository/Index";
import type { ExportItemStatus } from "@/modules/Backup/exportBatch";
import { backupFileStem, type BackupWorkspaceScope } from "@/modules/Backup/workspaceScope";
import { SettingsSheetHandle } from "../Components/SettingsSheetHandle";
import { tonalButtonSurface } from "@/theme/surfaceTreatment";
import { backupFailure } from "@/modules/Backup/errors";
import {
  BACKUP_SECTIONS,
  SECTION_LABELS,
  type BackupSection,
} from "@/modules/Backup/model";
import { settingsShape } from "@/theme/settingsShape";
/* eslint-disable react/no-unescaped-entities */
import { SlideConfirmControl } from "@/components/alert/AlertModal";
import { InlineDatePicker } from "@/components/datepicker/DatePickerModal";
import { AnimatedPaperModal } from "@/components/modal/modal";
import { useAppDispatch, useAppSelector } from "@/hooks/Redux";
import { useDataTransferControls } from "@/hooks/use-datatransfer-controls";
import type { ExportResult } from "@/hooks/use-import-export";
import {
  markWorkspaceBackedUpAsync,
  selectActiveWorkspace,
  selectActiveWorkspaceId,
} from "@/modules/Core/Slices/WorkspaceSlice";
import { isEncryptionSupported } from "@/utils/CryptoUtils";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import * as Sharing from "expo-sharing";
import React from "react";
import {
  Keyboard,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from "react-native";
import { Button, TextInput, useTheme } from "react-native-paper";
import { DesignText as Text } from "@/components/DesignText";
import { useModalInsets } from "@/hooks/use-modal-insets";
import { SettingsHeader } from "../Components/SettingsHeader";
import { SettingsSwitch } from "../Components/SettingsSwitch";

/** Parse a "YYYY-MM" string and return a Date set to the 1st of that month */
function parseYearMonth(ym: string): Date {
  const [y, m] = ym.split("-").map(Number);
  return new Date(y, m - 1, 1);
}

/** Format a "YYYY-MM" string as "Jan 2024" */
function formatYearMonth(ym: string): string {
  if (!ym) return "";
  return parseYearMonth(ym).toLocaleDateString(undefined, {
    month: "short",
    year: "numeric",
  });
}

/** Format a "YYYY-MM-DD" iso string as "15 Jun 2025" */
function formatIsoDate(iso: string): string {
  if (!iso) return "";
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

/** Convert { label: "Jan 24", value: "2024-01" }[] → group by year */
function groupMonthsByYear(
  options: { label: string; value: string }[],
): { year: number; months: { label: string; value: string }[] }[] {
  const map = new Map<number, { label: string; value: string }[]>();
  for (const opt of options) {
    const year = Number(opt.value.split("-")[0]);
    if (!map.has(year)) map.set(year, []);
    map.get(year)!.push(opt);
  }
  // Sort months within each year Jan→Dec
  for (const [, months] of map) {
    months.sort((a, b) => a.value.localeCompare(b.value));
  }
  // Return years in ascending order
  return Array.from(map.entries())
    .sort(([a], [b]) => a - b)
    .map(([year, months]) => ({ year, months }));
}

// ─── Section header ───────────────────────────────────────────────────────────

function SectionHeader({ label }: { label: string }) {
  const theme = useTheme();
  return (
    <Text
      style={[styles.sectionHeader, { color: theme.colors.onSurfaceVariant }]}
    >
      {label.toUpperCase()}
    </Text>
  );
}

// ─── Card wrapper ─────────────────────────────────────────────────────────────

function Card({ children }: { children: React.ReactNode }) {
  const theme = useTheme();
  return (
    <View
      style={[
        styles.card,
        settingsShape(theme),
        {
          backgroundColor: tonalButtonSurface(theme, theme.colors.elevation.level1),
          borderColor: theme.colors.outlineVariant,
        },
      ]}
    >
      {children}
    </View>
  );
}

// ─── Scope card — with optional inline picker ─────────────────────────────────

function ScopeCard({
  icon,
  label,
  description,
  active,
  onPress,
  children,
  squareBottom,
}: {
  icon: keyof typeof MaterialCommunityIcons.glyphMap;
  label: string;
  description: string;
  active: boolean;
  onPress: () => void;
  children?: React.ReactNode;
  isLast?: boolean;
  squareBottom?: boolean;
}) {
  const theme = useTheme();
  return (
    <View
      style={[
        styles.scopeCard,
        settingsShape(theme),
        {
          backgroundColor: active
            ? theme.colors.primaryContainer
            : tonalButtonSurface(theme, theme.colors.elevation.level2),
          borderColor: active
            ? theme.colors.primary
            : theme.colors.outlineVariant,
          borderWidth: active ? 1.5 : 1,
          borderBottomLeftRadius: squareBottom
            ? 0
            : (settingsShape(theme)?.borderRadius ?? 16),
          borderBottomRightRadius: squareBottom
            ? 0
            : (settingsShape(theme)?.borderRadius ?? 16),
        },
      ]}
    >
      {/* Tappable header row */}
      <Pressable
        onPress={onPress}
        accessibilityRole="radio"
        accessibilityState={{ checked: active }}
        style={({ pressed }) => [
          styles.scopeCardHeader,
          { opacity: pressed ? 0.88 : 1 },
        ]}
      >
        <View
          style={[
            styles.scopeIcon,
            {
              backgroundColor: active
                ? theme.colors.primary
                : tonalButtonSurface(theme, theme.colors.elevation.level3),
            },
          ]}
        >
          <MaterialCommunityIcons
            name={icon}
            size={20}
            color={
              active ? theme.colors.onPrimary : theme.colors.onSurfaceVariant
            }
          />
        </View>
        <View style={styles.scopeText}>
          <Text
            style={[
              styles.scopeLabel,
              {
                color: active
                  ? theme.colors.onPrimaryContainer
                  : theme.colors.onSurface,
                fontWeight: active ? "700" : "600",
              },
            ]}
          >
            {label}
          </Text>
          <Text
            style={[
              styles.scopeDesc,
              {
                color: active
                  ? theme.colors.onPrimaryContainer
                  : theme.colors.onSurfaceVariant,
                opacity: active ? 0.75 : 1,
              },
            ]}
          >
            {description}
          </Text>
        </View>
        {active ? (
          <MaterialCommunityIcons
            name="check-circle"
            size={22}
            color={theme.colors.primary}
          />
        ) : (
          <View
            style={[
              styles.radioRing,
              { borderColor: theme.colors.outlineVariant },
            ]}
          />
        )}
      </Pressable>

      {/* Inline picker — only shown when active and children provided */}
      {active && children ? (
        <>
          <View
            style={[
              styles.pickerDivider,
              {
                backgroundColor: active
                  ? theme.colors.primary
                  : theme.colors.outlineVariant,
                opacity: 0.2,
              },
            ]}
          />
          <View style={styles.pickerWrap}>{children}</View>
        </>
      ) : null}
    </View>
  );
}

// ─── All transactions – conjoined summary card ────────────────────────────────

function AllTransactionsSummary({
  availableMonths,
}: {
  availableMonths: { label: string; value: string }[];
}) {
  const theme = useTheme();

  if (availableMonths.length === 0) return null;

  const sorted = [...availableMonths].sort((a, b) =>
    a.value.localeCompare(b.value),
  );
  const first = sorted[0].value;
  const last = sorted[sorted.length - 1].value;

  const isSingle = first === last;

  return (
    <View
      style={[
        styles.conjoinedSummary,
        {
          backgroundColor: "transparent",
          borderWidth: 0,
        },
      ]}
    >
      <View style={styles.summaryRow}>
        <MaterialCommunityIcons
          name="calendar-range-outline"
          size={15}
          color={theme.colors.onSurfaceVariant}
        />
        <Text
          style={[styles.summaryText, { color: theme.colors.onSurfaceVariant }]}
        >
          {isSingle
            ? formatYearMonth(first)
            : `${formatYearMonth(first)} → ${formatYearMonth(last)}`}
        </Text>
        <Text style={[styles.summaryChip, { color: theme.colors.primary }]}>
          {availableMonths.length}{" "}
          {availableMonths.length === 1 ? "month" : "months"}
        </Text>
      </View>
    </View>
  );
}

// ─── One-month picker — grouped by year ──────────────────────────────────────

function MonthGridPicker({
  options,
  selected,
  onSelect,
}: {
  options: { label: string; value: string }[];
  selected: string;
  onSelect: (value: string) => void;
}) {
  const theme = useTheme();
  const grouped = groupMonthsByYear(options);

  return (
    <View style={{ gap: 16 }}>
      {grouped.map(({ year, months }) => (
        <View key={year} style={{ gap: 8 }}>
          <Text
            style={[
              styles.yearLabel,
              { color: theme.colors.onPrimaryContainer, opacity: 0.6 },
            ]}
          >
            {year}
          </Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.monthScrollRow}
          >
            {months.map((opt) => {
              const active = opt.value === selected;
              const shortLabel = opt.label.split(" ")[0]; // "Jan", "Feb" …
              return (
                <Pressable
                  key={opt.value}
                  onPress={() => onSelect(opt.value)}
                  style={({ pressed }) => [
                    styles.monthGridPill,
                    {
                      backgroundColor: active
                        ? theme.colors.primary
                        : tonalButtonSurface(theme, theme.colors.elevation.level3),
                      borderColor: active
                        ? theme.colors.primary
                        : theme.colors.outlineVariant,
                      borderWidth: active ? 0 : 1,
                      opacity: pressed ? 0.75 : 1,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.monthGridPillText,
                      {
                        color: active
                          ? theme.colors.onPrimary
                          : theme.colors.onSurface,
                        fontWeight: active ? "700" : "500",
                      },
                    ]}
                  >
                    {shortLabel}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
      ))}
    </View>
  );
}

// ─── Date range picker using InlineDatePicker ─────────────────────────────────

function DateRangePicker({
  startDate,
  endDate,
  onStartChange,
  onEndChange,
}: {
  startDate: string;
  endDate: string;
  onStartChange: (iso: string) => void;
  onEndChange: (iso: string) => void;
}) {
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const insets = useModalInsets();

  const [fromPickerVisible, setFromPickerVisible] = React.useState(false);
  const [toPickerVisible, setToPickerVisible] = React.useState(false);

  const today = new Date();
  const [fromMonth, setFromMonth] = React.useState(today.getMonth());
  const [fromYear, setFromYear] = React.useState(today.getFullYear());
  const [toMonth, setToMonth] = React.useState(today.getMonth());
  const [toYear, setToYear] = React.useState(today.getFullYear());

  const isMobile = Platform.OS !== "web" || width < 768;

  return (
    <View style={{ gap: 10 }}>
      {/* FROM and TO side-by-side */}
      <View style={styles.dateRangeRow}>
        {/* FROM */}
        <View style={[styles.dateRangeCol, { gap: 6 }]}>
          <View style={styles.dateRangeLabel}>
            <MaterialCommunityIcons
              name="calendar-start"
              size={13}
              color={theme.colors.primary}
            />
            <Text
              style={[
                styles.dateRangeLabelText,
                { color: theme.colors.onPrimaryContainer, opacity: 0.7 },
              ]}
            >
              FROM
            </Text>
          </View>
          <Pressable
            onPress={() => setFromPickerVisible(true)}
            style={({ pressed }) => [
              styles.dateButton,
              {
                backgroundColor: tonalButtonSurface(theme, theme.colors.elevation.level3),
                borderColor: startDate
                  ? theme.colors.primary
                  : theme.colors.outlineVariant,
                borderWidth: startDate ? 1.5 : 1,
                opacity: pressed ? 0.8 : 1,
              },
            ]}
          >
            <MaterialCommunityIcons
              name="calendar-blank-outline"
              size={16}
              color={
                startDate ? theme.colors.primary : theme.colors.onSurfaceVariant
              }
            />
            <Text
              style={[
                styles.dateButtonText,
                {
                  color: startDate
                    ? theme.colors.onPrimaryContainer
                    : theme.colors.onSurfaceVariant,
                  fontWeight: startDate ? "600" : "400",
                },
              ]}
              numberOfLines={1}
            >
              {startDate ? formatIsoDate(startDate) : "Start date"}
            </Text>
            {startDate ? (
              <Pressable hitSlop={8} onPress={() => onStartChange("")}>
                <MaterialCommunityIcons
                  name="close-circle"
                  size={14}
                  color={theme.colors.onSurfaceVariant}
                />
              </Pressable>
            ) : null}
          </Pressable>
        </View>

        {/* Arrow */}
        <MaterialCommunityIcons
          name="arrow-right"
          size={18}
          color={theme.colors.onSurfaceVariant}
          style={styles.dateRangeArrow}
        />

        {/* TO */}
        <View style={[styles.dateRangeCol, { gap: 6 }]}>
          <View style={styles.dateRangeLabel}>
            <MaterialCommunityIcons
              name="calendar-end"
              size={13}
              color={theme.colors.primary}
            />
            <Text
              style={[
                styles.dateRangeLabelText,
                { color: theme.colors.onPrimaryContainer, opacity: 0.7 },
              ]}
            >
              TO
            </Text>
          </View>
          <Pressable
            onPress={() => setToPickerVisible(true)}
            style={({ pressed }) => [
              styles.dateButton,
              {
                backgroundColor: tonalButtonSurface(theme, theme.colors.elevation.level3),
                borderColor: endDate
                  ? theme.colors.primary
                  : theme.colors.outlineVariant,
                borderWidth: endDate ? 1.5 : 1,
                opacity: pressed ? 0.8 : 1,
              },
            ]}
          >
            <MaterialCommunityIcons
              name="calendar-blank-outline"
              size={16}
              color={
                endDate ? theme.colors.primary : theme.colors.onSurfaceVariant
              }
            />
            <Text
              style={[
                styles.dateButtonText,
                {
                  color: endDate
                    ? theme.colors.onPrimaryContainer
                    : theme.colors.onSurfaceVariant,
                  fontWeight: endDate ? "600" : "400",
                },
              ]}
              numberOfLines={1}
            >
              {endDate ? formatIsoDate(endDate) : "End date"}
            </Text>
            {endDate ? (
              <Pressable hitSlop={8} onPress={() => onEndChange("")}>
                <MaterialCommunityIcons
                  name="close-circle"
                  size={14}
                  color={theme.colors.onSurfaceVariant}
                />
              </Pressable>
            ) : null}
          </Pressable>
        </View>
      </View>

      {/* FROM date picker */}
      <InlineDatePicker
        visible={fromPickerVisible}
        onDismiss={() => setFromPickerVisible(false)}
        date={startDate}
        onDateChange={(iso: string) => {
          onStartChange(iso);
          setFromPickerVisible(false);
        }}
        isMobileLayout={isMobile}
        width={width}
        bottom={insets.bottom}
        calendarMonth={fromMonth}
        calendarYear={fromYear}
        onMonthChange={setFromMonth}
        onYearChange={setFromYear}
        disableFuture
        showSummaryCard
      />

      {/* TO date picker */}
      <InlineDatePicker
        visible={toPickerVisible}
        onDismiss={() => setToPickerVisible(false)}
        date={endDate}
        onDateChange={(iso: string) => {
          onEndChange(iso);
          setToPickerVisible(false);
        }}
        isMobileLayout={isMobile}
        width={width}
        bottom={insets.bottom}
        calendarMonth={toMonth}
        calendarYear={toYear}
        onMonthChange={setToMonth}
        onYearChange={setToYear}
        disableFuture
        minDate={startDate || undefined}
        showSummaryCard
      />
    </View>
  );
}

function ExportReview({
  fileName,
  workspaceScope,
  exportScope,
  singleMonth,
  rangeStartDate,
  rangeEndDate,
  encryptBackup,
  selectedSections,
  separateFiles,
}: {
  fileName: string;
  workspaceScope: BackupWorkspaceScope;
  exportScope: string;
  singleMonth: string;
  rangeStartDate: string;
  rangeEndDate: string;
  encryptBackup: boolean;
  selectedSections: BackupSection[];
  separateFiles: boolean;
}) {
  const theme = useTheme();

  let dateRangeText = "";
  if (exportScope === "all") {
    dateRangeText = "All time";
  } else if (exportScope === "month" && singleMonth) {
    dateRangeText = formatYearMonth(singleMonth);
  } else if (exportScope === "range" && rangeStartDate && rangeEndDate) {
    dateRangeText = `${formatIsoDate(rangeStartDate)} → ${formatIsoDate(rangeEndDate)}`;
  }

  return (
    <View style={{ gap: 12, paddingTop: 4 }}>
      <SectionHeader label="File name" />
      <Text style={{ color: theme.colors.onSurface, fontSize: 17, fontWeight: "700" }}>
        {fileName.replace(/\.(json|zip)$/i, "")}{workspaceScope === "all" || separateFiles ? ".zip" : ".json"}
      </Text>
      <Text
        style={[styles.confirmDesc, { color: theme.colors.onSurfaceVariant }]}
      >
        {selectedSections.map((section) => SECTION_LABELS[section]).join(" · ")}
        {"\n"}
        {workspaceScope === "all"
          ? separateFiles ? "All workspaces · ZIP with one folder per workspace" : "All workspaces · ZIP with one JSON per workspace"
          : separateFiles ? "Current workspace · ZIP with one JSON per section" : "Current workspace · One JSON"}
      </Text>
      <View
        style={[
          styles.confirmSummaryCard,
          settingsShape(theme),
          {
            backgroundColor: tonalButtonSurface(theme, theme.colors.elevation.level2),
            borderColor: theme.colors.outlineVariant,
          },
        ]}
      >
        {/* Transactions */}
        <View style={styles.confirmRow}>
          <MaterialCommunityIcons
            name="swap-vertical"
            size={16}
            color={theme.colors.onSurfaceVariant}
          />
          <Text
            style={[
              styles.confirmRowLabel,
              { color: theme.colors.onSurfaceVariant },
            ]}
          >
            Sections
          </Text>
          <Text
            style={[styles.confirmRowValue, { color: theme.colors.onSurface }]}
          >
            {selectedSections.length}
          </Text>
        </View>

        <View
          style={[
            styles.confirmRowDivider,
            { backgroundColor: theme.colors.outlineVariant },
          ]}
        />

        {/* Date range */}
        <View style={[styles.confirmRow, { alignItems: "flex-start" }]}>
          <MaterialCommunityIcons
            name="calendar-range-outline"
            size={16}
            color={theme.colors.onSurfaceVariant}
            style={{ marginTop: 1 }}
          />
          <Text
            style={[
              styles.confirmRowLabel,
              { color: theme.colors.onSurfaceVariant },
            ]}
          >
            Period
          </Text>
          <Text
            style={[
              styles.confirmRowValue,
              {
                color: theme.colors.onSurface,
                flexShrink: 1,
                textAlign: "right",
              },
            ]}
          >
            {dateRangeText || "—"}
          </Text>
        </View>

        {encryptBackup ? (
          <>
            <View
              style={[
                styles.confirmRowDivider,
                { backgroundColor: theme.colors.outlineVariant },
              ]}
            />
            <View style={styles.confirmRow}>
              <MaterialCommunityIcons
                name="lock-outline"
                size={16}
                color={theme.colors.primary}
              />
              <Text
                style={[
                  styles.confirmRowLabel,
                  { color: theme.colors.primary },
                ]}
              >
                Encrypted
              </Text>
              <Text
                style={[
                  styles.confirmRowValue,
                  { color: theme.colors.primary },
                ]}
              >
                Yes
              </Text>
            </View>
          </>
        ) : null}
      </View>
    </View>
  );

}

type BackupExportModalProps = {
  visible: boolean;
  onDismiss: () => void;
};

export function BackupExportModal({
  visible,
  onDismiss,
}: BackupExportModalProps) {
  const theme = useTheme();
  const insets = useModalInsets();
  const dispatch = useAppDispatch();
  const activeWorkspaceId = useAppSelector(selectActiveWorkspaceId);
  const workspace = useAppSelector(selectActiveWorkspace);
  const encryptionSupported = isEncryptionSupported();

  const {
    exportTransactions,
    exportScope,
    setExportScope,
    availableMonths: currentMonths,
    singleMonth,
    setSingleMonth,
    rangeStartMonth,
    rangeEndMonth,
  } = useDataTransferControls();
  const [rangeStartDate, setRangeStartDate] = React.useState("");
  const [rangeEndDate, setRangeEndDate] = React.useState("");

  const [fileNameDraft, setFileNameDraft] = React.useState("");
  const [fileNameTouched, setFileNameTouched] = React.useState(false);
  const [sections, setSections] = React.useState<BackupSection[]>([
    "transactions",
    "catalogs",
    "budgets",
    "goals",
    "recurring",
    "workspaces",
    "preferences",
  ]);
  const [workspaceScope, setWorkspaceScope] = React.useState<BackupWorkspaceScope>("current");
  const [allMonths, setAllMonths] = React.useState<{ label: string; value: string }[]>([]);
  const availableMonths = workspaceScope === "all" ? allMonths : currentMonths;
  React.useEffect(() => {
    if (!visible || workspaceScope !== "all") return;
    let active = true;
    void workspaceRepository.getBackupTransactionMonths().then(months => {
      if (active) setAllMonths(months.map(value => ({ value, label: formatYearMonth(value) })));
    }).catch(() => { if (active) setAllMonths([]); });
    return () => { active = false; };
  }, [visible, workspaceScope]);
  React.useEffect(() => {
    if (availableMonths.length && !availableMonths.some(month => month.value === singleMonth))
      setSingleMonth(availableMonths[0].value);
  }, [availableMonths, singleMonth, setSingleMonth]);
  const [exportItems, setExportItems] = React.useState<ExportItemStatus[]>([]);
  const [separateFiles, setSeparateFiles] = React.useState(false);
  const [encryptBackup, setEncryptBackup] = React.useState(false);
  const [exportPassword, setExportPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [exportResult, setExportResult] = React.useState<ExportResult | null>(
    null,
  );
  const [exportIssue, setExportIssue] = React.useState<{
    reason: string;
    recovery: string;
  } | null>(null);
  const [isExporting, setIsExporting] = React.useState(false);
  const [isSharing, setIsSharing] = React.useState(false);
  const [step, setStep] = React.useState(0);

  const suggestedName = (workspaceScope === "all" ? "Tally-workspaces" : backupFileStem(workspace?.name ?? "Workspace"))
    + "-" + new Date().toISOString().slice(0, 10);
  React.useEffect(() => {
    if (!fileNameTouched) setFileNameDraft(suggestedName);
  }, [suggestedName, fileNameTouched]);

  React.useEffect(() => {
    if (visible) return;
    setWorkspaceScope("current");
    setExportResult(null);
    setExportItems([]);
    setExportIssue(null);
    setStep(0);
    setConfirmPassword("");
    setEncryptBackup(false);
    setExportPassword("");
    setFileNameTouched(false);
  }, [visible]);

  const hasMonths = availableMonths.length > 0;

  const canContinueContents = sections.length > 0 &&
    (exportScope === "all" ||
      (exportScope === "month" && availableMonths.some(month => month.value === singleMonth)) ||
      (exportScope === "range" &&
        Boolean(rangeStartDate) &&
        Boolean(rangeEndDate) && rangeStartDate <= rangeEndDate));

  const passwordMismatch = confirmPassword.length > 0 && exportPassword !== confirmPassword;
  const canContinueFile = Boolean(fileNameDraft.trim()) && (!encryptBackup || (Boolean(exportPassword.trim()) && exportPassword === confirmPassword));

  const handleExport = React.useCallback(async () => {
    setIsExporting(true);
    setExportIssue(null);
    setExportItems([]);
    setExportResult(null);
    try {
      // For range scope, pass the full ISO date strings
      const effectiveStartMonth =
        exportScope === "range" && rangeStartDate
          ? rangeStartDate.slice(0, 7)
          : rangeStartMonth;
      const effectiveEndMonth =
        exportScope === "range" && rangeEndDate
          ? rangeEndDate.slice(0, 7)
          : rangeEndMonth;

      const result = await exportTransactions({
        sections,
        workspaceScope,
        onProgress: setExportItems,
        startDate: exportScope === "range" ? rangeStartDate : undefined,
        endDate: exportScope === "range" ? rangeEndDate : undefined,
        separateFiles,
        scope: exportScope,
        month: exportScope === "month" ? singleMonth : undefined,
        startMonth: exportScope === "range" ? effectiveStartMonth : undefined,
        endMonth: exportScope === "range" ? effectiveEndMonth : undefined,
        fileName: fileNameTouched ? fileNameDraft : undefined,
        encrypt: encryptBackup,
        exportPassword: encryptBackup ? exportPassword.trim() : undefined,
      });
      if (result) {
        setExportResult(result);
        if (result.shareUri) {
          setStep(3);
          await Promise.all((result.workspaceIds ?? [activeWorkspaceId]).map(id =>
            dispatch(markWorkspaceBackedUpAsync({ id, kind: exportScope === "all" ? "full" : exportScope }) as any),
          ));
        }
      } else {
        setExportIssue({
          reason: "Backup was not saved",
          recovery:
            "Choose a writable folder and allow access, then retry. If encryption is enabled, enter a backup password. Your selections are kept.",
        });
      }
    } catch (error) {
      setExportIssue(backupFailure(error, "save"));
    } finally {
      setIsExporting(false);
    }
  }, [
    sections,
    separateFiles,
    encryptBackup,
    exportPassword,
    exportScope,
    exportTransactions,
    fileNameDraft,
    fileNameTouched,
    workspaceScope,
    activeWorkspaceId,
    dispatch,
    rangeEndMonth,
    rangeEndDate,
    rangeStartMonth,
    rangeStartDate,
    singleMonth,
  ]);

  const handleShare = React.useCallback(async () => {
    if (!exportResult?.shareUri || isSharing) return;
    try {
      setIsSharing(true);
      const available = await Sharing.isAvailableAsync();
      if (!available) throw Error("Sharing is unavailable on this device.");
      await Sharing.shareAsync(exportResult.shareUri, {
        mimeType: exportResult.mimeType ?? "application/json",
        dialogTitle: "Share backup file",
        UTI: exportResult.mimeType === "application/zip" ? "public.zip-archive" : "public.json",
      });

    } catch (e) {
      console.error("Share failed:", e);
      setExportIssue(backupFailure(e, "save"));
    } finally {
      setIsSharing(false);
    }
  }, [exportResult, isSharing]);

  const retryItem = async (name: string) => {
    if (!exportResult?.retry || isExporting) return;
    setIsExporting(true);
    try {
      const result = await exportResult.retry(name);
      setExportResult(result);
      if (result.shareUri) {
        setStep(3);
        await Promise.all((result.workspaceIds ?? [activeWorkspaceId]).map(id =>
          dispatch(markWorkspaceBackedUpAsync({ id, kind: exportScope === "all" ? "full" : exportScope }) as any),
        ));
      }
    } catch (error) {
      setExportIssue(backupFailure(error, "save"));
    } finally {
      setIsExporting(false);
    }
  };

  const next = () => { Keyboard.dismiss(); setStep(value => value + 1); };
  const previous = () => { Keyboard.dismiss(); setStep(value => value - 1); };
  const busy = isExporting || isSharing;
  const dismiss = () => { if (!busy) onDismiss(); };

  return (
    <AnimatedPaperModal visible={visible} onDismiss={dismiss} dismissable={!busy} presentation="sheet"
      contentContainerStyle={{ backgroundColor: theme.colors.background, borderTopLeftRadius: 40,
        borderTopRightRadius: 40, height: "88%", maxHeight: "92%", overflow: "hidden" }}
      contentWrapperStyle={{ flex: 1 }}
      keyboardAware includeBottomInset={false}>
      <SettingsSheetHandle />
      <SettingsHeader title={step === 3 ? "Backup saved" : "Create backup"} searchTarget="Backup Export" onBack={dismiss} modal />
      {step < 3 ? <View style={{ paddingHorizontal: 20, paddingBottom: 8, gap: 6 }}>
        <Text style={{ fontSize: 13, fontWeight: "700", color: theme.colors.onSurfaceVariant }} accessibilityLiveRegion="polite">
          {step + 1} of 3 · {["Contents", "File and security", "Review"][step]}
        </Text>
        <View style={{ flexDirection: "row", gap: 5 }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          {[0, 1, 2].map(index => <View key={index} style={{ flex: 1, height: 4, borderRadius: 2,
            backgroundColor: index <= step ? theme.colors.primary : theme.colors.outlineVariant }} />)}
        </View>
      </View> : null}
      <ScrollView key={step} style={{ flex: 1 }} contentContainerStyle={[styles.scrollContent, { paddingBottom: 18 }]}
        showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        {step === 0 ? <SettingsStagger>
        <SectionHeader label="Workspaces" />
        <ScopeCard icon="briefcase-outline" label="Current workspace"
          description="Back up the workspace you are using"
          active={workspaceScope === "current"} onPress={() => setWorkspaceScope("current")} />
        <ScopeCard icon="briefcase-variant-outline" label="All workspaces"
          description="Package every workspace in one ZIP"
          active={workspaceScope === "all"} onPress={() => setWorkspaceScope("all")} />
        <SectionHeader label="Backup contents" />
        <Text style={{ color: theme.colors.onSurfaceVariant }}>
          Appearance, layouts and reminders apply across the app. This option includes them once when selected.
        </Text>
        <View
          style={{
            borderRadius: 20,
            backgroundColor: theme.colors.surface,
            padding: 8,
          }}
        >
          {BACKUP_SECTIONS.map((section) => (
            <Pressable
              key={section}
              accessibilityRole="checkbox"
              accessibilityLabel={`Back up ${SECTION_LABELS[section]}`}
              accessibilityState={{ checked: sections.includes(section) }}
              onPress={() =>
                setSections((previous) =>
                  previous.includes(section)
                    ? previous.filter((s) => s !== section)
                    : [...previous, section],
                )
              }
              style={{
                minHeight: 48,
                paddingHorizontal: 12,
                flexDirection: "row",
                alignItems: "center",
                gap: 12,
              }}
            >
              <MaterialCommunityIcons
                name={
                  sections.includes(section)
                    ? "checkbox-marked"
                    : "checkbox-blank-outline"
                }
                size={23}
                color={theme.colors.primary}
              />
              <Text
                style={{
                  flex: 1,
                  color: theme.colors.onSurface,
                  fontWeight: "700",
                }}
              >
                {SECTION_LABELS[section]}
              </Text>
            </Pressable>
          ))}
        </View>
        <SectionHeader label="Transaction period" />
        <View style={styles.scopeCards}>
          {/* All transactions + conjoined summary */}
          <ScopeCard
            icon="layers-outline"
            label="All time"
            description="Include transactions from any date"
            active={exportScope === "all"}
            onPress={() => setExportScope("all")}
          >
            {exportScope === "all" && hasMonths ? (
              <AllTransactionsSummary availableMonths={availableMonths} />
            ) : null}
          </ScopeCard>

          {hasMonths ? (
            <ScopeCard
              icon="calendar-today"
              label="One month"
              description="Pick a single month"
              active={exportScope === "month"}
              onPress={() => setExportScope("month")}
            >
              <MonthGridPicker
                options={availableMonths}
                selected={singleMonth}
                onSelect={setSingleMonth}
              />
            </ScopeCard>
          ) : null}

          {hasMonths ? (
            <ScopeCard
              icon="calendar-range"
              label="Date range"
              description="Choose a start and end date"
              active={exportScope === "range"}
              onPress={() => setExportScope("range")}
            >
              <DateRangePicker
                startDate={rangeStartDate}
                endDate={rangeEndDate}
                onStartChange={setRangeStartDate}
                onEndChange={setRangeEndDate}
              />
            </ScopeCard>
          ) : null}
        </View>

        {!hasMonths && exportScope !== "all" ? (
          <View style={styles.infoNote}>
            <MaterialCommunityIcons
              name="calendar-remove-outline"
              size={18}
              color={theme.colors.onSurfaceVariant}
            />
            <Text
              style={[
                styles.infoText,
                { color: theme.colors.onSurfaceVariant },
              ]}
            >
              No months available yet. Choose "All time" to continue.
            </Text>
          </View>
        ) : null}
        </SettingsStagger> : null}
        {step === 1 ? <SettingsStagger>
        <SectionHeader label="File name" />
        <TextInput
          mode="outlined"
          value={fileNameDraft}
          onChangeText={(v) => {
            setFileNameDraft(v);
            setFileNameTouched(true);
          }}
          autoCapitalize="none"
          accessibilityLabel="Backup filename"
          autoCorrect={false}
          outlineColor={theme.colors.outlineVariant}
          activeOutlineColor={theme.colors.primary}
          placeholder="Backup filename"
          style={[styles.textInput, { backgroundColor: "transparent" }]}
          outlineStyle={{ borderRadius: 14 }}
          left={
            <TextInput.Icon
              icon="file-document-edit-outline"
              color={theme.colors.onSurfaceVariant}
            />
          }
        />
        <Pressable
          accessibilityRole="switch"
          accessibilityLabel="Split by section"
          accessibilityState={{ checked: separateFiles }}
          onPress={() => setSeparateFiles(!separateFiles)}
          style={{
            minHeight: 60,
            padding: 12,
            borderRadius: 20,
            backgroundColor: theme.colors.surface,
            flexDirection: "row",
            alignItems: "center",
            gap: 10,
          }}
        >
          <View style={{ flex: 1, gap: 3 }}>
            <Text style={{ color: theme.colors.onSurface, fontWeight: "800" }}>
              Split by section
            </Text>
            <Text
              style={{ color: theme.colors.onSurfaceVariant, fontSize: 12 }}
            >
              One JSON per selected section inside the ZIP
            </Text>
          </View>
          <SettingsSwitch accessibilityLabel="Separate files" value={separateFiles} onValueChange={setSeparateFiles} />
        </Pressable>
        <Text style={{ color: theme.colors.onSurfaceVariant, fontSize: 12 }}>
          Required references travel with each section. Recurring schedules include their linked transactions.
        </Text>
        {/* ── Security ── */}
        <SectionHeader label="Security" />
        <Card>
          <Pressable
            onPress={() => {
              if (!encryptionSupported) return;
              setEncryptBackup(!encryptBackup);
            }}
            style={({ pressed }) => [
              styles.toggleRow,
              { opacity: pressed ? 0.88 : 1 },
            ]}
          >
            <View
              style={[
                styles.toggleIcon,
                {
                  backgroundColor: encryptBackup
                    ? theme.colors.primaryContainer
                    : tonalButtonSurface(theme, theme.colors.elevation.level2),
                },
              ]}
            >
              <MaterialCommunityIcons
                name={encryptBackup ? "lock" : "lock-open-outline"}
                size={22}
                color={
                  encryptBackup
                    ? theme.colors.onPrimaryContainer
                    : theme.colors.onSurfaceVariant
                }
              />
            </View>
            <View style={styles.toggleText}>
              <Text
                style={[styles.toggleTitle, { color: theme.colors.onSurface }]}
              >
                Encrypt backup
              </Text>
              <Text
                style={[
                  styles.toggleDesc,
                  { color: theme.colors.onSurfaceVariant },
                ]}
              >
                {encryptBackup
                  ? "Use the password below to open this backup"
                  : encryptionSupported
                    ? "Encrypt each JSON payload with a password"
                    : "Not available in this build"}
              </Text>
            </View>
            <SettingsSwitch
              accessibilityLabel="Encrypt backup"
              value={encryptBackup}
              disabled={!encryptionSupported}
              onValueChange={setEncryptBackup}
            />
          </Pressable>
        </Card>

        {/* ── Security note — no card, just inline text ── */}
        {!encryptBackup ? (
          <View style={[styles.infoNote, { opacity: 0.7 }]}>
            <MaterialCommunityIcons
              name="alert-outline"
              size={15}
              color={theme.colors.error}
            />
            <Text
              style={[
                styles.infoText,
                { color: theme.colors.onSurfaceVariant },
              ]}
            >
              Anyone with access to this backup can read its JSON files.
            </Text>
          </View>
        ) : (
          <View style={[styles.infoNote, { opacity: 0.85 }]}>
            <MaterialCommunityIcons
              name="lock-check-outline"
              size={15}
              color={theme.colors.primary}
            />
            <Text
              style={[
                styles.infoText,
                { color: theme.colors.onSurfaceVariant },
              ]}
            >
              Each JSON payload uses AES encryption. A ZIP holds those encrypted JSON files.
            </Text>
          </View>
        )}
        {encryptBackup ? <View style={{ gap: 10 }}>
          <TextInput label="Backup password" mode="outlined" secureTextEntry autoCapitalize="none" autoCorrect={false}
            value={exportPassword} onChangeText={setExportPassword} />
          <TextInput label="Confirm password" mode="outlined" secureTextEntry autoCapitalize="none" autoCorrect={false}
            value={confirmPassword} onChangeText={setConfirmPassword} error={passwordMismatch} />
          {passwordMismatch ? <Text accessibilityRole="alert" style={{ color: theme.colors.error }}>Passwords do not match.</Text> : null}
        </View> : null}
        </SettingsStagger> : null}
        {step === 2 ? (
          <ExportReview fileName={fileNameDraft.trim()} workspaceScope={workspaceScope} exportScope={exportScope}
            singleMonth={singleMonth} rangeStartDate={rangeStartDate} rangeEndDate={rangeEndDate}
            encryptBackup={encryptBackup} selectedSections={sections} separateFiles={separateFiles} />
        ) : null}
        {step === 3 && exportResult ? <Card>
          <View style={{ gap: 10, padding: 18, alignItems: "center" }}>
            <MaterialCommunityIcons name="check-circle-outline" size={42} color={theme.colors.primary} />
            <Text style={{ textAlign: "center", fontWeight: "700", color: theme.colors.onSurface }}>{exportResult.fileName}</Text>
            {exportResult.encrypted ? <Text style={{ color: theme.colors.onSurfaceVariant }}>Password protected</Text> : null}
          </View>
        </Card> : null}
        {step >= 2 ? <>
        {exportIssue ? (
          <View
            style={{
              padding: 16,
              gap: 10,
              borderRadius: 20,
              backgroundColor: theme.colors.errorContainer,
            }}
          >
            <Text
              accessibilityRole="alert"
              style={{
                fontWeight: "800",
                color: theme.colors.onErrorContainer,
              }}
            >
              {exportIssue.reason}
            </Text>
            <Text style={{ color: theme.colors.onErrorContainer }}>
              {exportIssue.recovery}
            </Text>
          </View>
        ) : null}
        {exportItems.length ? <Card>
          {exportItems.map((item, index) => (
            <View key={index} style={{ padding: 8, gap: 4 }}>
              <Text accessibilityLiveRegion="polite" style={{ color: theme.colors.onSurface }}>
                {item.name} · {item.status}
              </Text>
              {item.error ? <Text style={{ color: theme.colors.error }}>{item.error}</Text> : null}
              {item.status === "failed" ? <Button disabled={isExporting} onPress={() => void retryItem(item.name)}>Retry {item.name}</Button> : null}
            </View>
          ))}
        </Card> : null}
        </> : null}
      </ScrollView>

      <View style={[styles.stickyFooter, { backgroundColor: theme.colors.background,
        borderTopColor: theme.colors.outlineVariant, paddingBottom: Math.max(insets.bottom + 12, 16) }]}>
        {step === 2 ? (
          <SlideConfirmControl label={isExporting ? "Saving…" : "Slide to save"}
            buttonColor={theme.colors.primary} textColor={theme.colors.onPrimary}
            disabled={isExporting || !canContinueContents || !canContinueFile}
            onConfirm={async () => { await handleExport(); return false; }} />
        ) : (
          <Button mode="contained" style={styles.exportBtn} contentStyle={styles.exportBtnContent}
            loading={step === 3 && isSharing}
            disabled={step === 0 ? !canContinueContents : step === 1 ? !canContinueFile : isSharing}
            onPress={step === 3 ? handleShare : next}>
            {step === 3 ? "Share backup" : step === 1 ? "Review backup" : "Continue"}
          </Button>
        )}
        {step === 1 || step === 2 ? <Button disabled={busy} onPress={previous}>Back</Button> : null}
        {step === 3 ? <Button disabled={busy} onPress={dismiss}>Done</Button> : null}
      </View>
    </AnimatedPaperModal>
  );
}
// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  scrollContent: {
    paddingHorizontal: 20,
    gap: 5,
  },
  handle: {
    borderRadius: 999,
    height: 4,
    width: 42,
  },
  handleWrap: {
    alignItems: "center",
    paddingTop: 10,
  },
  sectionHeader: {
    fontSize: 11,
    fontWeight: "600",
    letterSpacing: 0.8,
    marginBottom: 6,
    marginTop: 12,
    paddingHorizontal: 4,
  },
  card: {
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 8,
    overflow: "hidden",
  },
  textInput: {
    fontSize: 16,
    marginBottom: 8,
  },
  // Scope cards
  scopeCards: {
    gap: 8,
    marginBottom: 8,
  },
  scopeCard: {
    borderRadius: 16,
    overflow: "hidden",
  },
  scopeCardHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    padding: 14,
  },
  scopeIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  scopeText: { flex: 1, minWidth: 0, gap: 2 },
  scopeLabel: { fontSize: 15, lineHeight: 20 },
  scopeDesc: { fontSize: 12, lineHeight: 17 },
  radioRing: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    flexShrink: 0,
  },
  // Inline picker
  pickerDivider: {
    height: StyleSheet.hairlineWidth,
    marginHorizontal: 14,
  },
  pickerWrap: {
    padding: 14,
    paddingTop: 12,
  },
  // Conjoined summary card under "all"
  conjoinedSummary: {
    borderRadius: 12,
    borderWidth: 0,
    paddingHorizontal: 0,
    paddingVertical: 4,
    marginTop: 0,
  },
  summaryRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  summaryText: {
    fontSize: 13,
    flex: 1,
  },
  summaryChip: {
    fontSize: 12,
    fontWeight: "700",
  },
  // Year-grouped month grid
  yearLabel: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.6,
    textTransform: "uppercase",
  },
  monthGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  monthGridPill: {
    width: 52,
    height: 36,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  monthGridPillText: {
    fontSize: 13,
    lineHeight: 18,
  },
  // Date range picker
  dateRangeLabel: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  dateRangeLabelText: {
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 0.8,
    textTransform: "uppercase",
  },
  dateButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 11,
  },
  dateButtonText: {
    fontSize: 14,
    flex: 1,
  },
  dateArrow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 0,
  },
  dateArrowLine: {
    flex: 1,
    height: StyleSheet.hairlineWidth,
  },
  rangeSummaryBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginTop: 2,
  },
  rangeSummaryText: {
    fontSize: 12,
    fontWeight: "600",
    flex: 1,
  },
  // Month picker label row
  monthLabelRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  monthLabel: { fontSize: 13, fontWeight: "600", letterSpacing: 0.1 },
  selBadge: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 3,
    marginLeft: 2,
  },
  selBadgeText: { fontSize: 12, fontWeight: "700" },
  pillRow: { flexDirection: "row", gap: 8, paddingVertical: 2 },
  pill: {
    height: 34,
    borderRadius: 999,
    paddingHorizontal: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  pillText: { fontSize: 13, lineHeight: 18 },
  // Toggle row (encrypt)
  toggleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    padding: 14,
  },
  toggleIcon: {
    width: 44,
    height: 44,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  toggleText: { flex: 1, minWidth: 0, gap: 2 },
  toggleTitle: { fontSize: 15, lineHeight: 20, fontWeight: "600" },
  toggleDesc: { fontSize: 12, lineHeight: 17 },
  // Info note — no card background
  infoNote: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    paddingHorizontal: 4,
    paddingVertical: 6,
    marginBottom: 4,
  },
  infoText: { flex: 1, fontSize: 13, lineHeight: 19 },
  // Footer
  stickyFooter: {
    paddingHorizontal: 16,
    paddingTop: 12,
    gap: 6,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  exportBtn: { borderRadius: 14 },
  exportBtnContent: { minHeight: 52 },
  // Export confirm modal
  confirmDesc: {
    fontSize: 14,
    lineHeight: 20,
  },
  confirmSummaryCard: {
    borderRadius: 14,
    borderWidth: 1,
    overflow: "hidden",
  },
  confirmRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  confirmRowLabel: {
    fontSize: 13,
    flex: 1,
  },
  confirmRowValue: {
    fontSize: 14,
    fontWeight: "600",
  },
  confirmRowDivider: {
    height: StyleSheet.hairlineWidth,
    marginHorizontal: 14,
  },
  // Date range row layout
  dateRangeRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 8,
  },
  dateRangeCol: {
    flex: 1,
    minWidth: 0,
  },
  dateRangeArrow: {
    marginBottom: 11, // visually aligns with the date buttons
    flexShrink: 0,
  },

  // Month scroll row inside MonthGridPicker
  monthScrollRow: {
    flexDirection: "row",
    gap: 8,
    paddingVertical: 2,
  },
});

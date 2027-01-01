import { useTabletLayout } from "@/hooks/use-tablet-layout";
import { RecurringControl, RECURRING_PILL_WIDTH } from "@/modules/Recurring/RecurringControl";
import { HistorySuggestionPill } from "./Molecules/HistorySuggestionPill";
import { suggestTransactionDetails } from "../../suggestions";
import { recurringForTransaction, editRecurringTemplate, createRecurringTemplate } from "@/modules/Recurring/repository";
import { frequencyLabel, type Frequency, type RecurringTemplate, type RecurringOccurrence } from "@/modules/Recurring/model";
import type { Transaction } from "@/utils/Types";
import { tonalButtonSurface } from "@/theme/surfaceTreatment";
import { useTransactionPresentation } from "./useTransactionPresentation";
import { LazyModalContent } from "@/components/modal/LazyModalContent";
import { AmountKeypad } from "./Molecules/AmountKeypad";
import { amountSessionReducer, emptyAmountSession } from "./calculatorSession";
import { CalculationControls } from "./Molecules/CalculationControls";
import { AnimatedAmountDisplay } from "./Molecules/AnimatedAmountDisplay";
import { TransactionEntityPickers } from "./Molecules/TransactionEntityPickers";
import Reanimated, {
  Easing as UIEasing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  LinearTransition,
} from "react-native-reanimated";
import { useMotionEnabled } from "@/components/animations/Motion";
import { DesignText as Text } from "@/components/DesignText";
import { CategoryIconBadge } from "@/components/CategoryIconBadge";
import type { ExtendedMD3Theme } from "@/theme/buildPaperTheme";
import { AlertModal } from "@/components/alert/AlertModal";
import {
  CurrencyPickerField,
  type WorkspaceCurrency,
} from "@/components/CurrencyPickerField";
import { InlineDatePicker } from "@/components/datepicker/DatePickerModal";
import { AnimatedPaperModal } from "@/components/modal/modal";
import {
  formatDayChipLabel,
  parseIso,
} from "@/components/pageheader/Dateutils";
import { toast } from "@/components/toast/ToastProvider";
import { TypeToggle } from "@/components/TypeToggle";
import { useAppDispatch, useAppSelector } from "@/hooks/Redux";
import { useBreakpoint } from "@/hooks/use-breakpoints";
import { useWorkspaceDefaults } from "@/hooks/use-workspace-defaults";
import {
  addTransactionAsync,
  confirmRecurringAsync,
  deleteTransactionAsync,
  openEditModal,
  removeTransactionDraft,
  selectAccountColors,
  selectAccountIcons,
  selectActiveAccounts,
  selectActiveExpenseCategories,
  selectActiveIncomeCategories,
  selectActiveTransactionDraft,
  selectActiveTransactionDraftId,
  selectCategoryColors,
  selectCategoryIcons,
  selectEditingTransactionId,
  selectModalMode,
  selectTransactionById,
  selectTransactions,
  updateTransactionAsync,
  upsertTransactionDraft,
} from "@/modules/Core/Slices/TransactionSlice";
import {
  selectActiveWorkspace,
  selectActiveWorkspaceId,
} from "@/modules/Core/Slices/WorkspaceSlice";
import { parseIsoDateOnlyParts } from "@/utils/Date";
import {
  formatAccountLabel,
  getAccountColor,
  getAccountIconName,
  getCategoryColor,
  getCategoryIconName,
  getLastTransaction,
  getTodayDate,
  validateAmount,
} from "@/utils/Helpers";
import { TransactionFormData, TransactionType } from "@/utils/Types";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import React, { useEffect, useLayoutEffect, useMemo, useState } from "react";
import {
  Dimensions, Animated, Keyboard, Pressable, ScrollView, View, useWindowDimensions } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { Portal, TextInput, useTheme } from "react-native-paper";
import { useModalInsets } from "@/hooks/use-modal-insets";
import { DebouncedTextInput } from "./Molecules/DebouncedTextInput";
import { createMainContentStyles, modal, withAlpha } from "./Styles";

interface TransactionModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultType?: TransactionType;
  initialAmount?: string | null;
  initialDate?: string | null;
  onAddDateChange?: (date: string) => void;
  onTransactionAdded?: (date: string) => void;
  nested?: boolean;
  readOnlyTransaction?: (Transaction & { categoryIcon?: string; categoryColor?: string }) | null;
  readOnlySourceLabel?: string;
  createRecurring?: boolean;
  recurringTemplate?: RecurringTemplate | null;
  recurringOccurrence?: { template: RecurringTemplate; occurrence: RecurringOccurrence } | null;
}

const MemoDatePicker = React.memo(InlineDatePicker);

const MAX_NOTE_LENGTH = 40;

// Note pill width-animation tuning
const NOTE_MIN_WIDTH = 100; // smallest pill size when empty/blurred
const NOTE_CHROME_WIDTH = 44;
const NOTE_INPUT_CONTENT_STYLE = { paddingHorizontal: 0, paddingVertical: 0 }; // icon + gaps + horizontal padding allowance

export function TransactionModal({
  isOpen,
  onClose,
  defaultType = "expense",
  initialAmount = null,
  initialDate = null,
  onAddDateChange,
  onTransactionAdded,
  nested = false,
  readOnlyTransaction = null,
  readOnlySourceLabel,
  createRecurring = false,
  recurringTemplate = null,
  recurringOccurrence = null,
}: TransactionModalProps) {
  const dispatch = useAppDispatch();
  const theme = useTheme<ExtendedMD3Theme>();
  const motionEnabled = useMotionEnabled();
  const mainContent = useMemo(
    () => createMainContentStyles(theme.colors, theme.dark),
    [theme.colors, theme.dark],
  );
  const { width, isMobileLayout } = useBreakpoint();
  const { top, bottom } = useModalInsets();

  const storedModalMode = useAppSelector(selectModalMode);
  const modalMode = readOnlyTransaction ? "view" : createRecurring || recurringTemplate || recurringOccurrence ? "add" : storedModalMode;
  const storedTransactionId = useAppSelector(selectEditingTransactionId);
  const editingTransactionId = createRecurring || recurringTemplate || recurringOccurrence ? null : readOnlyTransaction?.id ?? storedTransactionId;
  const storedDraftId = useAppSelector(selectActiveTransactionDraftId);
  const activeDraftId = createRecurring || recurringTemplate || recurringOccurrence ? null : storedDraftId;
  const storedDraft = useAppSelector(selectActiveTransactionDraft);
  const activeDraft = readOnlyTransaction || createRecurring || recurringTemplate || recurringOccurrence ? null : storedDraft;
  const transactions = useAppSelector(selectTransactions);
  const storedTransaction = useAppSelector(
    editingTransactionId
      ? selectTransactionById(editingTransactionId)
      : () => null,
  );
  const editingTransaction = readOnlyTransaction ?? storedTransaction;
  const categoryIcons = useAppSelector(selectCategoryIcons);
  const categoryColors = useAppSelector(selectCategoryColors);
  const activeIncomeCategories = useAppSelector(selectActiveIncomeCategories);
  const activeExpenseCategories = useAppSelector(selectActiveExpenseCategories);
  const activeAccounts = useAppSelector(selectActiveAccounts);
  const activeWorkspace = useAppSelector(selectActiveWorkspace);
  const activeWorkspaceId = useAppSelector(selectActiveWorkspaceId);
  const accountIcons = useAppSelector(selectAccountIcons);
  const accountColors = useAppSelector(selectAccountColors);
  const { getWorkspaceDefaults } = useWorkspaceDefaults();
  const workspaceDefaults = getWorkspaceDefaults(activeWorkspaceId);
  const defaultTransactionCurrency: WorkspaceCurrency = useMemo(
    () => ({
      code: activeWorkspace?.currencyCode ?? "INR",
      name: activeWorkspace?.currencyName ?? "Indian Rupee",
      symbol: activeWorkspace?.currencySymbol ?? "₹",
    }),
    [
      activeWorkspace?.currencyCode,
      activeWorkspace?.currencyName,
      activeWorkspace?.currencySymbol,
    ],
  );

  const tablet = useTabletLayout();
  const { height: windowHeight } = useWindowDimensions();
  const phoneSheet = isMobileLayout && !tablet;
  const editorMaxHeight = Math.max(0, phoneSheet
    ? Dimensions.get("screen").height - top
    : windowHeight - top - bottom - 12);
  const pinRecurringFooter = createRecurring && phoneSheet;
  const [editorKeyboardOpen, setEditorKeyboardOpen] = React.useState(false);
  const [editorRestingHeight, setEditorRestingHeight] = React.useState(0);
  const isEditMode = modalMode === "edit";
  const isViewMode = modalMode === "view";
  const tabletEditor = tablet && !isViewMode;
  const [controlsWidth,setControlsWidth] = useState(0);
  const [recurringExpanded,setRecurringExpanded] = useState(false);
  const [recurringEnabled,setRecurringEnabled] = useState(false);
  const [recurringFrequency,setRecurringFrequency] = useState<Frequency>("monthly");
  const [hasRecurringSchedule,setHasRecurringSchedule] = useState(false);
  const [recurringLoading,setRecurringLoading] = useState(false);
  const [updateFutureAmount,setUpdateFutureAmount] = useState(false);
  React.useEffect(() => {
    if (!isOpen) return;
    setUpdateFutureAmount(false);
    setRecurringExpanded(false);
    if (createRecurring) { setRecurringEnabled(true); setRecurringFrequency("monthly"); setHasRecurringSchedule(false); return; }
    if (recurringTemplate) { setRecurringEnabled(true); setRecurringFrequency(recurringTemplate.frequency); setHasRecurringSchedule(true); return; }
    if (recurringOccurrence) { setRecurringEnabled(false); setHasRecurringSchedule(false); return; }
    setRecurringEnabled(Boolean(activeDraft?.recurring?.enabled)); setRecurringFrequency(activeDraft?.recurring?.frequency || "monthly"); setHasRecurringSchedule(false);
    if (!isEditMode || !editingTransactionId) return;
    let alive=true;
    setRecurringLoading(true);
    void recurringForTransaction(activeWorkspaceId,editingTransactionId).then(template => {
      if (alive && template) { setRecurringEnabled(true); setRecurringFrequency(template.frequency); setHasRecurringSchedule(true); }
    }).catch(error => { if (alive) toast.error(`Could not load the recurring schedule: ${error instanceof Error ? error.message : String(error)}`); })
      .finally(() => { if (alive) setRecurringLoading(false); });
    return () => { alive=false; setRecurringLoading(false); };
  },[isOpen,isEditMode,editingTransactionId,activeWorkspaceId,createRecurring,recurringTemplate,recurringOccurrence,activeDraft]);

  const openEdit = React.useCallback(
    (id: string) => dispatch(openEditModal(id)),
    [dispatch],
  );
  const presentation = useTransactionPresentation({
    isOpen,
    mode: modalMode,
    transactionId: editingTransactionId,
    onEdit: openEdit,
  });

  const savingRef = React.useRef(false);
  const [isSaving, setIsSaving] = useState(false);
  const [formData, setFormData] = useState<TransactionFormData>({
    title: "",
    date: getTodayDate(),
    amount: 0,
    type: defaultType,
    category: "",
    account: "Card",
    notes: "",
    currencyCode: defaultTransactionCurrency.code,
    currencyName: defaultTransactionCurrency.name,
    currencySymbol: defaultTransactionCurrency.symbol,
  });

  const [amountSession, dispatchAmount] = React.useReducer(
    amountSessionReducer,
    emptyAmountSession,
  );
  const amountString = amountSession.value;
  const setAmountString = React.useCallback(
    (value: string) => dispatchAmount({ type: "set", value }),
    [],
  );
  React.useEffect(() => {
    if (!isOpen) dispatchAmount({ type: "close" });
  }, [isOpen]);
  const [errors, setErrors] = useState<
    Partial<Record<keyof TransactionFormData, string>>
  >({});
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
  const [scheduleConfirmOpen,setScheduleConfirmOpen]=useState(false);
  const [isDatePickerOpen, setIsDatePickerOpen] = useState(false);
  const [noteFocused, setNoteFocused] = useState(false);
  const [noteExpanded, setNoteExpanded] = useState(false);
  const [titleFocused, setTitleFocused] = useState(false);
  const [noteContainerWidth, setNoteContainerWidth] = useState(0);
  const titleInputRef = React.useRef<any>(null);
  const noteInputRef = React.useRef<any>(null);
  const noteWidthAnimation = useSharedValue(NOTE_MIN_WIDTH);
  const noteWidthStyle = useAnimatedStyle(() => ({
    width: noteWidthAnimation.value,
  }));
  const [modeTransition] = useState(() => new Animated.Value(isViewMode ? 1 : 0));
  const addBaselineRef = React.useRef<TransactionFormData | null>(null);
  const baselineAmountInputRef = React.useRef("");
  const closeHandledRef = React.useRef(false);
  const skipDraftOnCloseRef = React.useRef(false);
  const addModeDate = useMemo(
    () => initialDate?.trim() || getTodayDate(),
    [initialDate],
  );
  const selectedDateObj = useMemo(() => {
    const { year, month, day } = parseIso(formData.date);
    return new Date(year, month, day);
  }, [formData.date]);
  const dateChipLabel = useMemo(
    () => formatDayChipLabel(selectedDateObj),
    [selectedDateObj],
  );
  const resolveDefaultCategory = React.useCallback(
    (type: TransactionType) => {
      const categories =
        type === "income" ? activeIncomeCategories : activeExpenseCategories;
      const explicitDefault =
        type === "income"
          ? workspaceDefaults.defaultIncomeCategory
          : workspaceDefaults.defaultExpenseCategory;
      if (explicitDefault && categories.includes(explicitDefault)) {
        return explicitDefault;
      }
      const recent = getLastTransaction(transactions, type);
      if (recent?.category && categories.includes(recent.category)) {
        return recent.category;
      }
      return categories[0] || "";
    },
    [
      activeExpenseCategories,
      activeIncomeCategories,
      transactions,
      workspaceDefaults.defaultExpenseCategory,
      workspaceDefaults.defaultIncomeCategory,
    ],
  );
  const resolveDefaultAccount = React.useCallback(
    (type: TransactionType) => {
      if (
        workspaceDefaults.defaultAccount &&
        activeAccounts.includes(workspaceDefaults.defaultAccount)
      ) {
        return workspaceDefaults.defaultAccount;
      }
      const recent = getLastTransaction(transactions, type);
      if (recent?.account && activeAccounts.includes(recent.account)) {
        return recent.account;
      }
      return activeAccounts[0] || "Card";
    },
    [activeAccounts, transactions, workspaceDefaults.defaultAccount],
  );
  const defaultAccountForType = useMemo(
    () => resolveDefaultAccount(formData.type),
    [formData.type, resolveDefaultAccount],
  );

  const [calendarMonth, setCalendarMonth] = useState(() =>
    new Date().getMonth(),
  );
  const [calendarYear, setCalendarYear] = useState(() =>
    new Date().getFullYear(),
  );

  useLayoutEffect(() => {
    if (!isOpen) return;
    closeHandledRef.current = false;
    skipDraftOnCloseRef.current = false;

    const normalizedInitialAmount = initialAmount?.trim() ?? "";
    const parsedInitialAmount = Math.abs(
      Number.parseFloat(normalizedInitialAmount) || 0,
    );
    const defaultAmountInput = normalizedInitialAmount
      ? String(parsedInitialAmount)
      : "";

    if ((isEditMode || isViewMode) && editingTransaction) {
      setFormData({
        title: editingTransaction.title || editingTransaction.category,
        date: editingTransaction.date,
        amount: editingTransaction.amount,
        type: editingTransaction.type,
        category: editingTransaction.category,
        account: formatAccountLabel(editingTransaction.account),
        notes: (editingTransaction.notes || "").slice(0, MAX_NOTE_LENGTH),
        tags: editingTransaction.tags,
        currencyCode:
          editingTransaction.currencyCode ?? defaultTransactionCurrency.code,
        currencyName:
          editingTransaction.currencyName ?? defaultTransactionCurrency.name,
        currencySymbol:
          editingTransaction.currencySymbol ??
          defaultTransactionCurrency.symbol,
      });
      setAmountString(String(Math.abs(editingTransaction.amount)));
      baselineAmountInputRef.current = String(
        Math.abs(editingTransaction.amount),
      );
      const parsed = parseIsoDateOnlyParts(editingTransaction.date);
      if (parsed) {
        setCalendarMonth(parsed.month);
        setCalendarYear(parsed.year);
      }
    } else if (recurringTemplate || recurringOccurrence) {
      const template = recurringTemplate || recurringOccurrence!.template;
      const form = { ...template.form, date: recurringTemplate ? template.startDate : recurringOccurrence!.occurrence.dueDate };
      setFormData(form);
      setAmountString(String(form.amount));
      baselineAmountInputRef.current = String(form.amount);
      const parsed = parseIsoDateOnlyParts(form.date);
      if (parsed) { setCalendarMonth(parsed.month); setCalendarYear(parsed.year); }
    } else if (activeDraft) {
      const nextFormData: TransactionFormData = {
        title: activeDraft.title,
        date: activeDraft.date,
        amount: activeDraft.amount,
        type: activeDraft.type,
        category: activeDraft.category,
        account: activeDraft.account,
        notes: (activeDraft.notes || "").slice(0, MAX_NOTE_LENGTH),
        tags: activeDraft.tags,
        currencyCode:
          activeDraft.currencyCode ?? defaultTransactionCurrency.code,
        currencyName:
          activeDraft.currencyName ?? defaultTransactionCurrency.name,
        currencySymbol:
          activeDraft.currencySymbol ?? defaultTransactionCurrency.symbol,
      };
      addBaselineRef.current = nextFormData;
      setFormData(nextFormData);
      setAmountString(activeDraft.amountInput);
      baselineAmountInputRef.current = activeDraft.amountInput;
      const parsed = parseIsoDateOnlyParts(activeDraft.date);
      if (parsed) {
        setCalendarMonth(parsed.month);
        setCalendarYear(parsed.year);
      }
    } else {
      const nextFormData = {
        title: "",
        date: addModeDate,
        amount: parsedInitialAmount,
        type: defaultType,
        category: resolveDefaultCategory(defaultType),
        account: resolveDefaultAccount(defaultType),
        notes: "",
        currencyCode: defaultTransactionCurrency.code,
        currencyName: defaultTransactionCurrency.name,
        currencySymbol: defaultTransactionCurrency.symbol,
      };
      addBaselineRef.current = {
        ...nextFormData,
        amount: parsedInitialAmount,
      };
      setFormData(nextFormData);
      setAmountString(defaultAmountInput);
      baselineAmountInputRef.current = defaultAmountInput;
      const parsed = parseIsoDateOnlyParts(addModeDate);
      if (parsed) {
        setCalendarMonth(parsed.month);
        setCalendarYear(parsed.year);
      }
    }

    setErrors({});
    setIsDeleteConfirmOpen(false);
    setIsDatePickerOpen(false);

    // The modal doesn't unmount between opens (only its visibility toggles),
    // so the note pill's expanded/focus state and animated width would
    // otherwise carry over from the last time it was open. Reset them here,
    // and snap the width instantly (no animation) rather than letting it
    // visibly animate open/shut as the modal reappears.
    setNoteFocused(false);
    setNoteExpanded(false);
    measuredNoteContentWidthRef.current = 0;
    noteWidthAnimation.value = NOTE_MIN_WIDTH;
  }, [
    defaultType,
    activeDraft,
    resolveDefaultAccount,
    resolveDefaultCategory,
    editingTransaction,
    createRecurring,
    recurringTemplate,
    recurringOccurrence,
    initialAmount,
    initialDate,
    addModeDate,
    isEditMode,
    isViewMode,
    isOpen,
    defaultTransactionCurrency.code,
    defaultTransactionCurrency.name,
    defaultTransactionCurrency.symbol,
    noteWidthAnimation,
    setAmountString,
  ]);

  React.useEffect(() => {
    if (!isOpen || isViewMode || recurringTemplate || recurringOccurrence || !activeAccounts.length) return;
    if (activeAccounts.includes(formData.account)) return;
    setFormData((prev) => {
      const next = { ...prev, account: activeAccounts[0] };
      if (!isEditMode && addBaselineRef.current) {
        addBaselineRef.current = {
          ...addBaselineRef.current,
          account: activeAccounts[0],
        };
      }
      return next;
    });
  }, [isOpen, activeAccounts, formData.account, isEditMode, isViewMode, recurringTemplate, recurringOccurrence]);

  const hasMeaningfulDraft = React.useCallback(() => {
    const baseline = addBaselineRef.current;
    if (!baseline) return false;

    const parsedAmount = Number.parseFloat(amountString);
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) return false;

    return (
      amountString !== baselineAmountInputRef.current ||
      formData.title !== baseline.title ||
      formData.notes !== baseline.notes ||
      formData.date !== baseline.date ||
      formData.type !== baseline.type ||
      formData.category !== baseline.category ||
      formData.account !== baseline.account || recurringEnabled
    );
  }, [amountString, formData, recurringEnabled]);

  const saveDraft = React.useCallback(() => {
    const draftAmount = amountSession.operation
      ? amountSession.lhs || amountString
      : amountString;
    dispatch(
      upsertTransactionDraft({
        id: activeDraftId,
        amountInput: draftAmount,
        data: {
          ...formData,
          recurring: { enabled:recurringEnabled,frequency:recurringFrequency },
          amount: Math.abs(Number.parseFloat(draftAmount) || 0),
          notes: formData.notes?.trim()
            ? formData.notes.trim().slice(0, MAX_NOTE_LENGTH)
            : undefined,
          tags: undefined,
        },
      }),
    );
  }, [
    activeDraftId,
    amountString,
    amountSession.operation,
    amountSession.lhs,
    recurringEnabled,
    recurringFrequency,
    dispatch,
    formData,
  ]);

  // The shared modal owns the full exit; do not stage a second fade before closing.
  const closeWithAnimation = React.useCallback(
    (afterClose: () => void) => afterClose(),
    [],
  );

  const handleRequestClose = React.useCallback(() => {
    if (savingRef.current || closeHandledRef.current) return;
    closeHandledRef.current = true;
    if (skipDraftOnCloseRef.current) {
      closeWithAnimation(onClose);
      return;
    }
    if (modalMode === "add" && !createRecurring && !recurringTemplate && !recurringOccurrence) {
      if (hasMeaningfulDraft()) {
        saveDraft();
        toast.info("Draft saved");
      } else if (
        activeDraftId &&
        (!Number.isFinite(Number.parseFloat(amountString)) ||
          Number.parseFloat(amountString) <= 0)
      ) {
        dispatch(removeTransactionDraft(activeDraftId));
      }
    }
    closeWithAnimation(onClose);
  }, [
    activeDraftId,
    amountString,
    closeWithAnimation,
    dispatch,
    hasMeaningfulDraft,
    modalMode,
    onClose,
    saveDraft,
    createRecurring,
    recurringTemplate,
    recurringOccurrence,
  ]);

  const { requestEdit } = presentation;
  const handleSwitchToEdit = React.useCallback(() => {
    if (readOnlyTransaction) return;
    Keyboard.dismiss();
    requestEdit();
  }, [requestEdit, readOnlyTransaction]);

  const handleTypeChange = (type: TransactionType) =>
    setFormData((prev) => ({
      ...prev,
      type,
      category: resolveDefaultCategory(type),
    }));

  const validateForm = (): boolean => {
    const next: Partial<Record<keyof TransactionFormData, string>> = {};
    if (amountSession.operation)
      next.amount = "Finish the calculation with = before saving";
    else if (!amountString.trim()) next.amount = "Amount is required";
    else {
      const v = validateAmount(parseFloat(amountString) || 0);
      if (!v.valid) next.amount = v.error;
    }
    if (!formData.date.trim()) next.date = "Date is required";
    if (!formData.category.trim()) next.category = "Category is required";
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (scheduleConfirmed = false) => {
    if (readOnlyTransaction) return;
    if (savingRef.current || recurringLoading || !validateForm()) return;
    if (createRecurring && !scheduleConfirmed) {
      Keyboard.dismiss();
      setScheduleConfirmOpen(true);
      return;
    }
    setScheduleConfirmOpen(false);
    const amount = Math.abs(parseFloat(amountString) || 0);
    const data: TransactionFormData = {
      ...formData,
      title: formData.title.trim() || formData.category,
      amount,
      notes: formData.notes?.trim()
        ? formData.notes.trim().slice(0, MAX_NOTE_LENGTH)
        : undefined,
      tags: undefined,
    };
    savingRef.current = true;
    setIsSaving(true);
    try {
      if (createRecurring) {
        await createRecurringTemplate(activeWorkspaceId, data, recurringFrequency, true);
        toast.success("Recurring schedule created");
      } else if (recurringTemplate) {
        await editRecurringTemplate(activeWorkspaceId,recurringTemplate.id,{ ...data, date: formData.date },recurringFrequency);
        toast.success("Recurring schedule updated");
      } else if (recurringOccurrence) {
        const saved = await dispatch(confirmRecurringAsync({ templateId:recurringOccurrence.template.id,dueDate:recurringOccurrence.occurrence.dueDate,form:data,updateFutureAmount })).unwrap();
        skipDraftOnCloseRef.current=true;
        onTransactionAdded?.(saved.date);
        toast.success("Recurring transaction recorded");
      } else if (isEditMode && editingTransactionId) {
        await dispatch(updateTransactionAsync({ id: editingTransactionId, data, recurring: recurringEnabled || hasRecurringSchedule ? { enabled:recurringEnabled,frequency:recurringFrequency } : undefined })).unwrap();
        toast.success("Transaction updated");
      } else {
        const saved = await dispatch(addTransactionAsync({ ...data, recurring:recurringEnabled ? { enabled:true,frequency:recurringFrequency } : undefined })).unwrap();
        skipDraftOnCloseRef.current = true;
        if (activeDraftId) dispatch(removeTransactionDraft(activeDraftId));
        onTransactionAdded?.(saved.date);
        toast.success("Transaction added");
      }
      closeWithAnimation(onClose);
    } catch (error) {
      const reason = error instanceof Error ? error.message
        : typeof error === "object" && error && "message" in error ? String(error.message)
        : String(error);
      toast.error(`Could not save: ${reason}. Your entry is still here; please retry.`);
    } finally {
      savingRef.current = false;
      setIsSaving(false);
    }
  };

  const handleConfirmDelete = () => {
    if (readOnlyTransaction) return;
    if (!isEditMode && activeDraft) {
      dispatch(removeTransactionDraft(activeDraft.id));
      toast.success("Draft deleted");
      setIsDeleteConfirmOpen(false);
      closeWithAnimation(onClose);
      return;
    }
    if (!editingTransactionId) return;
    dispatch(deleteTransactionAsync(editingTransactionId));
    toast.success("Transaction deleted");
    setIsDeleteConfirmOpen(false);
    closeWithAnimation(onClose);
  };

  const handleDateChange = React.useCallback((iso: string) => {
    setFormData((prev) => ({ ...prev, date: iso }));
    if (!isEditMode && !isViewMode && !activeDraft) onAddDateChange?.(iso);
    const parsed = parseIsoDateOnlyParts(iso);
    if (parsed) {
      setCalendarMonth(parsed.month);
      setCalendarYear(parsed.year);
    }
    setErrors((prev) => (prev.date ? { ...prev, date: undefined } : prev));
  }, [isEditMode, isViewMode, activeDraft, onAddDateChange]);
  const closeDatePicker = React.useCallback(
    () => setIsDatePickerOpen(false),
    [],
  );

  const selectedCategory =
    formData.category || resolveDefaultCategory(formData.type);
  const selectedAccountValue = formData.account || defaultAccountForType;
  const selectedCurrency = useMemo<WorkspaceCurrency>(
    () => ({
      code: formData.currencyCode ?? defaultTransactionCurrency.code,
      name: formData.currencyName ?? defaultTransactionCurrency.name,
      symbol: formData.currencySymbol ?? defaultTransactionCurrency.symbol,
    }),
    [
      formData.currencyCode,
      formData.currencyName,
      formData.currencySymbol,
      defaultTransactionCurrency,
    ],
  );
  const [accountPickerOpen, setAccountPickerOpen] = useState(false);
  const [categoryPickerOpen, setCategoryPickerOpen] = useState(false);
  const historySuggestion = useMemo(() => isOpen && !isViewMode && formData.title.trim() ? suggestTransactionDetails(
    isEditMode ? transactions.filter(row => row.id !== editingTransactionId) : transactions, {
    title: formData.title, type: formData.type, currency: formData.currencyCode || activeWorkspace?.currencyCode || "INR",
    fallbackCurrency: activeWorkspace?.currencyCode || "INR",
    categories: formData.type === "income" ? activeIncomeCategories : activeExpenseCategories,
    accounts: activeAccounts,
  }) : null, [isOpen, isViewMode, isEditMode, editingTransactionId, transactions, formData.title, formData.type, formData.currencyCode, activeWorkspace?.currencyCode,
    activeIncomeCategories, activeExpenseCategories, activeAccounts]);
  const historyKey = historySuggestion ? JSON.stringify([formData.title.trim().toLowerCase(), formData.type,
    formData.currencyCode, historySuggestion.category, historySuggestion.account]) : "";
  const [appliedHistoryKey, setAppliedHistoryKey] = useState("");
  const historyApplied = Boolean(historySuggestion && historyKey === appliedHistoryKey
    && formData.category === historySuggestion.category && formData.account === historySuggestion.account);
  const hasHistorySuggestion = Boolean(historySuggestion && (!isEditMode || historyApplied ||
    formData.category !== historySuggestion.category || formData.account !== historySuggestion.account));
  React.useEffect(() => {
    setAppliedHistoryKey("");
    if (isOpen && hasHistorySuggestion) {
      dispatchAmount({ type: "close" });
      setRecurringExpanded(false);
    }
  }, [historyKey, hasHistorySuggestion, isOpen]);
  const closeAccountPicker = React.useCallback(
    () => setAccountPickerOpen(false),
    [],
  );
  const closeCategoryPicker = React.useCallback(
    () => setCategoryPickerOpen(false),
    [],
  );
  const selectAccount = React.useCallback((account: string) => {
    setFormData((previous) =>
      previous.account === account ? previous : { ...previous, account },
    );
    setAccountPickerOpen(false);
  }, []);
  const selectCategory = React.useCallback((category: string) => {
    setFormData((previous) =>
      previous.category === category ? previous : { ...previous, category },
    );
    setErrors((previous) =>
      previous.category ? { ...previous, category: undefined } : previous,
    );
    setCategoryPickerOpen(false);
  }, []);
  const selectedAccountIcon = getAccountIconName(
    selectedAccountValue,
    accountIcons,
  ) as React.ComponentProps<typeof MaterialCommunityIcons>["name"];
  const selectedAccountColor = getAccountColor(
    selectedAccountValue,
    accountColors,
  );
  const selectedCategoryIcon = readOnlyTransaction?.categoryIcon as React.ComponentProps<typeof MaterialCommunityIcons>["name"] || getCategoryIconName(
    selectedCategory,
    formData.type,
    categoryIcons,
  ) as React.ComponentProps<typeof MaterialCommunityIcons>["name"];
  const selectedCategoryColor = readOnlyTransaction?.categoryColor || getCategoryColor(
    selectedCategory,
    formData.type,
    categoryColors,
  );
  const pillBackground = tonalButtonSurface(theme);
  const pillForeground = theme.colors.onSurface;
  const amountIsZero = !amountString || Number(amountString) === 0;
  const amountColor = errors.amount
    ? theme.colors.error
    : amountIsZero
      ? theme.colors.onSurfaceVariant
      : theme.colors.onSurface;

  // Note pill width animation:
  // - blurred + empty -> NOTE_MIN_WIDTH
  // - focused -> expands to the full measured container width
  // - blurred + has text -> shrinks to fit the *actual rendered* text width
  //   (measured via the hidden mirror Text below, not estimated), so there's
  //   no secondary "snap" once layout catches up.
  //
  // The target width is only recomputed when `noteFocused` (or the measured
  // container width) changes — never on every keystroke — so the pill stays
  // fully expanded the entire time the user is typing and only resizes to
  // fit the content once they deselect (blur) the field.
  // DebouncedTextInput calls its `onBlur` prop from two different sources:
  // (1) a genuine native blur, and (2) its internal `useDebouncedCallback`,
  // which fires `onBlur(local)` ~300ms after the last keystroke purely to
  // commit the value, even while the field is still focused. Both call our
  // handler with the same signature, so we can't tell them apart from the
  // callback arguments alone. Instead we check the underlying native
  // input's real focus state at the moment the callback fires — if it's
  // still focused, this was just a debounce commit and the pill must stay
  // expanded; only a true blur collapses it.
  const handleNoteFocus = React.useCallback(() => {
    setNoteFocused(true);
    setNoteExpanded(true);
  }, []);

  const handleNoteBlur = React.useCallback((v: string) => {
    setFormData((prev) =>
      prev.notes === v.slice(0, MAX_NOTE_LENGTH)
        ? prev
        : { ...prev, notes: v.slice(0, MAX_NOTE_LENGTH) },
    );

    const stillFocused = Boolean((noteInputRef.current as any)?.isFocused?.());
    if (stillFocused) return;

    setNoteFocused(false);
    setNoteExpanded(false);
  }, []);

  const measuredNoteContentWidthRef = React.useRef(0);

  const getCollapsedNoteWidth = React.useCallback((containerWidth: number) => {
    const contentWidth = measuredNoteContentWidthRef.current;
    return Math.min(
      Math.max(NOTE_MIN_WIDTH, NOTE_CHROME_WIDTH + contentWidth),
      containerWidth || NOTE_MIN_WIDTH,
    );
  }, []);

  useEffect(() => {
    const target = noteExpanded
      ? noteContainerWidth || getCollapsedNoteWidth(noteContainerWidth)
      : getCollapsedNoteWidth(noteContainerWidth);

    noteWidthAnimation.value = withTiming(target, {
      duration: motionEnabled ? 200 : 0,
      easing: UIEasing.out(UIEasing.cubic),
    });
    // Intentionally NOT depending on formData.notes — the pill must not
    // resize while the user is still typing, only once focus is truly lost.
  }, [
    noteExpanded,
    noteContainerWidth,
    getCollapsedNoteWidth,
    noteWidthAnimation,
    motionEnabled,
  ]);

  const blurInputs = React.useCallback(() => {
    if (
      !noteInputRef.current?.isFocused?.() &&
      !titleInputRef.current?.isFocused?.()
    )
      return;
    Keyboard.dismiss();
    titleInputRef.current?.blur?.();
    noteInputRef.current?.blur?.();
    setTitleFocused(false);
    setNoteFocused(false);
    setNoteExpanded(false);
  }, []);

  useEffect(() => {
    const show = Keyboard.addListener("keyboardDidShow", () => { if (tablet) setEditorKeyboardOpen(true); });
    const subscription = Keyboard.addListener("keyboardDidHide", () => {
      setEditorKeyboardOpen(false);
      blurInputs();
    });
    return () => { show.remove(); subscription.remove(); };
  }, [blurInputs, tablet]);

  // View and edit are separate presentations; establish the next header before entry.
  useLayoutEffect(() => {
    modeTransition.stopAnimation();
    modeTransition.setValue(isViewMode ? 1 : 0);
  }, [isViewMode, modeTransition]);

  const handleKeypadPress = React.useCallback(
    (key: string) => {
      // Functional updates preserve every rapid tap, even before React commits a render.
      blurInputs();
      dispatchAmount({ type: "key", key });
      setErrors((previous) =>
        previous.amount ? { ...previous, amount: undefined } : previous,
      );
    },
    [blurInputs],
  );

  const handleNoteChange = React.useCallback((value: string) => {
    const notes = value.slice(0, MAX_NOTE_LENGTH);
    setFormData((previous) =>
      previous.notes === notes ? previous : { ...previous, notes },
    );
  }, []);
  const handleTitleChange = React.useCallback(
    (title: string) =>
      setFormData((previous) =>
        previous.title === title ? previous : { ...previous, title },
      ),
    [],
  );
  const handleTitleFocus = React.useCallback(() => setTitleFocused(true), []);
  const handleTitleBlur = React.useCallback((title: string) => {
    setFormData((previous) =>
      previous.title === title ? previous : { ...previous, title },
    );
    setErrors((previous) =>
      previous.title ? { ...previous, title: undefined } : previous,
    );
    setTitleFocused(false);
  }, []);
  const titleIcon = useMemo(
    () => <TextInput.Icon icon="format-title" color={theme.colors.primary} />,
    [theme.colors.primary],
  );
  const renderCurrencyControl = React.useCallback(
    ({
      textStyle,
    }: {
      textStyle: React.ComponentProps<typeof Animated.Text>["style"];
    }) => (
      <CurrencyPickerField
        currency={selectedCurrency}
        theme={theme}
        onChange={(currency) =>
          setFormData((prev) => ({
            ...prev,
            currencyCode: currency.code,
            currencyName: currency.name,
            currencySymbol: currency.symbol,
          }))
        }
        renderTrigger={({ open }) => (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Change transaction currency"
            onPress={isViewMode ? undefined : open}
            disabled={isViewMode}
            style={({ pressed }) => ({
              alignItems: "center",
              flexDirection: "row",
              gap: 2,
              marginRight: isViewMode ? 10 : 0,
              opacity: pressed ? 0.62 : 1,
            })}
          >
            <Animated.Text style={[textStyle, { color: amountColor }]}>
              {selectedCurrency.symbol}
            </Animated.Text>
            {!isViewMode ? (
              <MaterialCommunityIcons
                name="chevron-down"
                size={16}
                color={amountColor}
              />
            ) : null}
          </Pressable>
        )}
      />
    ),
    [selectedCurrency, theme, isViewMode, amountColor],
  );

  const modeControl = (        <View
          style={{
            alignItems: "center",
            height: 54,
            justifyContent: "center",
            left: "50%",
            marginLeft: -90,
            position: "absolute",
            top: 0,
            width: 180,
            ...(tabletEditor ? { position: "relative" as const, left: undefined, marginLeft: 0, top: undefined } : {}),
            ...(recurringOccurrence ? { position: "relative" as const, left: undefined, marginLeft: 0, width: undefined, flex: 1 } : {}),
          }}
        >
          <Animated.View
            pointerEvents={isViewMode ? "none" : "auto"}
            style={{
              ...(recurringOccurrence ? { width: "100%" as const } : {}),
              opacity: modeTransition.interpolate({
                inputRange: [0, 1],
                outputRange: [1, 0],
              }),
              transform: [
                {
                  scale: modeTransition.interpolate({
                    inputRange: [0, 1],
                    outputRange: [1, 0.84],
                  }),
                },
              ],
            }}
          >
            <TypeToggle
              value={formData.type}
              onChange={handleTypeChange}
              mini
              radius={26}
              height={54}
              trackBackgroundColor={theme.colors.elevation.level1}
              borderWidth={0}
            />
          </Animated.View>

          <Animated.View
            pointerEvents={isViewMode ? "auto" : "none"}
            style={{
              alignItems: "center",
              flexDirection: "row",
              justifyContent: "center",
              gap: 6,
              opacity: modeTransition,
              overflow: "hidden",
              position: "absolute",
              width: 180,
              transform: [
                {
                  scale: modeTransition.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0.84, 1],
                  }),
                },
              ],
            }}
          >
            <View
              style={[
                mainContent.iosDatePill,
                {
                  justifyContent: "center",
                  paddingHorizontal: 14,
                  width: 140,
                },
              ]}
            >
              <MaterialCommunityIcons
                name="calendar-blank-outline"
                size={17}
                color={theme.colors.onSurface}
              />
              <Text style={[mainContent.iosDateText, { paddingVertical: 0 }]}>
                {dateChipLabel}
              </Text>
            </View>
          </Animated.View>
        </View>
  );
  const renderCategorySection = (readOnly = isViewMode) => (<>
        <View
          style={[
            mainContent.iosAccountRow,
            tabletEditor && !readOnly && { flexShrink: 1, minWidth: 0, justifyContent: "flex-start", flexWrap: "wrap", gap: 8 },
          ]}
        >
          <Pressable
            accessibilityRole={readOnly ? undefined : "button"}
            accessibilityLabel={readOnly ? "Category: " + selectedCategory : "Select category"}
            onPress={() => {
              Keyboard.dismiss();
              setCategoryPickerOpen(true);
            }}
            disabled={readOnly}
            style={({ pressed }) => [
              mainContent.iosCategoryPill,
              (tabletEditor || readOnly) && { maxWidth: 220, flexShrink: 1 },
              { backgroundColor: pillBackground },
              { opacity: pressed ? 0.72 : 1 },
            ]}
          >
            {(
              <CategoryIconBadge
                categoryName={selectedCategory}
                icon={selectedCategoryIcon}
                color={selectedCategoryColor}
                style={{ width: 36, height: 36, borderRadius: 12 }}
              />
            )}
            <Text
              numberOfLines={1}
              style={[
                mainContent.iosCategoryText,
                { color: pillForeground },
              ]}
            >
              {selectedCategory || "Category"}
            </Text>
            {!readOnly ? (
              <MaterialCommunityIcons
                name="chevron-down"
                size={18}
                color={theme.colors.onSurfaceVariant}
              />
            ) : null}
          </Pressable>

          <Pressable
            accessibilityRole={readOnly ? undefined : "button"}
            accessibilityLabel={readOnly ? "Account: " + selectedAccountValue : "Select account"}
            onPress={() => {
              Keyboard.dismiss();
              setAccountPickerOpen(true);
            }}
            disabled={readOnly}
            style={({ pressed }) => [
              mainContent.iosAccountPill,
              (tabletEditor || readOnly) && { maxWidth: 180, flexShrink: 1 },
              { backgroundColor: pillBackground },
              { opacity: pressed ? 0.72 : 1 },
            ]}
          >
            {(
              <CategoryIconBadge
                icon={selectedAccountIcon}
                color={selectedAccountColor}
                style={{ width: 36, height: 36, borderRadius: 12 }}
              />
            )}
            <View style={[mainContent.iosAccountText, (tabletEditor || readOnly) && { flexShrink: 1 }]}>
              <Text
                numberOfLines={1}
                style={[
                  mainContent.iosAccountName,
                  { color: pillForeground },
                ]}
              >
                {selectedAccountValue}
              </Text>
            </View>
            {!readOnly ? (
              <MaterialCommunityIcons
                name="chevron-down"
                size={18}
                color={theme.colors.onSurfaceVariant}
              />
            ) : null}
          </Pressable>
        </View>

  </>);
  const categorySection = renderCategorySection();
  const amountSection = (<>
        <View
          style={[
            mainContent.iosAmountWrap,
          ]}
        >
          {!isViewMode &&
          amountSession.lhs !== null &&
          amountSession.operation ? (
            <Text
              accessibilityLabel="Pending calculation"
              style={{
                fontSize: 16,
                color: amountColor,
                opacity: 0.6,
                textAlign: "center",
                paddingTop: 6,
                paddingBottom: 2,
              }}
            >
              {amountSession.lhs} {amountSession.operation}
            </Text>
          ) : null}
          {!isViewMode && amountSession.error ? (
            <Text
              accessibilityRole="alert"
              style={{
                fontSize: 12,
                color: theme.colors.error,
                textAlign: "center",
                paddingBottom: 4,
              }}
            >
              {amountSession.error}
            </Text>
          ) : null}
          <AnimatedAmountDisplay
            currencySymbol={selectedCurrency.symbol}
            value={amountString}
            color={amountColor}
            style={mainContent.iosAmount}
            currencyControl={renderCurrencyControl}
          />
          {isViewMode ? (formData.notes?.trim() ? <View style={{ alignSelf: "center", maxWidth: "100%", paddingHorizontal: 12,
            paddingVertical: 7, flexDirection: "row", alignItems: "flex-start", gap: 6, borderRadius: 14, backgroundColor: pillBackground }}>
            <MaterialCommunityIcons name="note-text-outline" size={15} color={theme.colors.onSurfaceVariant} />
            <Text style={{ flexShrink: 1, color: theme.colors.onSurface }}>{formData.notes?.trim()}</Text>
          </View> : null) : (
          <View
            style={{ width: "100%", alignItems: "center" }}
            onLayout={(e) => {
              const w = e.nativeEvent.layout.width;
              setNoteContainerWidth((prev) =>
                Math.abs(prev - w) > 1 ? w : prev,
              );
            }}
          >
            {/* Invisible mirror of the note text, used only to measure its
                real rendered width so the collapsed pill can shrink to fit
                the content exactly (no estimate, no post-animation snap). */}
            <Text
              numberOfLines={1}
              style={[
                mainContent.iosNotePillInput,
                {
                  position: "absolute",
                  opacity: 0,
                  left: -9999,
                  top: 0,
                },
              ]}
              onLayout={(e) => {
                measuredNoteContentWidthRef.current =
                  e.nativeEvent.layout.width;
              }}
            >
              {formData.notes?.trim() || "Add note"}
            </Text>
            <Reanimated.View
              style={[
                mainContent.iosConvertedPill,
                noteWidthStyle,
                {
                  backgroundColor: tonalButtonSurface(theme),
                  alignSelf: "center",
                },
              ]}
            >
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 6,
                  width: Math.max(NOTE_MIN_WIDTH, noteContainerWidth) - 24,
                }}
              >
                <MaterialCommunityIcons
                  name="note-edit"
                  size={14}
                  color={theme.colors.onSurfaceVariant}
                />
                <DebouncedTextInput
                  ref={noteInputRef}
                  mode="flat"
                  dense
                  initialValue={formData.notes || ""}
                  maxLength={MAX_NOTE_LENGTH}
                  onChangeText={handleNoteChange}
                  onBlur={handleNoteBlur}
                  onFocus={handleNoteFocus}
                  placeholder="Add note"
                  style={mainContent.iosNotePillInput}
                  underlineColor="transparent"
                  activeUnderlineColor="transparent"
                  cursorColor={theme.colors.onSurface}
                  placeholderTextColor={theme.colors.onSurfaceVariant}
                  contentStyle={NOTE_INPUT_CONTENT_STYLE}
                  editable={!isViewMode}
                />
              </View>
            </Reanimated.View>
          </View>
          )}
        </View>

  </>);
  const titleSection = (<>
        <View
          style={[
            mainContent.iosUtilityRow,
          ]}
        >
          <DebouncedTextInput
            ref={titleInputRef}
            mode="outlined"
            dense
            initialValue={formData.title}
            onChangeText={handleTitleChange}
            onBlur={handleTitleBlur}
            onFocus={handleTitleFocus}
            left={titleIcon}
            placeholder="Enter Title ..."
            style={mainContent.iosTitleInput}
            outlineColor={theme.colors.outlineVariant}
            activeOutlineColor={theme.colors.outline}
            outlineStyle={mainContent.iosTitleOutline}
            cursorColor={theme.colors.onSurface}
            placeholderTextColor={withAlpha(theme.colors.onSurface, 0.4)}
            // contentStyle={{ paddingHorizontal: 4, paddingVertical: 0 }}
            editable={!isViewMode}
          />
        </View>


  </>);
  const keypadSection = (<>
        {!isViewMode ? (
          <View

          >
            <AmountKeypad
              styles={mainContent}
              onKey={handleKeypadPress}
              calculating={amountSession.open}
              controls={
                <Reanimated.View layout={motionEnabled ? LinearTransition.duration(240) : undefined}
                  onLayout={event => setControlsWidth(event.nativeEvent.layout.width)}
                  style={{ width: "100%", minHeight: 50, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 }}>
                <CalculationControls
                  open={amountSession.open}
                  operation={amountSession.operation}
                  onToggle={() => {
                    blurInputs();
                    setRecurringExpanded(false);
                    dispatchAmount({ type: "toggle" });
                  }}
                  onOperation={(operation) =>
                    dispatchAmount({ type: "operation", operation })
                  }
                  onClear={() => dispatchAmount({ type: "key", key: "clear" })}
                  onEquals={() => dispatchAmount({ type: "equals" })}
                />
                {!recurringOccurrence && <View onTouchStart={event => event.stopPropagation()} style={{flexShrink:0}}><RecurringControl visible={!amountSession.open} availableWidth={Math.max(0,controlsWidth-52)} open={recurringExpanded} enabled={recurringEnabled} frequency={recurringFrequency} required={createRecurring || Boolean(recurringTemplate)} disabled={isSaving || recurringLoading}
                  onToggle={() => { blurInputs(); setRecurringExpanded(value => !value); }} onSelect={frequency => { setRecurringEnabled(Boolean(frequency)); if (frequency) setRecurringFrequency(frequency); }} /></View>}
                {hasHistorySuggestion && historySuggestion ? <HistorySuggestionPill key={historyKey}
                  visible={isOpen && !amountSession.open && !recurringExpanded} applied={historyApplied}
                  availableWidth={Math.max(0, controlsWidth - (recurringOccurrence ? 60 : 68 + (recurringEnabled ? RECURRING_PILL_WIDTH : 44)))}
                  category={historySuggestion.category} account={historySuggestion.account}
                  currentCategory={formData.category} currentAccount={formData.account}
                  categoryColor={getCategoryColor(historySuggestion.category, formData.type, categoryColors)}
                  categoryIcon={getCategoryIconName(historySuggestion.category, formData.type, categoryIcons) as React.ComponentProps<typeof MaterialCommunityIcons>["name"]}
                  accountColor={getAccountColor(historySuggestion.account, accountColors)}
                  accountIcon={getAccountIconName(historySuggestion.account, accountIcons) as React.ComponentProps<typeof MaterialCommunityIcons>["name"]}
                  onApply={() => {
                    blurInputs();
                    setFormData(previous => ({ ...previous, category: historySuggestion.category, account: historySuggestion.account }));
                    setAppliedHistoryKey(historyKey);
                  }} /> : null}
                </Reanimated.View>
              }
            />
          </View>
        ) : null}

  </>);
  const dateControl = (<Pressable
              accessibilityRole="button"
              accessibilityLabel={createRecurring || recurringTemplate ? "Change first due date" : "Change date"}
              onPress={() => {
                Keyboard.dismiss();
                setIsDatePickerOpen(true);
              }}
              style={({ pressed }) => [
                mainContent.iosDatePill,
                { opacity: pressed ? 0.72 : 1 },
              ]}
            >
              <MaterialCommunityIcons
                name="calendar-blank-outline"
                size={18}
                color={
                  theme.colors.onSecondaryContainer
                }
              />
              <Text style={mainContent.iosDateText}>{dateChipLabel}</Text>
            </Pressable>);
  const saveControl = (<Pressable
              accessibilityRole="button"
              accessibilityLabel={createRecurring ? "Review recurring schedule" : recurringTemplate ? "Save recurring schedule" : "Save transaction"}
              accessibilityState={{ disabled: isSaving, busy: isSaving }}
              disabled={isSaving || recurringLoading}
              onPress={()=>void handleSubmit()}
              style={({ pressed }) => [
                mainContent.iosSaveButton,
                { opacity: pressed ? 0.72 : 1 },
              ]}
            >
              <Text style={mainContent.iosSaveButtonText}>{isSaving ? "Saving…" : createRecurring ? "Review" : recurringTemplate ? "Save" : recurringOccurrence ? "Record" : "Save"}</Text>
            </Pressable>);
  const footerSection = (<>
        {!isViewMode ? (
          <View
            style={[
              mainContent.iosBottomRow,
              tabletEditor && { justifyContent: "flex-end", flexShrink: 0 },
              { gap: 8 },
            ]}
          >
            {dateControl}
            {saveControl}
          </View>
        ) : null}
  </>);

  const EditorScrollView = tablet ? KeyboardAwareScrollView : ScrollView;
  const content = (
    <EditorScrollView
      {...(tablet ? { bottomOffset: 24 } : {})}
      onLayout={tablet ? event => { if (!Keyboard.isVisible()) setEditorRestingHeight(event.nativeEvent.layout.height); } : undefined}
      style={{ flexShrink: 1, minHeight: 0, maxHeight: tablet && editorKeyboardOpen && editorRestingHeight ? Math.min(editorMaxHeight, editorRestingHeight) : editorMaxHeight }}
      keyboardShouldPersistTaps="handled"
      scrollEnabled={tablet || !recurringExpanded}
      showsVerticalScrollIndicator={false}
      bounces={false}
      contentContainerStyle={[
        mainContent.iosShell,
        {
          backgroundColor: theme.colors.background,
          paddingBottom: pinRecurringFooter ? 0 : 18 + bottom,
        },
        isMobileLayout && { paddingTop: 0 },
        tablet && { padding: 0, paddingTop: 0, paddingBottom: 0, paddingHorizontal: 0 },
      ]}
      onTouchStart={(event) => {
        if (
          (noteFocused || titleFocused) &&
          event.target === event.currentTarget
        )
          blurInputs();
      }}
    >
      {isMobileLayout && !tablet ? (
        <View style={modal.sheetHandleZone} accessibilityLabel="Drag handle">
          <View
            style={[
              modal.sheetHandle,
              { backgroundColor: theme.colors.onSurface },
            ]}
          />
        </View>
      ) : null}
      {readOnlySourceLabel ? <Text style={{ color: theme.colors.onSurfaceVariant, fontSize: 12, textAlign: "center", marginBottom: 12 }}>{readOnlySourceLabel}</Text> : null}
      <View style={mainContent.iosTopBar}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close"
          onPress={handleRequestClose}
          style={({ pressed }) => [
            mainContent.iosCircleButton,
            { opacity: pressed ? 0.68 : 1 },
          ]}
        >
          <MaterialCommunityIcons
            name="close"
            size={28}
            color={theme.colors.onSurface}
          />
        </Pressable>

        {tabletEditor ? <Text style={{ flex: 1, textAlign: "center", fontSize: 20, fontWeight: "700", color: theme.colors.onSurface }}>{isEditMode ? "Edit transaction" : "Add transaction"}</Text> : modeControl}

        {recurringOccurrence ? <Pressable accessibilityRole="checkbox" accessibilityLabel="Use this amount for future occurrences" accessibilityState={{ checked: updateFutureAmount }} onPress={() => setUpdateFutureAmount(value => !value)}
          style={({ pressed }) => ({ height: 54, paddingHorizontal: 12, borderRadius: 27, flexDirection: "row", alignItems: "center", gap: 5,
            backgroundColor: updateFutureAmount ? theme.colors.secondaryContainer : tonalButtonSurface(theme), borderWidth: 1, borderColor: updateFutureAmount ? theme.colors.primary : theme.colors.outlineVariant, opacity: pressed ? 0.7 : 1 })}>
          <MaterialCommunityIcons name={updateFutureAmount ? "check" : "update"} size={17} color={updateFutureAmount ? theme.colors.onSecondaryContainer : theme.colors.onSurfaceVariant} />
          <Text style={{ fontSize: 11, fontWeight: "700", color: updateFutureAmount ? theme.colors.onSecondaryContainer : theme.colors.onSurfaceVariant }}>Future</Text>
        </Pressable> : <>
        <View style={mainContent.iosTopSpacer} />

        {!readOnlyTransaction && (isEditMode || isViewMode || Boolean(activeDraft)) ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={
              isEditMode || isViewMode ? "Delete transaction" : "Delete draft"
            }
            onPress={() => setIsDeleteConfirmOpen(true)}
            style={({ pressed }) => [
              mainContent.iosCircleButton,
              { opacity: pressed ? 0.68 : 1 },
            ]}
          >
            <MaterialCommunityIcons
              name="trash-can-outline"
              size={23}
              color={theme.colors.error}
            />
          </Pressable>
        ) : (
          <View style={mainContent.iosTopSpacer} />
        )}
        </>}
      </View>

      <View style={[mainContent.iosCard, tabletEditor && { padding: 0, elevation: 0, shadowOpacity: 0 }]}>
        {tabletEditor ? <View style={{ gap: 16 }}>
          <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
            {modeControl}<View style={{ marginLeft: "auto", flexShrink: 1 }}>{categorySection}</View>
          </View>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 24 }}>
            <View style={{ flex: 1, minWidth: 0 }}>{amountSection}</View>
            <View style={{ flex: 1.15, minWidth: 0 }}>{keypadSection}</View>
          </View>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
            {dateControl}<View style={{ flex: 1, minWidth: 0 }}>{titleSection}</View>{saveControl}
          </View>
        </View> : <>{categorySection}{amountSection}{titleSection}{keypadSection}{!pinRecurringFooter ? footerSection : null}</>}
        {isViewMode && !readOnlyTransaction ? <Pressable accessibilityRole="button" accessibilityLabel="Edit transaction"
          onPress={handleSwitchToEdit} style={({ pressed }) => ({ alignSelf: "stretch", minHeight: 52, marginTop: 14,
            alignItems: "center", justifyContent: "center", flexDirection: "row", gap: 8, borderRadius: 22,
            backgroundColor: theme.colors.primary, opacity: pressed ? 0.7 : 1 })}>
          <MaterialCommunityIcons name="pencil-outline" size={20} color={theme.colors.onPrimary} />
          <Text style={{ color: theme.colors.onPrimary, fontWeight: "800" }}>Edit transaction</Text>
        </Pressable> : null}
      </View>

      <LazyModalContent visible={isDatePickerOpen}>
        <MemoDatePicker
          visible={isDatePickerOpen}
          showSummaryCard
          onDismiss={closeDatePicker}
          date={formData.date}
          onDateChange={handleDateChange}
          isMobileLayout={isMobileLayout}
          width={width}
          bottom={bottom}
          calendarMonth={calendarMonth}
          calendarYear={calendarYear}
          onMonthChange={setCalendarMonth}
          onYearChange={setCalendarYear}
        />
      </LazyModalContent>
      <TransactionEntityPickers
        type={formData.type}
        category={selectedCategory}
        account={selectedAccountValue}
        accountOpen={accountPickerOpen}
        categoryOpen={categoryPickerOpen}
        onAccount={selectAccount}
        onCategory={selectCategory}
        onCloseAccount={closeAccountPicker}
        onCloseCategory={closeCategoryPicker}
      />
    </EditorScrollView>
  );

  return (
    <>
      {isMobileLayout && !tablet ? (
        <AnimatedPaperModal
          key={presentation.presentationId}
          visible={presentation.visible}
          onHidden={presentation.onHidden}
          animationDuration={280}
          dismissDuration={220}
          onDismiss={handleRequestClose}
          presentation="sheet"
          escapeEnabled={!isDatePickerOpen}
          zIndex={1000}
          style={modal.sheet}
          contentWrapperStyle={!isViewMode ? { flex: 1 } : undefined}
          contentContainerStyle={[
            modal.sheetContent,
            {
              backgroundColor: tablet ? theme.colors.background : "transparent",
              paddingBottom: 0,
              maxHeight: editorMaxHeight,
              height: !isViewMode ? editorMaxHeight : undefined,
              width: "100%",
            },
          ]}
          includeBottomInset={false}
        >
          {content}
          {pinRecurringFooter ? <View style={{ backgroundColor: theme.colors.background, paddingHorizontal: 20, paddingTop: 6, paddingBottom: bottom + 12 }}>
            {footerSection}
          </View> : null}
        </AnimatedPaperModal>
      ) : (
        <AnimatedPaperModal
          key={presentation.presentationId}
          visible={presentation.visible}
          onHidden={presentation.onHidden}
          animationDuration={280}
          dismissDuration={220}
          onDismiss={handleRequestClose}
          presentation="modal"
          keyboardAware={tablet}
          escapeEnabled={!isDatePickerOpen}
          zIndex={1000}
          contentContainerStyle={[
            modal.modalContent,
            {
              backgroundColor: tablet ? theme.colors.background : "transparent",
              borderColor: theme.colors.outlineVariant,
              width: "100%",
              overflow: tablet ? "hidden" : "visible",
              maxWidth: tabletEditor ? 960 : undefined,
              maxHeight: editorMaxHeight,
            },
          ]}
        >
          {content}
        </AnimatedPaperModal>
      )}

      <Portal>
        <AlertModal isOpen={isOpen && scheduleConfirmOpen} title="Review your schedule" icon="calendar-check-outline"
          containerMaxHeight={editorMaxHeight}
          message={<View style={{ gap: 14 }}>
            <View style={{ alignItems: "center", padding: 16, borderRadius: 28, backgroundColor: pillBackground }}>
              <Text style={{ color: theme.colors.onSurfaceVariant, fontWeight: "700" }}>
                {formData.type === "expense" ? "Recurring expense" : "Recurring income"}
              </Text>
              <AnimatedAmountDisplay currencySymbol={selectedCurrency.symbol} value={amountString}
                style={mainContent.iosAmount} color={amountColor} />
              <Text numberOfLines={2} style={{ color: theme.colors.onSurface, fontSize: 18, fontWeight: "800", textAlign: "center" }}>
                {formData.title.trim() || formData.category}
              </Text>
            </View>
            {renderCategorySection(true)}
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
              <View style={{ flex: 1, minWidth: 120, backgroundColor: pillBackground, borderRadius: 20, padding: 12, gap: 4 }}>
                <MaterialCommunityIcons name="calendar-blank-outline" color={theme.colors.primary} size={19} />
                <Text style={{ color: theme.colors.onSurfaceVariant }}>First entry</Text>
                <Text style={{ fontWeight: "800", color: theme.colors.onSurface }}>
                  {selectedDateObj.toLocaleDateString(undefined, { dateStyle: "long" })}
                </Text>
              </View>
              <View style={{ flex: 1, minWidth: 120, backgroundColor: pillBackground, borderRadius: 20, padding: 12, gap: 4 }}>
                <MaterialCommunityIcons name="repeat" color={theme.colors.primary} size={19} />
                <Text style={{ color: theme.colors.onSurfaceVariant }}>Repeats</Text>
                <Text style={{ fontWeight: "800", color: theme.colors.onSurface }}>{frequencyLabel(recurringFrequency)}</Text>
              </View>
            </View>
            <Text style={{ color: theme.colors.onSurfaceVariant }}>
              Tally records each entry when you open the app on or after its due date. This does not move money.
            </Text>
          </View>}
          confirmMode="slide" confirmLabel="Create schedule" cancelLabel="Back"
          onCancel={() => setScheduleConfirmOpen(false)} onConfirm={() => handleSubmit(true)} />
        <AlertModal
          isOpen={isDeleteConfirmOpen}
          title="Delete Transaction"
          message="This will remove the transaction from your list."
          confirmLabel="Delete"
          cancelLabel="Cancel"
          onConfirm={handleConfirmDelete}
          onCancel={() => setIsDeleteConfirmOpen(false)}
          destructive
          confirmMode="slide"
        />
      </Portal>
    </>
  );
}

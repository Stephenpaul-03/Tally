import { File } from "expo-file-system";
import { MAX_BACKUP_BYTES, readBackupArchive, writeBackupArchive } from "@/modules/Backup/archive";
import { createExportBatch, type ExportItemStatus } from "@/modules/Backup/exportBatch";
import { backupFileStem, prepareBackupFiles, type BackupWorkspaceScope } from "@/modules/Backup/workspaceScope";
import { mergeBackups } from "@/modules/Backup/merge";
import { backupFailure } from "@/modules/Backup/errors";
import {
  backupItemCount,
  validateBackup,
  type AppBackup,
  type BackupSection,
} from "@/modules/Backup/model";
import { getCategoryIconKey } from "@/utils/Helpers";
import {
  validateImport,
  ImportSavedError,
  ImportValidationError,
  type ImportProblem,
  type ImportRow,
  type ImportCatalog,
} from "@/modules/Core/import/validation";
import { SQLiteFinanceRepository } from "@/modules/Core/Repository/SQLiteRepo";
/** JSON transaction import/export with optional encrypted backups. */

import { toast } from "@/components/toast/ToastProvider";
import {
  getActiveWorkspaceId,
  financeRepository,
  workspaceRepository,
} from "@/modules/Core/Repository/Index";
import {
  loadTransactions,
  fetchAccounts,
  fetchCategories,
} from "@/modules/Core/Slices/TransactionSlice";
import { AppDispatch } from "@/modules/Core/Store";
import {
  decryptEnvelope,
  encryptJson,
  isEncryptedEnvelope,
} from "@/utils/CryptoUtils";
import type {
  Transaction,
  TransactionFilters,
  TransactionFormData,
} from "@/utils/Types";
import * as DocumentPicker from "expo-document-picker";
import * as FileSystem from "expo-file-system/legacy";
import { Alert, Platform } from "react-native";

// ─── Public types ─────────────────────────────────────────────────────────────

export type ExportScope = "month" | "range" | "all";

export type ExportResult = {
  items?: ExportItemStatus[];
  retry?: (name: string) => Promise<ExportResult>;
  workspaceIds?: string[];
  mimeType?: "application/json" | "application/zip";
  fileName: string;
  exportedItemCount: number;
  shareUri: string;
  successMessage: string;
  savedUri?: string;
  includeDatabaseBackup: boolean;
  /** True when the exported file was AES-256-GCM encrypted. */
  encrypted: boolean;
};

export type ImportPreview = {
  appBackup?: AppBackup;
  fileName: string;
  fileSize?: number;
  mimeType?: string;
  transactionCount: number;
  uri: string;
  normalizedTransactions: TransactionFormData[];
  rows: ImportRow[];
  catalog: ImportCatalog;
  workspaceId: string;
  /** True when the source file was encrypted and has been decrypted. */
  wasEncrypted: boolean;
};

export type ImportFileResult = {
  id: string;
  fileName: string;
  preview?: ImportPreview;
  error?: string;
  problems?: ImportProblem[];
};
export type SingleImportPreviewResult =
  | { canceled: true }
  | { error: string; fileName?: string; problems?: ImportProblem[] }
  | { preview: ImportPreview };
export type ImportPreviewResult =
  | SingleImportPreviewResult
  | { files: ImportFileResult[] };
export function combineImportPreviews(
  previews: ImportPreview[],
): ImportPreview {
  if (!previews.length) throw Error("Choose a valid file first");
  if (previews.length === 1) return previews[0];
  const appBackups = previews.filter((p) => p.appBackup);
  if (appBackups.length && appBackups.length !== previews.length)
    throw Error(
      "Mixed backup formats. Choose complete Tally backups together, or transaction-only JSON files together.",
    );
  const first = previews[0];
  const appBackup = appBackups.length
    ? mergeBackups(appBackups.map((p) => p.appBackup!))
    : undefined;
  const rows = previews.flatMap((p) => p.rows);
  return {
    ...first,
    appBackup,
    fileName: `${previews.length} selected files`,
    fileSize: previews.reduce((sum, p) => sum + (p.fileSize || 0), 0),
    transactionCount: appBackup
      ? appBackup.database.transactions?.length || 0
      : rows.length,
    rows,
    normalizedTransactions: rows.map((r) => r.transaction),
    wasEncrypted: previews.some((p) => p.wasEncrypted),
  };
}

export type ExportOptions = {
  sections?: BackupSection[];
  workspaceScope?: BackupWorkspaceScope;
  onProgress?: (items: ExportItemStatus[]) => void;
  startDate?: string;
  endDate?: string;
  separateFiles?: boolean;
  scope?: ExportScope;
  month?: string;
  startMonth?: string;
  endMonth?: string;
  fileName?: string;
  includeDatabaseBackup?: boolean;
  exportPassword?: string;
  /**
   * When true the exported JSON is AES-256-GCM encrypted with a user-supplied
   * password.  The resulting file contains an EncryptedEnvelope object instead
   * of raw transaction data.  The import path detects this automatically.
   */
  encrypt?: boolean;
};

export type PasswordPromptHandler = (
  title: string,
  message: string,
  mode?: "set" | "unlock",
) => Promise<string | null>;

export type ImportExportOptions = {
  /**
   * Supply the return value of usePasswordPrompt().promptPassword.
   * Required when importing encrypted files or exporting with encryption;
   * if omitted, those paths resolve with null (cancel / skip).
   */
  promptPassword?: PasswordPromptHandler;
};

// ─── Hook ─────────────────────────────────────────────────────────────────────

export function useImportExport(
  dispatch: AppDispatch,
  handleApplyFilters: (filters: TransactionFilters) => void,
  nonDeletedTransactions: Transaction[],
  options?: ImportExportOptions,
) {
  const RESET_FILTERS: TransactionFilters = {
    category: "all",
    account: "all",
    datePreset: "all",
    date: undefined,
  };

  // Always a callable function — resolves to null (cancel) if no handler was
  // provided, which the existing cancel-path logic handles correctly everywhere.
  const requestPassword: PasswordPromptHandler =
    options?.promptPassword ??
    (() => {
      if (__DEV__) {
        console.warn(
          "useImportExport: no promptPassword handler provided. " +
            "Encryption/decryption will be skipped.",
        );
      }
      return Promise.resolve(null);
    });

  // ─── Helpers ───────────────────────────────────────────────────────────────

  const sanitizeJsonText = (text: string) => text.replace(/^\uFEFF/, "").trim();

  const normalizeExportFileName = (value?: string) => {
    const raw = (value ?? "").trim();
    const fallback = `nest-transactions-${new Date().toISOString().split("T")[0]}`;
    const safeBase = (raw || fallback)
      .replace(/\.json$/i, "")
      .replace(/[<>:"/\\|?*\u0000-\u001F]/g, "-")
      .replace(/\s+/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "");
    return `${safeBase || fallback}.json`;
  };

  const filterTransactionsForExport = (
    transactions: Transaction[],
    exportOptions?: ExportOptions,
  ) => {
    const scope = exportOptions?.scope ?? "all";
    if (scope === "all") return transactions;

    if (scope === "month") {
      const month = exportOptions?.month;
      if (!month) return transactions;
      return transactions.filter((tx) => tx.date.startsWith(month));
    }

    const startMonth = exportOptions?.startMonth;
    const endMonth = exportOptions?.endMonth;
    if (!startMonth || !endMonth) return transactions;
    const [from, to] =
      startMonth <= endMonth ? [startMonth, endMonth] : [endMonth, startMonth];
    return transactions.filter((tx) => {
      const month = tx.date.slice(0, 7);
      return month >= from && month <= to;
    });
  };

  const importFromReviewedList = async (
    rows: ImportRow[],
    workspaceId: string,
    appBackup?: AppBackup,
  ) => {
    if (appBackup) {
      const { restoreAppBackup } = await import("@/modules/Backup/service");
      const warnings = await restoreAppBackup(appBackup);
      if (warnings.length) Alert.alert("Backup restored with exceptions", warnings.join("\n\n"));
      else toast.success(
        Object.keys(appBackup.preferences).length
          ? "Backup restored. Reopen Tally to apply restored preferences."
          : "Backup restored",
      );
      return;
    }
    if (getActiveWorkspaceId() !== workspaceId)
      throw new Error(
        "Workspace changed. Choose the file again in the workspace you want to import into.",
      );
    const repository = new SQLiteFinanceRepository(workspaceId);
    const count = await repository.importReviewedTransactions(rows);
    try {
      const [transactions, income, expense, accounts] = await Promise.all([
        repository.getTransactions(),
        repository.getCategories("income"),
        repository.getCategories("expense"),
        repository.getAccounts(),
      ]);
      if (getActiveWorkspaceId() === workspaceId) {
        dispatch(loadTransactions(transactions));
        dispatch(
          fetchCategories.fulfilled(
            { type: "income", categories: income },
            "import",
            "income",
          ),
        );
        dispatch(
          fetchCategories.fulfilled(
            { type: "expense", categories: expense },
            "import",
            "expense",
          ),
        );
        dispatch(fetchAccounts.fulfilled(accounts, "import", undefined));
        handleApplyFilters(RESET_FILTERS);
      }
    } catch {
      throw new ImportSavedError(count);
    }
    toast.success(`Imported ${count} transactions!`);
  };

  // ─── Import ──────────────────────────────────────────────────────────────────

  /**
   * Opens the document picker, reads the file, optionally decrypts it, and
   * returns a preview without committing anything to the database yet.
   *
   * Encrypted files are detected automatically via the envelope shape —
   * no extra UI needed until the password prompt fires.
   */
  const previewImportAsset = async (
    asset: DocumentPicker.DocumentPickerAsset,
  ): Promise<SingleImportPreviewResult> => {
    const assetUri = asset?.uri;
    if (!assetUri) return { error: "No file was selected." };

    try {
      const file = new File(assetUri);
      if ((asset.size ?? file.size) > MAX_BACKUP_BYTES) throw Error("The backup file exceeds 64 MB.");
      const isZip = asset.name.toLowerCase().endsWith(".zip") || asset.mimeType === "application/zip" || asset.mimeType === "application/x-zip-compressed";
      const texts = isZip
        ? Array.from(readBackupArchive(await file.bytes()).values())
        : [await FileSystem.readAsStringAsync(assetUri)];
      let wasEncrypted = false;
      let password: string | null = null;
      const payloads = [];
      for (const text of texts) {
        const sanitized = sanitizeJsonText(text);
        if (!sanitized) throw Error("The selected file contains an empty JSON payload.");
        let payload = JSON.parse(sanitized);
        if (isEncryptedEnvelope(payload)) {
          wasEncrypted = true;
          let wrong = false;
          for (;;) {
            password ||= await requestPassword(wrong ? "Wrong Password" : "File is Encrypted",
              wrong ? "Incorrect password. Please try again." : "Enter the password you used when exporting this file.");
            if (!password) return { canceled: true };
            let plain: string;
            try {
              plain = await decryptEnvelope(payload, password);
            } catch {
              wrong = true;
              password = null;
              continue;
            }
            payload = JSON.parse(plain);
            break;
          }
        }
        payloads.push(isZip ? validateBackup(payload) : payload);
      }
      let dataToValidate = isZip ? mergeBackups(payloads) : payloads[0];

      if (
        !dataToValidate?.format &&
        Array.isArray(dataToValidate?.workspaces) &&
        Array.isArray(dataToValidate?.categories) &&
        Array.isArray(dataToValidate?.accounts) &&
        Array.isArray(dataToValidate?.transactions)
      ) {
        dataToValidate = {
          format: "tally-backup",
          version: 1,
          exportedAt: dataToValidate.exportedAt || new Date().toISOString(),
          sections: ["transactions", "catalogs", "workspaces", "budgets"],
          database: dataToValidate,
          preferences: {},
        };
      }
      if (dataToValidate?.format === "tally-backup") {
        const appBackup = validateBackup(dataToValidate);
        return {
          preview: {
            appBackup,
            fileName: asset.name || "tally-backup.json",
            fileSize: asset.size,
            mimeType: asset.mimeType,
            transactionCount: appBackup.database.transactions?.length || 0,
            uri: assetUri,
            normalizedTransactions: [],
            rows: [],
            catalog: {
              incomeCategories: [],
              expenseCategories: [],
              accounts: [],
              categoryIcons: {},
              categoryColors: {},
              accountIcons: {},
              accountColors: {},
            },
            workspaceId: getActiveWorkspaceId(),
            wasEncrypted,
          },
        };
      }
      // ── Parse & validate ───────────────────────────────────────────────
      const workspaceId = getActiveWorkspaceId();
      const repository = new SQLiteFinanceRepository(workspaceId);
      const [income, expense, accounts] = await Promise.all([
        repository.getCategories("income"),
        repository.getCategories("expense"),
        repository.getAccounts(),
      ]);
      const categories = [...income, ...expense];
      const catalog: ImportCatalog = {
        incomeCategories: income.map((c) => c.name),
        expenseCategories: expense.map((c) => c.name),
        accounts: accounts.map((a) => a.name),
        categoryIcons: Object.fromEntries(
          categories
            .filter((c) => c.icon)
            .map((c) => [getCategoryIconKey(c.type, c.name), c.icon!]),
        ),
        categoryColors: Object.fromEntries(
          categories
            .filter((c) => c.color)
            .map((c) => [getCategoryIconKey(c.type, c.name), c.color!]),
        ),
        accountIcons: Object.fromEntries(
          accounts
            .filter((a) => a.icon)
            .map((a) => [a.name.toLowerCase(), a.icon!]),
        ),
        accountColors: Object.fromEntries(
          accounts
            .filter((a) => a.color)
            .map((a) => [a.name.toLowerCase(), a.color!]),
        ),
      };
      const rows = validateImport(dataToValidate, catalog);

      return {
        preview: {
          fileName: asset.name ?? "backup.json",
          fileSize: asset.size,
          mimeType: asset.mimeType,
          transactionCount: rows.length,
          uri: assetUri,
          normalizedTransactions: rows.map((row) => row.transaction),
          rows,
          catalog,
          workspaceId,
          wasEncrypted,
        },
      };
    } catch (error) {
      if (error instanceof ImportValidationError)
        return { error: error.message, problems: error.problems };
      console.error("Import preview error:", error);
      return {
        error: `${backupFailure(error, "read").reason}. ${backupFailure(error, "read").recovery}`,
      };
    }
  };

  const buildImportPreview = async (): Promise<ImportPreviewResult> => {
    const result = await DocumentPicker.getDocumentAsync({
      type: ["application/json", "application/zip", "application/x-zip-compressed", "application/octet-stream"],
      copyToCacheDirectory: true,
      multiple: true,
    });
    if (result.canceled) return { canceled: true };
    if (!result.assets?.length) return { error: "No files selected" };
    if (result.assets.length === 1) {
      const single = await previewImportAsset(result.assets[0]);
      return "error" in single
        ? { ...single, fileName: result.assets[0].name }
        : single;
    }
    const files: ImportFileResult[] = [];
    for (const asset of result.assets) {
      const result = await previewImportAsset(asset);
      files.push({
        id: asset.uri,
        fileName: asset.name,
        ...("preview" in result
          ? { preview: result.preview }
          : "error" in result
            ? { error: result.error, problems: result.problems }
            : {
                error:
                  "File was not unlocked. Select this file again to enter its password.",
              }),
      });
    }
    return { files };
  };

  const handleImport = async () => {
    try {
      const previewResult = await buildImportPreview();
      if ("canceled" in previewResult) return;
      if ("error" in previewResult) {
        Alert.alert("Import Error", previewResult.error);
        return;
      }
      if ("files" in previewResult && previewResult.files.some((f) => f.error))
        throw Error(
          previewResult.files
            .filter((f) => f.error)
            .map((f) => `${f.fileName}: ${f.error}`)
            .join("\n"),
        );
      const selected =
        "files" in previewResult
          ? combineImportPreviews(previewResult.files.map((f) => f.preview!))
          : previewResult.preview;
      await importFromReviewedList(
        selected.rows,
        selected.workspaceId,
        selected.appBackup,
      );
    } catch (error) {
      console.error("Import error:", error);
      Alert.alert(
        "Import Error",
        error instanceof Error
          ? error.message
          : "Failed to import data. Please try again.",
      );
    }
  };

  // ─── Export helpers ────────────────────────────────────────────────────────

  /**
   * Android SAF export — prompts the user to pick a folder then writes there.
   * Bypasses expo-sharing to avoid the getFilePermission NoSuchMethodError on
   * some Expo SDK / expo-modules-core builds.
   */
  const exportAndroid = async (
    content: string,
    fileName: string,
  ): Promise<string | null> => {
    try {
      const permissions =
        await FileSystem.StorageAccessFramework.requestDirectoryPermissionsAsync();
      if (!permissions.granted) return null;

      const fileUri = await FileSystem.StorageAccessFramework.createFileAsync(
        permissions.directoryUri,
        fileName,
        "application/json",
      );

      await FileSystem.writeAsStringAsync(fileUri, content, {
        encoding: FileSystem.EncodingType.UTF8,
      });
      return fileUri;
    } catch (err) {
      console.error("SAF export error:", err);
      Alert.alert(
        "Export Failed",
        "Could not save the file. Please try again and grant folder access when prompted.",
      );
      return null;
    }
  };

  const writeExportCacheFile = async (content: string, fileName: string) => {
    const fileUri = `${FileSystem.cacheDirectory}${fileName}`;
    await FileSystem.writeAsStringAsync(fileUri, content, {
      encoding: FileSystem.EncodingType.UTF8,
    });
    return fileUri;
  };

  // ─── Export ───────────────────────────────────────────────────────────────

  /**
   * Export transactions (or a full database backup) to a .json file.
   *
   * Pass `encrypt: true` in options to AES-256-GCM encrypt the output.
   * The user will be prompted for a password; if they cancel, the export
   * is aborted and `false` is returned.
   */
  const handleExport = async (
    exportOptions?: ExportOptions,
  ): Promise<ExportResult | false> => {
    try {
      if (exportOptions?.sections) {
        if (!exportOptions.sections.length)
          throw Error("Choose at least one backup section");
        const { collectAppBackup } = await import("@/modules/Backup/service");
        const source = await collectAppBackup();
        const workspaceScope = exportOptions.workspaceScope ?? "current";
        const isZip = workspaceScope === "all" || Boolean(exportOptions.separateFiles);
        const payloads = prepareBackupFiles(source, {
          workspaceScope,
          sections: exportOptions.sections,
          split: Boolean(exportOptions.separateFiles),
          includeDate: date => {
            if (exportOptions.scope === "month" && exportOptions.month) return date.startsWith(exportOptions.month);
            if (exportOptions.scope === "range" && exportOptions.startDate && exportOptions.endDate)
              return date >= exportOptions.startDate && date <= exportOptions.endDate;
            if (exportOptions.scope === "range" && exportOptions.startMonth && exportOptions.endMonth)
              return date.slice(0, 7) >= exportOptions.startMonth && date.slice(0, 7) <= exportOptions.endMonth;
            return true;
          },
        });
        if (!payloads.length) throw Error("The selected workspaces have no data in those sections.");
        const password = exportOptions.encrypt
          ? exportOptions.exportPassword?.trim() ||
            await requestPassword("Set backup password", "Enter a password to encrypt the JSON payloads.")
          : undefined;
        if (exportOptions.encrypt && !password) return false;
        const outputName = (exportOptions.fileName ? backupFileStem(exportOptions.fileName.replace(/\.(json|zip)$/i, ""))
          : workspaceScope === "all" ? "Tally-workspaces-" + source.exportedAt.slice(0, 10)
          : payloads[0].name.replace(/(?:-transactions|-catalogs|-budgets|-goals|-recurring|-workspaces|-preferences|-drafts)?\.json$/, ""))
          + (password ? "-encrypted" : "") + (isZip ? ".zip" : ".json");
        const mimeType = isZip ? "application/zip" : "application/json";
        const batch = createExportBatch(payloads, async backup => {
          const text = JSON.stringify(validateBackup(backup), null, 2);
          return password ? JSON.stringify(await encryptJson(text, password), null, 2) : text;
        }, outputName, async files => {
          const bytes = isZip ? writeBackupArchive(files) : undefined;
          const json = isZip ? undefined : files.values().next().value;
          const local = new File(FileSystem.cacheDirectory!, outputName);
          if (bytes) {
            local.write(bytes);
          } else {
            if (!json || json.length > MAX_BACKUP_BYTES) throw Error("The backup JSON is empty or too large.");
            local.write(json);
            if (local.size > MAX_BACKUP_BYTES) {
              local.delete();
              throw Error("The backup JSON exceeds 64 MB. Choose fewer sections or a shorter date range.");
            }
          }
          if (Platform.OS !== "android") return { shareUri: local.uri };
          const permission = await FileSystem.StorageAccessFramework.requestDirectoryPermissionsAsync();
          if (!permission.granted) throw Error("Folder access was declined. Choose a writable folder to retry.");
          const savedUri = await FileSystem.StorageAccessFramework.createFileAsync(permission.directoryUri, outputName, mimeType);
          try {
            await FileSystem.writeAsStringAsync(savedUri, bytes ? await local.base64() : json!, {
              encoding: bytes ? FileSystem.EncodingType.Base64 : FileSystem.EncodingType.UTF8,
            });
          } catch (error) {
            await FileSystem.deleteAsync(savedUri, { idempotent: true }).catch(() => {});
            throw error;
          }
          return { shareUri: local.uri, savedUri };
        });
        const asResult = async (name?: string): Promise<ExportResult> => {
          const result = await batch.run(name, exportOptions.onProgress);
          return {
            fileName: outputName,
            exportedItemCount: payloads.reduce((sum, entry) => sum + backupItemCount(entry.backup), 0),
            shareUri: result.output?.shareUri ?? "",
            savedUri: result.output?.savedUri,
            successMessage: result.output ? "Backup saved" : "",
            includeDatabaseBackup: true,
            encrypted: Boolean(password),
            mimeType,
            items: result.items,
            retry: result.output ? undefined : asResult,
            workspaceIds: [...new Set(payloads.flatMap(entry => entry.backup.database.workspaces?.map(workspace => workspace.id) ?? []))],
          };
        };
        return await asResult();
      }
      let transactionsToExport = nonDeletedTransactions;
      let exportData: unknown;
      let exportedItemCount = 0;

      // ── Build the raw export payload ───────────────────────────────────
      if (exportOptions?.includeDatabaseBackup) {
        const backup = await workspaceRepository.getDatabaseBackup();
        exportData = backup;
        exportedItemCount =
          backup.transactions.length +
          backup.categories.length +
          backup.accounts.length +
          backup.workspaces.length +
          backup.budgets.length +
          backup.categoryBudgets.length;
      } else {
        if (financeRepository) {
          transactionsToExport = await financeRepository.getTransactions();
        }
        const scopedTransactions = filterTransactionsForExport(
          transactionsToExport,
          exportOptions,
        );
        if (scopedTransactions.length === 0) {
          Alert.alert(
            "Nothing to Export",
            "No transactions were found for the selected export range.",
          );
          return false;
        }
        exportData = { transactions: scopedTransactions };
        exportedItemCount = scopedTransactions.length;
      }

      // ── Serialise ──────────────────────────────────────────────────────
      let jsonStr = JSON.stringify(exportData, null, 2);

      // ── Optionally encrypt ─────────────────────────────────────────────
      let isEncrypted = false;
      if (exportOptions?.encrypt) {
        const password =
          exportOptions.exportPassword?.trim() ||
          (await requestPassword(
            "Set Export Password",
            "Enter a password to encrypt this file. You will need it to import later.",
          ));

        // User cancelled the password prompt — abort silently
        if (!password) return false;

        try {
          const envelope = await encryptJson(jsonStr, password);
          jsonStr = JSON.stringify(envelope, null, 2);
          isEncrypted = true;
        } catch (encErr) {
          console.error("Encryption error:", encErr);
          Alert.alert(
            "Encryption Failed",
            "Could not encrypt the file. Please try again.",
          );
          return false;
        }
      }

      // ── Build file name & success message ──────────────────────────────
      const baseFileName =
        exportOptions?.fileName ??
        (exportOptions?.includeDatabaseBackup
          ? `tally-database-backup-${new Date().toISOString().split("T")[0]}`
          : undefined);

      const fileName = normalizeExportFileName(
        isEncrypted
          ? `${baseFileName ?? "nest-transactions"}-encrypted`
          : baseFileName,
      );

      const successMessage = exportOptions?.includeDatabaseBackup
        ? `Database backup exported${isEncrypted ? " (encrypted)" : ""}!`
        : `Exported ${exportedItemCount} transaction${exportedItemCount === 1 ? "" : "s"}${isEncrypted ? " (encrypted)" : ""}!`;

      // ── Write file ─────────────────────────────────────────────────────
      if (Platform.OS === "ios") {
        const shareUri = await writeExportCacheFile(jsonStr, fileName);
        toast.success(successMessage);
        return {
          fileName,
          exportedItemCount,
          shareUri,
          successMessage,
          includeDatabaseBackup: Boolean(exportOptions?.includeDatabaseBackup),
          encrypted: isEncrypted,
        };
      } else {
        const savedFileUri = await exportAndroid(jsonStr, fileName);
        if (savedFileUri) {
          const shareFileUri = await writeExportCacheFile(jsonStr, fileName);
          toast.success(successMessage);
          return {
            fileName,
            exportedItemCount,
            shareUri: shareFileUri,
            savedUri: savedFileUri,
            successMessage,
            includeDatabaseBackup: Boolean(
              exportOptions?.includeDatabaseBackup,
            ),
            encrypted: isEncrypted,
          };
        }
        return false;
      }
    } catch (error) {
      console.error("Export error:", error);
      if (exportOptions?.sections) throw error;
      const issue = backupFailure(error, "save");
      Alert.alert(
        "Backup could not be saved",
        `${issue.reason}\n\n${issue.recovery}`,
      );
      return false;
    }
  };

  // ─── Public API ───────────────────────────────────────────────────────────

  return {
    importTransactions: handleImport,
    exportTransactions: handleExport,
    buildImportPreview,
    confirmImportPreview: importFromReviewedList,
  };
}

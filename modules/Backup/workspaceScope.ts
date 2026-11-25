import { selectBackupSections, type AppBackup, type BackupSection } from "./model";

export type BackupWorkspaceScope = "current" | "all";

export function backupFileStem(value: string): string {
  const stem = value.normalize("NFC")
    .replace(/[^\p{L}\p{N} _-]+/gu, "-").trim().replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "").slice(0, 72) || "workspace";
  return /^(con|prn|aux|nul|com[0-9]|lpt[0-9])$/i.test(stem) ? "workspace-" + stem : stem;
}

export function prepareBackupFiles(source: AppBackup, {
  workspaceScope, sections, split, includeDate = () => true,
}: {
  workspaceScope: BackupWorkspaceScope;
  sections: BackupSection[];
  split: boolean;
  includeDate?: (date: string) => boolean;
}) {
  const workspaces = (source.database.workspaces ?? []).filter(workspace =>
    workspaceScope === "all" || workspace.id === source.activeWorkspaceId,
  );
  if (!workspaces.length) throw Error("No workspace is available to back up.");
  const defaults = JSON.parse(source.preferences.tallyWorkspaceDefaults ?? "{}");
  const date = source.exportedAt.slice(0, 10);
  const usedNames = new Set<string>();
  return workspaces.flatMap(workspace => {
    const id = workspace.id;
    const name = backupFileStem(workspace.name);
    let folder = name;
    let suffix = 2;
    while (usedNames.has(folder.toLowerCase())) folder = name + "-" + suffix++;
    usedNames.add(folder.toLowerCase());
    const onlyWorkspace = <T extends { workspace_id: string }>(rows?: T[]) =>
      rows?.filter(row => row.workspace_id === id);
    const recurringTemplates = onlyWorkspace(source.database.recurringTemplates) ?? [];
    const templateIds = new Set(recurringTemplates.map(row => row.id));
    const recurringOccurrences = source.database.recurringOccurrences?.filter(row => templateIds.has(row.template_id)) ?? [];
    const linked = new Set(sections.includes("recurring") ? [
      ...recurringTemplates.map(row => row.source_transaction_id),
      ...recurringOccurrences.map(row => row.transaction_id),
    ] : []);
    const primary = id === (source.activeWorkspaceId ?? workspaces[0].id);
    const scoped: AppBackup = {
      ...source,
      activeWorkspaceId: primary ? id : undefined,
      database: {
        workspaces: [workspace],
        accounts: onlyWorkspace(source.database.accounts),
        categories: onlyWorkspace(source.database.categories),
        budgets: onlyWorkspace(source.database.budgets),
        categoryBudgets: onlyWorkspace(source.database.categoryBudgets),
        transactions: onlyWorkspace(source.database.transactions)?.filter(row => includeDate(row.date) || linked.has(row.id)),
        recurringTemplates, recurringOccurrences,
      },
      preferences: {
        ...(primary ? source.preferences : {}),
      },
      reminders: primary ? source.reminders : undefined,
      goals: source.goals?.filter(goal => goal.workspaceId === id),
      drafts: source.drafts?.workspaceId === id ? source.drafts : undefined,
    };
    delete scoped.preferences.tallyWorkspaceDefaults;
    if (Object.hasOwn(defaults, id)) {
      scoped.preferences.tallyWorkspaceDefaults = JSON.stringify({ [id]: defaults[id] });
    }
    const selected = sections.filter(section =>
      (section !== "preferences" || primary) && (section !== "drafts" || scoped.drafts !== undefined),
    );
    const groups = split ? selected.map(section => [section]) : selected.length ? [selected] : [];
    return groups.map(group => ({
      name: split
        ? (workspaceScope === "all" ? folder + "/" : "") + folder + "-" + date + "-" + group[0] + ".json"
        : folder + "-" + date + ".json",
      backup: selectBackupSections(scoped, group),
    }));
  });
}

const { test } = require("node:test");
const assert = require("node:assert/strict");
const { repository } = require("../../../scripts/test-support/finance-db.cjs");
const { loader } = require("../../../scripts/test-support/load-ts.cjs");
const { validateBackup, selectBackupSections } = loader()(
  "modules/Backup/model.ts",
);
async function fixture() {
  const source = repository();
  await source.repo.addCategory("Trip", "expense", "airplane", "#123456");
  await source.repo.addTransaction({
    title: "Flight",
    amount: 150,
    date: "2026-10-25",
    type: "expense",
    category: "Trip",
    account: "Cash",
    currencyCode: "INR",
    currencySymbol: "₹",
  });
  await source.repo.upsertCategoryBudget("Trip", 500);
  return {
    source,
    backup: {
      format: "tally-backup",
      version: 1,
      exportedAt: "2026-10-25",
      sections: [
        "transactions",
        "catalogs",
        "budgets",
        "workspaces",
        "preferences",
        "goals",
      ],
      database: await source.workspaceRepo.getDatabaseBackup(),
      preferences: { appThemeId: "sakura", tallyWorkspaceDefaults: "{}", "tally.insightsStyle.v1": "classic" },
      goals: [],
    },
  };
}
test("complete and separate backups validate and retain required workspace/category references, excluding drafts unless selected", async () => {
  const { backup } = await fixture();
  assert.ok(validateBackup(backup));
  for (const section of backup.sections) {
    const part = selectBackupSections(backup, [section]);
    assert.ok(validateBackup(part));
    assert.equal(part.drafts, undefined);
    if (section === "transactions") {
      assert.ok(part.database.categories.length);
      assert.ok(part.database.workspaces.length);
      assert.equal(part.database.budgets, undefined);
      assert.deepEqual(part.preferences, {});
    }
  }
});
test("the stored Insights card order can round-trip in a preferences-only section", async () => {
  const { backup } = await fixture();
  const order = JSON.stringify(["monthlyOverview", "budgetHealth", "spendingByCategory", "spendingTrends"]);
  backup.preferences.addonsInsightsCardOrder = order;
  const section = selectBackupSections(backup, ["preferences"]);
  assert.equal(validateBackup(JSON.parse(JSON.stringify(section))).preferences.addonsInsightsCardOrder, order);
  section.preferences.addonsInsightsCardOrder = '{"order":[]}';
  assert.throws(() => validateBackup(section), /Invalid preference: addonsInsightsCardOrder/);
});
test("backup validation rejects missing references, invalid transactions, unknown preferences and inconsistent sections before writing", async () => {
  const { backup } = await fixture();
  for (const change of [
    (b) => (b.version = 5),
    (b) => (b.database.categories = []),
    (b) => (b.database.transactions[0].date = "2026-02-30"),
    (b) => (b.database.transactions[0].amount = Infinity),
    (b) => (b.preferences.password = "secret"),
    (b) => (b.preferences["tally.insightsStyle.v1"] = "invalid"),
    (b) => (b.sections = ["preferences"]),
    (b) => b.database.transactions.push(b.database.transactions[0]),
  ]) {
    const copy = structuredClone(backup);
    change(copy);
    assert.throws(() => validateBackup(copy));
  }
});
test("restore remaps foreign category IDs, round-trips data/budgets and is idempotent without deleting other entries", async () => {
  const { backup } = await fixture();
  const dest = repository();
  await dest.repo.addCategory("Extra first", "expense");
  await dest.workspaceRepo.restoreAppDatabase(validateBackup(backup).database);
  await dest.workspaceRepo.restoreAppDatabase(backup.database);
  const rows = await dest.repo.getTransactions();
  assert.equal(rows.length, 1);
  assert.equal(rows[0].category, "Trip");
  assert.equal(rows[0].amount, 150);
  assert.ok(
    (await dest.repo.getCategories("expense")).some(
      (c) => c.name === "Extra first",
    ),
  );
  assert.equal(
    (await dest.repo.getBudget()).categoryBudgets.find(
      (b) => b.category === "Trip",
    ).amount,
    500,
  );
});
test("dependency-only catalogs do not overwrite existing category/account or workspace customization", async () => {
  const { backup } = await fixture();
  const dest = repository();
  await dest.repo.addCategory("Trip", "expense", "heart", "#ABCDEF");
  await dest.workspaceRepo.restoreAppDatabase(backup.database, {
    workspaces: false,
    catalogs: false,
  });
  assert.equal(
    (await dest.repo.getCategoryByName("Trip", "expense")).color,
    "#ABCDEF",
  );
});
test("SQL restoration rolls back all writes if any row fails", async () => {
  const { backup } = await fixture();
  const dest = repository();
  const before = (await dest.repo.getCategories("expense")).length;
  backup.database.transactions[0].category_id = -999;
  await assert.rejects(() =>
    dest.workspaceRepo.restoreAppDatabase(backup.database),
  );
  assert.equal((await dest.repo.getCategories("expense")).length, before);
  assert.equal((await dest.repo.getTransactions()).length, 0);
});
const {mergeBackups}=loader()('modules/Backup/merge.ts');
const {backupFailure}=loader()('modules/Backup/errors.ts');
test('batch imports merge per-section backups, deduplicate references and transactions, and restore atomically',async()=>{
 const {backup}=await fixture();const pieces=backup.sections.map(section=>selectBackupSections(backup,[section])); const combined=mergeBackups([...pieces,pieces[0]]);
 assert.equal(combined.database.transactions.length,backup.database.transactions.length);assert.equal(combined.database.categories.length,backup.database.categories.length);assert.deepEqual(new Set(combined.sections),new Set(backup.sections));
 const dest=repository();await dest.workspaceRepo.restoreAppDatabase(combined.database);assert.equal((await dest.repo.getTransactions())[0].category,'Trip');
});
test('conflicting copies are rejected with actionable reasons instead of silently picking a file',async()=>{
 const {backup}=await fixture();const changed=structuredClone(backup);changed.database.transactions[0].amount=999;
 assert.throws(()=>mergeBackups([backup,changed]),/Conflicting transactions/);
 const issue=backupFailure(new Error('Conflicting transactions'),'restore');assert.match(issue.recovery,/Remove one/);
 assert.match(backupFailure(new Error('ENOSPC'),'save').recovery,/storage/);assert.match(backupFailure(new Error('Permission denied'),'save').recovery,/folder/);
});

test("older backups discard retired preferences and migrate page layouts implicitly", async () => {
  const { backup } = await fixture();
  Object.assign(backup.preferences, {
    addonsMinimalIconsEnabled: "false",
    addonsTonalSettingsCardsEnabled: "true",
    appTabBarEnabled: "false",
    transactionsDatePickerCalendarMode: "true",
    "tally.mainDesign.v1": '{"layout":"sage","style":"classic"}',
  });
  const validated = validateBackup(backup);
  assert.deepEqual(JSON.parse(validated.preferences["tally.pageLayouts.v1"]), {
    transactions: "modern", insights: "detailed",
  });
  for (const key of ["addonsMinimalIconsEnabled", "addonsTonalSettingsCardsEnabled", "appTabBarEnabled",
    "transactionsDatePickerCalendarMode", "tally.mainDesign.v1", "tally.insightsStyle.v1"])
    assert.equal(Object.hasOwn(validated.preferences, key), false);
  assert.equal(backup.preferences.addonsTonalSettingsCardsEnabled, "true");
});

test("each workspace scope and file mode preserves references and independent defaults after ZIP restore", async () => {
  const { backup, source } = await fixture();
  const load = loader();
  const { prepareBackupFiles } = load("modules/Backup/workspaceScope.ts");
  const { writeBackupArchive, readBackupArchive } = load("modules/Backup/archive.ts");
  const first = backup.database.workspaces[0];
  const other = await source.workspaceRepo.createWorkspace({ name: first.name, seedDefaults: false });
  const { SQLiteFinanceRepository } = source.load("modules/Core/Repository/SQLiteRepo.ts");
  const otherRepo = new SQLiteFinanceRepository(other.id);
  await otherRepo.addCategory("Other", "income", "wallet", "#009966");
  await otherRepo.addTransaction({ title: "Revenue", amount: 80, date: "2026-11-01",
    type: "income", category: "Other", account: "Cash" });
  backup.activeWorkspaceId = first.id;
  backup.database = await source.workspaceRepo.getDatabaseBackup();
  backup.preferences.tallyWorkspaceDefaults = JSON.stringify({
    [first.id]: { transactionGrouping: "matching" }, [other.id]: { transactionGrouping: "account" },
  });

  for (const workspaceScope of ["current", "all"]) for (const split of [false, true]) {
    const files = prepareBackupFiles(backup, { workspaceScope, split, sections: backup.sections });
    const shouldZip = split || workspaceScope === "all";
    const serialized = new Map(files.map(entry => [entry.name, JSON.stringify(validateBackup(entry.backup))]));
    assert.equal(files.length, split ? backup.sections.length + (workspaceScope === "all" ? backup.sections.length - 1 : 0)
      : workspaceScope === "all" ? 2 : 1);
    assert.equal(new Set(files.map(file => file.name.toLowerCase())).size, files.length);
    assert.equal(files.every(file => file.name.includes("/")), split && workspaceScope === "all");
    for (const file of files) assert.equal(file.backup.database.workspaces.length, 1);
    const extracted = shouldZip ? readBackupArchive(writeBackupArchive(serialized)) : serialized;
    const restored = mergeBackups(Array.from(extracted.values(), value => JSON.parse(value)));
    assert.equal(restored.database.transactions.length, workspaceScope === "all" ? 2 : 1);
    assert.equal(restored.preferences.appThemeId, "sakura");
    const defaults = JSON.parse(restored.preferences.tallyWorkspaceDefaults);
    assert.equal(defaults[first.id].transactionGrouping, "matching");
    assert.equal(defaults[other.id]?.transactionGrouping, workspaceScope === "all" ? "account" : undefined);
    const destination = repository();
    await destination.workspaceRepo.restoreAppDatabase(restored.database);
    assert.equal((await destination.workspaceRepo.getDatabaseBackup()).transactions.length, workspaceScope === "all" ? 2 : 1);
  }

  const scoped = prepareBackupFiles(backup, { workspaceScope: "all", split: false,
    sections: ["transactions"], includeDate: date => date >= "2026-11-01" });
  assert.deepEqual(scoped.flatMap(entry => entry.backup.database.transactions.map(row => row.title)), ["Revenue"]);
});

test("archive accepts Unicode names and rejects path traversal, duplicate names and corrupt contents", () => {
  const { zipSync, strToU8 } = require("fflate");
  const { readBackupArchive, writeBackupArchive } = loader()("modules/Backup/archive.ts");
  const name = "Épargne/Épargne-2026-11-25.json";
  const bytes = writeBackupArchive(new Map([[name, '{"valid":true}']]));
  assert.equal(readBackupArchive(bytes).get(name), '{"valid":true}');
  assert.throws(() => readBackupArchive(zipSync({ "../escape.json": strToU8("{}") }, { level: 0 })), /unsafe/);
  assert.throws(() => readBackupArchive(zipSync({ "A.json": strToU8("{}"), "a.json": strToU8("{}") }, { level: 0 })), /duplicate/);
  const broken = bytes.slice();
  const view = new DataView(broken.buffer);
  broken[30 + view.getUint16(26, true)] ^= 1;
  assert.throws(() => readBackupArchive(broken), /corrupted/);
});

test("backup export retries the failed item and final save without regenerating successful payloads", async () => {
  const { createExportBatch } = loader()("modules/Backup/exportBatch.ts");
  const calls = [];
  let failPreparation = true;
  let failSave = true;
  const batch = createExportBatch([{ name: "a.json", backup: "a" }, { name: "b.json", backup: "b" }], async data => {
    calls.push(data);
    if (data === "b" && failPreparation) throw Error("Could not encrypt");
    return data.toUpperCase();
  }, "all.zip", async files => {
    calls.push([...files.keys()].join());
    if (failSave) throw Error("Folder access denied");
    return "all.zip";
  });
  assert.deepEqual((await batch.run()).items.map(item => item.status), ["saved", "failed", "pending"]);
  failPreparation = false;
  assert.deepEqual((await batch.run("b.json")).items.map(item => item.status), ["saved", "saved", "failed"]);
  failSave = false;
  assert.equal((await batch.run("all.zip")).output, "all.zip");
  assert.deepEqual(calls, ["a", "b", "b", "a.json,b.json", "a.json,b.json"]);
});

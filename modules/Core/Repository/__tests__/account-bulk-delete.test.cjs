const test = require("node:test");
const assert = require("node:assert/strict");
const { repository } = require("../../../../scripts/test-support/finance-db.cjs");

test("account bulk deletion moves active and trashed transactions and recurring schedules atomically", async () => {
  const { repo, sqlite, load } = repository();
  try {
    const form = { title: "Rent", type: "expense", amount: 100, date: "2026-11-15", category: "Housing", account: "Bank" };
    await repo.addCategory("Housing", "expense");
    await repo.addAccount("Empty");
    await repo.addAccount("Bank");
    await repo.addTransaction(form);
    const archived = await repo.addTransaction({ ...form, title: "Previous rent" });
    await repo.softDeleteTransaction(archived.id);
    const recurring = load("modules/Recurring/repository.ts");
    await recurring.createRecurringTemplate("personal", form, "monthly");
    const bank = (await repo.getAccountUsage()).find(account => account.name === "Bank");
    assert.deepEqual({ ...bank }, { name: "Bank", count: 2, schedules: 1 });
    await assert.rejects(repo.deleteAccounts(["Empty", "Bank"]), /Choose a remaining account/);
    assert.ok(await repo.getAccountByName("Empty"));
    await repo.deleteAccounts(["Empty", "Bank"], "Cash");
    assert.equal(await repo.getAccountByName("Empty"), null);
    assert.equal(await repo.getAccountByName("Bank"), null);
    const transactions = sqlite.prepare("SELECT account, is_deleted FROM transactions").all();
    assert.equal(transactions.length, 2);
    assert.ok(transactions.every(item => item.account === "Cash"));
    assert.equal(transactions.filter(item => item.is_deleted).length, 1);
    const scheduled = sqlite.prepare("SELECT account_id, json_extract(data_json, '$.account') AS name FROM recurring_transactions").get();
    assert.equal(scheduled.name, "Cash");
    assert.equal(String(scheduled.account_id), (await repo.getAccountByName("Cash")).id);
  } finally {
    sqlite.close();
  }
});

test("account bulk deletion refuses protected accounts and leaves at least one active account", async () => {
  const { repo, sqlite } = repository();
  try {
    sqlite.exec("INSERT INTO workspaces (id, name, icon, color) VALUES ('other', 'Other', 'home', '#000000')");
    const other = new repo.constructor("other");
    await other.addAccount("Bank");
    await assert.rejects(other.deleteAccounts(["Bank"]), /Keep at least one account/);
    await other.addAccount("Card");
    await assert.rejects(other.deleteAccounts(["Bank", "Card"]), /default accounts/);
    assert.ok(await other.getAccountByName("Bank"));
    assert.ok(await other.getAccountByName("Card"));
  } finally {
    sqlite.close();
  }
});

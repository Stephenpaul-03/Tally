export type ExportItemStatus = {
  name: string;
  status: "pending" | "saved" | "failed";
  error?: string;
};

export function createExportBatch<T, U>(
  entries: readonly { name: string; backup: T }[],
  prepare: (backup: T) => Promise<string>,
  outputName: string,
  save: (files: ReadonlyMap<string, string>) => Promise<U>,
) {
  const contents = new Map<string, string>();
  let output: U | undefined;
  let running = false;
  const items: ExportItemStatus[] = [...entries.map(({ name }) => ({ name, status: "pending" as const })),
    { name: outputName, status: "pending" }];
  const snapshot = () => items.map(item => ({ ...item }));
  async function run(name?: string, onProgress?: (items: ExportItemStatus[]) => void) {
    if (running) return { items: snapshot(), output };
    running = true;
    const publish = () => onProgress?.(snapshot());
    async function attempt(item: ExportItemStatus, action: () => Promise<void>) {
      item.status = "pending";
      delete item.error;
      publish();
      try {
        await action();
        item.status = "saved";
      } catch (error) {
        item.status = "failed";
        item.error = error instanceof Error ? error.message : "Try again.";
      }
      publish();
    }
    try {
      for (const [index, entry] of entries.entries()) {
        const item = items[index];
        if (item.status === "saved" || (name && entry.name !== name)) continue;
        await attempt(item, async () => { contents.set(entry.name, await prepare(entry.backup)); });
      }
      const finalItem = items[items.length - 1];
      if (contents.size === entries.length && finalItem.status !== "saved" &&
          (!name || name === outputName || finalItem.status === "pending")) {
        await attempt(finalItem, async () => { output = await save(contents); });
      }
      return { items: snapshot(), output };
    } finally {
      running = false;
    }
  }
  return { run, snapshot };
}

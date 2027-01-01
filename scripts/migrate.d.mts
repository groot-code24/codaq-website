export function readMigrations(): Promise<{ name: string; statements: string[] }[]>;
export function migrate(sql: {
  query(text: string, values?: unknown[]): PromiseLike<unknown[]> | unknown;
  transaction(queries: never[]): Promise<unknown>;
}): Promise<string[]>;

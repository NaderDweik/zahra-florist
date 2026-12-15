// Storage behind the API: a few table calls that SQL (D1) and the browser can both answer.
// Places are protected by unique keys, so two people can never hold the same one, however close together they ask.
export type Value = string | number | null;
export type Row = Record<string, Value>;
/** Equal to a value, or between two values when given a pair. */
export type Where = Record<string, Value | [string, string]>;

export interface Store {
  list(table: TableName, where?: Where): Promise<Row[]>;
  /** false when a unique key is already taken */
  insert(table: TableName, row: Row): Promise<boolean>;
  /** rows changed: 0 when nothing matched, or the new values are already taken */
  update(table: TableName, where: Where, set: Row): Promise<number>;
  /** rows removed */
  remove(table: TableName, where: Where): Promise<number>;
}

export interface Table { key: string[]; unique: string[][]; columns: string[] }
export const tables = {
  bookings: {
    key: ['code'],
    unique: [['item', 'day', 'time', 'seat']],
    columns: ['code', 'item', 'day', 'time', 'seat', 'status', 'name', 'phone', 'lang', 'fils', 'note', 'created'],
  },
  attempts: { key: ['bucket', 'n'], unique: [], columns: ['bucket', 'n', 'at'] },
  waiting: { key: ['code'], unique: [['hold']], columns: ['code', 'item', 'day', 'time', 'status', 'name', 'phone', 'lang', 'created', 'hold'] },
  outbox: { key: ['booking', 'kind', 'day', 'time'], unique: [], columns: ['booking', 'kind', 'day', 'time', 'phone', 'lang', 'body', 'created', 'sent'] },
  cards: { key: ['phone'], unique: [], columns: ['phone', 'note', 'by_whom', 'at'] },
  activity: { key: ['id'], unique: [], columns: ['id', 'day', 'at', 'who', 'what', 'about', 'detail'] },
} satisfies Record<string, Table>;
export type TableName = keyof typeof tables;

export type Status = 'booked' | 'arrived' | 'done' | 'noshow' | 'cancelled';
export interface Booking {
  code: string; item: string; day: string; time: string;
  /** 1 to the number of places; null once cancelled, which frees the place */
  seat: number | null;
  status: Status; name: string; phone: string; lang: 'en' | 'ar'; fils: number; note: string; created: string;
}
export const bookings = async (store: Store, where?: Where) => (await store.list('bookings', where)) as unknown as Booking[];

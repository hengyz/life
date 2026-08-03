export type TripStatus = 'planned' | 'ongoing' | 'completed';
export type TripVisibility = 'public' | 'private';

export interface Trip {
  id: number;
  title: string;
  description: string;
  cover_url: string;
  start_date: string;
  end_date: string;
  regions: string[];
  status: TripStatus;
  visibility: TripVisibility;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface TripStop {
  id: number;
  trip_id: number;
  day_number: number;
  stop_date: string;
  location: string;
  lodging: string;
  mileage_note: string;
  notes: string;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface TripExpense {
  id: number;
  trip_id: number;
  category: string;
  name: string;
  amount: number;
  expense_date: string;
  notes: string;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface TripExpenseSummary {
  total: number;
  count: number;
  by_category: { category: string; total: number; count: number }[];
}

export interface TripListItem extends Trip {
  stop_count: number;
  expense_total: number;
}

export function parseRegions(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.map(String).map((s) => s.trim()).filter(Boolean);
  }
  if (typeof value !== 'string' || !value.trim()) return [];
  try {
    const parsed = JSON.parse(value);
    if (Array.isArray(parsed)) {
      return parsed.map(String).map((s) => s.trim()).filter(Boolean);
    }
  } catch {
    // fall through to comma-separated
  }
  return value
    .split(/[,，]/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export function serializeRegions(regions: unknown): string {
  return JSON.stringify(parseRegions(regions));
}

export function mapTrip(row: Record<string, unknown>): Trip {
  const status =
    row.status === 'ongoing' || row.status === 'completed' ? row.status : 'planned';
  const visibility = row.visibility === 'private' ? 'private' : 'public';

  return {
    id: row.id as number,
    title: (row.title as string) || '',
    description: (row.description as string) || '',
    cover_url: (row.cover_url as string) || '',
    start_date: (row.start_date as string) || '',
    end_date: (row.end_date as string) || '',
    regions: parseRegions(row.regions),
    status,
    visibility,
    sort_order: (row.sort_order as number) || 0,
    created_at: (row.created_at as string) || '',
    updated_at: (row.updated_at as string) || '',
  };
}

export function mapTripStop(row: Record<string, unknown>): TripStop {
  return {
    id: row.id as number,
    trip_id: row.trip_id as number,
    day_number: Number(row.day_number) || 1,
    stop_date: (row.stop_date as string) || '',
    location: (row.location as string) || '',
    lodging: (row.lodging as string) || '',
    mileage_note: (row.mileage_note as string) || '',
    notes: (row.notes as string) || '',
    sort_order: (row.sort_order as number) || 0,
    created_at: (row.created_at as string) || '',
    updated_at: (row.updated_at as string) || '',
  };
}

export function mapTripExpense(row: Record<string, unknown>): TripExpense {
  return {
    id: row.id as number,
    trip_id: row.trip_id as number,
    category: (row.category as string) || '',
    name: (row.name as string) || '',
    amount: Number(row.amount) || 0,
    expense_date: (row.expense_date as string) || '',
    notes: (row.notes as string) || '',
    sort_order: (row.sort_order as number) || 0,
    created_at: (row.created_at as string) || '',
    updated_at: (row.updated_at as string) || '',
  };
}

export async function getTripById(
  db: D1Database,
  id: number,
  publicOnly = false,
): Promise<Trip | null> {
  const row = await db
    .prepare(
      publicOnly
        ? `SELECT * FROM trips WHERE id = ? AND visibility = 'public'`
        : `SELECT * FROM trips WHERE id = ?`,
    )
    .bind(id)
    .first<Record<string, unknown>>();
  return row ? mapTrip(row) : null;
}

export async function listTrips(
  db: D1Database,
  publicOnly = false,
): Promise<Trip[]> {
  const { results } = await db
    .prepare(
      publicOnly
        ? `SELECT * FROM trips WHERE visibility = 'public'
           ORDER BY start_date DESC, sort_order DESC, id DESC`
        : `SELECT * FROM trips
           ORDER BY start_date DESC, sort_order DESC, id DESC`,
    )
    .all<Record<string, unknown>>();
  return (results || []).map(mapTrip);
}

export async function getStopsForTrip(db: D1Database, tripId: number): Promise<TripStop[]> {
  const { results } = await db
    .prepare(
      `SELECT * FROM trip_stops
       WHERE trip_id = ?
       ORDER BY day_number ASC, sort_order ASC, id ASC`,
    )
    .bind(tripId)
    .all<Record<string, unknown>>();
  return (results || []).map(mapTripStop);
}

export async function getExpensesForTrip(
  db: D1Database,
  tripId: number,
): Promise<TripExpense[]> {
  const { results } = await db
    .prepare(
      `SELECT * FROM trip_expenses
       WHERE trip_id = ?
       ORDER BY sort_order ASC, id ASC`,
    )
    .bind(tripId)
    .all<Record<string, unknown>>();
  return (results || []).map(mapTripExpense);
}

export function summarizeExpenses(items: TripExpense[]): TripExpenseSummary {
  const byCategory = new Map<string, { total: number; count: number }>();
  let total = 0;

  for (const item of items) {
    total += item.amount;
    const key = item.category || '未分类';
    const current = byCategory.get(key) || { total: 0, count: 0 };
    current.total += item.amount;
    current.count += 1;
    byCategory.set(key, current);
  }

  return {
    total,
    count: items.length,
    by_category: [...byCategory.entries()]
      .map(([category, stats]) => ({ category, ...stats }))
      .sort((a, b) => b.total - a.total),
  };
}

export async function getTripSummaries(
  db: D1Database,
  trips: Trip[],
): Promise<TripListItem[]> {
  if (trips.length === 0) return [];

  const ids = trips.map((t) => t.id);
  const placeholders = ids.map(() => '?').join(',');

  const [stopRows, expenseRows] = await Promise.all([
    db
      .prepare(
        `SELECT trip_id, COUNT(*) as stop_count
         FROM trip_stops
         WHERE trip_id IN (${placeholders})
         GROUP BY trip_id`,
      )
      .bind(...ids)
      .all<{ trip_id: number; stop_count: number }>(),
    db
      .prepare(
        `SELECT trip_id, COALESCE(SUM(amount), 0) as expense_total
         FROM trip_expenses
         WHERE trip_id IN (${placeholders})
         GROUP BY trip_id`,
      )
      .bind(...ids)
      .all<{ trip_id: number; expense_total: number }>(),
  ]);

  const stopMap = new Map(
    (stopRows.results || []).map((r) => [r.trip_id, Number(r.stop_count) || 0]),
  );
  const expenseMap = new Map(
    (expenseRows.results || []).map((r) => [r.trip_id, Number(r.expense_total) || 0]),
  );

  return trips.map((trip) => ({
    ...trip,
    stop_count: stopMap.get(trip.id) || 0,
    expense_total: expenseMap.get(trip.id) || 0,
  }));
}

export function normalizeTripStatus(value: unknown, fallback: TripStatus = 'planned'): TripStatus {
  return value === 'ongoing' || value === 'completed' || value === 'planned'
    ? value
    : fallback;
}

export function normalizeVisibility(
  value: unknown,
  fallback: TripVisibility = 'public',
): TripVisibility {
  return value === 'private' || value === 'public' ? value : fallback;
}

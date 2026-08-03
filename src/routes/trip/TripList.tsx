import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PageStatus } from '../../components/PageStatus';
import { fetchTrips } from '../../lib/api';
import { isLoggedIn } from '../../lib/auth';
import { formatShortDate } from '../../lib/date';
import {
  formatMoney,
  TRIP_STATUS_LABELS,
  TRIP_STATUS_STYLES,
  tripDurationDays,
} from '../../lib/trip';
import type { TripListItem } from '../../lib/types';

export function TripList() {
  const [trips, setTrips] = useState<TripListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchTrips()
      .then((data) => setTrips(data.trips))
      .catch((err) => setError(err instanceof Error ? err.message : '加载失败'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <PageStatus message="加载中..." />;

  return (
    <div className="page-container min-h-dvh">
      <Link to="/" className="mb-4 inline-block text-sm text-warm-600">
        ← 返回首页
      </Link>

      {isLoggedIn() && (
        <div className="mb-4 flex justify-end">
          <Link
            to="/admin/trip"
            className="rounded-lg bg-sky-50 px-3 py-1.5 text-xs text-sky-600 transition-colors hover:bg-sky-100"
          >
            管理后台
          </Link>
        </div>
      )}

      <header className="mb-6 text-center">
        <div className="text-4xl">🚗</div>
        <h1 className="mt-2 text-2xl font-bold text-ink">自驾游</h1>
        <p className="mt-1 text-sm text-ink/50">行程规划、日程停靠与路上花销</p>
      </header>

      {error && (
        <p className="mb-4 rounded-xl bg-warm-100 px-4 py-3 text-sm text-warm-800">{error}</p>
      )}

      {trips.length === 0 ? (
        <p className="rounded-2xl bg-white p-8 text-center text-sm text-ink/40 shadow-card">
          暂无公开行程，可在管理后台添加
        </p>
      ) : (
        <div className="space-y-4">
          {trips.map((trip) => {
            const days = tripDurationDays(trip.start_date, trip.end_date);
            return (
              <Link
                key={trip.id}
                to={`/trip/${trip.id}`}
                className="block overflow-hidden rounded-2xl bg-white shadow-card transition-all hover:-translate-y-0.5 hover:shadow-soft"
              >
                {trip.cover_url ? (
                  <img
                    src={trip.cover_url}
                    alt={trip.title}
                    className="h-36 w-full object-cover"
                  />
                ) : (
                  <div className="flex h-28 items-center justify-center bg-gradient-to-br from-sky-50 to-sky-100 text-4xl">
                    🗺️
                  </div>
                )}
                <div className="p-4">
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="text-lg font-semibold text-ink">{trip.title}</h2>
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-xs ${TRIP_STATUS_STYLES[trip.status]}`}
                    >
                      {TRIP_STATUS_LABELS[trip.status]}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-ink/50">
                    {trip.start_date || trip.end_date
                      ? `${trip.start_date ? formatShortDate(trip.start_date) : '?'} – ${
                          trip.end_date ? formatShortDate(trip.end_date) : '?'
                        }`
                      : '日期待定'}
                    {days ? ` · ${days} 天` : ''}
                  </p>
                  {trip.regions.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {trip.regions.map((region) => (
                        <span
                          key={region}
                          className="rounded-full bg-sky-50 px-2 py-0.5 text-xs text-sky-700"
                        >
                          {region}
                        </span>
                      ))}
                    </div>
                  )}
                  <div className="mt-3 flex gap-4 text-xs text-ink/40">
                    <span>{trip.stop_count} 个停靠</span>
                    <span>{formatMoney(trip.expense_total)}</span>
                  </div>
                  {trip.description && (
                    <p className="mt-2 line-clamp-2 text-sm text-ink/50">{trip.description}</p>
                  )}
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

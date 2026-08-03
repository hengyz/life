import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ModuleEntryCard } from '../../components/ModuleEntryCard';
import { PageStatus } from '../../components/PageStatus';
import { fetchTripOverview } from '../../lib/api';
import { isLoggedIn } from '../../lib/auth';
import { formatDate, formatShortDate } from '../../lib/date';
import {
  formatMoney,
  TRIP_STATUS_LABELS,
  TRIP_STATUS_STYLES,
  tripDurationDays,
} from '../../lib/trip';
import type { TripOverview } from '../../lib/types';

export function TripHome() {
  const { id } = useParams();
  const tripId = Number(id);
  const [data, setData] = useState<TripOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!tripId) {
      setError('无效行程');
      setLoading(false);
      return;
    }
    fetchTripOverview(tripId)
      .then(setData)
      .catch((err) => setError(err instanceof Error ? err.message : '加载失败'))
      .finally(() => setLoading(false));
  }, [tripId]);

  if (loading) return <PageStatus message="加载中..." />;

  if (error || !data) {
    return (
      <div className="page-container min-h-dvh">
        <Link to="/trip" className="mb-4 inline-block text-sm text-warm-600">
          ← 返回自驾游
        </Link>
        <PageStatus message={error || '行程不存在'} />
      </div>
    );
  }

  const { trip, stop_count, expense_summary } = data;
  const days = tripDurationDays(trip.start_date, trip.end_date);

  return (
    <div className="page-container min-h-dvh">
      <Link to="/trip" className="mb-4 inline-block text-sm text-warm-600">
        ← 返回自驾游
      </Link>

      {isLoggedIn() && (
        <div className="mb-4 flex justify-end">
          <Link
            to={`/admin/trip/${trip.id}`}
            className="rounded-lg bg-sky-50 px-3 py-1.5 text-xs text-sky-600 transition-colors hover:bg-sky-100"
          >
            管理此行程
          </Link>
        </div>
      )}

      {trip.cover_url && (
        <img
          src={trip.cover_url}
          alt={trip.title}
          className="mb-5 h-44 w-full rounded-2xl object-cover shadow-card"
        />
      )}

      <header className="mb-6 text-center">
        {!trip.cover_url && <div className="text-4xl">🚗</div>}
        <h1 className="mt-2 text-2xl font-bold text-ink">{trip.title}</h1>
        <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
          <span className={`rounded-full px-2.5 py-0.5 text-xs ${TRIP_STATUS_STYLES[trip.status]}`}>
            {TRIP_STATUS_LABELS[trip.status]}
          </span>
          {(trip.start_date || trip.end_date) && (
            <span className="text-sm text-ink/50">
              {trip.start_date ? formatShortDate(trip.start_date) : '?'} –{' '}
              {trip.end_date ? formatShortDate(trip.end_date) : '?'}
              {days ? ` · ${days} 天` : ''}
            </span>
          )}
        </div>
        {trip.description && (
          <p className="mx-auto mt-3 max-w-sm text-sm leading-relaxed text-ink/50">
            {trip.description}
          </p>
        )}
      </header>

      {trip.regions.length > 0 && (
        <div className="mb-6 flex flex-wrap justify-center gap-1.5">
          {trip.regions.map((region) => (
            <span
              key={region}
              className="rounded-full bg-sky-50 px-3 py-1 text-xs text-sky-700"
            >
              {region}
            </span>
          ))}
        </div>
      )}

      <div className="mb-6 grid grid-cols-2 gap-3">
        <div className="rounded-2xl bg-white p-4 text-center shadow-card">
          <p className="text-xs text-ink/40">停靠点</p>
          <p className="mt-1 text-2xl font-bold text-ink">{stop_count}</p>
        </div>
        <div className="rounded-2xl bg-white p-4 text-center shadow-card">
          <p className="text-xs text-ink/40">花销合计</p>
          <p className="mt-1 text-2xl font-bold text-ink">
            {formatMoney(expense_summary.total)}
          </p>
        </div>
      </div>

      {expense_summary.by_category.length > 0 && (
        <div className="mb-6 rounded-2xl bg-white p-4 shadow-card">
          <p className="mb-3 text-xs font-medium text-ink/40">分类花销</p>
          <div className="space-y-2">
            {expense_summary.by_category.slice(0, 4).map((item) => (
              <div key={item.category} className="flex items-center justify-between text-sm">
                <span className="text-ink/70">
                  {item.category}
                  <span className="ml-1 text-xs text-ink/30">×{item.count}</span>
                </span>
                <span className="font-medium text-ink">{formatMoney(item.total)}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="space-y-3">
        <ModuleEntryCard
          icon="📍"
          title="行程日程"
          description={`${stop_count} 个停靠点`}
          to={`/trip/${trip.id}/stops`}
          accent="sky"
        />
        <ModuleEntryCard
          icon="💸"
          title="路上花销"
          description={`${expense_summary.count} 笔记账 · ${formatMoney(expense_summary.total)}`}
          to={`/trip/${trip.id}/expenses`}
          accent="sky"
        />
      </div>

      {trip.start_date && (
        <p className="mt-8 text-center text-xs text-ink/30">
          出发于 {formatDate(trip.start_date)}
        </p>
      )}
    </div>
  );
}

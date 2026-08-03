import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../../../components/Button';
import { adminDeleteTrip, adminFetchTrips } from '../../../lib/api';
import { formatShortDate } from '../../../lib/date';
import {
  formatMoney,
  TRIP_STATUS_LABELS,
  TRIP_STATUS_STYLES,
  tripDurationDays,
} from '../../../lib/trip';
import type { TripListItem } from '../../../lib/types';

export function TripDashboard() {
  const [trips, setTrips] = useState<TripListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    load();
  }, []);

  async function load() {
    try {
      const data = await adminFetchTrips();
      setTrips(data.trips);
    } catch (err) {
      setError(err instanceof Error ? err.message : '加载失败');
    } finally {
      setLoading(false);
    }
  }

  async function removeTrip(id: number, title: string) {
    if (!confirm(`确定删除行程「${title}」？日程和花销会一并删除。`)) return;
    try {
      await adminDeleteTrip(id);
      setTrips((prev) => prev.filter((t) => t.id !== id));
    } catch (err) {
      alert(err instanceof Error ? err.message : '删除失败');
    }
  }

  if (loading) return <p className="text-ink/40">加载中...</p>;

  const publicCount = trips.filter((t) => t.visibility === 'public').length;
  const ongoingCount = trips.filter((t) => t.status === 'ongoing').length;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-widest text-sky-400">自驾游</p>
          <h1 className="text-xl font-bold text-ink">行程列表</h1>
        </div>
        <Link
          to="/trip"
          className="rounded-lg bg-sky-50 px-3 py-1.5 text-sm text-sky-600 transition-colors hover:bg-sky-100"
        >
          查看前台 →
        </Link>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <StatCard label="行程" value={String(trips.length)} />
        <StatCard label="公开" value={String(publicCount)} />
        <StatCard label="进行中" value={String(ongoingCount)} />
      </div>

      <Link to="/admin/trip/new">
        <Button fullWidth>新建行程</Button>
      </Link>

      {error && <p className="text-sm text-red-500">{error}</p>}

      {trips.length === 0 ? (
        <p className="rounded-2xl bg-white p-8 text-center text-sm text-ink/40 shadow-card">
          还没有行程，点击上方新建
        </p>
      ) : (
        <div className="space-y-3">
          {trips.map((trip) => {
            const days = tripDurationDays(trip.start_date, trip.end_date);
            return (
              <div key={trip.id} className="rounded-2xl bg-white p-4 shadow-card">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-semibold text-ink">{trip.title}</h2>
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs ${TRIP_STATUS_STYLES[trip.status]}`}
                      >
                        {TRIP_STATUS_LABELS[trip.status]}
                      </span>
                      {trip.visibility === 'private' && (
                        <span className="rounded-full bg-ink/5 px-2 py-0.5 text-xs text-ink/40">
                          私密
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-ink/40">
                      {trip.start_date ? formatShortDate(trip.start_date) : '未定'}
                      {days ? ` · ${days} 天` : ''}
                      {' · '}
                      {trip.stop_count} 停靠 · {formatMoney(trip.expense_total)}
                    </p>
                  </div>
                </div>
                <div className="mt-3 flex gap-2">
                  <Link to={`/admin/trip/${trip.id}`} className="flex-1">
                    <Button variant="secondary" size="sm" fullWidth>
                      编辑
                    </Button>
                  </Link>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => removeTrip(trip.id, trip.title)}
                  >
                    删除
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-white p-4 shadow-card">
      <p className="text-xs text-ink/40">{label}</p>
      <p className="mt-1 text-2xl font-bold text-ink">{value}</p>
    </div>
  );
}

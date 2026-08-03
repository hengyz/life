import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { PageStatus } from '../../components/PageStatus';
import { fetchTripStops } from '../../lib/api';
import { formatShortDate } from '../../lib/date';
import { groupStopsByDay } from '../../lib/trip';
import type { Trip, TripStop } from '../../lib/types';

export function TripStops() {
  const { id } = useParams();
  const tripId = Number(id);
  const [trip, setTrip] = useState<Trip | null>(null);
  const [items, setItems] = useState<TripStop[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!tripId) {
      setError('无效行程');
      setLoading(false);
      return;
    }
    fetchTripStops(tripId)
      .then((data) => {
        setTrip(data.trip);
        setItems(data.items);
      })
      .catch((err) => setError(err instanceof Error ? err.message : '加载失败'))
      .finally(() => setLoading(false));
  }, [tripId]);

  if (loading) return <PageStatus message="加载中..." />;

  if (error || !trip) {
    return (
      <div className="page-container min-h-dvh">
        <Link to="/trip" className="mb-4 inline-block text-sm text-warm-600">
          ← 返回自驾游
        </Link>
        <PageStatus message={error || '行程不存在'} />
      </div>
    );
  }

  const grouped = groupStopsByDay(items);

  return (
    <div className="page-container min-h-dvh">
      <Link to={`/trip/${trip.id}`} className="mb-4 inline-block text-sm text-warm-600">
        ← 返回 {trip.title}
      </Link>

      <h1 className="mb-4 text-xl font-bold text-ink">行程日程</h1>

      {items.length === 0 ? (
        <p className="rounded-2xl bg-white p-6 text-center text-sm text-ink/40 shadow-card">
          暂无停靠点，可在管理后台添加
        </p>
      ) : (
        <div className="space-y-6">
          {[...grouped.entries()].map(([day, stops]) => (
            <section key={day}>
              <h2 className="mb-2 text-sm font-semibold text-sky-700">Day {day}</h2>
              <div className="space-y-3">
                {stops.map((stop) => (
                  <div key={stop.id} className="rounded-2xl bg-white p-4 shadow-card">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-semibold text-ink">{stop.location}</h3>
                      {stop.stop_date && (
                        <span className="shrink-0 text-xs text-ink/40">
                          {formatShortDate(stop.stop_date)}
                        </span>
                      )}
                    </div>
                    {stop.lodging && (
                      <p className="mt-1 text-sm text-ink/60">住宿：{stop.lodging}</p>
                    )}
                    {stop.mileage_note && (
                      <p className="mt-1 text-sm text-ink/60">里程：{stop.mileage_note}</p>
                    )}
                    {stop.notes && (
                      <p className="mt-2 text-sm leading-relaxed text-ink/50">{stop.notes}</p>
                    )}
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

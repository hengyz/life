import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { PageStatus } from '../../components/PageStatus';
import { fetchTripExpenses } from '../../lib/api';
import { formatShortDate } from '../../lib/date';
import { formatMoney, groupByCategory } from '../../lib/trip';
import type { Trip, TripExpense, TripExpenseSummary } from '../../lib/types';

export function TripExpenses() {
  const { id } = useParams();
  const tripId = Number(id);
  const [trip, setTrip] = useState<Trip | null>(null);
  const [items, setItems] = useState<TripExpense[]>([]);
  const [summary, setSummary] = useState<TripExpenseSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!tripId) {
      setError('无效行程');
      setLoading(false);
      return;
    }
    fetchTripExpenses(tripId)
      .then((data) => {
        setTrip(data.trip);
        setItems(data.items);
        setSummary(data.summary);
      })
      .catch((err) => setError(err instanceof Error ? err.message : '加载失败'))
      .finally(() => setLoading(false));
  }, [tripId]);

  if (loading) return <PageStatus message="加载中..." />;

  if (error || !trip || !summary) {
    return (
      <div className="page-container min-h-dvh">
        <Link to="/trip" className="mb-4 inline-block text-sm text-warm-600">
          ← 返回自驾游
        </Link>
        <PageStatus message={error || '行程不存在'} />
      </div>
    );
  }

  const grouped = groupByCategory(items);

  return (
    <div className="page-container min-h-dvh">
      <Link to={`/trip/${trip.id}`} className="mb-4 inline-block text-sm text-warm-600">
        ← 返回 {trip.title}
      </Link>

      <h1 className="mb-4 text-xl font-bold text-ink">路上花销</h1>

      <div className="mb-6 grid grid-cols-2 gap-3">
        <div className="rounded-xl bg-white px-4 py-3 shadow-card">
          <p className="text-xs text-ink/40">合计</p>
          <p className="font-semibold text-ink">{formatMoney(summary.total)}</p>
        </div>
        <div className="rounded-xl bg-white px-4 py-3 shadow-card">
          <p className="text-xs text-ink/40">笔数</p>
          <p className="font-semibold text-ink">{summary.count}</p>
        </div>
      </div>

      {summary.by_category.length > 0 && (
        <div className="mb-6 rounded-2xl bg-white p-4 shadow-card">
          <p className="mb-3 text-xs font-medium text-ink/40">分类汇总</p>
          <div className="space-y-2">
            {summary.by_category.map((item) => (
              <div key={item.category} className="flex justify-between text-sm">
                <span className="text-ink/70">{item.category}</span>
                <span className="font-medium text-ink">{formatMoney(item.total)}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {items.length === 0 ? (
        <p className="rounded-2xl bg-white p-6 text-center text-sm text-ink/40 shadow-card">
          暂无花销记录，可在管理后台添加
        </p>
      ) : (
        <div className="space-y-6">
          {[...grouped.entries()].map(([category, categoryItems]) => {
            const catTotal = categoryItems.reduce((s, i) => s + i.amount, 0);
            return (
              <section key={category}>
                <div className="mb-2 flex items-baseline justify-between">
                  <h2 className="font-semibold text-ink">{category}</h2>
                  <span className="text-xs text-ink/40">{formatMoney(catTotal)}</span>
                </div>
                <div className="space-y-2">
                  {categoryItems.map((item) => (
                    <div key={item.id} className="rounded-xl bg-white p-4 shadow-card">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-medium text-ink">{item.name}</p>
                          {item.notes && (
                            <p className="mt-0.5 text-xs text-ink/50">{item.notes}</p>
                          )}
                          {item.expense_date && (
                            <p className="mt-1 text-xs text-ink/30">
                              {formatShortDate(item.expense_date)}
                            </p>
                          )}
                        </div>
                        <span className="shrink-0 font-semibold text-ink">
                          {formatMoney(item.amount)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}

import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Button } from '../../../components/Button';
import { Input } from '../../../components/Input';
import { Textarea } from '../../../components/Textarea';
import {
  adminCreateTripExpense,
  adminDeleteTripExpense,
  adminFetchTripExpenses,
  adminUpdateTripExpense,
} from '../../../lib/api';
import { EXPENSE_QUICK_CATEGORIES, formatMoney } from '../../../lib/trip';
import type { TripExpense, TripExpenseSummary } from '../../../lib/types';

export function TripExpensesManager() {
  const { id } = useParams();
  const tripId = Number(id);
  const [items, setItems] = useState<TripExpense[]>([]);
  const [summary, setSummary] = useState<TripExpenseSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editingId, setEditingId] = useState<number | null>(null);

  useEffect(() => {
    if (!tripId) {
      setError('无效行程');
      setLoading(false);
      return;
    }
    load();
  }, [tripId]);

  async function load() {
    try {
      const data = await adminFetchTripExpenses(tripId);
      setItems(data.items);
      setSummary(data.summary);
    } catch (err) {
      setError(err instanceof Error ? err.message : '加载失败');
    } finally {
      setLoading(false);
    }
  }

  function refreshSummary(nextItems: TripExpense[]) {
    const byCategory = new Map<string, { total: number; count: number }>();
    let total = 0;
    for (const item of nextItems) {
      total += item.amount;
      const key = item.category || '未分类';
      const current = byCategory.get(key) || { total: 0, count: 0 };
      current.total += item.amount;
      current.count += 1;
      byCategory.set(key, current);
    }
    setSummary({
      total,
      count: nextItems.length,
      by_category: [...byCategory.entries()]
        .map(([category, stats]) => ({ category, ...stats }))
        .sort((a, b) => b.total - a.total),
    });
  }

  async function addItem(category = '未分类') {
    try {
      const item = await adminCreateTripExpense(tripId, {
        category,
        name: '新花销',
        amount: 0,
        expense_date: '',
        notes: '',
      });
      setItems((prev) => {
        const next = [...prev, item];
        refreshSummary(next);
        return next;
      });
      setEditingId(item.id);
    } catch (err) {
      alert(err instanceof Error ? err.message : '添加失败');
    }
  }

  async function removeItem(expenseId: number) {
    if (!confirm('确定删除此项？')) return;
    try {
      await adminDeleteTripExpense(expenseId);
      setItems((prev) => {
        const next = prev.filter((i) => i.id !== expenseId);
        refreshSummary(next);
        return next;
      });
      if (editingId === expenseId) setEditingId(null);
    } catch (err) {
      alert(err instanceof Error ? err.message : '删除失败');
    }
  }

  if (loading) return <p className="text-ink/40">加载中...</p>;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-xl bg-white px-4 py-3 shadow-card">
          <p className="text-xs text-ink/40">合计</p>
          <p className="font-semibold text-ink">{formatMoney(summary?.total || 0)}</p>
        </div>
        <div className="rounded-xl bg-white px-4 py-3 shadow-card">
          <p className="text-xs text-ink/40">笔数</p>
          <p className="font-semibold text-ink">{summary?.count || 0}</p>
        </div>
      </div>

      {error && <p className="text-sm text-red-500">{error}</p>}

      <div className="flex flex-wrap gap-2">
        {EXPENSE_QUICK_CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => addItem(cat)}
            className="rounded-full bg-sky-50 px-3 py-1 text-xs text-sky-600 transition-colors hover:bg-sky-100"
          >
            + {cat}
          </button>
        ))}
      </div>

      <Button size="sm" onClick={() => addItem()}>
        添加花销
      </Button>

      {items.length === 0 ? (
        <p className="py-8 text-center text-sm text-ink/40">暂无花销，点击上方快速添加</p>
      ) : (
        <div className="space-y-3">
          {items.map((item) =>
            editingId === item.id ? (
              <ExpenseEditor
                key={item.id}
                item={item}
                onSave={(updated) => {
                  setItems((prev) => {
                    const next = prev.map((i) => (i.id === updated.id ? updated : i));
                    refreshSummary(next);
                    return next;
                  });
                  setEditingId(null);
                }}
                onCancel={() => setEditingId(null)}
                onDelete={() => removeItem(item.id)}
              />
            ) : (
              <div
                key={item.id}
                className="flex items-center justify-between gap-3 rounded-2xl bg-white p-4 shadow-card"
              >
                <div>
                  <p className="text-xs text-sky-600">{item.category || '未分类'}</p>
                  <p className="font-medium text-ink">{item.name}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-ink">
                    {formatMoney(item.amount)}
                  </span>
                  <Button variant="ghost" size="sm" onClick={() => setEditingId(item.id)}>
                    编辑
                  </Button>
                </div>
              </div>
            ),
          )}
        </div>
      )}
    </div>
  );
}

function ExpenseEditor({
  item,
  onSave,
  onCancel,
  onDelete,
}: {
  item: TripExpense;
  onSave: (item: TripExpense) => void;
  onCancel: () => void;
  onDelete: () => void;
}) {
  const [form, setForm] = useState(item);
  const [saving, setSaving] = useState(false);

  async function handleSave() {
    if (!form.name.trim()) {
      alert('请填写名称');
      return;
    }
    setSaving(true);
    try {
      const updated = await adminUpdateTripExpense(item.id, {
        category: form.category,
        name: form.name,
        amount: form.amount,
        expense_date: form.expense_date,
        notes: form.notes,
        sort_order: form.sort_order,
      });
      onSave(updated);
    } catch (err) {
      alert(err instanceof Error ? err.message : '保存失败');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-3 rounded-2xl border border-sky-100 bg-white p-4 shadow-card">
      <Input
        label="分类"
        value={form.category}
        onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
        list="trip-expense-categories"
      />
      <datalist id="trip-expense-categories">
        {EXPENSE_QUICK_CATEGORIES.map((cat) => (
          <option key={cat} value={cat} />
        ))}
      </datalist>
      <Input
        label="名称"
        value={form.name}
        onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
      />
      <div className="grid grid-cols-2 gap-3">
        <Input
          label="金额"
          type="number"
          min="0"
          step="0.01"
          value={form.amount}
          onChange={(e) =>
            setForm((f) => ({ ...f, amount: parseFloat(e.target.value) || 0 }))
          }
        />
        <Input
          label="日期"
          type="date"
          value={form.expense_date || ''}
          onChange={(e) => setForm((f) => ({ ...f, expense_date: e.target.value }))}
        />
      </div>
      <Textarea
        label="备注"
        value={form.notes}
        onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
      />
      <div className="flex gap-2">
        <Button size="sm" onClick={handleSave} disabled={saving}>
          {saving ? '保存中...' : '保存'}
        </Button>
        <Button size="sm" variant="secondary" onClick={onCancel}>
          取消
        </Button>
        <Button size="sm" variant="danger" onClick={onDelete}>
          删除
        </Button>
      </div>
    </div>
  );
}

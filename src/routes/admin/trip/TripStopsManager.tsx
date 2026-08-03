import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Button } from '../../../components/Button';
import { Input } from '../../../components/Input';
import { Textarea } from '../../../components/Textarea';
import {
  adminCreateTripStop,
  adminDeleteTripStop,
  adminFetchTripStops,
  adminUpdateTripStop,
} from '../../../lib/api';
import type { TripStop } from '../../../lib/types';

export function TripStopsManager() {
  const { id } = useParams();
  const tripId = Number(id);
  const [items, setItems] = useState<TripStop[]>([]);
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
      const data = await adminFetchTripStops(tripId);
      setItems(data.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : '加载失败');
    } finally {
      setLoading(false);
    }
  }

  async function addStop() {
    const nextDay =
      items.length > 0 ? Math.max(...items.map((i) => i.day_number)) : 1;
    try {
      const item = await adminCreateTripStop(tripId, {
        day_number: nextDay,
        location: '新停靠点',
        lodging: '',
        mileage_note: '',
        notes: '',
        stop_date: '',
      });
      setItems((prev) => [...prev, item]);
      setEditingId(item.id);
    } catch (err) {
      alert(err instanceof Error ? err.message : '添加失败');
    }
  }

  async function removeStop(stopId: number) {
    if (!confirm('确定删除此停靠点？')) return;
    try {
      await adminDeleteTripStop(stopId);
      setItems((prev) => prev.filter((i) => i.id !== stopId));
      if (editingId === stopId) setEditingId(null);
    } catch (err) {
      alert(err instanceof Error ? err.message : '删除失败');
    }
  }

  if (loading) return <p className="text-ink/40">加载中...</p>;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="font-semibold text-ink">日程停靠</h2>
        <Button size="sm" onClick={addStop}>
          添加停靠点
        </Button>
      </div>

      {error && <p className="text-sm text-red-500">{error}</p>}

      {items.length === 0 ? (
        <p className="py-8 text-center text-sm text-ink/40">暂无停靠点</p>
      ) : (
        <div className="space-y-3">
          {items.map((item) =>
            editingId === item.id ? (
              <StopEditor
                key={item.id}
                item={item}
                onSave={(updated) => {
                  setItems((prev) => prev.map((i) => (i.id === updated.id ? updated : i)));
                  setEditingId(null);
                }}
                onCancel={() => setEditingId(null)}
                onDelete={() => removeStop(item.id)}
              />
            ) : (
              <div
                key={item.id}
                className="flex items-start justify-between gap-3 rounded-2xl bg-white p-4 shadow-card"
              >
                <div>
                  <p className="text-xs text-sky-600">Day {item.day_number}</p>
                  <p className="font-medium text-ink">{item.location}</p>
                  {item.lodging && (
                    <p className="mt-0.5 text-xs text-ink/50">住宿：{item.lodging}</p>
                  )}
                </div>
                <Button variant="ghost" size="sm" onClick={() => setEditingId(item.id)}>
                  编辑
                </Button>
              </div>
            ),
          )}
        </div>
      )}
    </div>
  );
}

function StopEditor({
  item,
  onSave,
  onCancel,
  onDelete,
}: {
  item: TripStop;
  onSave: (item: TripStop) => void;
  onCancel: () => void;
  onDelete: () => void;
}) {
  const [form, setForm] = useState(item);
  const [saving, setSaving] = useState(false);

  async function handleSave() {
    if (!form.location.trim()) {
      alert('请填写地点');
      return;
    }
    setSaving(true);
    try {
      const updated = await adminUpdateTripStop(item.id, {
        day_number: form.day_number,
        stop_date: form.stop_date,
        location: form.location,
        lodging: form.lodging,
        mileage_note: form.mileage_note,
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
      <div className="grid grid-cols-2 gap-3">
        <Input
          label="第几天"
          type="number"
          min="1"
          value={form.day_number}
          onChange={(e) =>
            setForm((f) => ({ ...f, day_number: parseInt(e.target.value, 10) || 1 }))
          }
        />
        <Input
          label="日期"
          type="date"
          value={form.stop_date || ''}
          onChange={(e) => setForm((f) => ({ ...f, stop_date: e.target.value }))}
        />
      </div>
      <Input
        label="地点"
        value={form.location}
        onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))}
      />
      <Input
        label="住宿"
        value={form.lodging}
        onChange={(e) => setForm((f) => ({ ...f, lodging: e.target.value }))}
      />
      <Input
        label="里程 / 油耗备注"
        value={form.mileage_note}
        onChange={(e) => setForm((f) => ({ ...f, mileage_note: e.target.value }))}
      />
      <Textarea
        label="笔记"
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

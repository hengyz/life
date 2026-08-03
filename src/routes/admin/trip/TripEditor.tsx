import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Button } from '../../../components/Button';
import { Input } from '../../../components/Input';
import { Textarea } from '../../../components/Textarea';
import {
  adminCreateTrip,
  adminFetchTrip,
  adminUpdateTrip,
} from '../../../lib/api';
import { parseRegionsInput, regionsToInput } from '../../../lib/trip';
import type { Trip, TripStatus, TripVisibility } from '../../../lib/types';

const emptyForm: Partial<Trip> = {
  title: '',
  description: '',
  cover_url: '',
  start_date: '',
  end_date: '',
  regions: [],
  status: 'planned',
  visibility: 'public',
};

export function TripEditor() {
  const { id } = useParams();
  const isNew = !id || id === 'new';
  const tripId = isNew ? null : Number(id);
  const navigate = useNavigate();

  const [form, setForm] = useState<Partial<Trip>>(emptyForm);
  const [regionsText, setRegionsText] = useState('');
  const [loading, setLoading] = useState(!isNew);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (tripId == null || Number.isNaN(tripId)) return;
    adminFetchTrip(tripId)
      .then((data) => {
        setForm(data.trip);
        setRegionsText(regionsToInput(data.trip.regions));
      })
      .catch((err) => setError(err instanceof Error ? err.message : '加载失败'))
      .finally(() => setLoading(false));
  }, [tripId]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.title?.trim()) {
      setError('请填写标题');
      return;
    }

    setSaving(true);
    setMessage('');
    setError('');

    const payload = {
      title: form.title.trim(),
      description: form.description || '',
      cover_url: form.cover_url || '',
      start_date: form.start_date || '',
      end_date: form.end_date || '',
      regions: parseRegionsInput(regionsText),
      status: (form.status || 'planned') as TripStatus,
      visibility: (form.visibility || 'public') as TripVisibility,
    };

    try {
      if (isNew) {
        const created = await adminCreateTrip(payload);
        setMessage('创建成功');
        navigate(`/admin/trip/${created.id}`, { replace: true });
      } else if (tripId != null) {
        const updated = await adminUpdateTrip(tripId, payload);
        setForm(updated);
        setRegionsText(regionsToInput(updated.regions));
        setMessage('保存成功');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : '保存失败');
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <p className="text-ink/40">加载中...</p>;

  return (
    <form onSubmit={handleSubmit} className="space-y-4 rounded-2xl bg-white p-4 shadow-card">
      <h2 className="font-semibold text-ink">{isNew ? '新建行程' : '基本信息'}</h2>

      {message && (
        <p className="rounded-xl bg-green-50 px-4 py-2 text-sm text-green-700">{message}</p>
      )}
      {error && <p className="rounded-xl bg-red-50 px-4 py-2 text-sm text-red-600">{error}</p>}

      <Input
        label="标题"
        value={form.title || ''}
        onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
        placeholder="例如：川西小环线"
        required
      />

      <div className="grid grid-cols-2 gap-3">
        <Input
          label="出发日期"
          type="date"
          value={form.start_date || ''}
          onChange={(e) => setForm((f) => ({ ...f, start_date: e.target.value }))}
        />
        <Input
          label="返回日期"
          type="date"
          value={form.end_date || ''}
          onChange={(e) => setForm((f) => ({ ...f, end_date: e.target.value }))}
        />
      </div>

      <Input
        label="途经地（用顿号或逗号分隔）"
        value={regionsText}
        onChange={(e) => setRegionsText(e.target.value)}
        placeholder="四川、云南、贵州"
      />

      <Input
        label="封面图 URL"
        value={form.cover_url || ''}
        onChange={(e) => setForm((f) => ({ ...f, cover_url: e.target.value }))}
        placeholder="https://..."
      />

      <Textarea
        label="简介"
        value={form.description || ''}
        onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
        placeholder="这次自驾想怎么玩..."
      />

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <label className="block text-sm font-medium text-ink/80">状态</label>
          <select
            className="w-full rounded-xl border border-warm-200 bg-white px-4 py-2.5 text-ink focus:border-warm-400 focus:outline-none focus:ring-2 focus:ring-warm-200"
            value={form.status || 'planned'}
            onChange={(e) =>
              setForm((f) => ({ ...f, status: e.target.value as TripStatus }))
            }
          >
            <option value="planned">计划中</option>
            <option value="ongoing">进行中</option>
            <option value="completed">已完成</option>
          </select>
        </div>
        <div className="space-y-1.5">
          <label className="block text-sm font-medium text-ink/80">可见性</label>
          <select
            className="w-full rounded-xl border border-warm-200 bg-white px-4 py-2.5 text-ink focus:border-warm-400 focus:outline-none focus:ring-2 focus:ring-warm-200"
            value={form.visibility || 'public'}
            onChange={(e) =>
              setForm((f) => ({ ...f, visibility: e.target.value as TripVisibility }))
            }
          >
            <option value="public">公开</option>
            <option value="private">私密</option>
          </select>
        </div>
      </div>

      <Button type="submit" fullWidth disabled={saving}>
        {saving ? '保存中...' : isNew ? '创建行程' : '保存'}
      </Button>
    </form>
  );
}

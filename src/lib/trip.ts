import type { TripStatus } from './types';

export function formatMoney(amount: number): string {
  return `¥${amount.toLocaleString('zh-CN', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
}

export function groupByCategory<T extends { category: string }>(items: T[]): Map<string, T[]> {
  const map = new Map<string, T[]>();
  for (const item of items) {
    const key = item.category || '未分类';
    const list = map.get(key) || [];
    list.push(item);
    map.set(key, list);
  }
  return map;
}

export const TRIP_STATUS_LABELS: Record<TripStatus, string> = {
  planned: '计划中',
  ongoing: '进行中',
  completed: '已完成',
};

export const TRIP_STATUS_STYLES: Record<TripStatus, string> = {
  planned: 'bg-sky-50 text-sky-700',
  ongoing: 'bg-amber-50 text-amber-700',
  completed: 'bg-emerald-50 text-emerald-700',
};

export const EXPENSE_QUICK_CATEGORIES = ['油费', '过路费', '住宿', '餐饮', '门票', '其他'];

export function tripDurationDays(startDate: string, endDate: string): number | null {
  if (!startDate || !endDate) return null;
  const start = new Date(startDate);
  const end = new Date(endDate);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return null;
  start.setHours(0, 0, 0, 0);
  end.setHours(0, 0, 0, 0);
  const diff = Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
  return diff >= 0 ? diff + 1 : null;
}

export function regionsToInput(regions: string[]): string {
  return regions.join('、');
}

export function parseRegionsInput(value: string): string[] {
  return value
    .split(/[,，、\s]+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export function groupStopsByDay<T extends { day_number: number }>(items: T[]): Map<number, T[]> {
  const map = new Map<number, T[]>();
  for (const item of items) {
    const day = item.day_number || 1;
    const list = map.get(day) || [];
    list.push(item);
    map.set(day, list);
  }
  return new Map([...map.entries()].sort((a, b) => a[0] - b[0]));
}

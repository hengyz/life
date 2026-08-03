import { Link, NavLink, Outlet, useParams } from 'react-router-dom';

export function TripAdminLayout() {
  const { id } = useParams();
  const tripId = id;

  const tabs = tripId
    ? [
        { to: `/admin/trip/${tripId}`, label: '基本信息', end: true },
        { to: `/admin/trip/${tripId}/stops`, label: '日程', end: false },
        { to: `/admin/trip/${tripId}/expenses`, label: '花销', end: false },
      ]
    : [];

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-widest text-sky-400">自驾游</p>
          <h1 className="text-xl font-bold text-ink">行程管理</h1>
        </div>
        <Link
          to={tripId ? `/trip/${tripId}` : '/trip'}
          className="rounded-lg bg-sky-50 px-3 py-1.5 text-sm text-sky-600 transition-colors hover:bg-sky-100"
        >
          查看前台 →
        </Link>
      </div>

      {tabs.length > 0 && (
        <nav className="flex gap-1 overflow-x-auto rounded-xl bg-white p-1 shadow-card">
          <NavLink
            to="/admin/trip"
            end
            className="shrink-0 rounded-lg px-3 py-2 text-sm font-medium text-ink/60 transition-colors hover:bg-sky-50 hover:text-ink"
          >
            ← 列表
          </NavLink>
          {tabs.map((tab) => (
            <NavLink
              key={tab.to}
              to={tab.to}
              end={tab.end}
              className={({ isActive }) =>
                [
                  'shrink-0 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-sky-500 text-white'
                    : 'text-ink/60 hover:bg-sky-50 hover:text-ink',
                ].join(' ')
              }
            >
              {tab.label}
            </NavLink>
          ))}
        </nav>
      )}

      <Outlet />
    </div>
  );
}

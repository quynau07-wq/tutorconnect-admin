import { useEffect, useState } from 'react';
import {
  ArrowDownWideNarrow,
  BookOpen,
  ChevronDown,
  Clock3,
  RefreshCw,
  Search,
  Users,
  Wallet,
} from 'lucide-react';
import { request } from './api';
import { normalizeSearch, CONTRACT_STATUS } from './ManagementFilters';
import PersonAvatar from './PersonAvatar';
import './rankings.css';

type Line = {
  unpaidFirst: boolean;
  id: string;
  group: string;
  subject: string;
  counterpart: string;
  status: string;
  created: number;
  gross: number;
  refunded: number;
  due: number;
  expires: number;
  placed: boolean;
};
type Row = {
  id: string;
  name: string;
  email: string;
  photoURL: string;
  tutor: boolean;
  bookings: number;
  orders: number;
  pending: number;
  due: number;
  gross: number;
  refunded: number;
  everPaid: boolean;
  lines: Line[];
};
const money = (value: number) => value.toLocaleString('vi-VN') + ' ₫';
const date = (stamp: number) =>
  stamp
    ? new Date(stamp).toLocaleString('vi-VN', {
        timeZone: 'Asia/Ho_Chi_Minh',
        dateStyle: 'short',
        timeStyle: 'short',
      })
    : '—';
const net = (r: Row) => r.gross - r.refunded;
const periods = [
  ['all', 'Toàn thời gian'],
  ['day', 'Hôm nay'],
  ['week', 'Tuần này'],
  ['month', 'Tháng này'],
  ['3months', '3 tháng'],
  ['year', 'Năm nay'],
];
const tutorModes = [
  ['high', 'Đặt nhiều nhất'],
  ['low', 'Đặt ít nhất'],
  ['zero', 'Chưa có lượt đặt'],
  ['money', 'Học phí cao nhất'],
];
const userModes = [
  ['money', 'Chi tiêu cao nhất'],
  ['pending', 'Chờ thanh toán'],
  ['never', 'Chưa từng trả tiền'],
  ['unpaid', 'Có đơn chưa trả lần đầu'],
  ['refund', 'Đã hoàn tiền'],
  ['none', 'Không có đơn'],
];
const match = (r: Row, mode: string) => {
  switch (mode) {
    case 'zero':
      return !r.bookings;
    case 'none':
      return !r.orders;
    case 'never':
      return !r.everPaid;
    case 'pending':
      return r.pending > 0;
    case 'unpaid':
      return r.lines.some(l => l.unpaidFirst);
    case 'refund':
      return r.refunded > 0;
    default:
      return true;
  }
};
function Detail({ row: r }: { row: Row }) {
  return (
    <div className="rk-detail">
      <div className="rk-summary">
        <span>
          Đã trả <b>{money(r.gross)}</b>
        </span>
        <span>
          Đã hoàn <b>{money(r.refunded)}</b>
        </span>
        <span>
          Chờ thanh toán <b>{money(r.due)}</b>
        </span>
      </div>
      {!r.lines.length && <p>Không có đơn hoặc giao dịch trong kỳ này.</p>}
      {r.lines.map(l => (
        <div key={l.id} className="rk-line">
          <div>
            <b>
              {l.subject} · {l.counterpart}
            </b>
            <small>
              Đơn #{l.group.slice(-8)} · {date(l.created)}
            </small>
          </div>
          <div>
            <span className={l.due ? 'rk-wait' : ''}>
              {l.status === 'LEGACY' ? 'Đã trả · Thiếu hợp đồng' : l.status === 'EXPIRED' ? 'Đã hết hạn' : CONTRACT_STATUS[l.status] || 'Đang xử lý'}
            </span>
            {!!l.expires && <small>Hạn trả {date(l.expires)}</small>}
          </div>
          <div>
            <b>{l.due ? 'Cần trả ' + money(l.due) : money(l.gross - l.refunded)}</b>
            {!!l.refunded && <small>Đã hoàn {money(l.refunded)}</small>}
            {!!l.due && !!l.gross && <small>Đã trả {money(l.gross)}</small>}
          </div>
        </div>
      ))}
    </div>
  );
}

export default function Rankings() {
  const [period, setPeriod] = useState('all');
  const [data, setData] = useState<Row[]>();
  const [error, setError] = useState(false);
  const [revision, refresh] = useState(0);
  const [tutor, setTutor] = useState(true);
  const [mode, setMode] = useState('high');
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState('');
  const [limit, setLimit] = useState(12);
  useEffect(() => {
    let active = true;
    setError(false);
    setData(undefined);
    setOpen('');
    setLimit(12);
    request<Row[]>('/api/admin/rankings?period=' + period)
      .then(rows => {
        if (active) setData(rows);
      })
      .catch(() => {
        if (active) setError(true);
      });
    return () => {
      active = false;
    };
  }, [period, revision]);
  const choose = (isTutor: boolean, filter = isTutor ? 'high' : 'money') => {
    setMode(filter);
    setTutor(isTutor);
    setSearch('');
    setOpen('');
    setLimit(12);
  };
  const users = data?.filter(r => !r.tutor) || [];
  const teachers = data?.filter(r => r.tutor) || [];
  const metrics = [
    {
      icon: Wallet,
      label: 'Chi tiêu sau hoàn',
      value: money(users.reduce((s, r) => s + net(r), 0)),
      hint: users.filter(r => r.gross).length + ' tài khoản đã trả',
      filter: 'money',
    },
    {
      icon: BookOpen,
      label: 'Lượt đặt thành công',
      value: teachers.reduce((s, r) => s + r.bookings, 0),
      hint: teachers.filter(r => !r.bookings).length + ' gia sư chưa có lượt đặt',
      filter: 'high',
    },
    {
      icon: Clock3,
      label: 'Đơn chờ thanh toán',
      value: users.reduce((s, r) => s + r.pending, 0),
      hint: money(users.reduce((s, r) => s + r.due, 0)) + ' cần trả',
      filter: 'pending',
    },
    {
      icon: Users,
      label: 'Chưa từng trả tiền',
      value: users.filter(r => !r.everPaid).length,
      hint: 'Trên ' + users.length + ' tài khoản độc lập',
      filter: 'never',
    },
  ];
  const score = (r: Row) =>
    mode === 'pending'
      ? r.due
      : mode === 'refund'
      ? r.refunded
      : mode === 'money'
      ? net(r)
      : tutor
      ? r.bookings
      : r.orders;
  const modes = tutor ? tutorModes : userModes;
  const ranked = (tutor ? teachers : users)
    .filter(r => match(r, mode))
    .sort(
      (a, b) =>
        (mode === 'low' ? 1 : -1) * (score(a) - score(b)) ||
        net(b) - net(a) ||
        a.name.localeCompare(b.name, 'vi'),
    );
  const max = Math.max(1, ...ranked.map(r => (tutor ? r.bookings : r.orders)));
  const results = ranked.filter(r =>
    normalizeSearch(r.name + ' ' + r.email).includes(normalizeSearch(search)),
  );
  return (
    <section className="rk">
      <div className="rk-options">
        <div>
          {periods.map(([key, title]) => (
            <button key={key} aria-pressed={period === key} onClick={() => setPeriod(key)}>
              {title}
            </button>
          ))}
        </div>
        <button onClick={() => refresh(revision + 1)}>
          <RefreshCw size={15} /> Làm mới
        </button>
      </div>
      {error ? (
        <p role="alert">Chưa tải được thống kê. Vui lòng bấm Làm mới.</p>
      ) : !data ? (
        <p role="status">Đang tổng hợp số liệu…</p>
      ) : (
        <>
          <div className="rk-metrics">
            {metrics.map(({ label, value, hint, filter, icon: Icon }) => (
              <button key={label} onClick={() => choose(filter === 'high', filter)}>
                <Icon size={20} />
                <span>{label}</span>
                <strong>{value}</strong>
                <small>{hint}</small>
              </button>
            ))}
          </div>
          <article className="rk-panel">
            <div className="rk-options rk-tabs">
              <div>
                {[true, false].map(t => (
                  <button key={String(t)} aria-pressed={tutor === t} onClick={() => choose(t)}>
                    {t ? 'Gia sư' : 'Người dùng'} <b>{t ? teachers.length : users.length}</b>
                  </button>
                ))}
              </div>
              <label>
                <Search size={17} />
                <input
                  type="search"
                  aria-label="Tìm tên hoặc email"
                  placeholder="Tìm tên hoặc email"
                  value={search}
                  onChange={e => {
                    setSearch(e.target.value);
                    setLimit(12);
                  }}
                />
              </label>
            </div>
            <div className="rk-filters">
              <ArrowDownWideNarrow size={17} />
              {modes.map(([key, title]) => (
                <button
                  key={key}
                  aria-pressed={mode === key}
                  onClick={() => {
                    setMode(key);
                    setOpen('');
                    setLimit(12);
                  }}
                >
                  {title} <b>{(tutor ? teachers : users).filter(r => match(r, key)).length}</b>
                </button>
              ))}
            </div>
            <p className="rk-note">
              {tutor
                ? 'Một lượt tính theo đơn đã được gia sư nhận và thanh toán buổi đầu. Các môn cùng gia sư trong một đơn được gộp. Không tính đơn đã hủy.'
                : mode === 'never'
                ? 'Tính trên toàn bộ lịch sử, kể cả khi lọc thời gian. Không gồm tài khoản con.'
                : mode === 'unpaid'
                ? 'Gồm đơn chưa trả buổi đầu, kể cả đã hủy hoặc hết hạn. Chỉ đơn còn hạn mới tính vào số tiền cần trả.'
                : 'Chỉ tính tài khoản độc lập. Chi tiêu đã trừ tiền hoàn. Đơn chờ trả gồm buổi đầu hoặc phần còn lại còn hạn.'}
            </p>
            <div className="rk-grid rk-head">
              <span>STT</span>
              <span>
                {tutor ? 'Gia sư' : 'Tài khoản'} · {results.length}
              </span>
              <span>{tutor ? 'Lượt đặt / đơn' : 'Đơn đã tạo'}</span>
              <span>{tutor ? 'Học phí sau hoàn' : 'Chi tiêu'}</span>
              <span>Chờ thanh toán</span>
            </div>
            {!results.length && <div className="rk-empty">Không có tài khoản phù hợp với bộ lọc.</div>}
            {results.slice(0, limit).map(r => {
              const i = ranked.indexOf(r) + 1;
              return (
                <div className="rk-entry" key={r.id}>
                  <button
                    className="rk-grid rk-item"
                    aria-expanded={open === r.id}
                    onClick={() => setOpen(open === r.id ? '' : r.id)}
                  >
                    <span
                      className={
                        i <= 3 && score(r) > 0 && ['high', 'money'].includes(mode) ? 'rk-top' : ''
                      }
                    >
                      {i}
                    </span>
                    <span className="rk-person">
                      <PersonAvatar person={r} />
                      <span>
                        <b>{r.name}</b>
                        <small>{r.email}</small>
                      </span>
                    </span>
                    <span className="rk-meter" data-label={tutor ? 'Lượt / đơn' : 'Đơn tạo'}>
                      <b>{tutor ? r.bookings + ' / ' + r.orders : r.orders + ' đơn'}</b>
                      <span>
                        <i style={{ width: ((tutor ? r.bookings : r.orders) / max) * 100 + '%' }} />
                      </span>
                    </span>
                    <span>
                      <b>{money(net(r))}</b>
                      {!!r.refunded && <small>Hoàn {money(r.refunded)}</small>}
                    </span>
                    <span className={r.pending ? 'rk-wait' : ''}>
                      {r.pending ? r.pending + ' đơn' : '—'}
                      {r.pending > 0 && <small>{money(r.due)}</small>}
                    </span>
                    <ChevronDown size={16} />
                  </button>
                  {open === r.id && <Detail row={r} />}
                </div>
              );
            })}
            {results.length > limit && (
              <button className="rk-more" onClick={() => setLimit(limit + 12)}>
                Xem thêm {Math.min(12, results.length - limit)} tài khoản
              </button>
            )}
          </article>
          <small>
            Giờ Việt Nam · Lượt đặt theo ngày tạo đơn, chi tiêu theo ngày thanh toán. Giao dịch Sandbox
            là dữ liệu thử nghiệm.
          </small>
        </>
      )}
    </section>
  );
}

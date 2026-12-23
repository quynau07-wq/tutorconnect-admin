import { useEffect, useState } from 'react';
import { RefreshCw, Search, ChevronRight } from 'lucide-react';
import { request } from './api';
import './wallet.css';

type Detail = { learnerName?: string; subject?: string; tutorName?: string };
type Row = Detail & {
  id: string;
  userId: string;
  at: number;
  status: string;
  amount: number;
  kind?: string;
  destination?: string;
  reason?: string;
  note?: string;
  transaction?: string;
  orderId?: string;
  walletAmount?: number;
  refunded?: number;
  items?: Detail[];
  reference?: string;
  merchantId?: string;
  adminId?: string;
  balance?: number;
  provider?: string;
  stage?: string;
  count?: number;
  external?: number;
  errorCode?: number;
  refundCode?: string;
};
const tabs = {
  requests: 'Yêu cầu hoàn',
  orders: 'Đơn thanh toán',
  payments: 'Học phí theo môn',
  entries: 'Sổ ví',
};
type Tab = keyof typeof tabs;
type Data = Record<Tab, Row[]> & { users: Record<string, string> };
const labels: Record<string, string> = {
  PAY: 'Trả học phí',
  HOLD: 'Giữ tiền',
  REFUND_HOLD: 'Giữ tiền hoàn',
  REFUND: 'Hoàn vào ví',
  RELEASE: 'Trả tiền giữ',
  RETURN: 'Hoàn về nguồn',
  PENDING: 'Chờ duyệt',
  DONE: 'Đã hoàn',
  REJECTED: 'Từ chối',
  PROCESSING: 'Đang hoàn',
  REVIEW: 'Cần đối soát',
  paid: 'Đã thu',
  pending: 'Đang chờ',
  failed: 'Thất bại',
};
const money = (n: number) => n.toLocaleString('vi-VN') + ' đ';
const detail = (r: Detail) =>
  [r.learnerName, r.subject, r.tutorName].filter(Boolean).join(' · ');
const info = (r: Row) => r.items?.map(detail).join(', ') || detail(r);
const endpoint = '/api/contracts/wallet/admin';
const destination = (r: Row) =>
  r.destination === 'WALLET'
    ? 'Ví học tập'
    : r.destination === 'SOURCE'
    ? 'Nguồn thanh toán'
    : r.provider === 'wallet'
    ? 'Ví học tập'
    : r.provider === 'zalopay'
    ? 'ZaloPay'
    : r.provider === 'momo'
    ? 'MoMo'
    : '';
export default function WalletDashboard() {
  const [data, set] = useState<Data>(),
    [tab, select] = useState<Tab>('requests'),
    [term, search] = useState(''),
    [filter, filterBy] = useState(''),
    [busy, lock] = useState(false),
    [error, report] = useState(''),
    [active, open] = useState<Row>(),
    [note, write] = useState(''),
    [page, go] = useState(0);
  async function load() {
    lock(true);
    report('');
    try {
      set(await request<Data>(endpoint));
    } catch (e: any) {
      report(e.message);
    } finally {
      lock(false);
    }
  }
  useEffect(() => {
    void load();
  }, []);
  function switchTab(k: Tab, status = '') {
    select(k);
    filterBy(status);
    search('');
    go(0);
  }
  async function act(action: string) {
    if (!active || busy) return;
    if (action === 'REJECT' && !note.trim()) {
      report('Nhập lý do từ chối để người gửi biết.');
      return;
    }
    if (
      action !== 'CHECK' &&
      !window.confirm(
        (action === 'APPROVE' ? 'Duyệt hoàn ' : 'Từ chối hoàn ') +
          money(active.amount) +
          ' · ' +
          destination(active) +
          '?',
      )
    )
      return;
    lock(true);
    report('');
    try {
      await request(endpoint + '/' + active.id, {
        method: 'POST',
        body: JSON.stringify({ action, note }),
      });
      open(undefined);
      await load();
    } catch (e: any) {
      report(e.message);
    } finally {
      lock(false);
    }
  }
  const rows = data?.[tab] || [];
  const filtered = rows.filter(
    r =>
      (!filter || filter === (r.status || r.kind)) &&
      [
        data?.users[r.userId],
        r.id,
        r.orderId,
        r.transaction,
        r.reference,
        r.merchantId,
        info(r),
      ]
        .join(' ')
        .toLowerCase()
        .includes(term.trim().toLowerCase()),
  );
  const pending = data?.requests.filter(r => r.status === 'PENDING') || [];
  return (
    <section className="wallet-admin">
      <div className="wa-summary">
        <button onClick={() => switchTab('requests', 'PENDING')}>
          Chờ duyệt<strong>{pending.length} yêu cầu</strong>
        </button>
        <button onClick={() => switchTab('requests', 'PENDING')}>
          Số tiền chờ duyệt
          <strong>{money(pending.reduce((s, r) => s + r.amount, 0))}</strong>
        </button>
        <button onClick={() => switchTab('requests', 'REVIEW')}>
          Hoàn cần đối soát
          <strong>
            {data?.requests.filter(r => r.status === 'REVIEW').length || 0}
          </strong>
        </button>
      </div>
      <div className="wa-panel">
        <div className="wa-tools">
          {(Object.keys(tabs) as Tab[]).map(k => (
            <button
              key={k}
              aria-pressed={tab === k}
              onClick={() => switchTab(k)}
            >
              {tabs[k]} · {data?.[k].length || 0}
            </button>
          ))}
        </div>
        <div className="wa-tools">
          <Search size={18} />
          <input
            aria-label="Tìm giao dịch"
            placeholder="Tên, email, mã giao dịch, môn học…"
            value={term}
            onChange={e => {
              search(e.target.value);
              go(0);
            }}
          />
          <select
            value={filter}
            aria-label="Lọc giao dịch"
            onChange={e => {
              filterBy(e.target.value);
              go(0);
            }}
          >
            <option value="">Tất cả trạng thái</option>
            {[...new Set(rows.map(r => r.status || r.kind || ''))].map(k => (
              <option key={k} value={k}>
                {labels[k] || 'Khác'}
              </option>
            ))}
          </select>
          <button onClick={load} disabled={busy}>
            <RefreshCw size={15} /> Làm mới
          </button>
        </div>
        {error && !active && <p role="alert">{error}</p>}
        <div style={{ overflowX: 'auto' }}>
          <table>
            <thead>
              <tr>
                <th>Tài khoản</th>
                <th>Thời điểm</th>
                <th>Số tiền</th>
                <th>Trạng thái</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {filtered.slice(page * 15, page * 15 + 15).map(r => (
                <tr key={r.id}>
                  <td>
                    {data?.users[r.userId] || r.userId}
                    <small>{info(r) || r.id}</small>
                  </td>
                  <td>{r.at ? new Date(r.at).toLocaleString('vi-VN') : '—'}</td>
                  <td>
                    <b>{money(r.amount)}</b>
                    <small>{destination(r)}</small>
                  </td>
                  <td>
                    <span className={'wa-badge ' + (r.status || '')}>
                      {labels[r.status || r.kind || ''] || 'Khác'}
                    </span>
                  </td>
                  <td>
                    <button
                      onClick={() => {
                        open(r);
                        write('');
                        report('');
                      }}
                    >
                      Xem <ChevronRight size={15} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="wa-tools">
          {busy ? 'Đang tải…' : filtered.length + ' kết quả'}
          <button disabled={!page} onClick={() => go(page - 1)}>
            Trước
          </button>
          <button
            disabled={filtered.length <= (page + 1) * 15}
            onClick={() => go(page + 1)}
          >
            Sau
          </button>
        </div>
      </div>
      {active && (
        <div className="wa-mask">
          <div
            className="wa-detail"
            role="dialog"
            aria-label="Chi tiết giao dịch"
          >
            <h2>
              {money(active.amount)} ·{' '}
              {labels[active.status || active.kind || '']}
            </h2>
            <p>{data?.users[active.userId]}</p>
            <p>{info(active)}</p>
            {(
              [
                ['Mã', active.id],
                ['Mã đơn', active.orderId || active.reference],
                ['Giao dịch', active.transaction],
                ['Mã yêu cầu ZaloPay', active.merchantId],
                ['Mã hoàn', active.refundCode],
                ['Kênh', destination(active)],
                ['Số buổi chưa học', active.count],
                [
                  'Từ ví',
                  active.walletAmount ? money(active.walletAmount) : '',
                ],
                ['Đã hoàn', active.refunded ? money(active.refunded) : ''],
                [
                  'Số dư sau giao dịch',
                  active.balance != null ? money(active.balance) : '',
                ],
                [
                  'Hoàn qua ZaloPay',
                  active.destination === 'SOURCE'
                    ? money(active.external || 0)
                    : '',
                ],
                ['Lý do', active.reason],
                ['Người xử lý', active.adminId],
                ['Phản hồi', active.note],
                ['Mã đối soát', active.errorCode],
              ] as const
            ).map(
              ([name, v]) =>
                v !== undefined &&
                v !== '' && (
                  <p key={name}>
                    <b>{name}</b> · {v}
                  </p>
                ),
            )}
            {active.status === 'PENDING' && (
              <textarea
                placeholder="Ghi chú xử lý, bắt buộc khi từ chối"
                maxLength={500}
                value={note}
                onChange={e => write(e.target.value)}
              />
            )}
            {error && <p role="alert">{error}</p>}
            <div className="wa-tools">
              <button
                disabled={busy}
                onClick={() => {
                  open(undefined);
                  report('');
                }}
              >
                Đóng
              </button>
              {active.status === 'PENDING' && (
                <>
                  <button disabled={busy} onClick={() => act('REJECT')}>
                    Từ chối
                  </button>
                  <button
                    aria-pressed="true"
                    disabled={busy}
                    onClick={() => act('APPROVE')}
                  >
                    Duyệt hoàn
                  </button>
                </>
              )}
              {tab === 'requests' &&
                ['PROCESSING', 'REVIEW'].includes(active.status) && (
                  <button disabled={busy} onClick={() => act('CHECK')}>
                    Kiểm tra ZaloPay
                  </button>
                )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

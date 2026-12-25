import { useState, useRef, useEffect } from 'react';
import {
  UserRound,
  BookOpen,
  GraduationCap,
  CalendarDays,
  ShieldCheck,
  Pencil,
  X,
  Mail,
  Phone,
  MapPin,
  Cake,
  Clock3,
  Snowflake,
  ZoomIn,
  IdCard,
  type LucideIcon,
} from 'lucide-react';
import type { ManagedUser } from './api';
import { ageFromBirthDate } from './age';
import './AccountDetails.css';

const days: Record<string, string> = {
  MONDAY: 'Thứ hai',
  TUESDAY: 'Thứ ba',
  WEDNESDAY: 'Thứ tư',
  THURSDAY: 'Thứ năm',
  FRIDAY: 'Thứ sáu',
  SATURDAY: 'Thứ bảy',
  SUNDAY: 'Chủ nhật',
};
function Field({
  label,
  value,
  icon: Icon,
  wide = false,
}: {
  label: string;
  value?: string | number | null;
  icon?: LucideIcon;
  wide?: boolean;
}) {
  const empty = value == null || value === '' || value === 'Chưa cập nhật';
  return (
    <div className={wide ? 'tc-profile-wide' : ''}>
      <dt>
        {Icon && <Icon size={15} />}
        {label}
      </dt>
      <dd className={empty ? 'tc-profile-missing' : ''}>
        {empty ? 'Chưa cập nhật' : Array.isArray(value) ? value.join(', ') : value}
      </dd>
    </div>
  );
}
function Tags({ label, values }: { label: string; values?: string[] }) {
  return (
    <div className="tc-profile-wide">
      <dt>{label}</dt>
      <dd className="tc-profile-tags">
        {values?.length ? values.map(v => <span key={v}>{v}</span>) : 'Chưa cập nhật'}
      </dd>
    </div>
  );
}
type Props = {
  profile: ManagedUser;
  initialTab?: string;
  onClose: () => void;
  onEdit: (tab: string) => void;
  status: string;
  statusText: string;
  address: string;
  birthday: string;
  initials: string;
  imageSource: (v?: string | null) => string;
};
export default function AccountDetails({
  profile: p,
  initialTab = 'personal',
  onClose,
  onEdit,
  status,
  statusText,
  address,
  birthday,
  initials,
  imageSource,
}: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const [tab, setTab] = useState(initialTab);
  const [zoom, setZoom] = useState<{ src: string; name: string } | null>(null);
  const [broken, setBroken] = useState(false);
  const viewer = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  const tutor = p.role === 'tutor' || !!p.approvalStatus;
  const avatar = imageSource(p.photoURL || p.avatarBase64 || p.avatarUrl);
  const docs = [
    { name: 'Giấy tờ cá nhân', image: p.documentBase64 },
    { name: 'Bằng cấp', image: p.degreeImageBase64 || p.degreeUrl },
    { name: 'Chứng chỉ', image: p.certificateImageBase64 || p.certificateUrl },
    ...(tutor
      ? [
          { name: 'CCCD mặt trước', image: p.verification?.front },
          { name: 'CCCD mặt sau', image: p.verification?.back },
          { name: 'Ảnh chân dung', image: p.verification?.portrait },
        ]
      : []),
  ].filter(d => d.image);
  const certificates = tutor ? p.certificates || [] : [];
  const tabs: [string, string, LucideIcon][] = [['personal', 'Cá nhân', UserRound]];
  if (tutor)
    tabs.push(
      ['education', 'Học vấn', GraduationCap],
      ['teaching', 'Giảng dạy', BookOpen],
      ['schedule', 'Lịch & học phí', CalendarDays],
    );
  if (tutor || docs.length || certificates.length) tabs.push(['docs', 'Giấy tờ', ShieldCheck]);
  const unit = p.priceUnit === 'SESSION' ? 'buổi' : p.priceUnit === 'HOUR' ? 'giờ' : p.priceUnit;
  const fee = (price?: string) =>
    price != null && price !== ''
      ? (Number.isFinite(Number(price)) ? Number(price).toLocaleString('vi-VN') + ' đ' : price) +
        (unit ? ' / ' + unit : '')
      : undefined;
  const created = p.createdAt?.seconds ?? p.createdAt?._seconds;
  const preview = (name: string, src: string) => {
    setZoom({ name, src });
    viewer.current?.showModal();
  };
  const thumbnail = (name: string, image?: string | null) => {
    const src = imageSource(image);
    return src ? (
      <button
        type="button"
        className="tc-profile-thumb"
        aria-label={'Phóng to ' + name}
        onClick={() => preview(name, src)}
      >
        <img alt={name} src={src} />
        <ZoomIn size={20} />
      </button>
    ) : null;
  };
  const approval =
    p.tutorStatus === 'DRAFT'
      ? 'Bản nháp'
      : p.tutorStatus === 'SUSPENDED'
      ? 'Tạm đình chỉ'
      : p.tutorStatus === 'APPROVED' || p.approvalStatus === 'approved'
      ? 'Đã duyệt'
      : p.tutorStatus === 'REJECTED' || p.approvalStatus === 'rejected'
      ? 'Bị từ chối'
      : 'Chờ duyệt';
  return (
    <dialog
      className="account-details"
      ref={ref}
      aria-labelledby="tc-profile-name"
      onCancel={onClose}
      onClick={e => {
        if (e.target === ref.current) onClose();
      }}
    >
      <div className="tc-profile-layout">
        <header className="tc-profile-head">
          {avatar && !broken ? (
            <button
              className="tc-profile-avatar"
              aria-label="Xem ảnh đại diện"
              onClick={() => preview('Ảnh đại diện', avatar)}
            >
              <img src={avatar} alt="" onError={() => setBroken(true)} />
            </button>
          ) : (
            <span className="tc-profile-avatar">{initials}</span>
          )}
          <div>
            <small>
              <Snowflake size={14} />
              {tutor ? 'Gia sư' : p.role === 'user' ? 'Người dùng' : p.role === 'finance_admin' ? 'Admin' : 'Nhân viên'}
            </small>
            <h2 id="tc-profile-name">{p.displayName || p.email}</h2>
          </div>
          <span className={'tc-profile-state ' + status}>{statusText}</span>
          <button className="tc-profile-close" onClick={onClose} aria-label="Đóng chi tiết">
            <X size={21} />
          </button>
        </header>
        {tabs.length > 1 && (
          <div className="tc-profile-tabs" role="tablist" aria-label="Thông tin tài khoản">
            {tabs.map(([key, label, Icon], i) => (
              <button
                key={key}
                id={'tc-profile-' + key}
                role="tab"
                aria-selected={tab === key}
                aria-controls="tc-profile-panel"
                tabIndex={tab === key ? 0 : -1}
                onClick={() => setTab(key)}
                onKeyDown={e => {
                  const next = (
                    {
                      ArrowLeft: (i + tabs.length - 1) % tabs.length,
                      ArrowRight: (i + 1) % tabs.length,
                      Home: 0,
                      End: tabs.length - 1,
                    } as Record<string, number>
                  )[e.key];
                  if (next === undefined) return;
                  e.preventDefault();
                  setTab(tabs[next][0]);
                  ref.current?.querySelectorAll<HTMLButtonElement>('[role=tab]')[next]?.focus();
                }}
              >
                <Icon size={17} />
                {label}
              </button>
            ))}
          </div>
        )}
        <div
          key={tab}
          id="tc-profile-panel"
          role={tabs.length > 1 ? 'tabpanel' : undefined}
          aria-labelledby={tabs.length > 1 ? 'tc-profile-' + tab : undefined}
          tabIndex={0}
        >
          {tab === 'personal' && (
            <>
              <h3>Thông tin liên hệ</h3>
              <dl>
                <Field label="Email" icon={Mail} value={p.email} />
                <Field label="Số điện thoại" icon={Phone} value={p.phoneNumber} />
                <Field label="Địa chỉ" icon={MapPin} value={address} wide />
              </dl>
              <h3>Thông tin cá nhân</h3>
              <dl>
                <Field label="Ngày sinh" icon={Cake} value={birthday} />
                <Field label="Tuổi" icon={UserRound} value={p.dateOfBirth ? ageFromBirthDate(p.dateOfBirth) : p.age} />
                {p.gender && <Field label="Giới tính" value={p.gender} />}
                {created && (
                  <Field
                    label="Ngày tạo tài khoản"
                    icon={CalendarDays}
                    value={new Date(created * 1000).toLocaleDateString('vi-VN')}
                  />
                )}
                {tutor && <Field label="Hồ sơ gia sư" icon={IdCard} value={approval} />}
                {tutor && p.rejectionReason && <Field label="Lý do từ chối" wide value={p.rejectionReason} />}
              </dl>
            </>
          )}
          {tab === 'education' && (
            <>
              <h3>Quá trình học tập</h3>
              <dl>
                <Field label="Trường" value={p.university} />
                <Field label="Chuyên ngành" value={p.major} />
                <Field label="Trình độ" value={p.educationLevel} />
                <Field label="Tình trạng học tập" value={p.educationStatus} />
                <Field label="Năm bắt đầu" value={p.startYear} />
                <Field label="Năm tốt nghiệp hoặc dự kiến" value={p.graduationYear} />
                <Field label="Thành tích" wide value={p.achievements} />
              </dl>
            </>
          )}
          {tab === 'teaching' && (
            <>
              <h3>Chuyên môn</h3>
              <dl>
                <Tags label="Môn giảng dạy" values={p.subjects} />
                <Tags label="Khối lớp" values={p.grades} />
                <Tags label="Cấp học" values={p.levels} />
                <Field label="Số năm kinh nghiệm" value={p.experienceYears} />
                <Field label="Điểm mạnh" value={p.strengths} />
              </dl>
              <h3>Hồ sơ giảng dạy</h3>
              <dl>
                <Field label="Tiêu đề" wide value={p.title} />
                <Field label="Giới thiệu" wide value={p.bio} />
                <Field label="Kinh nghiệm" wide value={p.experience} />
                <Field label="Phương pháp giảng dạy" wide value={p.teachingMethod} />
              </dl>
            </>
          )}
          {tab === 'schedule' && (
            <>
              <h3>Học phí và khu vực</h3>
              <dl>
                <Field label="Trực tuyến" value={fee(p.onlinePrice)} />
                <Field label="Trực tiếp" value={fee(p.offlinePrice)} />
                {unit && !p.onlinePrice && !p.offlinePrice && <Field label="Đơn vị học phí" value={unit} />}
                <Field label="Khu vực dạy" value={p.teachingAreas} />
                <Field label="Bán kính di chuyển (km)" value={p.travelRadius} />
                <Tags label="Hình thức dạy" values={p.teachingModes?.map(mode => ({
                  ONLINE: 'Trực tuyến', LEARNER_HOME: 'Tại nhà người học', TUTOR_HOME: 'Tại nhà gia sư', OFFLINE: 'Trực tiếp',
                }[mode] || mode))} />
              </dl>
              <h3>Lịch rảnh</h3>
              {p.availabilityStartDate && <p>Nhận dạy từ {p.availabilityStartDate.split('-').reverse().join('/')}</p>}
              {p.availability?.length ? (
                <dl>
                  {Object.entries(days).map(([day, label]) => {
                    const times = p.availability?.filter(slot => slot.dayOfWeek === day)
                      .map(slot => slot.startTime + ' – ' + slot.endTime).sort();
                    return times?.length ? <Field key={day} icon={Clock3} label={label} value={times.join(' · ')} /> : null;
                  })}
                </dl>
              ) : (
                <p>Gia sư chưa cập nhật lịch rảnh.</p>
              )}
            </>
          )}
          {tab === 'docs' && (
            <>
              <h3>Giấy tờ và chứng chỉ</h3>
              {docs.length || certificates.length ? (
                <>
                  <p>Chỉ dành cho quản trị viên. Chọn ảnh để xem rõ hơn.</p>
                  <div className="tc-profile-docs">
                    {docs.map(d => (
                      <figure key={d.name}>
                        {thumbnail(d.name, d.image)}
                        <figcaption>{d.name}</figcaption>
                      </figure>
                    ))}
                    {certificates.map((c, i) => (
                      <figure key={i}>
                        {thumbnail(c.name, c.image)}
                        <figcaption>
                          {c.name}
                          <small>
                            {[c.issuer, c.issuedAt, c.expiresAt ? 'Hết hạn ' + c.expiresAt : 'Không hết hạn']
                              .filter(Boolean)
                              .join(' · ')}
                          </small>
                        </figcaption>
                      </figure>
                    ))}
                  </div>
                </>
              ) : (
                <p>Chưa có giấy tờ được tải lên.</p>
              )}
            </>
          )}
        </div>
        <footer>
          <button onClick={onClose}>Đóng</button>
          <button className="tc-profile-edit" onClick={() => onEdit(tab)}>
            <Pencil size={16} />
            Sửa thông tin
          </button>
        </footer>
      </div>
      <dialog ref={viewer} className="tc-profile-viewer" aria-label={zoom?.name} onClose={() => setZoom(null)}>
        <button onClick={() => viewer.current?.close()} aria-label="Đóng ảnh">
          <X />
        </button>
        {zoom && <img src={zoom.src} alt={zoom.name} />}
      </dialog>
    </dialog>
  );
}

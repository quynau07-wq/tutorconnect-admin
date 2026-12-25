import { BookOpen, CalendarDays, GraduationCap, Plus, ShieldCheck, Trash2, UserRound } from 'lucide-react';
import type { Tutor } from './api';
import './TutorEditor.css';

const tabs = [
  ['personal', 'Cá nhân', UserRound],
  ['education', 'Học vấn', GraduationCap],
  ['teaching', 'Giảng dạy', BookOpen],
  ['schedule', 'Lịch & học phí', CalendarDays],
  ['docs', 'Giấy tờ', ShieldCheck],
] as const;
const days = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY'];
const dayNames = ['Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy', 'Chủ nhật'];
const modes: Record<string, string> = {
  ONLINE: 'Trực tuyến',
  LEARNER_HOME: 'Tại nhà người học',
  TUTOR_HOME: 'Tại nhà gia sư',
  OFFLINE: 'Trực tiếp',
};
const subjects = [
  'Toán',
  'Ngữ văn',
  'Tiếng Anh',
  'Vật lý',
  'Hóa học',
  'Sinh học',
  'Lịch sử',
  'Địa lý',
  'Tin học',
  'Khác',
];
const grades = [...Array.from({ length: 12 }, (_, i) => 'Lớp ' + (i + 1)), 'Đại học', 'Người lớn', 'Khác'];
const levels = ['Tiểu học', 'THCS', 'THPT', 'Đại học', 'Luyện thi', 'Khác'];

export function tutorDraft(p: Tutor) {
  return {
    gender: p.gender || '',
    university: p.university || '',
    major: p.major || '',
    educationLevel: p.educationLevel || '',
    educationStatus: p.educationStatus || '',
    startYear: p.startYear || '',
    graduationYear: p.graduationYear || '',
    achievements: p.achievements || '',
    title: p.title || '',
    experienceYears: p.experienceYears ?? '',
    strengths: p.strengths || '',
    teachingMethod: p.teachingMethod || '',
    teachingAreas: p.teachingAreas || '',
    travelRadius: p.travelRadius || '',
    priceUnit: p.priceUnit || '',
    onlinePrice: p.onlinePrice ?? '',
    offlinePrice: p.offlinePrice ?? '',
    availabilityStartDate: p.availabilityStartDate || '',
    availability: p.availability || [],
    levels: p.levels || [],
    teachingModes: p.teachingModes || [],
    subjects: p.subjects || [],
    grades: p.grades || [],
    experience: p.experience || '',
    bio: p.bio || '',
  };
}
type Draft = ReturnType<typeof tutorDraft>;
type Update = <K extends keyof Draft>(key: K, value: Draft[K]) => void;
type TextKey = { [K in keyof Draft]: Draft[K] extends string ? K : never }[keyof Draft];

export function tutorEditChanges(p: Tutor, form: Draft) {
  const before = tutorDraft(p);
  return Object.fromEntries(
    (Object.keys(before) as (keyof Draft)[])
      .filter(key => JSON.stringify(before[key]) !== JSON.stringify(form[key]))
      .map(key => [key, form[key]]),
  );
}

export function tutorEditError(p: Tutor, f: Draft): [string, string] | undefined {
  const changes = tutorEditChanges(p, f);
  if ('startYear' in changes || 'graduationYear' in changes) {
    const year = new Date().getFullYear();
    if (
      (f.startYear && (!/^\d{4}$/.test(f.startYear) || +f.startYear < 1900 || +f.startYear > year)) ||
      (f.graduationYear &&
        (!/^\d{4}$/.test(f.graduationYear) ||
          +f.graduationYear < Math.max(1900, +f.startYear) ||
          +f.graduationYear > year + 15))
    )
      return ['education', 'Kiểm tra năm bắt đầu và năm tốt nghiệp.'];
  }
  for (const key of ['subjects', 'grades', 'levels'] as const)
    if (key in changes && !f[key].length) return ['teaching', 'Vui lòng chọn môn, lớp và cấp học.'];
  if ('experienceYears' in changes && (!/^\d+(\.\d+)?$/.test(f.experienceYears) || +f.experienceYears > 80))
    return ['teaching', 'Số năm kinh nghiệm phải từ 0 đến 80.'];
  if ('teachingModes' in changes && !f.teachingModes.length)
    return ['schedule', 'Chọn ít nhất một hình thức dạy.'];
  for (const key of ['onlinePrice', 'offlinePrice'] as const) {
    const enabled = f.teachingModes.some(m => (m === 'ONLINE') === (key === 'onlinePrice'));
    if (
      (key in changes || 'teachingModes' in changes) &&
      (enabled || f[key]) &&
      (!/^\d+$/.test(f[key]) || !Number.isSafeInteger(+f[key]) || +f[key] <= 0)
    )
      return ['schedule', 'Nhập học phí nguyên dương cho từng hình thức dạy đã chọn.'];
  }
  if ('availabilityStartDate' in changes && !f.availabilityStartDate)
    return ['schedule', 'Chọn ngày bắt đầu nhận dạy.'];
  if ('availability' in changes) {
    for (const [i, slot] of f.availability.entries()) {
      const day = dayNames[days.indexOf(slot.dayOfWeek)];
      if (!slot.startTime || !slot.endTime || slot.startTime >= slot.endTime)
        return ['schedule', day + ' cần có giờ kết thúc sau giờ bắt đầu.'];
      if (
        f.availability
          .slice(0, i)
          .some(
            s => s.dayOfWeek === slot.dayOfWeek && s.startTime < slot.endTime && slot.startTime < s.endTime,
          )
      )
        return ['schedule', 'Các khung giờ ' + day.toLowerCase() + ' đang trùng nhau.'];
    }
  }
}

export function TutorTabs({ tab, select }: { tab: string; select: (tab: string) => void }) {
  return (
    <div className="tc-profile-tabs" role="tablist" aria-label="Sửa hồ sơ gia sư">
      {tabs.map(([id, label, Icon], i) => (
        <button
          type="button"
          role="tab"
          key={id}
          aria-selected={tab === id}
          id={'edit-' + id}
          aria-controls="edit-panel"
          tabIndex={tab === id ? 0 : -1}
          onClick={() => select(id)}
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
            select(tabs[next][0]);
            document.getElementById('edit-' + tabs[next][0])?.focus();
          }}
        >
          <Icon size={17} />
          {label}
        </button>
      ))}
    </div>
  );
}

export function TutorFields({ tab, form: f, update }: { tab: string; form: Draft; update: Update }) {
  const field = (key: TextKey, label: string, type = 'text', options: string[] = []) => {
    const props = {
      value: f[key],
      onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
        update(key, e.target.value),
    };
    return (
      <label className={'field' + (type === 'textarea' || key === 'title' ? ' field-full' : '')}>
        <span>{label}</span>
        {type === 'textarea' ? (
          <textarea rows={3} maxLength={5000} {...props} />
        ) : type === 'select' ? (
          <select {...props}>
            <option value="" disabled>
              Chọn thông tin
            </option>
            {[...new Set([...options, f[key]])].filter(Boolean).map(v => (
              <option key={v} value={v}>
                {v === 'HOUR' ? 'Theo giờ' : v === 'SESSION' ? 'Theo buổi' : v}
              </option>
            ))}
          </select>
        ) : (
          <input
            type={type}
            {...props}
            inputMode={type === 'number' ? 'numeric' : undefined}
            step={type === 'number' ? 'any' : undefined}
          />
        )}
      </label>
    );
  };
  const choices = (
    key: 'levels' | 'subjects' | 'grades' | 'teachingModes',
    label: string,
    options: string[],
  ) => (
    <fieldset className="teaching-options field-full">
      <legend>{label}</legend>
      <div className="teaching-choices">
        {[...new Set([...options, ...f[key]])].map(v => (
          <label key={v} className={'teaching-choice' + (f[key].includes(v) ? ' selected' : '')}>
            <input
              type="checkbox"
              checked={f[key].includes(v)}
              onChange={e => update(key, e.target.checked ? [...f[key], v] : f[key].filter(x => x !== v))}
            />
            {modes[v] || v}
          </label>
        ))}
      </div>
    </fieldset>
  );
  if (tab === 'personal') return field('gender', 'Giới tính', 'select', ['Nam', 'Nữ', 'Khác']);
  if (tab === 'education')
    return (
      <>
        {field('university', 'Trường')}
        {field('major', 'Chuyên ngành')}
        {field('educationLevel', 'Trình độ', 'select', ['Cao đẳng', 'Đại học', 'Thạc sĩ', 'Tiến sĩ', 'Khác'])}
        {field('educationStatus', 'Tình trạng học tập', 'select', [
          'Đang là sinh viên',
          'Đã tốt nghiệp',
          'Giáo viên',
          'Khác',
        ])}
        {field('startYear', 'Năm bắt đầu', 'number')}
        {field('graduationYear', 'Năm tốt nghiệp hoặc dự kiến', 'number')}
        {field('achievements', 'Thành tích', 'textarea')}
      </>
    );
  if (tab === 'teaching')
    return (
      <>
        {field('title', 'Tiêu đề hồ sơ')}
        {choices('subjects', 'Môn giảng dạy', subjects)}
        {choices('levels', 'Cấp học', levels)}
        {choices('grades', 'Lớp dạy', grades)}
        {field('experienceYears', 'Số năm kinh nghiệm', 'number')}
        {field('strengths', 'Điểm mạnh')}
        {field('bio', 'Giới thiệu', 'textarea')}
        {field('experience', 'Kinh nghiệm', 'textarea')}
        {field('teachingMethod', 'Phương pháp giảng dạy', 'textarea')}
      </>
    );
  if (tab !== 'schedule') return null;
  return (
    <>
      {choices('teachingModes', 'Hình thức dạy', ['ONLINE', 'LEARNER_HOME', 'TUTOR_HOME'])}
      {field('priceUnit', 'Đơn vị học phí', 'select', ['SESSION', 'HOUR'])}
      {field('travelRadius', 'Bán kính di chuyển (km)', 'select', ['3', '5', '10', '20'])}
      {field('onlinePrice', 'Học phí trực tuyến (đ)', 'number')}
      {field('offlinePrice', 'Học phí trực tiếp (đ)', 'number')}
      {field('teachingAreas', 'Khu vực dạy', 'textarea')}
      {field('availabilityStartDate', 'Ngày bắt đầu nhận dạy', 'date')}
      <div className="field-full tutor-hours">
        <h3>Lịch rảnh hằng tuần</h3>
        <p>Thêm nhiều khung giờ trong ngày nếu cần. Thay đổi lịch rảnh không dời các buổi đã đặt.</p>
        {days.map((day, i) => {
          const slots = f.availability.filter(s => s.dayOfWeek === day);
          return (
            <div className="hours-day" key={day}>
              <strong>{dayNames[i]}</strong>
              <div>
                {!slots.length && <span>Chưa có giờ rảnh</span>}
                {slots.map((slot, j) => (
                  <div className="hours-slot" key={j}>
                    {(['startTime', 'endTime'] as const).map(k => (
                      <input
                        key={k}
                        type="time"
                        value={slot[k]}
                        aria-label={
                          dayNames[i] +
                          ' ' +
                          (k === 'startTime' ? 'bắt đầu' : 'kết thúc') +
                          ' khung ' +
                          (j + 1)
                        }
                        onChange={e =>
                          update(
                            'availability',
                            f.availability.map(s => (s === slot ? { ...s, [k]: e.target.value } : s)),
                          )
                        }
                      />
                    ))}
                    <button
                      type="button"
                      aria-label={'Xóa khung ' + (j + 1) + ' ' + dayNames[i]}
                      onClick={() =>
                        update(
                          'availability',
                          f.availability.filter(s => s !== slot),
                        )
                      }
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                ))}
              </div>
              <button
                type="button"
                aria-label={'Thêm giờ ' + dayNames[i]}
                disabled={f.availability.length >= 70}
                onClick={() =>
                  update('availability', [...f.availability, { dayOfWeek: day, startTime: '', endTime: '' }])
                }
              >
                <Plus size={15} />
                Thêm giờ
              </button>
            </div>
          );
        })}
      </div>
    </>
  );
}

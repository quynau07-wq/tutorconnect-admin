import WalletDashboard from './WalletDashboard';
import Rankings from './Rankings';
import PersonAvatar, {imageSource} from './PersonAvatar';
import {Trophy,WalletCards} from 'lucide-react';
import AccountDetails from './AccountDetails';
import {TutorTabs, TutorFields, tutorDraft, tutorEditChanges, tutorEditError} from './TutorEditor';
import { ageFromBirthDate } from './age';
import RevenueDashboard from './RevenueDashboard';
import LearningOperations from './LearningOperations';
import ContractManagement from './ContractManagement';
import WinterCampus from './WinterCampus';
import ManagementFilters, { normalizeSearch } from './ManagementFilters';
import { useEffect, useRef, useState } from 'react';
import {
  Check,
  ClipboardCheck,
  GraduationCap,
  BriefcaseBusiness,
  Files,
  BookOpen,
  ChartNoAxesCombined,
  Users,
  CircleCheck,
  CircleX,
  LockKeyhole,
  Snowflake,
  Clock3,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  LogOut,
  Menu,
  Plus,
  ShieldCheck,
  X,
} from 'lucide-react';
import { signOut, User } from 'firebase/auth';
import { auth } from './firebase';
import divisions from './data/vietnam-divisions.json';
import { profileAddress, type AddressState } from './profileAddress';
import JobManagement from './JobManagement';
import {
  createUser,
  createStaff,
  listStaff,
  listUsers,
  ManagedUser,
  StaffAdmin,
  StaffRole,
  Tutor,
  updateStaff,
  updateTutorStatus,
  updateUserProfile,
  updateUserStatus,
} from './api';

type Props = { user: User; role: StaffRole | 'super_admin' };
const staffLabel = (role?: string) => role === 'finance_admin' ? 'Admin' : 'Nhân viên';
function StaffRolePicker({value, onChange}: {value: StaffRole; onChange: (role: StaffRole) => void}) {
  return <fieldset className="staff-roles field-full">
    <legend>Vai trò tài khoản</legend>
    {(['admin', 'finance_admin'] as const).map(role => (
      <label key={role} className={value === role ? 'chosen' : ''}>
        <input type="radio" name="staffRole" checked={value === role} onChange={() => onChange(role)} />
        <span><strong>{staffLabel(role)}</strong>
          <small>{role === 'admin'
            ? 'Quản lý hồ sơ và lớp học. Không xem doanh thu hay duyệt hoàn tiền.'
            : 'Có quyền của nhân viên, thêm thống kê, doanh thu và xử lý hoàn tiền.'}</small>
        </span>
      </label>
    ))}
  </fieldset>;
}

type Profile = ManagedUser | StaffAdmin;
const SUBJECT_OPTIONS = ['Toán', 'Văn', 'Anh văn', 'Lý', 'Hóa', 'Sinh', 'Sử', 'Địa'];
const GRADE_OPTIONS = Array.from({ length: 12 }, (_, index) => `Lớp ${index + 1}`);
const formatDate = (value?: string | null) => {
  if (!value) return 'Chưa cập nhật';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return parsed.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
};

const getAccountLabel = (item: Profile) => {
  if (item.disabled || item.accountStatus === 'locked') return 'locked';
  if (item.tutorStatus) {
    const status = (
      {
        APPROVED: 'active',
        PENDING: 'pending',
        REJECTED: 'rejected',
        DRAFT: 'draft',
        SUSPENDED: 'locked',
      } as Record<string, string>
    )[item.tutorStatus];
    if (status) return status;
  }
  if (item.tutorStatus === 'DRAFT') return 'draft';
  if (item.role === 'tutor' || item.approvalStatus) {
    if (item.approvalStatus === 'rejected') return 'rejected';
    if (item.approvalStatus !== 'approved') return 'pending';
  }
  return item.accountStatus || 'active';
};
const getStatusText = (status?: string) =>
  ({
    draft: 'Bản nháp',
    approved: 'Hoạt động',
    active: 'Hoạt động',
    pending: 'Chờ duyệt',
    rejected: 'Bị từ chối',
    locked: 'Đã khóa',
  }[status || 'active'] || status);
const toAddressText = (value?: AddressState | string | null) => {
  if (!value) return 'Chưa cập nhật';
  if (typeof value === 'string') return value || 'Chưa cập nhật';
  const parts = [value.detail, value.ward, value.district, value.province].filter(Boolean);
  return parts.length ? parts.join(', ') : 'Chưa cập nhật';
};

const AddressSelector = ({
  value,
  onChange,
}: {
  value: AddressState;
  onChange: (next: AddressState) => void;
}) => {
  const wards = divisions.find(item => item.name === value.province)?.wards || [];
  return (
    <div className="address-grid">
      <label className="field">
        <span>Tỉnh / Thành phố</span>
        <select
          value={value.province}
          onChange={event => onChange({ ...value, province: event.target.value, district: '', ward: '' })}
        >
          <option value="">-- Chọn tỉnh/thành phố --</option>
          {divisions.map(item => (
            <option key={item.code}>{item.name}</option>
          ))}
        </select>
      </label>
      <label className="field">
        <span>Xã / Phường / Đặc khu</span>
        <select
          required={!!value.province}
          value={value.ward}
          onChange={event => onChange({ ...value, ward: event.target.value, district: '' })}
          disabled={!value.province}
        >
          <option value="">-- Chọn xã/phường --</option>
          {wards.map(item => (
            <option key={item.code}>{item.name}</option>
          ))}
        </select>
      </label>
      <label className="field field-full">
        <span>Địa chỉ chi tiết</span>
        <input
          value={value.detail}
          onChange={event => onChange({ ...value, detail: event.target.value })}
          placeholder="Số nhà, tên đường, thôn/xóm"
        />
      </label>
    </div>
  );
};


const EditProfileModal = ({
  profile,
  initialTab = 'personal',
  creating = false,
  onClose,
  onSave,
}: {
  profile: Profile;
  initialTab?: string;
  creating?: boolean;
  onClose: () => void;
  onSave: (payload: Record<string, any>, tab: string) => Promise<void>;
}) => {
  const [staffRole, setStaffRole] = useState<StaffRole>(profile.role === 'finance_admin' ? 'finance_admin' : 'admin');
  const editingStaff = profile.role === 'admin' || profile.role === 'finance_admin';
  const tutorEdit = !creating && profile.role === 'tutor';
  const [tab, setTab] = useState(tutorEdit ? initialTab : 'personal');
  const formState = {
    displayName: profile.displayName || '',
    email: profile.email || '',
    password: '',
    confirmPassword: '',
    phoneNumber: profile.phoneNumber || '',
    dateOfBirth: 'dateOfBirth' in profile && profile.dateOfBirth ? profile.dateOfBirth : '',
    documentBase64: profile.documentBase64 || '',
    photoURL: profile.photoURL || profile.avatarBase64 || profile.avatarUrl || '',
    degreeImageBase64: profile.degreeImageBase64 || '',
    certificateImageBase64: profile.certificateImageBase64 || '',
    ...tutorDraft(profile),
  };
  const [form, setForm] = useState(formState);
  const [originalAddress] = useState(() => profileAddress(profile));
  const [address, setAddress] = useState<AddressState>(originalAddress);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [readingFiles, setReadingFiles] = useState(0);
  const [showPassword, setShowPassword] = useState(false);
  const close = () => {
    if (!saving && !readingFiles) onClose();
  };

  const updateField = <K extends keyof typeof formState>(key: K, value: (typeof formState)[K]) => {
    setForm(current => ({ ...current, [key]: value }));
    if (error) setError('');
  };
  const updateTutor = <K extends keyof ReturnType<typeof tutorDraft>>(key: K, value: ReturnType<typeof tutorDraft>[K]) => {
    setForm(current => ({ ...current, [key]: value }));
    setError('');
  };

  const handleFile = (
    key: 'documentBase64' | 'photoURL' | 'degreeImageBase64' | 'certificateImageBase64',
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!/^image\/(png|jpeg|webp|gif)$/.test(file.type) || file.size > 200 * 1024) {
      setError('Chọn ảnh PNG, JPEG, WebP hoặc GIF tối đa 200 KB.');
      return;
    }
    const reader = new FileReader();
    setReadingFiles(count => count + 1);
    reader.onload = () => updateField(key, String(reader.result || ''));
    reader.onerror = () => setError('Không thể đọc ảnh. Vui lòng chọn lại.');
    reader.onloadend = () => setReadingFiles(count => count - 1);
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (saving || readingFiles) return;
    setError('');

    const payload: Record<string, any> = {
      ...(editingStaff && staffRole !== profile.role && {role: staffRole}),
      displayName: form.displayName.trim(),
      phoneNumber: form.phoneNumber.trim() || null,
      dateOfBirth: form.dateOfBirth || null,
      ...((creating || address.detail !== originalAddress.detail || address.ward !== originalAddress.ward ||
        address.province !== originalAddress.province) && {
        address: address.detail.trim(), province: address.province, ward: address.ward, district: address.district,
      }),
      documentBase64: form.documentBase64 || null,
      photoURL: form.photoURL || null,
      ...(creating && { email: form.email.trim(), password: form.password }),
      ...(profile.role === 'tutor' && {
        degreeImageBase64: form.degreeImageBase64 || null,
        certificateImageBase64: form.certificateImageBase64 || null,
        ...(tutorEdit ? tutorEditChanges(profile, form) : {
          subjects: form.subjects, grades: form.grades, experience: form.experience, bio: form.bio,
        }),
      }),
    };

    if (!payload.displayName) {
      setTab('personal');
      setError('Tên không được để trống.');
      return;
    }
    if (tutorEdit) {
      if (address.province && !address.ward && address !== originalAddress) {
        setTab('personal');
        setError('Vui lòng chọn xã, phường hoặc đặc khu.');
        return;
      }
      const issue = tutorEditError(profile, form);
      if (issue) {
        setTab(issue[0]);
        setError(issue[1]);
        return;
      }
      for (const key of ['displayName','phoneNumber','dateOfBirth','documentBase64','photoURL','degreeImageBase64','certificateImageBase64'] as const) {
        if (formState[key] === form[key]) delete payload[key];
      }
    }
    if (creating && (form.password.length < 8 || form.password !== form.confirmPassword)) {
      setError('Mật khẩu phải có ít nhất 8 ký tự và nhập lại khớp nhau.');
      return;
    }
    if (creating && !/^(0\d{9}|\+84\d{9})$/.test(form.phoneNumber.replace(/[\s().-]/g, ''))) {
      setError('Vui lòng nhập số điện thoại Việt Nam hợp lệ.');
      return;
    }
    if (creating && profile.role === 'tutor' && (!payload.subjects.length || !payload.grades.length)) {
      setError('Vui lòng nhập môn dạy và lớp dạy.');
      return;
    }
    if (new Blob([JSON.stringify(payload)]).size > 890000) {
      setError('Tổng dung lượng hồ sơ quá lớn. Vui lòng chọn ảnh nhỏ hơn.');
      return;
    }

    try {
      setSaving(true);
      await onSave(payload, tab);
      onClose();
    } catch (caught: any) {
      setError(caught?.message || 'Cập nhật không thành công.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={close}>
      <section
        className={'profile-modal register-modal' + (tutorEdit ? ' tutor-editor' : '')}
        role="dialog"
        aria-modal="true"
        aria-label={creating ? 'Thêm tài khoản' : 'Sửa thông tin'}
        onClick={event => event.stopPropagation()}
      >
        <div className="modal-header">
          <div>
            <p className="eyebrow">{creating ? 'ĐĂNG KÝ TÀI KHOẢN' : 'CHỈNH SỬA THÔNG TIN'}</p>
            <h2>
              {creating
                ? profile.role === 'tutor'
                  ? 'Thêm gia sư'
                  : 'Thêm người dùng'
                : profile.displayName}
            </h2>
          </div>
          <button className="icon-button modal-close" disabled={saving || !!readingFiles} onClick={close}>
            <X size={20} />
          </button>
        </div>
        {tutorEdit && <TutorTabs tab={tab} select={setTab} />}
        <form className="register-form" noValidate={tutorEdit} onSubmit={handleSubmit}>
          <div key={tab} className="edit-content" id={tutorEdit ? 'edit-panel' : undefined}
            role={tutorEdit ? 'tabpanel' : undefined} aria-labelledby={tutorEdit ? 'edit-'+tab : undefined}>
          {tab === 'personal' && <div className="form-grid">
            {editingStaff && <StaffRolePicker value={staffRole} onChange={setStaffRole} />}
            <label className="field">
              <span>Họ và tên *</span>
              <input
                required
                value={form.displayName}
                onChange={event => updateField('displayName', event.target.value)}
              />
            </label>
            <label className="field">
              <span>Email{creating ? ' *' : ''}</span>
              <input
                type="email"
                required={creating}
                value={form.email}
                disabled={!creating}
                onChange={event => updateField('email', event.target.value)}
              />
            </label>
            {creating && (
              <>
                {(['password', 'confirmPassword'] as const).map(key => (
                  <label className="field" key={key}>
                    <span>{key === 'password' ? 'Mật khẩu *' : 'Nhập lại mật khẩu *'}</span>
                    <div className="password-wrap">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="new-password"
                        required
                        minLength={8}
                        value={form[key]}
                        onChange={event => updateField(key, event.target.value)}
                      />
                      <button
                        type="button"
                        className="password-toggle"
                        aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                        onClick={() => setShowPassword(value => !value)}
                      >
                        {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                      </button>
                    </div>
                  </label>
                ))}
              </>
            )}
            <label className="field">
              <span>Số điện thoại{creating ? ' *' : ''}</span>
              <input
                type="tel"
                required={creating}
                value={form.phoneNumber}
                onChange={event => updateField('phoneNumber', event.target.value)}
              />
            </label>
            <label className="field">
              <span>Ngày sinh</span>
              <input
                type="date"
                lang="vi"
                max={new Date().toLocaleDateString('en-CA')}
                value={form.dateOfBirth}
                onChange={event => updateField('dateOfBirth', event.target.value)}
              />
            </label>
            <label className="field">
              <span>Tuổi</span>
              <input readOnly value={ageFromBirthDate(form.dateOfBirth) ?? ''} placeholder="Tự tính theo ngày sinh" />
            </label>
            {tutorEdit && <TutorFields tab={tab} form={form} update={updateTutor} />}
            <div className="field field-full">
              <span>Địa chỉ</span>
              <AddressSelector value={address} onChange={setAddress} />
            </div>
          </div>}
          {tutorEdit && tab !== 'personal' && tab !== 'docs' && <div className="form-grid">
            <TutorFields tab={tab} form={form} update={updateTutor} />
          </div>}
          {creating && profile.role === 'tutor' && (
            <div className="form-grid">
              {(['subjects', 'grades'] as const).map(key => (
                <fieldset className="teaching-options" key={key}>
                  <legend>
                    {key === 'subjects' ? 'Môn dạy' : 'Lớp dạy'}
                    {creating ? ' *' : ''}
                  </legend>
                  <small>Chọn một hoặc nhiều {key === 'subjects' ? 'môn học' : 'lớp học'}</small>
                  <div className="teaching-choices">
                    {[
                      ...new Set([...(key === 'subjects' ? SUBJECT_OPTIONS : GRADE_OPTIONS), ...form[key]]),
                    ].map(option => (
                      <label
                        className={`teaching-choice${form[key].includes(option) ? ' selected' : ''}`}
                        key={option}
                      >
                        <input
                          type="checkbox"
                          checked={form[key].includes(option)}
                          onChange={event =>
                            updateField(
                              key,
                              event.target.checked
                                ? [...form[key], option]
                                : form[key].filter(value => value !== option),
                            )
                          }
                        />
                        <span>{option === 'Anh văn' ? 'Anh' : option}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>
              ))}
              {(['experience', 'bio'] as const).map((key, i) => (
                <label className="field" key={key}>
                  <span>{['Kinh nghiệm', 'Giới thiệu'][i]}</span>
                  <textarea value={form[key]} onChange={event => updateField(key, event.target.value)} />
                </label>
              ))}
            </div>
          )}
          {(!tutorEdit || tab === 'docs') && (
            [
              'photoURL',
              'documentBase64',
              ...(profile.role === 'tutor' ? (['degreeImageBase64', 'certificateImageBase64'] as const) : []),
            ] as const
          ).map(key => (
            <div className="detail-section" key={key}>
              <span className="detail-label">
                {
                  {
                    photoURL: 'Ảnh đại diện',
                    documentBase64: 'Giấy tờ',
                    degreeImageBase64: 'Bằng cấp',
                    certificateImageBase64: 'Chứng chỉ',
                  }[key]
                }
              </span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                onChange={event => handleFile(key, event)}
              />
              {form[key] && (
                <img className="profile-document" src={imageSource(form[key])} alt="Ảnh đã chọn" />
              )}
            </div>
          ))}
          </div>
          {error && <div role="alert" className="error-banner form-error">{error}</div>}
          {creating && profile.role === 'tutor' && (
            <p className="muted">Gia sư được tạo tại đây sẽ được duyệt và có thể đăng nhập ngay.</p>
          )}
          <div className="modal-actions register-actions">
            <button type="button" className="view-button" disabled={saving || !!readingFiles} onClick={close}>
              Hủy
            </button>
            <button type="submit" className="primary compact" disabled={saving || !!readingFiles}>
              {readingFiles
                ? 'Đang đọc ảnh...'
                : saving
                ? 'Đang lưu...'
                : creating
                ? 'Tạo tài khoản'
                : 'Lưu thay đổi'}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
};

const RegisterStaffModal = ({
  onClose,
  onSubmit,
}: {
  onClose: () => void;
  onSubmit: (payload: {
    role: StaffRole;
    email: string;
    password: string;
    displayName: string;
    phoneNumber?: string;
    dateOfBirth?: string;
    age?: number;
    address?: string;
  }) => Promise<void>;
}) => {
  const [staffRole, setStaffRole] = useState<StaffRole>('admin');
  const [form, setForm] = useState({
    displayName: '',
    email: '',
    phoneNumber: '',
    password: '',
    confirmPassword: '',
    dateOfBirth: '',
    address: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [address, setAddress] = useState<AddressState>({ province: '', district: '', ward: '', detail: '' });

  const handleChange = (field: keyof typeof form, value: string) => {
    setForm(current => ({ ...current, [field]: value }));
    if (formError) setFormError('');
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmedName = form.displayName.trim();
    const trimmedEmail = form.email.trim();
    const addressText = toAddressText(address);

    if (!trimmedName || !trimmedEmail || !form.password || !form.confirmPassword) {
      setFormError('Vui lòng điền đầy đủ thông tin bắt buộc.');
      return;
    }
    if (form.password.length < 8) {
      setFormError('Mật khẩu phải có ít nhất 8 ký tự.');
      return;
    }
    if (form.password !== form.confirmPassword) {
      setFormError('Mật khẩu nhập lại không khớp.');
      return;
    }

    try {
      setSubmitting(true);
      await onSubmit({
        role: staffRole,
        displayName: trimmedName,
        email: trimmedEmail,
        password: form.password,
        phoneNumber: form.phoneNumber.trim() || undefined,
        dateOfBirth: form.dateOfBirth || undefined,
        address: addressText === 'Chưa cập nhật' ? undefined : addressText,
      });
      onClose();
    } catch (caught: any) {
      setFormError(caught?.message || 'Không thể tạo tài khoản quản trị.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <section className="profile-modal register-modal" onClick={event => event.stopPropagation()}>
        <div className="modal-header">
          <div>
            <p className="eyebrow">ĐĂNG KÝ TÀI KHOẢN</p>
            <h2>Thêm tài khoản quản trị</h2>
          </div>
          <button className="icon-button modal-close" onClick={onClose}>
            <X size={20} />
          </button>
        </div>
        <form className="register-form" onSubmit={handleSubmit}>
          <div className="form-grid">
            <StaffRolePicker value={staffRole} onChange={setStaffRole} />
            <label className="field">
              <span>Họ và tên</span>
              <input
                value={form.displayName}
                onChange={event => handleChange('displayName', event.target.value)}
                placeholder="Nhập họ tên"
              />
            </label>
            <label className="field">
              <span>Email</span>
              <input
                type="email"
                value={form.email}
                onChange={event => handleChange('email', event.target.value)}
                placeholder="name@example.com"
              />
            </label>
            <label className="field">
              <span>Số điện thoại</span>
              <input
                type="tel"
                autoComplete="tel"
                value={form.phoneNumber}
                onChange={event => handleChange('phoneNumber', event.target.value)}
                placeholder="0912 345 678"
              />
            </label>
            <label className="field">
              <span>Ngày sinh</span>
              <input
                type="date"
                lang="vi"
                max={new Date().toLocaleDateString('en-CA')}
                value={form.dateOfBirth}
                onChange={event => handleChange('dateOfBirth', event.target.value)}
              />
            </label>
            <label className="field">
              <span>Tuổi</span>
              <input readOnly value={ageFromBirthDate(form.dateOfBirth) ?? ''} placeholder="Tự tính theo ngày sinh" />
            </label>
            <label className="field">
              <span>Mật khẩu</span>
              <div className="password-wrap">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={form.password}
                  onChange={event => handleChange('password', event.target.value)}
                  placeholder="Ít nhất 8 ký tự"
                />
                <button
                  type="button"
                  className="password-toggle"
                  aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                  onClick={() => setShowPassword(value => !value)}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </label>
            <label className="field">
              <span>Nhập lại mật khẩu</span>
              <div className="password-wrap">
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  value={form.confirmPassword}
                  onChange={event => handleChange('confirmPassword', event.target.value)}
                  placeholder="Nhập lại mật khẩu"
                />
                <button
                  type="button"
                  className="password-toggle"
                  aria-label={showConfirmPassword ? 'Ẩn mật khẩu nhập lại' : 'Hiện mật khẩu nhập lại'}
                  onClick={() => setShowConfirmPassword(value => !value)}
                >
                  {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </label>
            <div className="field field-full">
              <span>Địa chỉ</span>
              <AddressSelector value={address} onChange={setAddress} />
            </div>
          </div>
          {formError && <div className="error-banner form-error">{formError}</div>}
          <div className="modal-actions register-actions">
            <button type="button" className="view-button" onClick={onClose}>
              Hủy
            </button>
            <button type="submit" className="primary compact" disabled={submitting}>
              {submitting ? 'Đang lưu...' : 'Tạo tài khoản'}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
};

const pages = {
  review: {
    icon: ClipboardCheck,
    label: 'Duyệt hồ sơ',
    title: 'Duyệt hồ sơ gia sư',
    hint: 'Kiểm tra thông tin và giấy tờ trước khi duyệt.',
  },
  parents: {
    icon: Users,
    label: 'Người dùng',
    title: 'Quản lý người dùng',
    hint: 'Tra cứu tài khoản của học sinh và phụ huynh.',
  },
  tutors: {
    icon: GraduationCap,
    label: 'Gia sư',
    title: 'Quản lý gia sư',
    hint: 'Theo dõi hồ sơ, môn dạy và trạng thái tài khoản.',
  },
  jobs: {
    icon: BriefcaseBusiness,
    label: 'Bài đăng tìm gia sư',
    title: 'Bài đăng tìm gia sư',
    hint: 'Tìm các lớp cần hỗ trợ và đề xuất gia sư phù hợp.',
  },
  contracts: {
    icon: Files,
    label: 'Gói học và hợp đồng',
    title: 'Gói học và hợp đồng',
    hint: 'Theo dõi thanh toán, buổi học và lý do từ chối.',
  },
  operations: {
    icon: BookOpen,
    label: 'Theo dõi học tập',
    title: 'Theo dõi học tập',
    hint: 'Kiểm tra lịch học, tiến độ và nhật ký lớp.',
  },
  wallet:{icon:WalletCards,label:'Giao dịch & hoàn tiền',title:'Giao dịch và hoàn tiền',hint:'Kiểm tra dòng tiền, duyệt yêu cầu và đối soát ZaloPay Sandbox.'},
  rankings: {icon:Trophy,label:'Thống kê & xếp hạng',title:'Thống kê & xếp hạng',hint:'Theo dõi lượt đặt gia sư, chi tiêu và các đơn chưa thanh toán.'},
  revenue: {
    icon: ChartNoAxesCombined,
    label: 'Doanh thu',
    title: 'Doanh thu',
    hint: 'Theo dõi doanh số trung tâm và tỷ trọng theo gia sư.',
  },
  staff: {
    icon: ShieldCheck,
    label: 'Quản trị viên',
    title: 'Quản trị viên',
    hint: 'Quản lý tài khoản và phân quyền cho nhân viên, admin.',
  },
};
type Page = keyof typeof pages;
const groups: { title: string; items: Page[]; restricted?: boolean }[] = [
  { title: 'Tài khoản', items: ['review', 'parents', 'tutors'] },
  { title: 'Vận hành', items: ['jobs', 'contracts', 'operations'] },
  { title: 'Trung tâm', items: ['rankings','wallet','revenue', 'staff'], restricted: true },
];
const summaries = [
  { key: 'all', label: 'Tất cả', icon: Users },
  { key: 'pending', label: 'Chờ duyệt', icon: Clock3 },
  { key: 'active', label: 'Hoạt động', icon: CircleCheck },
  { key: 'rejected', label: 'Bị từ chối', icon: CircleX },
  { key: 'locked', label: 'Đã khóa', icon: LockKeyhole },
];
const pageSize = 12;
const initials = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .slice(-2)
    .map(word => word.charAt(0))
    .join('')
    .toUpperCase();

const AdminDashboard = ({ user, role }: Props) => {
  const [tab, setTab] = useState<Page>('review');
  const [tutors, setTutors] = useState<Tutor[]>([]);
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const canFinance = role === 'super_admin' || role === 'finance_admin';
  const [staff, setStaff] = useState<StaffAdmin[]>([]);
  const [selectedProfile, setSelectedProfile] = useState<Profile | null>(null);
  const [editingProfile, setEditingProfile] = useState<Profile | null>(null);
  const [editingTab, setEditingTab] = useState('personal');
  const [query, setQuery] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  useEffect(() => {
    setMenuOpen(false);
  }, [tab]);
  const [statusFilter, setStatusFilter] = useState('pending');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [registerOpen, setRegisterOpen] = useState(false);
  const [creatingRole, setCreatingRole] = useState<'user' | 'tutor' | null>(null);

  const activePage = useRef(tab);
  const revision = useRef(0);
  const load = async () => {
    if (tab !== activePage.current) return;
    const request = ++revision.current;
    setLoading(true);
    setError('');
    try {
      if (tab === 'review' || tab === 'parents' || tab === 'tutors') {
        const result = await listUsers(tab === 'parents' ? 'user' : 'tutor');
        if (request === revision.current) (tab === 'review' ? setTutors : setUsers)(result);
      } else if (tab === 'staff' && role === 'super_admin') {
        const result = await listStaff();
        if (request === revision.current) setStaff(result);
      }
    } catch (caught: any) {
      if (request === revision.current) setError(caught.message);
    } finally {
      if (request === revision.current) setLoading(false);
    }
  };
  useEffect(() => {
    void load();
    return () => {
      revision.current++;
    };
  }, [tab, role]);

  const review = async (tutor: Tutor, status: 'approved' | 'rejected') => {
    const reason =
      status === 'rejected' ? window.prompt('Nhập lý do từ chối để gia sư sửa và gửi lại hồ sơ:') : undefined;
    if (status === 'rejected' && !reason?.trim()) return;
    try {
      await updateTutorStatus(tutor.id, status, reason || undefined);
      await load();
    } catch (caught: any) {
      setError(caught.message);
    }
  };

  const toggleStatus = async (item: ManagedUser) => {
    const status = getAccountLabel(item) === 'locked' ? 'active' : 'locked';
    try {
      await updateUserStatus(item.id, status);
      await load();
    } catch (caught: any) {
      setError(caught.message);
    }
  };

  const addStaff = async (payload: {
    role: StaffRole;
    email: string;
    password: string;
    displayName: string;
    phoneNumber?: string;
    dateOfBirth?: string;
    age?: number;
    address?: string;
  }) => {
    try {
      await createStaff({
        ...payload,
        dateOfBirth: payload.dateOfBirth,
        address: payload.address,
      });
      await load();
    } catch (caught: any) {
      setError(caught.message);
      throw caught;
    }
  };

  const saveProfile = async (item: Profile, payload: Record<string, any>) => {
    if (item.role === 'tutor' || item.role === 'user') {
      const role = item.role === 'tutor' || item.approvalStatus !== undefined ? 'tutor' : 'user';
      const updated = await updateUserProfile(role, item.id, payload);
      setUsers(current =>
        current.map(userItem => (userItem.id === item.id ? { ...userItem, ...updated } : userItem)),
      );
      setTutors(current => current.map(tutor => (tutor.id === item.id ? { ...tutor, ...updated } : tutor)));
      setSelectedProfile({ ...item, ...updated });
      return;
    }

    const updated = await updateStaff(item.id, payload);
    setStaff(current =>
      current.map(staffItem => (staffItem.id === item.id ? { ...staffItem, ...updated } : staffItem)),
    );
    setSelectedProfile(updated);
  };

  const matchesSearch = (item: Profile) => {
    const term = normalizeSearch(query);
    return (
      normalizeSearch(
        `${item.displayName} ${item.email} ${item.phoneNumber || ''} ${item.subjects?.join(' ') || ''} ${
          item.grades?.join(' ') || ''
        }`,
      ).includes(term) ||
      (!!term &&
        /^[+\d\s().-]+$/.test(term) &&
        !!item.phoneNumber &&
        item.phoneNumber.replace(/\D/g, '').includes(term.replace(/\D/g, '')))
    );
  };
  const matchesFilter = (item: Profile) =>
    matchesSearch(item) && (statusFilter === 'all' || getAccountLabel(item) === statusFilter);
  const accounts = ['review', 'parents', 'tutors', 'staff'].includes(tab);
  const reviewTab = tab === 'review';
  const hasTutorStatus = reviewTab || tab === 'tutors';
  const records = reviewTab ? tutors : tab === 'staff' ? staff : users;
  const filtered = records.filter(matchesFilter);
  const [page, setPage] = useState(1);
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const current = Math.min(page, totalPages);
  const offset = (current - 1) * pageSize;
  const rows = filtered.slice(offset, offset + pageSize);
  const counts = records.reduce<Record<string, number>>(
    (result, item) => {
      const status = getAccountLabel(item);
      result[status] = (result[status] || 0) + 1;
      return result;
    },
    { all: records.length },
  );
  const chooseStatus = (value: string) => {
    setPage(1);
    setStatusFilter(value);
  };
  const changePage = (key: Page) => {
    setMenuOpen(false);
    if (key === tab) return;
    activePage.current = key;
    setQuery('');
    chooseStatus(key === 'review' ? 'pending' : 'all');
    setError('');
    setLoading(true);
    setUsers([]);
    setStaff([]);
    setTab(key);
    window.scrollTo(0, 0);
  };
  const [changingStaff, setChangingStaff] = useState<string | null>(null);
  const toggleStaff = async (item: Profile) => {
    const disabled = getAccountLabel(item) !== 'locked';
    const action = disabled ? 'Khóa' : 'Mở khóa';
    if (changingStaff || !window.confirm(`${action} tài khoản ${item.email}? ${disabled ? 'Tài khoản sẽ mất quyền truy cập. Hồ sơ và lịch sử vẫn được giữ lại.' : 'Tài khoản sẽ được sử dụng lại với vai trò ' + staffLabel(item.role) + '.'}`)) return;
    setChangingStaff(item.id);
    setError('');
    try {
      const updated = await updateStaff(item.id, { disabled });
      setStaff(items => items.map(value => value.id === item.id ? updated : value));
    } catch (caught: any) {
      setError(caught.message || 'Không thể cập nhật trạng thái tài khoản.');
    } finally {
      setChangingStaff(null);
    }
  };
  return (
    <div className="app-shell">
      <aside className={`sidebar ${menuOpen ? 'menu-open' : ''}`}>
        <div className="logo">
          <img src="/tutorconnect-logo.svg" alt="" width="40" height="40" />
          <div>
            TutorConnect<small>Trang quản trị</small>
          </div>
        </div>
        <button
          type="button"
          className="mobile-menu-toggle"
          aria-label={menuOpen ? 'Đóng menu quản trị' : 'Mở menu quản trị'}
          aria-expanded={menuOpen}
          aria-controls="admin-navigation"
          onClick={() => setMenuOpen(value => !value)}
        >
          {menuOpen ? <X size={20} /> : <Menu size={20} />}Danh mục
        </button>
        <nav id="admin-navigation" aria-label="Menu quản trị">
          {groups
            .filter(group => !group.restricted || canFinance)
            .map(group => (
              <div key={group.title} className="nav-group">
                <div className="nav-label">{group.title}</div>
                {group.items.filter(key => key !== 'staff' || role === 'super_admin').map(key => {
                  const { icon: Icon, label } = pages[key];
                  return (
                    <button
                      type="button"
                      key={key}
                      aria-current={key === tab ? 'page' : undefined}
                      className={key === tab ? 'active' : ''}
                      onClick={() => changePage(key)}
                    >
                      <Icon size={18} aria-hidden="true" />
                      {label}
                    </button>
                  );
                })}
              </div>
            ))}
        </nav>
        <div className="sidebar-footer">
          <div className="avatar">{user.email?.[0].toUpperCase()}</div>
          <div>
            <strong title={user.email || ''}>{user.email}</strong>
            <small>{role === 'super_admin' ? 'Quản trị cấp cao' : staffLabel(role)}</small>
          </div>
          <button
            aria-label="Đăng xuất"
            title="Đăng xuất"
            className="icon-button"
            onClick={() => signOut(auth)}
          >
            <LogOut size={17} />
          </button>
        </div>
      </aside>
      <main className="content">
        <header className="winter-banner">
          <div>
            <p className="eyebrow">
              <Snowflake size={15} />{' '}
              {new Date().toLocaleDateString('vi-VN', {
                weekday: 'long',
                day: 'numeric',
                month: 'long',
                year: 'numeric',
                timeZone: 'Asia/Ho_Chi_Minh',
              })}
            </p>
            <h1>{pages[tab].title}</h1>
            <p className="muted">{pages[tab].hint}</p>
          </div>
          <WinterCampus />
        </header>
        {error && (
          <div role="alert" className="error-banner">
            {error}
          </div>
        )}
        {accounts && (
          <>
            <section className="status-grid" aria-label="Lọc nhanh theo trạng thái">
              {summaries
                .filter(({ key }) =>
                  hasTutorStatus ? key !== 'locked' : !['pending', 'rejected'].includes(key),
                )
                .map(({ key, label, icon: Icon }) => (
                  <button
                    key={key}
                    className={`status-tile is-${key}`}
                    aria-pressed={statusFilter === key}
                    onClick={() => chooseStatus(key)}
                  >
                    <span>
                      <Icon size={21} />
                    </span>
                    <div>
                      {label}
                      <strong>{loading || error ? '—' : counts[key] || 0}</strong>
                    </div>
                  </button>
                ))}
            </section>
            <section className="account-panel" aria-label="Danh sách tài khoản">
              <ManagementFilters
                query={query}
                onQuery={value => {
                  setQuery(value);
                  setPage(1);
                }}
                placeholder={
                  hasTutorStatus
                    ? 'Tìm tên, email, SĐT hoặc môn dạy'
                    : 'Tìm theo tên, email hoặc số điện thoại'
                }
                loading={loading}
                onRefresh={load}
                count={filtered.length}
                total={records.length}
                active={!!query || statusFilter !== 'all'}
                onReset={() => {
                  setQuery('');
                  chooseStatus('all');
                }}
              >
                <select
                  aria-label="Lọc trạng thái tài khoản"
                  value={statusFilter}
                  onChange={e => chooseStatus(e.target.value)}
                >
                  <option value="all">Tất cả trạng thái</option>
                  {(hasTutorStatus
                    ? ['pending', 'active', 'draft', 'rejected', 'locked']
                    : ['active', 'locked']
                  ).map(status => (
                    <option key={status} value={status}>
                      {getStatusText(status)}
                    </option>
                  ))}
                </select>
                {(tab === 'parents' || tab === 'tutors') && (
                  <button
                    className="primary compact"
                    onClick={() => setCreatingRole(tab === 'parents' ? 'user' : 'tutor')}
                  >
                    <Plus size={16} />
                    {tab === 'parents' ? 'Thêm người dùng' : 'Thêm gia sư'}
                  </button>
                )}
                {tab === 'staff' && role === 'super_admin' && (
                  <button className="primary compact" onClick={() => setRegisterOpen(true)}>
                    <Plus size={16} />
                    Thêm tài khoản
                  </button>
                )}
              </ManagementFilters>
              <div className="table-wrap" aria-busy={loading}>
                <table>
                  <thead>
                    <tr>
                      <th>{reviewTab ? 'Ứng viên' : 'Tài khoản'}</th>
                      <th>{hasTutorStatus ? 'Môn và khối lớp' : 'Số điện thoại'}</th>
                      {tab === 'staff' && <th>Vai trò</th>}
                      <th>Trạng thái</th>
                      <th>Thao tác</th>
                    </tr>
                  </thead>
                  <tbody>
                    {loading || !rows.length ? (
                      <tr>
                        <td colSpan={tab === 'staff' ? 5 : 4} className="empty">
                          {loading
                            ? 'Đang tải dữ liệu…'
                            : error
                            ? 'Không thể tải danh sách. Hãy thử làm mới.'
                            : statusFilter === 'pending' && !query
                            ? 'Không có hồ sơ chờ duyệt.'
                            : 'Không tìm thấy tài khoản phù hợp.'}
                        </td>
                      </tr>
                    ) : (
                      rows.map(item => {
                        const status = getAccountLabel(item);
                        return (
                          <tr key={item.id}>
                            <td data-label={reviewTab ? 'Ứng viên' : 'Tài khoản'}>
                              <div className="person">
                                <PersonAvatar person={item} />
                                <div>
                                  <strong>{item.displayName || 'Chưa cập nhật'}</strong>
                                  <small>{item.email}</small>
                                </div>
                              </div>
                            </td>
                            <td data-label={hasTutorStatus ? 'Môn và khối lớp' : 'Số điện thoại'}>
                              {hasTutorStatus ? (
                                <>
                                  {item.subjects?.join(' · ') || 'Chưa cập nhật'}
                                  {!!item.grades?.length && <small>{item.grades.join(', ')}</small>}
                                </>
                              ) : (
                                item.phoneNumber || 'Chưa cập nhật'
                              )}
                            </td>
                            {tab === 'staff' && <td data-label="Vai trò">
                              <span className={'staff-pill ' + item.role}>{staffLabel(item.role)}</span>
                            </td>}
                            <td data-label="Trạng thái">
                              <span className={`badge ${status}`}>{getStatusText(status)}</span>
                            </td>
                            <td data-label="Thao tác">
                              <div className="table-actions">
                                <button className="view-button" onClick={() => {setEditingTab('personal'); setSelectedProfile(item);}}>
                                  <Eye size={15} />
                                  Chi tiết
                                </button>
                                {reviewTab ? (
                                  <>
                                    <button
                                      disabled={!['pending', 'rejected'].includes(status)}
                                      className="approve"
                                      onClick={() => review(item, 'approved')}
                                    >
                                      <Check size={15} />
                                      Duyệt
                                    </button>
                                    <button
                                      disabled={!['pending', 'active'].includes(status)}
                                      className="reject"
                                      onClick={() => review(item, 'rejected')}
                                    >
                                      Từ chối
                                    </button>
                                  </>
                                ) : tab === 'staff' ? (
                                  role === 'super_admin' && (
                                    <button
                                      disabled={changingStaff !== null}
                                      className={status === 'locked' ? 'approve' : 'reject'}
                                      onClick={() => toggleStaff(item)}
                                    >
                                      {changingStaff === item.id ? 'Đang lưu…' : status === 'locked' ? 'Mở khóa' : 'Khóa'}
                                    </button>
                                  )
                                ) : (
                                  <button
                                    className={status === 'locked' ? 'approve' : 'reject'}
                                    onClick={() => toggleStatus(item)}
                                  >
                                    {status === 'locked' ? 'Mở khóa' : 'Khóa'}
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
              {totalPages > 1 && !loading && (
                <div className="pager">
                  <span>
                    {offset + 1}–{offset + rows.length} / {filtered.length}
                  </span>
                  <button
                    aria-label="Trang trước"
                    disabled={current === 1}
                    onClick={() => setPage(current - 1)}
                  >
                    <ChevronLeft size={16} />
                  </button>
                  Trang {current} / {totalPages}
                  <button
                    aria-label="Trang sau"
                    disabled={current === totalPages}
                    onClick={() => setPage(current + 1)}
                  >
                    <ChevronRight size={16} />
                  </button>
                </div>
              )}
            </section>
          </>
        )}
        {tab === 'wallet' && canFinance && <WalletDashboard/>}
        {tab === 'rankings' && canFinance && <Rankings />}
        {tab === 'revenue' && canFinance && <RevenueDashboard />}
        {tab === 'jobs' && <JobManagement />}
        {tab === 'contracts' && <ContractManagement />}
        {tab === 'operations' && <LearningOperations />}
      </main>
      {selectedProfile && (
        <AccountDetails
          initialTab={editingTab}
          imageSource={imageSource}
          initials={initials(selectedProfile.displayName || selectedProfile.email || "?")}
          status={getAccountLabel(selectedProfile)}
          statusText={getStatusText(getAccountLabel(selectedProfile)) ?? 'Chưa xác định'}
          address={toAddressText(profileAddress(selectedProfile))}
          birthday={formatDate(selectedProfile.dateOfBirth)}
          profile={selectedProfile}
          onClose={() => setSelectedProfile(null)}
          onEdit={tab => {
            setEditingTab(tab);
            setEditingProfile(selectedProfile);
            setSelectedProfile(null);
          }}
        />
      )}
      {editingProfile && (
        <EditProfileModal
          profile={editingProfile}
          initialTab={editingTab}
          onClose={() => setEditingProfile(null)}
          onSave={async (payload, tab) => {
            setEditingTab(tab);
            await saveProfile(editingProfile, payload);
            setEditingProfile(null);
            await load();
          }}
        />
      )}
      {registerOpen && <RegisterStaffModal onClose={() => setRegisterOpen(false)} onSubmit={addStaff} />}
      {creatingRole && (
        <EditProfileModal
          creating
          profile={{ id: '', displayName: '', email: '', role: creatingRole }}
          onClose={() => setCreatingRole(null)}
          onSave={async payload => {
            const created = await createUser(creatingRole, {
              ...payload,
              displayName: payload.displayName,
              email: payload.email,
              password: payload.password,
            });
            setQuery('');
            chooseStatus('all');
            setUsers(current => [created, ...current]);
            setEditingTab('personal');
            setSelectedProfile(created);
          }}
        />
      )}
    </div>
  );
};

export default AdminDashboard;

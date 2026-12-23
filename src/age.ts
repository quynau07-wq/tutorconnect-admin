// Ngày sinh là ngày theo lịch, không chuyển đổi múi giờ của giá trị nhập.
export function ageFromBirthDate(birth?: string | null, now = new Date()): number | undefined {
  if (!birth || !/^\d{4}-\d{2}-\d{2}$/.test(birth)) return;
  const date = new Date(birth + 'T00:00:00Z');
  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== birth) return;
  const today = new Date(now.getTime() + 7 * 3600000).toISOString().slice(0, 10);
  if (birth > today) return;
  return Number(today.slice(0, 4)) - date.getUTCFullYear() - Number(today.slice(5) < birth.slice(5));
}

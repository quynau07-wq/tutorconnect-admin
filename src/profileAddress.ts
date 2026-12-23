import divisions from './data/vietnam-divisions.json';

export type AddressState = { province: string; district: string; ward: string; detail: string };
type AddressSource = {
  address?: string | AddressState | null;
  province?: string;
  district?: string;
  ward?: string;
};

const normalize = (name = '') => name.normalize('NFC').toLowerCase().trim()
  .replace(/[–—-]/g, ' ').replace(/\s+/g, ' ');

function findName<T extends {name: string}>(options: T[], name: string | undefined, prefix: RegExp) {
  if (!name) return;
  const key = normalize(name);
  const exact = options.find(option => normalize(option.name) === key);
  if (exact) return exact;
  const matches = options.filter(option => normalize(option.name).replace(prefix, '') === key.replace(prefix, ''));
  return matches.length === 1 ? matches[0] : undefined;
}

export function profileAddress(profile: AddressSource): AddressState {
  const raw = profile.address;
  const fields = raw && typeof raw === 'object' ? raw : profile;
  const text = typeof raw === 'string' ? raw : raw?.detail || '';
  const parts = text.split(',').map(part => part.trim()).filter(Boolean);
  const provincePrefix = /^(?:thành phố|tp\.?|tỉnh)\s+/;
  const wardPrefix = /^(?:phường|p\.?|xã|đặc khu|khu vực)\s+/;
  const suffix = findName(divisions, parts.at(-1), provincePrefix);
  const province = suffix || findName(divisions, fields.province, provincePrefix);
  if (!province) return {province:'', ward:'', district:'', detail:[text, fields.ward, fields.district, fields.province].filter(Boolean).join(', ')};
  if (suffix) parts.pop();
  const savedWard = findName(province.wards, fields.ward, wardPrefix);
  const last = parts.at(-1);
  const inlineWard = findName(province.wards, last, wardPrefix);
  // Older admin records stored a full address. The mobile form stores only the street.
  const embedded = inlineWard && (suffix || wardPrefix.test(normalize(last)));
  if (embedded) parts.pop();
  return {
    province: province.name,
    ward: (embedded ? inlineWard : savedWard)?.name || '',
    district: suffix && !embedded ? '' : fields.district || '',
    detail: parts.join(', '),
  };
}

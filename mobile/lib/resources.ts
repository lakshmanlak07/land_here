/**
 * University-specific and local resource links, built from what the student types (their university, its website, their city).
 * LandHere holds no per-university or per-city data, so nothing here is invented: each link is a web or map search
 * scoped to the student's own university site or city, or a national official finder.
 * Pure: checked by lib/checklists.check.ts.
 */
export type ResLink = { id: string; title: string; sub: string; url: string; icon: string };

/** "https://www.umass.edu/housing" or "UMASS.edu" → "umass.edu". Null unless it is a plain public hostname. */
export function siteHost(input: string): string | null {
  const h = input.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '').split(/[/?#]/)[0];
  return /^([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/.test(h) ? h : null;
}

const search = (q: string) => `https://duckduckgo.com/?q=${encodeURIComponent(q)}`;
const map = (q: string) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;

const UNI_TOPICS: [id: string, title: string, sub: string, query: string, icon: string][] = [
  ['iso', 'International student office', 'Visa, I-20, check-in, work permission', 'international student office', 'globe-outline'],
  ['housing', 'Housing', 'Campus rooms and off-campus help', 'student housing', 'home-outline'],
  ['health', 'Health centre and insurance', 'Student plan, waiver, immunization forms', 'student health insurance', 'medkit-outline'],
  ['billing', 'Tuition and billing', 'Bills, due dates, payment plans', 'student accounts tuition payment', 'card-outline'],
  ['orientation', 'Orientation', 'Dates and sign-up for new international students', 'international student orientation', 'flag-outline'],
  ['calendar', 'Academic calendar', 'Term dates, add/drop, exams, breaks', 'academic calendar', 'calendar-outline'],
  ['registrar', 'Registration', 'Enrollment times, holds, transcripts', 'registrar course registration', 'school-outline'],
  ['safety', 'Campus police and safety', 'Emergency number, safe rides, alerts', 'campus police emergency', 'shield-outline'],
  ['transport', 'Transportation', 'Bus pass, shuttles, parking', 'transportation bus shuttle', 'bus-outline'],
  ['jobs', 'On-campus jobs and careers', 'Student jobs, career centre', 'student employment career center', 'briefcase-outline'],
  ['it', 'IT help and free software', 'Email, Wi-Fi, two-factor login, licences', 'IT help student software', 'laptop-outline'],
  ['library', 'Library', 'Hours, databases, course textbooks', 'library', 'book-outline'],
  ['dining', 'Dining', 'Meal plans and dining halls', 'dining meal plan', 'restaurant-outline'],
  ['counseling', 'Counselling', 'Free, confidential support', 'counseling center', 'heart-outline'],
];

/** One search per topic, limited to the university's own website when the student gave it, else by its name. */
export function universityLinks(name: string, site: string): ResLink[] {
  const host = siteHost(site); const n = name.trim().slice(0, 120);
  if (!host && !n) return [];
  return UNI_TOPICS.map(([id, title, sub, q, icon]) => ({ id, title, sub, icon, url: search(host ? `site:${host} ${q}` : `"${n.replace(/"/g, '')}" ${q}`) }));
}

const LOCAL_TOPICS: [id: string, title: string, sub: string, query: string, icon: string][] = [
  ['grocery', 'Grocery stores', 'Everyday food shopping', 'grocery store', 'cart-outline'],
  ['intl-grocery', 'International groceries', 'Food from home', 'international grocery store', 'earth-outline'],
  ['pharmacy', 'Pharmacies', 'Prescriptions and basics', 'pharmacy', 'bandage-outline'],
  ['urgent', 'Urgent care', 'Non-emergency medical visits', 'urgent care', 'medkit-outline'],
  ['bank', 'Banks', 'Branches and ATMs', 'bank', 'cash-outline'],
  ['phone', 'Phone stores', 'SIM cards and plans', 'mobile phone store', 'phone-portrait-outline'],
  ['library', 'Public library', 'Free Wi-Fi, printing, quiet space', 'public library', 'library-outline'],
  ['thrift', 'Second-hand stores', 'Cheap furniture and kitchen items', 'thrift store', 'pricetag-outline'],
  ['laundry', 'Laundromats', 'If your building has no laundry', 'laundromat', 'water-outline'],
  ['transit', 'Bus and train stations', 'Local and intercity travel', 'bus station', 'train-outline'],
];

/** Map searches around the student's city. Empty until a city is given. */
export function localLinks(city: string): ResLink[] {
  const c = city.trim().slice(0, 80);
  return c ? LOCAL_TOPICS.map(([id, title, sub, q, icon]) => ({ id, title, sub, icon, url: map(`${q} near ${c}`) })) : [];
}

/** National official finders: they ask for a ZIP code or state on their own page. */
export const NATIONAL: ResLink[] = [
  { id: '211', title: '211: local help', sub: 'Food, housing and crisis services near you', url: 'https://www.211.org/', icon: 'call-outline' },
  { id: 'hrsa', title: 'Find a health centre', sub: 'Federally funded clinics (HRSA)', url: 'https://findahealthcenter.hrsa.gov/', icon: 'medical-outline' },
  { id: 'usps', title: 'Find a post office', sub: 'USPS locations and hours', url: 'https://tools.usps.com/find-location.htm', icon: 'mail-outline' },
  { id: 'dmv', title: 'Your state’s motor vehicle agency', sub: 'Driving licence and state ID (USA.gov)', url: 'https://www.usa.gov/state-motor-vehicle-services', icon: 'car-outline' },
  { id: 'ssa', title: 'Find a Social Security office', sub: 'Only once you have a job offer', url: 'https://secure.ssa.gov/ICON/main.jsp', icon: 'business-outline' },
];

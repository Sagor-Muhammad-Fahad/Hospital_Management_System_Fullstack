export interface PublicDepartment {
  departmentId: number;
  departmentName: string;
  description?: string;
  floorNumber?: number;
  headDoctorName?: string;
  isActive?: boolean;
}

export interface PublicDoctor {
  doctorId: number;
  doctorCode?: string;
  firstName: string;
  lastName: string;
  firstNameBangla?: string;
  lastNameBangla?: string;
  gender?: string | number;
  designation?: string;
  qualification?: string;
  departmentId: number;
  departmentName?: string;
  specialization?: string;
  yearsOfExperience?: number;
  govtHospitalAffiliation?: string;
  consultationFee: number;
  followUpFee?: number;
  phoneNumber?: string;
  email?: string;
  isAvailable?: boolean;
  profileImageUrl?: string;
  bmdcRegistrationNumber?: string;
}

export interface PublicSchedule {
  scheduleId: number;
  doctorId: number;
  dayOfWeek: string | number;
  startTime: string;
  endTime: string;
  maxAppointments: number;
  slotDurationMinutes?: number;
  roomNumber?: string;
  isActive?: boolean;
}

export interface PublicLabTest {
  labTestId: number;
  testCode: string;
  testName: string;
  category: string;
  sampleType?: string;
  price: number;
  turnaroundHours?: number;
  unit?: string;
  isActive?: boolean;
}

export interface GalleryItem {
  id: number;
  category: 'campus' | 'lab' | 'ot' | 'ward' | 'chamber';
  titleEn: string;
  titleBn: string;
  descEn: string;
  descBn: string;
  imageUrl: string;
  badgeEn: string;
  badgeBn: string;
}

export interface HealthTipItem {
  id: number;
  categoryEn: string;
  categoryBn: string;
  titleEn: string;
  titleBn: string;
  summaryEn: string;
  summaryBn: string;
  pointsEn: string[];
  pointsBn: string[];
  authorEn: string;
  authorBn: string;
  icon: string;
  color: string;
}

export interface HomeNavItem {
  id: string;
  en: string;
  bn: string;
  icon: string;
}

export interface BannerSlide {
  id: number;
  imageUrl: string;
  altEn: string;
  altBn: string;
  targetSection: string;
}

export interface HomeBridgeProps {
  lang: 'en' | 'bn';
  theme: 'light' | 'dark';
  isLoggedIn: boolean;
  isStaffUser: boolean;
  username: string;
  userEmail: string;
  userInitial: string;
  userRoleLabel: string;
  departments: PublicDepartment[];
  doctors: PublicDoctor[];
  labTests: PublicLabTest[];
  loadingData: boolean;
  onSetLang: (lang: 'en' | 'bn') => void;
  onToggleTheme: () => void;
  onNavigate: (url: string, queryParams?: Record<string, string | number>) => void;
  onLogout: () => void;
  onFetchSchedules: (doctorId: number) => Promise<PublicSchedule[]>;
  resolveDoctorAvatar: (doctor: PublicDoctor | null | undefined) => string;
  resolveDoctorFallback: (gender?: string | number | null) => string;
}

export const HOME_NAV_ITEMS: HomeNavItem[] = [
  { id: 'hero', en: 'Home', bn: 'হোম', icon: 'bi-house-door' },
  { id: 'about', en: 'About Us', bn: 'আমাদের কথা', icon: 'bi-info-circle' },
  { id: 'departments', en: 'Departments', bn: 'বিভাগসমূহ', icon: 'bi-building' },
  { id: 'doctors', en: 'Doctors', bn: 'চিকিৎসকগণ', icon: 'bi-person-badge' },
  { id: 'lab-tests', en: 'Lab Test Prices', bn: 'ল্যাব টেস্ট মূল্য', icon: 'bi-eyedropper' },
  { id: 'services', en: 'Services', bn: 'সেবাসমূহ', icon: 'bi-heart-pulse' },
  { id: 'gallery', en: 'Gallery', bn: 'ফটো গ্যালারি', icon: 'bi-images' },
  { id: 'health-tips', en: 'Health Tips', bn: 'স্বাস্থ্য টিপস', icon: 'bi-journal-medical' },
  { id: 'contact', en: 'Contact', bn: 'যোগাযোগ', icon: 'bi-telephone' },
];

export const PRIMARY_NAV_IDS = ['hero', 'about', 'departments', 'doctors', 'lab-tests', 'services'];
export const MORE_NAV_IDS = ['gallery', 'health-tips', 'contact'];

export const HERO_BANNER_SLIDES: BannerSlide[] = [
  {
    id: 1,
    imageUrl: '/images/01-medical-team-bangla.png',
    altEn: 'IsDBCare Hospital — Trusted Specialist Medical Team for You and Your Family',
    altBn: 'বিশেষজ্ঞ চিকিৎসায় আস্থার ঠিকানা — অভিজ্ঞ চিকিৎসকদের আন্তরিক সেবা আপনার ও পরিবারের সুস্থতায়',
    targetSection: 'doctors',
  },
  {
    id: 2,
    imageUrl: '/images/02-cardiology-bangla.png',
    altEn: 'IsDBCare Hospital — Dedicated Cardiology Diagnostics & Specialist Heart Care',
    altBn: 'আপনার হৃদয়ের যত্নে আমরা আছি পাশে — হৃদরোগের পরীক্ষা ও বিশেষজ্ঞ পরামর্শ সুস্থ জীবনের পথে একসাথে',
    targetSection: 'doctors',
  },
  {
    id: 3,
    imageUrl: '/images/03-emergency-care-bangla.png',
    altEn: 'IsDBCare Hospital — 24/7 Emergency & Ambulance Care When Every Second Counts',
    altBn: 'জরুরি মুহূর্তে যত্নই প্রথম — দ্রুত চিকিৎসা ও আন্তরিক সেবায় আপনার পাশে আমাদের টিম',
    targetSection: 'services',
  },
  {
    id: 4,
    imageUrl: '/images/04-child-care-bangla.png',
    altEn: 'IsDBCare Hospital — Compassionate Pediatric & Child Care Specialists',
    altBn: 'ছোট্ট হাসির যত্নে ভালোবাসার চিকিৎসা — শিশুর সুস্থ বেড়ে ওঠায় বিশেষজ্ঞ পরামর্শ ও আন্তরিক যত্ন',
    targetSection: 'doctors',
  },
  {
    id: 5,
    imageUrl: '/images/05-digital-hospital-bangla.png',
    altEn: 'IsDBCare Hospital — Modern Digital Healthcare & Easy Online Appointments',
    altBn: 'সহজ সেবায় সুস্থতার পথচলা — অ্যাপয়েন্টমেন্ট ও চিকিৎসার তথ্য এক জায়গায়, সহজ ব্যবস্থাপনায়',
    targetSection: 'services',
  },
];

export const GALLERY_ITEMS: GalleryItem[] = [
  {
    id: 1,
    category: 'campus',
    titleEn: 'Modern Hospital Reception & Lobby',
    titleBn: 'আধুনিক হাসপাতাল রিসেপশন ও লবি',
    descEn: 'Spacious, air-conditioned patient waiting lounge and 24/7 digital helpdesk.',
    descBn: 'প্রশস্ত শীতাতপ নিয়ন্ত্রিত ওয়েটিং লাউঞ্জ এবং ২৪/৭ ডিজিটাল হেল্পডেস্ক।',
    imageUrl: 'https://images.unsplash.com/photo-1586773860418-d37222d8fce3?auto=format&fit=crop&w=900&q=80',
    badgeEn: 'Main Campus',
    badgeBn: 'মূল ক্যাম্পাস',
  },
  {
    id: 2,
    category: 'lab',
    titleEn: 'Automated Pathology & Biochemistry Lab',
    titleBn: 'অটোমেটেড প্যাথলজি ও বায়োকেমিস্ট্রি ল্যাব',
    descEn: 'Equipped with fully automated analyzers for accurate & fast diagnostic reports.',
    descBn: 'দ্রুত ও নির্ভুল রিপোর্টের জন্য সম্পূর্ণ অটোমেটেড অ্যানালাইজার সমৃদ্ধ ল্যাব।',
    imageUrl: 'https://images.unsplash.com/photo-1579154204601-01588f351e67?auto=format&fit=crop&w=900&q=80',
    badgeEn: 'Diagnostics',
    badgeBn: 'ডায়াগনস্টিক ল্যাব',
  },
  {
    id: 3,
    category: 'ot',
    titleEn: 'Modular Operation Theater & ICU',
    titleBn: 'মডুলার অপারেশন থিয়েটার ও আইসিইউ',
    descEn: 'HEPA-filtered sterile operation theater with multi-parameter patient monitoring.',
    descBn: 'অত্যাধুনিক মনিটরিং ও জীবাণুমুক্ত পরিবেশে জটিল অস্ত্রোপচার ও আইসিইউ সেবা।',
    imageUrl: 'https://images.unsplash.com/photo-1516549655169-df83a0774514?auto=format&fit=crop&w=900&q=80',
    badgeEn: 'Critical Care',
    badgeBn: 'অপারেশন ও আইসিইউ',
  },
  {
    id: 4,
    category: 'lab',
    titleEn: 'Digital X-Ray, 4D Ultrasound & Imaging',
    titleBn: 'ডিজিটাল এক্স-রে ও ৪ডি আল্ট্রাসনোগ্রাফি',
    descEn: 'High-precision radiology and cardiac imaging operated by specialist radiologists.',
    descBn: 'বিশেষজ্ঞ রেডিওলজিস্টদের তত্ত্বাবধানে হাই-রেজোলিউশন ইমেজিং ও আল্ট্রাসনোগ্রাফি।',
    imageUrl: 'https://images.unsplash.com/photo-1530497610245-94d3c16cda28?auto=format&fit=crop&w=900&q=80',
    badgeEn: 'Radiology',
    badgeBn: 'রেডিওলজি',
  },
  {
    id: 5,
    category: 'ward',
    titleEn: 'Deluxe AC Cabins & Inpatient Wards',
    titleBn: 'ডিলাক্স এসি কেবিন ও আন্তঃবিভাগ ওয়ার্ড',
    descEn: 'Hygienic, comfortable private cabins and dedicated nursing care around the clock.',
    descBn: 'রোগীদের আরামদায়ক অবস্থান এবং সার্বক্ষণিক নার্সিং সেবায় সুসজ্জিত কেবিন ও ওয়ার্ড।',
    imageUrl: 'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?auto=format&fit=crop&w=900&q=80',
    badgeEn: 'Inpatient Care',
    badgeBn: 'কেবিন ও ওয়ার্ড',
  },
  {
    id: 6,
    category: 'chamber',
    titleEn: 'Specialist Consultant Chambers',
    titleBn: 'বিশেষজ্ঞ চিকিৎসকদের চেম্বার',
    descEn: 'Private, well-equipped consultation rooms for Professors & Specialist Doctors.',
    descBn: 'দেশের শীর্ষস্থানীয় প্রফেসর ও বিশেষজ্ঞ চিকিৎসকদের আধুনিক পরামর্শ চেম্বার।',
    imageUrl: 'https://images.unsplash.com/photo-1666214280557-f1b5022eb634?auto=format&fit=crop&w=900&q=80',
    badgeEn: 'OPD Chambers',
    badgeBn: 'ডাক্তার চেম্বার',
  },
];

export const HEALTH_TIPS: HealthTipItem[] = [
  {
    id: 1,
    categoryEn: 'Cardiology',
    categoryBn: 'হৃদরোগ ও রক্তচাপ',
    titleEn: '5 Daily Habits for a Healthy Heart & Normal Blood Pressure',
    titleBn: 'হৃদযন্ত্র সুস্থ ও রক্তচাপ নিয়ন্ত্রণে রাখার ৫টি জরুরি অভ্যাস',
    summaryEn: 'Simple lifestyle adjustments that reduce the risk of heart disease and stroke by up to 60%.',
    summaryBn: 'প্রতিদিনের কিছু সহজ অভ্যাস যা হৃদরোগ ও স্ট্রোকের ঝুঁকি অনেকাংশে কমিয়ে আনে।',
    pointsEn: [
      'Walk briskly for at least 30 minutes every day (5 days a week).',
      'Limit raw salt intake and avoid processed or deep-fried foods.',
      'Check blood pressure and fasting lipid profile every 6 months after age 35.',
      'Get 7–8 hours of uninterrupted sleep and manage daily stress.',
      'Seek immediate emergency care if you feel chest tightness or shortness of breath.',
    ],
    pointsBn: [
      'প্রতিদিন অন্তত ৩০ মিনিট দ্রুত হাঁটার অভ্যাস করুন।',
      'খাবারে অতিরিক্ত কাঁচা লবণ ও অতিরিক্ত তৈলাক্ত খাবার পরিহার করুন।',
      '৩৫ বছর বয়সের পর প্রতি ৬ মাস অন্তর রক্তচাপ ও লিপিড প্রোফাইল পরীক্ষা করুন।',
      'দৈনিক ৭-৮ ঘণ্টা পর্যাপ্ত ঘুমান এবং মানসিক চাপমুক্ত থাকার চেষ্টা করুন।',
      'বুকে চাপ বা শ্বাসকষ্ট অনুভূত হলে দেরি না করে দ্রুত জরুরি বিভাগে যোগাযোগ করুন।',
    ],
    authorEn: 'Department of Cardiology',
    authorBn: 'কার্ডিওলজি বিভাগ',
    icon: 'bi-heart-pulse-fill',
    color: 'danger',
  },
  {
    id: 2,
    categoryEn: 'Medicine & Diabetes',
    categoryBn: 'মেডিসিন ও ডায়াবেটিস',
    titleEn: 'Keeping Diabetes Under Control: Diet, HbA1c & Foot Care',
    titleBn: 'ডায়াবেটিস নিয়ন্ত্রণে খাবার, নিয়মিত পরীক্ষা ও পায়ের যত্ন',
    summaryEn: 'Uncontrolled blood sugar silently affects kidneys, eyes, and nerves—early monitoring is key.',
    summaryBn: 'অনিয়ন্ত্রিত ডায়াবেটিস কিডনি, চোখ ও স্নায়ুর ক্ষতি করে—নিয়মিত পরীক্ষা ও সচেতনতা জরুরি।',
    pointsEn: [
      'Monitor HbA1c every 3 months to track long-term glucose control.',
      'Fill half your plate with green vegetables and fiber-rich foods.',
      'Never skip prescribed insulin or oral diabetes medications.',
      'Inspect your feet daily for cuts or numbness and wear comfortable footwear.',
      'Perform yearly kidney (Creatinine) and eye retina checkups.',
    ],
    pointsBn: [
      'দীর্ঘমেয়াদী সুগার নিয়ন্ত্রণে আছে কিনা জানতে প্রতি ৩ মাস পরপর HbA1c পরীক্ষা করুন।',
      'খাবারের তালিকায় সবুজ শাকসবজি ও আঁশযুক্ত খাবারের পরিমাণ বাড়ান।',
      'চিকিৎসকের পরামর্শ ছাড়া ডায়াবেটিসের ওষুধ বা ইনসুলিন বন্ধ করবেন না।',
      'প্রতিদিন পায়ের যত্ন নিন এবং যেকোনো ক্ষত দেখা দিলে দ্রুত ডাক্তারের পরামর্শ নিন।',
      'বছরে অন্তত একবার কিডনি (Serum Creatinine) ও চোখের পরীক্ষা করান।',
    ],
    authorEn: 'Department of Internal Medicine',
    authorBn: 'জেনারেল মেডিসিন বিভাগ',
    icon: 'bi-droplet-half',
    color: 'primary',
  },
  {
    id: 3,
    categoryEn: 'Maternal & Child Care',
    categoryBn: 'মা ও শিশু স্বাস্থ্য',
    titleEn: 'Essential Antenatal Checkups & Newborn Care Guidelines',
    titleBn: 'গর্ভকালীন চেকআপ এবং নবজাতক শিশুর সঠিক যত্ন ও টিকা',
    summaryEn: 'Regular checkups during pregnancy ensure safe motherhood and healthy fetal growth.',
    summaryBn: 'নিরাপদ মাতৃত্ব ও সুস্থ শিশুর জন্ম নিশ্চিত করতে নিয়মিত গর্ভকালীন চেকআপ অত্যন্ত গুরুত্বপূর্ণ।',
    pointsEn: [
      'Schedule at least 4 to 8 routine antenatal visits with a Gynecologist.',
      'Take prescribed iron, calcium, and folic acid supplements regularly.',
      'Ensure exclusive breastfeeding for the first 6 months of a baby’s life.',
      'Follow the EPI vaccination schedule strictly from birth.',
      'Consult a Pediatrician immediately if a newborn develops fever or poor feeding.',
    ],
    pointsBn: [
      'গর্ভাবস্থায় গাইনী বিশেষজ্ঞের তত্ত্বাবধানে নিয়মিত চেকআপ ও আল্ট্রাসনোগ্রাফি করান।',
      'চিকিৎসকের পরামর্শ অনুযায়ী আয়রন, ক্যালসিয়াম ও ফলিক অ্যাসিড গ্রহণ করুন।',
      'জন্মের পর প্রথম ৬ মাস শিশুকে শুধুমাত্র মায়ের দুধ পান করান।',
      'শিশুর জন্মের পর থেকেই নির্ধারিত সময়ে সকল টিকা নিশ্চিত করুন।',
      'নবজাতকের জ্বর, শ্বাসকষ্ট বা খাবার গ্রহণে অনীহা দেখা দিলে দ্রুত শিশু বিশেষজ্ঞ দেখান।',
    ],
    authorEn: 'Gynecology & Pediatrics Dept.',
    authorBn: 'গাইনী ও শিশু বিভাগ',
    icon: 'bi-person-hearts',
    color: 'purple',
  },
  {
    id: 4,
    categoryEn: 'Seasonal Fever & Dengue',
    categoryBn: 'ডেঙ্গু ও মৌসুমী জ্বর',
    titleEn: 'Warning Signs of Dengue Fever & When to Test CBC / NS1',
    titleBn: 'ডেঙ্গু জ্বরের লক্ষণ, সতর্কতা এবং কখন ল্যাব টেস্ট করাবেন',
    summaryEn: 'Early NS1 antigen and CBC platelet testing helps prevent severe dengue complications.',
    summaryBn: 'জ্বরের শুরুতেই NS1 এবং CBC পরীক্ষা ডেঙ্গুর জটিলতা প্রতিরোধে সবচেয়ে কার্যকর ভূমিকা রাখে।',
    pointsEn: [
      'Get a Dengue NS1 test within the first 1–3 days of high fever.',
      'Drink plenty of oral rehydration saline (ORS), coconut water, and fluids.',
      'Take only Paracetamol for fever—strictly avoid Aspirin or NSAID painkillers.',
      'Monitor CBC & Platelet count closely as advised by your physician.',
      'Watch for warning signs: severe abdominal pain, persistent vomiting, or gum bleeding.',
    ],
    pointsBn: [
      'উচ্চ জ্বরের প্রথম ১-৩ দিনের মধ্যে ডেঙ্গু NS1 এবং CBC পরীক্ষা করান।',
      'প্রচুর পরিমাণে ওরস্যালাইন, ডাবের পানি, ফলের রস ও তরল খাবার গ্রহণ করুন।',
      'জ্বরের জন্য শুধুমাত্র প্যারাসিটামল সেবন করুন—ডাক্তারের পরামর্শ ছাড়া কোনো ব্যথার ওষুধ খাবেন না।',
      'চিকিৎসকের পরামর্শ অনুযায়ী নিয়মিত প্লাটিলেট ও হিমাটোক্রিট (HCT) পরীক্ষা করুন।',
      'তীব্র পেট ব্যথা, বারবার বমি বা রক্তক্ষরণ দেখা দিলে দ্রুত হাসপাতালে ভর্তি হোন।',
    ],
    authorEn: 'Emergency & Diagnostic Unit',
    authorBn: 'জরুরি ও ডায়াগনস্টিক বিভাগ',
    icon: 'bi-thermometer-high',
    color: 'warning',
  },
];

export function formatDoctorName(d: PublicDoctor, isBn: boolean): string {
  if (isBn && (d.firstNameBangla || d.lastNameBangla)) {
    return `${d.firstNameBangla ?? ''} ${d.lastNameBangla ?? ''}`.replace(/\s*-\s*$/, '').trim();
  }
  const raw = `${d.firstName ?? ''} ${d.lastName ?? ''}`.replace(/\s*-\s*$/, '').trim();
  if (/^(prof\.?\s*dr\.?|dr\.?|professor|assoc\.?\s*prof\.?|asst\.?\s*prof\.?)/i.test(raw)) {
    return raw;
  }
  return `Dr. ${raw}`;
}

export function getDeptIcon(name?: string): string {
  const n = (name ?? '').toLowerCase();
  if (n.includes('cardio') || n.includes('heart')) return 'bi-heart-pulse-fill';
  if (n.includes('neuro') || n.includes('brain')) return 'bi-cpu-fill';
  if (n.includes('ortho') || n.includes('bone')) return 'bi-person-walking';
  if (n.includes('pedia') || n.includes('child')) return 'bi-emoji-smile-fill';
  if (n.includes('gynae') || n.includes('gyne') || n.includes('obstet')) return 'bi-person-hearts';
  if (n.includes('derma') || n.includes('skin')) return 'bi-stars';
  if (n.includes('ent') || n.includes('ear')) return 'bi-ear-fill';
  if (n.includes('eye') || n.includes('ophthal')) return 'bi-eye-fill';
  if (n.includes('dental') || n.includes('tooth')) return 'bi-bandaid-fill';
  if (n.includes('surg')) return 'bi-scissors';
  return 'bi-hospital-fill';
}

export function formatTime12h(t?: string): string {
  if (!t) return '';
  const parts = t.split(':');
  if (parts.length < 2) return t;
  let h = parseInt(parts[0], 10);
  const m = parts[1];
  const ampm = h >= 12 ? 'PM' : 'AM';
  h = h % 12 || 12;
  return `${h}:${m} ${ampm}`;
}

export function formatDayLabel(day: string | number, isBn: boolean): string {
  const daysEn = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const daysBn = ['রবিবার', 'সোমবার', 'মঙ্গলবার', 'বুধবার', 'বৃহস্পতিবার', 'শুক্রবার', 'শনিবার'];
  if (typeof day === 'number') {
    return isBn ? (daysBn[day] ?? String(day)) : (daysEn[day] ?? String(day));
  }
  const idx = daysEn.findIndex((d) => d.toLowerCase() === String(day).toLowerCase());
  if (idx >= 0) {
    return isBn ? daysBn[idx] : daysEn[idx];
  }
  return String(day);
}

export function formatCurrencyBdt(amount?: number | null): string {
  if (amount === null || amount === undefined || Number.isNaN(Number(amount))) return '0';
  return Math.round(Number(amount)).toLocaleString('en-US');
}

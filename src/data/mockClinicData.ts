import { Appointment, Doctor, Hospital, Slot } from '../types/clinic';

export const CLINIC_ASSETS = {
  heroAtrium: '/src/assets/images/docconnect_hero_atrium_1796799237172.jpg',
  diagnosticSuite: '/src/assets/images/clinic_diagnostic_suite_1796797308512.jpg',
};

export function getOffsetDateString(dayOffset: number): string {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  date.setDate(date.getDate() + dayOffset);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatSlotTime(isoTimestamp: string): string {
  const [, timePart = '09:00:00'] = isoTimestamp.split('T');
  const [hourStr, minuteStr] = timePart.split(':');
  const hour = Number(hourStr);
  const suffix = hour >= 12 ? 'PM' : 'AM';
  const hour12 = hour % 12 === 0 ? 12 : hour % 12;
  return `${String(hour12).padStart(2, '0')}:${minuteStr} ${suffix}`;
}

export function formatReadableDate(dateStr: string): string {
  const [year, month, day] = dateStr.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  return date.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

/**
 * Multi-Hospital Network: includes major medical centers alongside
 * local, community, and lesser-known neighborhood hospitals.
 */
export const INITIAL_HOSPITALS: Hospital[] = [
  {
    id: 'hosp-harmony',
    name: 'Harmony Medical Center',
    category: 'Medical Center',
    district: 'Downtown Plaza',
    address: '420 Meridian Medical Plaza, Suite 100',
    phone: '(555) 390-4400',
    isFeatured: true,
    description: 'Comprehensive diagnostic & multi-specialty outpatient flagship.',
  },
  {
    id: 'hosp-st-jude-local',
    name: 'St. Jude Community Clinic',
    category: 'Community Clinic',
    district: 'Eastside District',
    address: '88 Maplewood Ave, Eastside',
    phone: '(555) 214-7820',
    isFeatured: false,
    description: 'Accessible neighborhood care center known for low wait times and family medicine.',
  },
  {
    id: 'hosp-riverbend',
    name: 'Riverbend General Hospital',
    category: 'Regional Hospital',
    district: 'Riverside Valley',
    address: '1150 Riverbend Pkwy',
    phone: '(555) 608-1930',
    isFeatured: false,
    description: 'Mid-sized regional hospital serving Riverside communities with neurology & orthopedics.',
  },
  {
    id: 'hosp-cedar-grove',
    name: 'Cedar Grove Medical Annex',
    category: 'Community Clinic',
    district: 'Oakridge Suburb',
    address: '19 Cedar Grove Ln, Bldg B',
    phone: '(555) 741-5509',
    isFeatured: false,
    description: 'Independent neighborhood clinic focused on pediatrics, preventive care, and dermatology.',
  },
  {
    id: 'hosp-meadowbrook',
    name: 'Meadowbrook Cottage Hospital',
    category: 'Local Hospital',
    district: 'North Meadow',
    address: '302 Old Mill Rd',
    phone: '(555) 329-8840',
    isFeatured: false,
    description: 'Quiet 45-bed local hospital offering personalized cardiology and geriatric follow-ups.',
  },
  {
    id: 'hosp-silverline',
    name: 'Silverline Neuro & Spine Institute',
    category: 'Specialty Center',
    district: 'Midtown West',
    address: '710 Silverline Blvd, Floor 3',
    phone: '(555) 902-3115',
    isFeatured: false,
    description: 'Dedicated outpatient center for migraine care, spine rehab, and sports medicine.',
  },
];

/**
 * Hospital Staff Database Seed: doctors collection
 */
export const INITIAL_DOCTORS: Doctor[] = [
  {
    id: 'doc-1',
    hospital_id: 'hosp-harmony',
    name: 'Dr. Priya Nair',
    specialty: 'Cardiology',
    credentials: 'MD, FACC',
    bio: 'Non-invasive cardiologist specializing in preventive heart care, echocardiography, and hypertension management.',
    rating: 4.9,
    reviewCount: 218,
    experienceYears: 14,
    clinicWing: 'East Wing · Suite 204',
    consultationFee: 160,
    languages: ['English', 'Hindi'],
    avatarUrl: '/src/assets/images/doctor_cardiology_portrait_1796797309950.jpg',
    isActive: true,
  },
  {
    id: 'doc-2',
    hospital_id: 'hosp-cedar-grove',
    name: 'Dr. Kenji Tanaka',
    specialty: 'Pediatrics',
    credentials: 'MD, FAAP',
    bio: 'Board-certified neighborhood pediatrician focused on childhood wellness, developmental screening, and acute care.',
    rating: 4.9,
    reviewCount: 194,
    experienceYears: 11,
    clinicWing: 'Annex B · Suite 108',
    consultationFee: 110,
    languages: ['English', 'Japanese'],
    avatarUrl: '/src/assets/images/doctor_pediatrics_portrait_1796797309486.jpg',
    isActive: true,
  },
  {
    id: 'doc-3',
    hospital_id: 'hosp-silverline',
    name: 'Dr. Alisha Adebayo',
    specialty: 'Neurology',
    credentials: 'MD, PhD',
    bio: 'Clinical neurologist treating complex migraine disorders, sleep neurology, and peripheral nerve conditions.',
    rating: 4.8,
    reviewCount: 162,
    experienceYears: 16,
    clinicWing: 'Floor 3 · Suite 312',
    consultationFee: 175,
    languages: ['English', 'French'],
    avatarUrl: '/src/assets/images/doctor_neurology_portrait_1796797309220.jpg',
    isActive: true,
  },
  {
    id: 'doc-4',
    hospital_id: 'hosp-riverbend',
    name: 'Dr. Thomas Jensen',
    specialty: 'Orthopedics',
    credentials: 'MD, FAAOS',
    bio: 'Sports and joint specialist dedicated to arthroscopic rehabilitation, spine alignment, and mobility recovery.',
    rating: 4.8,
    reviewCount: 147,
    experienceYears: 13,
    clinicWing: 'South Annex · Suite 118',
    consultationFee: 145,
    languages: ['English', 'Danish'],
    avatarUrl: '/src/assets/images/doctor_orthopedics_portrait_1796797308802.jpg',
    isActive: true,
  },
  {
    id: 'doc-5',
    hospital_id: 'hosp-st-jude-local',
    name: 'Dr. Mateo Alvarez',
    specialty: 'General Medicine',
    credentials: 'MD, MPH',
    bio: 'Community primary care physician providing same-day chronic disease reviews, diabetes care, and preventive checkups.',
    rating: 4.9,
    reviewCount: 112,
    experienceYears: 9,
    clinicWing: 'Ground Floor · Room 4',
    consultationFee: 85,
    languages: ['English', 'Spanish'],
    avatarUrl: '',
    isActive: true,
  },
  {
    id: 'doc-6',
    hospital_id: 'hosp-meadowbrook',
    name: 'Dr. Claire Holloway',
    specialty: 'Cardiology',
    credentials: 'MD',
    bio: 'Local hospital cardiologist offering unhurried arrhythmia evaluations, ECG reviews, and senior heart health.',
    rating: 4.7,
    reviewCount: 89,
    experienceYears: 15,
    clinicWing: 'Cottage Wing · Room 12',
    consultationFee: 120,
    languages: ['English'],
    avatarUrl: '',
    isActive: true,
  },
  {
    id: 'doc-7',
    hospital_id: 'hosp-st-jude-local',
    name: 'Dr. Nadia Khatri',
    specialty: 'Dermatology',
    credentials: 'MD, FAAD',
    bio: 'Medical dermatologist diagnosing eczema, pediatric skin conditions, and mole screenings in a community clinic setting.',
    rating: 4.8,
    reviewCount: 96,
    experienceYears: 8,
    clinicWing: 'Eastside Care · Room 7',
    consultationFee: 95,
    languages: ['English', 'Urdu'],
    avatarUrl: '',
    isActive: true,
  },
  {
    id: 'doc-8',
    hospital_id: 'hosp-riverbend',
    name: 'Dr. Samuel Osei',
    specialty: 'Pediatrics',
    credentials: 'MD',
    bio: 'Regional pediatric clinician focused on adolescent wellness, asthma management, and school sports physicals.',
    rating: 4.8,
    reviewCount: 104,
    experienceYears: 10,
    clinicWing: 'Pediatric Unit · Room 202',
    consultationFee: 105,
    languages: ['English'],
    avatarUrl: '',
    isActive: true,
  },
];

const DAILY_WINDOWS = [
  { start: '09:00', end: '09:30' },
  { start: '09:45', end: '10:15' },
  { start: '10:30', end: '11:00' },
  { start: '11:15', end: '11:45' },
  { start: '13:30', end: '14:00' },
  { start: '14:15', end: '14:45' },
  { start: '15:00', end: '15:30' },
  { start: '16:00', end: '16:30' },
];

export function buildInitialSlots(): Slot[] {
  const slots: Slot[] = [];
  const activeDayOffsets = [0, 1, 2, 3, 4, 6, 7, 8, 10, 11, 14, 15, 17, 19];

  INITIAL_DOCTORS.forEach((doctor, docIdx) => {
    const roomName = doctor.clinicWing.split('·').pop()?.trim() || 'Room 101';
    activeDayOffsets.forEach((offset, dayListIdx) => {
      const dateStr = getOffsetDateString(offset);
      const dateObj = new Date(dateStr + 'T00:00:00');
      if (dateObj.getDay() === 0) return;

      DAILY_WINDOWS.forEach((win, winIdx) => {
        if ((docIdx + dayListIdx + winIdx) % 5 === 4 && offset > 0) {
          return;
        }

        const id = `slot-${doctor.id}-${dateStr}-${win.start.replace(':', '')}`;
        slots.push({
          id,
          doctor_id: doctor.id,
          hospital_id: doctor.hospital_id,
          start_at: `${dateStr}T${win.start}:00`,
          end_at: `${dateStr}T${win.end}:00`,
          status: 'available',
          room: roomName,
        });
      });
    });
  });

  const bookedSlotIds = new Set([
    `slot-doc-1-${getOffsetDateString(0)}-0900`,
    `slot-doc-1-${getOffsetDateString(0)}-0945`,
    `slot-doc-2-${getOffsetDateString(0)}-1030`,
    `slot-doc-3-${getOffsetDateString(2)}-1415`,
    `slot-doc-4-${getOffsetDateString(4)}-1115`,
    `slot-doc-5-${getOffsetDateString(0)}-1115`,
  ]);

  return slots.map((slot) =>
    bookedSlotIds.has(slot.id) ? { ...slot, status: 'booked' } : slot
  );
}

export function buildInitialAppointments(): Appointment[] {
  const today = getOffsetDateString(0);
  const dayTwo = getOffsetDateString(2);
  const dayFour = getOffsetDateString(4);

  return [
    {
      id: 'APT-2081',
      slot_id: `slot-doc-1-${today}-0945`,
      doctor_id: 'doc-1',
      hospital_id: 'hosp-harmony',
      patient_id: 'PT-1042',
      patient_name: 'Elena Rostova',
      contact_phone: '(555) 234-8910',
      contact_email: 'elena.rostova@example.com',
      status: 'Confirmed',
      reason: 'Annual cardiac wellness & ECG follow-up',
      created_at: `${getOffsetDateString(-2)}T10:15:00`,
    },
    {
      id: 'APT-2082',
      slot_id: `slot-doc-3-${dayTwo}-1415`,
      doctor_id: 'doc-3',
      hospital_id: 'hosp-silverline',
      patient_id: 'PT-1042',
      patient_name: 'Elena Rostova',
      contact_phone: '(555) 234-8910',
      contact_email: 'elena.rostova@example.com',
      status: 'Confirmed',
      reason: 'Migraine frequency review and medication check',
      created_at: `${getOffsetDateString(-1)}T15:30:00`,
    },
    {
      id: 'APT-2076',
      slot_id: `slot-doc-5-${today}-1115`,
      doctor_id: 'doc-5',
      hospital_id: 'hosp-st-jude-local',
      patient_id: 'PT-1042',
      patient_name: 'Elena Rostova',
      contact_phone: '(555) 234-8910',
      contact_email: 'elena.rostova@example.com',
      status: 'Pending',
      reason: 'Routine blood panel & neighborhood clinic checkup',
      created_at: `${today}T08:05:00`,
    },
    {
      id: 'APT-2065',
      slot_id: `slot-doc-4-${dayFour}-1115`,
      doctor_id: 'doc-4',
      hospital_id: 'hosp-riverbend',
      patient_id: 'PT-1042',
      patient_name: 'Elena Rostova',
      contact_phone: '(555) 234-8910',
      contact_email: 'elena.rostova@example.com',
      status: 'Cancelled',
      reason: 'Right knee mobility assessment',
      created_at: `${getOffsetDateString(-7)}T09:20:00`,
    },
    {
      id: 'APT-2080',
      slot_id: `slot-doc-1-${today}-0900`,
      doctor_id: 'doc-1',
      hospital_id: 'hosp-harmony',
      patient_id: 'PT-0918',
      patient_name: 'Marcus Vance',
      contact_phone: '(555) 890-1244',
      contact_email: 'marcus.vance@example.com',
      status: 'Confirmed',
      reason: 'Blood pressure titration check',
      created_at: `${getOffsetDateString(-2)}T16:10:00`,
    },
    {
      id: 'APT-2083',
      slot_id: `slot-doc-2-${today}-1030`,
      doctor_id: 'doc-2',
      hospital_id: 'hosp-cedar-grove',
      patient_id: 'PT-1105',
      patient_name: 'Maya Patel',
      contact_phone: '(555) 412-7731',
      contact_email: 'maya.patel@example.com',
      status: 'Confirmed',
      reason: 'Routine pediatric checkup',
      created_at: `${getOffsetDateString(-1)}T11:45:00`,
    },
  ];
}

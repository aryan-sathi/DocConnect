export type AppRoute =
  | 'find-doctor'
  | 'available-slots'
  | 'my-appointments'
  | 'clinic-console'
  | 'account';

export type HospitalCategory =
  | 'Community Clinic'
  | 'Local Hospital'
  | 'Regional Hospital'
  | 'Specialty Center'
  | 'Medical Center';

export interface Hospital {
  id: string;
  name: string;
  category: HospitalCategory;
  district: string;
  address: string;
  phone: string;
  isFeatured: boolean;
  description: string;
}

/**
 * Hospital Staff Database Collection: doctors
 * Managed exclusively by authenticated Hospital Staff accounts.
 */
export interface Doctor {
  id: string;
  hospital_id: string;
  name: string;
  specialty: string;
  city?: string;
  credentials?: string;
  bio: string;
  rating: number;
  reviewCount?: number;
  experienceYears?: number;
  clinicWing: string;
  consultationFee?: number;
  totalSlots?: number;
  availableSlots?: number;
  bookedSlots?: number;
  openSlotTimes?: string;
  bookedSlotTimes?: string;
  languages: string[];
  avatarUrl: string;
  isActive?: boolean;
}

export type SlotStatus = 'available' | 'booked' | 'blocked';
export type SlotSession = 'Morning' | 'Afternoon' | 'Evening';

export interface Slot {
  id: string;
  doctor_id: string;
  hospital_id: string;
  start_at: string;
  end_at: string;
  status: SlotStatus;
  room: string;
  session?: SlotSession;
  bookedBy?: string;
}

export type AppointmentStatus = 'Confirmed' | 'Pending' | 'Cancelled' | 'Completed';

/**
 * Patient Database Collection: appointments
 */
export interface Appointment {
  id: string;
  slot_id: string;
  doctor_id: string;
  hospital_id: string;
  doctor_name?: string;
  hospital_name?: string;
  slot_date?: string;
  slot_time?: string;
  patient_uid?: string;
  patient_id: string;
  patient_name: string;
  contact_phone: string;
  contact_email: string;
  status: AppointmentStatus;
  reason: string;
  created_at: string;
}

export interface BookingPayload {
  slotId: string;
  patientId: string;
  patientName: string;
  reason: string;
  contactPhone: string;
  contactEmail: string;
}

export interface BookingResult {
  appointment: Appointment | null;
  sheetSynced: boolean;
  sheetError?: string;
}

export type AccountRole = 'patient' | 'staff';

/**
 * Patient Database Collection: patients/{uid}
 */
export interface PatientAccountProfile {
  uid: string;
  role: 'patient';
  patientId: string;
  fullName: string;
  email: string;
  phone: string;
  bloodGroup: string;
  dateOfBirth: string;
  emergencyContact: string;
  createdAt: string;
}

/**
 * Hospital Staff Database Collection: hospital_staff/{uid}
 */
export interface StaffAccountProfile {
  uid: string;
  role: 'staff';
  staffBadgeId: string;
  fullName: string;
  email: string;
  hospitalId: string;
  departmentTitle: string;
  createdAt: string;
}

export type UserAccountProfile = PatientAccountProfile | StaffAccountProfile;

export interface NewDoctorPayload {
  hospital_id: string;
  name: string;
  specialty: string;
  city?: string;
  credentials?: string;
  bio: string;
  experienceYears?: number;
  clinicWing?: string;
  consultationFee?: number;
}

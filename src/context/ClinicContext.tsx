import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  User,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  auth,
  buildFirestoreErrorInfo,
  db,
  googleProvider,
  OperationType,
  testFirestoreConnection,
} from '../lib/firebase';
import {
  APPS_SCRIPT_STORAGE_KEY,
  fetchFromAppsScript,
  getSavedAppsScriptUrl,
  parseSheetDate,
  parseSheetTime,
  postToAppsScript,
} from '../lib/appsScript';
import {
  AccountRole,
  AppRoute,
  Appointment,
  BookingPayload,
  BookingResult,
  Doctor,
  Hospital,
  NewDoctorPayload,
  PatientAccountProfile,
  Slot,
  SlotSession,
  StaffAccountProfile,
  UserAccountProfile,
} from '../types/clinic';
import {
  INITIAL_DOCTORS,
  INITIAL_HOSPITALS,
  buildInitialAppointments,
  buildInitialSlots,
  formatSlotTime,
  getOffsetDateString,
} from '../data/mockClinicData';

function getSessionFromTime(isoOrHm: string): SlotSession {
  const timePart = isoOrHm.includes('T') ? isoOrHm.split('T')[1] : isoOrHm;
  const hour = Number((timePart || '09:00').split(':')[0]);
  if (hour < 12) return 'Morning';
  if (hour < 17) return 'Afternoon';
  return 'Evening';
}

function computeDoctorSlotCounts(allSlots: Slot[], doctorId: string) {
  const docSlots = allSlots
    .filter((s) => s.doctor_id === doctorId)
    .sort((a, b) => a.start_at.localeCompare(b.start_at));
  const totalSlots = docSlots.length;
  const openList = docSlots.filter((s) => s.status === 'available');
  const bookedList = docSlots.filter((s) => s.status !== 'available');

  const formatShort = (s: Slot) => `${s.start_at.split('T')[0]} ${formatSlotTime(s.start_at)}`;
  return {
    totalSlots,
    availableSlots: openList.length,
    bookedSlots: bookedList.length,
    openSlotTimes: openList.map(formatShort).join(', '),
    bookedSlotTimes: bookedList.map(formatShort).join(', '),
  };
}

export interface SignUpInput {
  fullName: string;
  email: string;
  password: string;
  role: AccountRole;
  phone?: string;
  hospitalId?: string;
  departmentTitle?: string;
}

export interface SignInInput {
  email: string;
  password: string;
}

export interface GoogleSignInOptions {
  role: AccountRole;
  phone?: string;
  hospitalId?: string;
  departmentTitle?: string;
}

interface ClinicContextValue {
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  route: AppRoute;
  navigate: (nextRoute: AppRoute) => void;
  hospitals: Hospital[];
  doctors: Doctor[];
  slots: Slot[];
  appointments: Appointment[];
  selectedHospitalId: string;
  setSelectedHospitalId: (hospitalId: string) => void;
  selectedDoctorId: string;
  setSelectedDoctorId: (doctorId: string) => void;
  selectedDate: string;
  setSelectedDate: (dateStr: string) => void;
  activePatientId: string;
  setActivePatientId: (patientId: string) => void;

  // Auth & Accounts
  authReady: boolean;
  firebaseUser: User | null;
  accountProfile: UserAccountProfile | null;
  firebaseConnected: boolean;
  firebaseNotice: string | null;
  clearFirebaseNotice: () => void;
  signUpWithEmail: (input: SignUpInput) => Promise<{ ok: boolean; message?: string }>;
  signInWithEmail: (input: SignInInput) => Promise<{ ok: boolean; message?: string }>;
  signInWithGoogle: (opts: GoogleSignInOptions) => Promise<{ ok: boolean; message?: string }>;
  startPreviewSession: (role: AccountRole, hospitalId?: string) => void;
  signOutAccount: () => Promise<void>;
  updateAccountProfile: (
    updates:
      | Partial<Omit<PatientAccountProfile, 'role'>>
      | Partial<Omit<StaffAccountProfile, 'role'>>
  ) => Promise<void>;

  // Patient Booking Actions
  openDoctorAvailability: (doctorId: string) => void;
  bookAppointment: (payload: BookingPayload) => Promise<BookingResult>;
  cancelAppointment: (appointmentId: string) => Promise<void>;

  // Hospital Staff Database Management Actions
  confirmAppointment: (appointmentId: string) => Promise<void>;
  addDoctor: (payload: NewDoctorPayload) => Promise<Doctor>;
  updateDoctor: (doctorId: string, updates: Partial<Doctor>) => Promise<void>;
  removeDoctor: (doctorId: string) => Promise<void>;
  addCustomSlot: (
    doctorId: string,
    dateStr: string,
    startTime: string,
    endTime: string,
    room: string
  ) => Promise<void>;
  generateDayScheduleSlots: (
    doctorId: string,
    dateStr: string,
    room?: string
  ) => Promise<number>;
  toggleSlotBlocked: (slotId: string) => Promise<void>;
  syncHospitalDatabaseToFirestore: () => Promise<{ ok: boolean; message: string }>;
  appsScriptUrl: string;
  appsScriptStatus: 'unconfigured' | 'connected' | 'fallback';
  syncFromAppsScript: (customUrl?: string) => Promise<{ ok: boolean; message: string }>;
  resetDemoData: () => void;
}

const STORAGE_KEY = 'docconnect_multi_hospital_state_v1';
const PROFILE_STORAGE_KEY = 'docconnect_local_profile_v1';
const THEME_STORAGE_KEY = 'docconnect_theme';

interface PersistedState {
  doctors: Doctor[];
  slots: Slot[];
  appointments: Appointment[];
  activePatientId: string;
}

function loadInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as PersistedState;
      if (
        Array.isArray(parsed.doctors) &&
        Array.isArray(parsed.slots) &&
        Array.isArray(parsed.appointments)
      ) {
        return parsed;
      }
    }
  } catch {
    // Fallback cleanly to initial seed data
  }
  return {
    doctors: INITIAL_DOCTORS,
    slots: buildInitialSlots(),
    appointments: buildInitialAppointments(),
    activePatientId: 'PT-1042',
  };
}

function loadCachedProfile(): UserAccountProfile | null {
  try {
    const raw = localStorage.getItem(PROFILE_STORAGE_KEY);
    if (raw) return JSON.parse(raw) as UserAccountProfile;
  } catch {
    // Ignore storage error
  }
  return null;
}

function getRouteFromHash(): AppRoute {
  const hash = window.location.hash.replace('#/', '').trim();
  if (hash === 'slots') return 'available-slots';
  if (hash === 'appointments') return 'my-appointments';
  if (hash === 'console' || hash === 'queue') return 'clinic-console';
  if (hash === 'account') return 'account';
  return 'find-doctor';
}

function routeToHash(route: AppRoute): string {
  switch (route) {
    case 'available-slots':
      return '#/slots';
    case 'my-appointments':
      return '#/appointments';
    case 'clinic-console':
      return '#/console';
    case 'account':
      return '#/account';
    default:
      return '#/find-doctor';
  }
}

const ClinicContext = createContext<ClinicContextValue | undefined>(undefined);

export function ClinicProvider({ children }: { children: React.ReactNode }) {
  const [initial] = useState<PersistedState>(() => loadInitialState());

  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY);
      if (saved === 'dark' || saved === 'light') return saved;
    } catch {
      // Ignore storage error
    }
    return document.documentElement.classList.contains('dark') ? 'dark' : 'light';
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage error
    }
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const [route, setRoute] = useState<AppRoute>(() => getRouteFromHash());
  const [hospitals, setHospitals] = useState<Hospital[]>(INITIAL_HOSPITALS);
  const [doctors, setDoctors] = useState<Doctor[]>(initial.doctors);
  const [slots, setSlots] = useState<Slot[]>(initial.slots);
  const [appointments, setAppointments] = useState<Appointment[]>(initial.appointments);
  const [selectedHospitalId, setSelectedHospitalId] = useState<string>('all');
  const [selectedDoctorId, setSelectedDoctorId] = useState<string>(
    initial.doctors[0]?.id || 'doc-1'
  );
  const [selectedDate, setSelectedDate] = useState<string>(() => getOffsetDateString(0));
  const [activePatientId, setActivePatientId] = useState<string>(initial.activePatientId);

  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [accountProfile, setAccountProfile] = useState<UserAccountProfile | null>(() =>
    loadCachedProfile()
  );
  const [firebaseConnected, setFirebaseConnected] = useState(false);
  const [firebaseNotice, setFirebaseNotice] = useState<string | null>(null);
  const [appsScriptUrl, setAppsScriptUrl] = useState<string>(() => getSavedAppsScriptUrl());
  const [appsScriptStatus, setAppsScriptStatus] = useState<
    'unconfigured' | 'connected' | 'fallback'
  >(() => (getSavedAppsScriptUrl() ? 'fallback' : 'unconfigured'));

  const clearFirebaseNotice = useCallback(() => setFirebaseNotice(null), []);

  // Test Firestore reachability once on startup
  useEffect(() => {
    let active = true;
    testFirestoreConnection().then((res) => {
      if (!active) return;
      setFirebaseConnected(res.connected);
      if (!res.connected && res.issue) {
        setFirebaseNotice(res.issue);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  // Persist operational state locally for zero-latency responsiveness
  useEffect(() => {
    try {
      const payload: PersistedState = {
        doctors,
        slots,
        appointments,
        activePatientId,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore quota errors
    }
  }, [doctors, slots, appointments, activePatientId]);

  useEffect(() => {
    try {
      if (accountProfile) {
        localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(accountProfile));
      } else {
        localStorage.removeItem(PROFILE_STORAGE_KEY);
      }
    } catch {
      // Ignore quota errors
    }
  }, [accountProfile]);

  // Listen to Firebase Auth state & load user record from Patient DB or Hospital Staff DB
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (!user) {
        setAuthReady(true);
        return;
      }

      try {
        // Check Hospital Staff database first
        const staffRef = doc(db, 'hospital_staff', user.uid);
        const staffSnap = await getDoc(staffRef);
        if (staffSnap.exists()) {
          const staffData = staffSnap.data() as StaffAccountProfile;
          setAccountProfile(staffData);
          setAuthReady(true);
          return;
        }

        // Check Patient Accounts database
        const patientRef = doc(db, 'patients', user.uid);
        const patientSnap = await getDoc(patientRef);
        if (patientSnap.exists()) {
          const patientData = patientSnap.data() as PatientAccountProfile;
          setAccountProfile(patientData);
          setActivePatientId(patientData.patientId);

          // Load patient's appointments from Firestore
          const apptQuery = query(
            collection(db, 'appointments'),
            where('patient_uid', '==', user.uid),
            limit(50)
          );
          const apptSnaps = await getDocs(apptQuery);
          if (!apptSnaps.empty) {
            const remoteAppts = apptSnaps.docs.map((d) => d.data() as Appointment);
            setAppointments((prev) => {
              const existingIds = new Set(remoteAppts.map((a) => a.id));
              const remaining = prev.filter((p) => !existingIds.has(p.id));
              return [...remoteAppts, ...remaining];
            });
          }
        }
      } catch (err) {
        const info = buildFirestoreErrorInfo(err, OperationType.GET, `users/${user.uid}`);
        console.warn('Firestore profile load fallback:', info.error);
      } finally {
        setAuthReady(true);
      }
    });

    return () => unsubscribe();
  }, []);

  // Load shared doctors from Hospital Staff DB when authenticated & Firestore is ready
  useEffect(() => {
    if (!authReady || !firebaseUser) return;
    let cancelled = false;

    (async () => {
      try {
        const q = query(collection(db, 'doctors'), limit(50));
        const snap = await getDocs(q);
        if (!cancelled && !snap.empty) {
          const remoteDocs = snap.docs.map((d) => d.data() as Doctor);
          setDoctors((prev) => {
            const byId = new Map(prev.map((docItem) => [docItem.id, docItem]));
            remoteDocs.forEach((rd) => byId.set(rd.id, rd));
            return Array.from(byId.values());
          });
        }
      } catch (err) {
        const info = buildFirestoreErrorInfo(err, OperationType.LIST, 'doctors');
        console.warn('Firestore doctors sync notice:', info.error);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [authReady, firebaseUser]);

  useEffect(() => {
    const onHashChange = () => setRoute(getRouteFromHash());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigate = useCallback((nextRoute: AppRoute) => {
    setRoute(nextRoute);
    const nextHash = routeToHash(nextRoute);
    if (window.location.hash !== nextHash) {
      window.history.pushState(null, '', nextHash);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const createProfileForUser = async (
    uid: string,
    email: string,
    fullName: string,
    role: AccountRole,
    extras: { phone?: string; hospitalId?: string; departmentTitle?: string }
  ): Promise<UserAccountProfile> => {
    const nowIso = new Date().toISOString();

    if (role === 'staff') {
      const staffProfile: StaffAccountProfile = {
        uid,
        role: 'staff',
        staffBadgeId: `STF-${Math.floor(1000 + Math.random() * 9000)}`,
        fullName,
        email,
        hospitalId: extras.hospitalId || hospitals[0].id,
        departmentTitle: extras.departmentTitle || 'Clinic Operations Coordinator',
        createdAt: nowIso,
      };
      try {
        await setDoc(doc(db, 'hospital_staff', uid), staffProfile);
      } catch (err) {
        const info = buildFirestoreErrorInfo(err, OperationType.CREATE, `hospital_staff/${uid}`);
        setFirebaseNotice(
          `Signed in, but Firestore write to hospital_staff failed (${info.error}). Check Firestore rules in docconnect-de3ae.`
        );
      }
      return staffProfile;
    }

    const patientProfile: PatientAccountProfile = {
      uid,
      role: 'patient',
      patientId: `PT-${Math.floor(2000 + Math.random() * 7999)}`,
      fullName,
      email,
      phone: extras.phone || '(555) 200-4410',
      bloodGroup: 'Not specified',
      dateOfBirth: '',
      emergencyContact: '',
      createdAt: nowIso,
    };

    try {
      await setDoc(doc(db, 'patients', uid), patientProfile);
    } catch (err) {
      const info = buildFirestoreErrorInfo(err, OperationType.CREATE, `patients/${uid}`);
      setFirebaseNotice(
        `Signed in, but Firestore write to patients failed (${info.error}). Check Firestore rules in docconnect-de3ae.`
      );
    }

    return patientProfile;
  };

  const signUpWithEmail = useCallback(
    async (input: SignUpInput): Promise<{ ok: boolean; message?: string }> => {
      try {
        const cred = await createUserWithEmailAndPassword(
          auth,
          input.email.trim(),
          input.password
        );
        await updateProfile(cred.user, { displayName: input.fullName.trim() });

        const profile = await createProfileForUser(
          cred.user.uid,
          input.email.trim(),
          input.fullName.trim(),
          input.role,
          {
            phone: input.phone,
            hospitalId: input.hospitalId,
            departmentTitle: input.departmentTitle,
          }
        );

        setAccountProfile(profile);
        if (profile.role === 'patient') {
          setActivePatientId(profile.patientId);
        }
        return { ok: true };
      } catch (err) {
        const code = (err as { code?: string })?.code || '';
        if (code === 'auth/operation-not-allowed') {
          return {
            ok: false,
            message:
              'Email/Password sign-up is not enabled yet in Firebase Console (docconnect-de3ae → Authentication → Sign-in method → Email/Password). You can use Google Sign-In or Preview Session below.',
          };
        }
        if (code === 'auth/email-already-in-use') {
          return { ok: false, message: 'An account with this email already exists. Try logging in.' };
        }
        if (code === 'auth/weak-password') {
          return { ok: false, message: 'Password must be at least 6 characters.' };
        }
        return {
          ok: false,
          message: err instanceof Error ? err.message : 'Unable to create account.',
        };
      }
    },
    [hospitals]
  );

  const signInWithEmail = useCallback(
    async (input: SignInInput): Promise<{ ok: boolean; message?: string }> => {
      try {
        const cred = await signInWithEmailAndPassword(auth, input.email.trim(), input.password);
        // Fetch profile explicitly if listener hasn't populated yet
        const staffSnap = await getDoc(doc(db, 'hospital_staff', cred.user.uid)).catch(() => null);
        if (staffSnap && staffSnap.exists()) {
          setAccountProfile(staffSnap.data() as StaffAccountProfile);
        } else {
          const patientSnap = await getDoc(doc(db, 'patients', cred.user.uid)).catch(() => null);
          if (patientSnap && patientSnap.exists()) {
            const p = patientSnap.data() as PatientAccountProfile;
            setAccountProfile(p);
            setActivePatientId(p.patientId);
          }
        }
        return { ok: true };
      } catch (err) {
        const code = (err as { code?: string })?.code || '';
        if (code === 'auth/operation-not-allowed') {
          return {
            ok: false,
            message:
              'Email/Password provider is disabled in docconnect-de3ae Firebase Console. Enable it under Authentication → Sign-in method, or use Google Sign-In.',
          };
        }
        if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
          return { ok: false, message: 'Invalid email or password.' };
        }
        return {
          ok: false,
          message: err instanceof Error ? err.message : 'Sign-in failed.',
        };
      }
    },
    []
  );

  const signInWithGoogle = useCallback(
    async (opts: GoogleSignInOptions): Promise<{ ok: boolean; message?: string }> => {
      try {
        const cred = await signInWithPopup(auth, googleProvider);
        const uid = cred.user.uid;

        // Check existing account in either database
        const existingStaff = await getDoc(doc(db, 'hospital_staff', uid)).catch(() => null);
        if (existingStaff && existingStaff.exists()) {
          setAccountProfile(existingStaff.data() as StaffAccountProfile);
          return { ok: true };
        }

        const existingPatient = await getDoc(doc(db, 'patients', uid)).catch(() => null);
        if (existingPatient && existingPatient.exists()) {
          const p = existingPatient.data() as PatientAccountProfile;
          setAccountProfile(p);
          setActivePatientId(p.patientId);
          return { ok: true };
        }

        const newProfile = await createProfileForUser(
          uid,
          cred.user.email || '',
          cred.user.displayName || 'DocConnect Member',
          opts.role,
          {
            phone: opts.phone,
            hospitalId: opts.hospitalId,
            departmentTitle: opts.departmentTitle,
          }
        );

        setAccountProfile(newProfile);
        if (newProfile.role === 'patient') {
          setActivePatientId(newProfile.patientId);
        }
        return { ok: true };
      } catch (err) {
        const code = (err as { code?: string })?.code || '';
        if (code === 'auth/unauthorized-domain') {
          return {
            ok: false,
            message: `Add "${window.location.hostname}" to Authorized Domains in Firebase Console (docconnect-de3ae → Authentication → Settings → Authorized domains).`,
          };
        }
        if (code === 'auth/operation-not-allowed') {
          return {
            ok: false,
            message:
              'Google Sign-In is not enabled yet in Firebase Console (docconnect-de3ae → Authentication → Sign-in method → Google).',
          };
        }
        if (code === 'auth/popup-closed-by-user') {
          return { ok: false, message: 'Sign-in popup was closed before completion.' };
        }
        return {
          ok: false,
          message: err instanceof Error ? err.message : 'Google sign-in failed.',
        };
      }
    },
    [hospitals]
  );

  const startPreviewSession = useCallback(
    (role: AccountRole, hospitalId?: string) => {
      const nowIso = new Date().toISOString();
      if (role === 'staff') {
        const previewStaff: StaffAccountProfile = {
          uid: 'preview-staff-01',
          role: 'staff',
          staffBadgeId: 'STF-4082',
          fullName: 'Dr. Jordan Reyes (Staff Admin)',
          email: 'staff.ops@docconnect.local',
          hospitalId: hospitalId || hospitals[0].id,
          departmentTitle: 'Hospital Roster & Slot Coordinator',
          createdAt: nowIso,
        };
        setAccountProfile(previewStaff);
      } else {
        const previewPatient: PatientAccountProfile = {
          uid: 'preview-patient-01',
          role: 'patient',
          patientId: 'PT-1042',
          fullName: 'Elena Rostova',
          email: 'elena.rostova@example.com',
          phone: '(555) 234-8910',
          bloodGroup: 'O+',
          dateOfBirth: '1992-05-14',
          emergencyContact: 'Alex Rostov · (555) 812-3301',
          createdAt: nowIso,
        };
        setAccountProfile(previewPatient);
        setActivePatientId('PT-1042');
      }
    },
    [hospitals]
  );

  const signOutAccount = useCallback(async () => {
    try {
      await signOut(auth);
    } catch {
      // Ignore if local preview session
    }
    setAccountProfile(null);
  }, []);

  const updateAccountProfile = useCallback(
    async (
      updates:
        | Partial<Omit<PatientAccountProfile, 'role'>>
        | Partial<Omit<StaffAccountProfile, 'role'>>
    ) => {
      if (!accountProfile) return;
      const updated = { ...accountProfile, ...updates } as UserAccountProfile;
      setAccountProfile(updated);

      if (firebaseUser) {
        const colName = updated.role === 'staff' ? 'hospital_staff' : 'patients';
        try {
          await setDoc(doc(db, colName, firebaseUser.uid), updated, { merge: true });
        } catch (err) {
          const info = buildFirestoreErrorInfo(
            err,
            OperationType.UPDATE,
            `${colName}/${firebaseUser.uid}`
          );
          setFirebaseNotice(`Profile saved locally; Firestore sync note: ${info.error}`);
        }
      }
    },
    [accountProfile, firebaseUser]
  );

  const openDoctorAvailability = useCallback(
    (doctorId: string) => {
      setSelectedDoctorId(doctorId);
      const firstAvailable = slots
        .filter((s) => s.doctor_id === doctorId && s.status === 'available')
        .sort((a, b) => a.start_at.localeCompare(b.start_at))[0];

      if (firstAvailable) {
        setSelectedDate(firstAvailable.start_at.split('T')[0]);
      } else {
        setSelectedDate(getOffsetDateString(0));
      }
      navigate('available-slots');
    },
    [slots, navigate]
  );

  const bookAppointment = useCallback(
    async (payload: BookingPayload): Promise<BookingResult> => {
      const targetSlot = slots.find((s) => s.id === payload.slotId);
      if (!targetSlot || targetSlot.status !== 'available') {
        return { appointment: null, sheetSynced: false, sheetError: 'Slot is no longer available.' };
      }

      const targetDoctor = doctors.find((d) => d.id === targetSlot.doctor_id);
      const targetHospital = hospitals.find((h) => h.id === targetSlot.hospital_id);
      const slotDate = targetSlot.start_at.split('T')[0];
      const slotTime = `${formatSlotTime(targetSlot.start_at)} – ${formatSlotTime(targetSlot.end_at)}`;
      const numericSuffix = 2085 + appointments.length + 1;

      const newAppointment: Appointment = {
        id: `APT-${numericSuffix}`,
        slot_id: targetSlot.id,
        doctor_id: targetSlot.doctor_id,
        hospital_id: targetSlot.hospital_id,
        doctor_name: targetDoctor?.name,
        hospital_name: targetHospital?.name,
        slot_date: slotDate,
        slot_time: slotTime,
        patient_uid: firebaseUser?.uid,
        patient_id: payload.patientId.trim() || activePatientId,
        patient_name: payload.patientName.trim() || 'Patient',
        contact_phone: payload.contactPhone.trim(),
        contact_email: payload.contactEmail.trim(),
        status: 'Confirmed',
        reason: payload.reason.trim(),
        created_at: new Date().toISOString(),
      };

      const nextSlots = slots.map((slot) =>
        slot.id === targetSlot.id
          ? {
              ...slot,
              status: 'booked' as const,
              bookedBy: newAppointment.patient_name,
              session: slot.session || getSessionFromTime(slot.start_at),
            }
          : slot
      );
      const counts = computeDoctorSlotCounts(nextSlots, targetSlot.doctor_id);

      setSlots(nextSlots);
      setDoctors((prev) =>
        prev.map((d) =>
          d.id === targetSlot.doctor_id
            ? {
                ...d,
                totalSlots: counts.totalSlots,
                availableSlots: counts.availableSlots,
                bookedSlots: counts.bookedSlots,
                openSlotTimes: counts.openSlotTimes,
                bookedSlotTimes: counts.bookedSlotTimes,
              }
            : d
        )
      );
      setAppointments((prev) => [newAppointment, ...prev]);
      setActivePatientId(newAppointment.patient_id);

      // Persist to Patient Database (appointments) & Hospital DB (slots, doctors)
      if (firebaseUser) {
        try {
          await setDoc(doc(db, 'appointments', newAppointment.id), newAppointment);
          await setDoc(doc(db, 'slots', targetSlot.id), {
            ...targetSlot,
            status: 'booked',
            bookedBy: newAppointment.patient_name,
          });
          await setDoc(
            doc(db, 'doctors', targetSlot.doctor_id),
            {
              totalSlots: counts.totalSlots,
              availableSlots: counts.availableSlots,
              bookedSlots: counts.bookedSlots,
              openSlotTimes: counts.openSlotTimes,
              bookedSlotTimes: counts.bookedSlotTimes,
            },
            { merge: true }
          );
        } catch (err) {
          const info = buildFirestoreErrorInfo(
            err,
            OperationType.CREATE,
            `appointments/${newAppointment.id}`
          );
          console.warn('Firestore appointment sync note:', info.error);
        }
      }

      let sheetSynced = false;
      let sheetError: string | undefined;

      if (appsScriptUrl && appsScriptUrl.startsWith('http')) {
        const res = await postToAppsScript(appsScriptUrl, {
          action: 'book',
          id: newAppointment.id,
          slot_id: targetSlot.id,
          doctor_id: targetSlot.doctor_id,
          doctor_name: targetDoctor?.name || '',
          hospital: targetHospital?.name || '',
          date: slotDate,
          start_at: formatSlotTime(targetSlot.start_at),
          end_at: formatSlotTime(targetSlot.end_at),
          session: targetSlot.session || getSessionFromTime(targetSlot.start_at),
          availability_status: 'Booked',
          patient_id: newAppointment.patient_id,
          patient_name: newAppointment.patient_name,
          phone: newAppointment.contact_phone,
          status: 'Confirmed',
          reason: newAppointment.reason,
          created_at: newAppointment.created_at,
          total_slots: counts.totalSlots,
          available_slots: counts.availableSlots,
          booked_slots: counts.bookedSlots,
          open_slot_times: counts.openSlotTimes,
          booked_slot_times: counts.bookedSlotTimes,
        });
        sheetSynced = res.ok;
        sheetError = res.error;
      }

      return { appointment: newAppointment, sheetSynced, sheetError };
    },
    [slots, doctors, hospitals, appointments, firebaseUser, activePatientId, appsScriptUrl]
  );

  const cancelAppointment = useCallback(
    async (appointmentId: string) => {
      const target = appointments.find((a) => a.id === appointmentId);
      if (!target) return;

      const nextSlots = slots.map((slot) =>
        slot.id === target.slot_id && slot.status === 'booked'
          ? { ...slot, status: 'available' as const, bookedBy: undefined }
          : slot
      );
      const counts = computeDoctorSlotCounts(nextSlots, target.doctor_id);

      setAppointments((prev) =>
        prev.map((appt) =>
          appt.id === appointmentId ? { ...appt, status: 'Cancelled' } : appt
        )
      );
      setSlots(nextSlots);
      setDoctors((prev) =>
        prev.map((d) =>
          d.id === target.doctor_id
            ? {
                ...d,
                totalSlots: counts.totalSlots,
                availableSlots: counts.availableSlots,
                bookedSlots: counts.bookedSlots,
                openSlotTimes: counts.openSlotTimes,
                bookedSlotTimes: counts.bookedSlotTimes,
              }
            : d
        )
      );

      if (firebaseUser) {
        try {
          await updateDoc(doc(db, 'appointments', appointmentId), { status: 'Cancelled' });
          await updateDoc(doc(db, 'slots', target.slot_id), { status: 'available', bookedBy: '' });
          await setDoc(
            doc(db, 'doctors', target.doctor_id),
            {
              totalSlots: counts.totalSlots,
              availableSlots: counts.availableSlots,
              bookedSlots: counts.bookedSlots,
              openSlotTimes: counts.openSlotTimes,
              bookedSlotTimes: counts.bookedSlotTimes,
            },
            { merge: true }
          );
        } catch (err) {
          const info = buildFirestoreErrorInfo(
            err,
            OperationType.UPDATE,
            `appointments/${appointmentId}`
          );
          console.warn('Firestore cancel sync note:', info.error);
        }
      }

      if (appsScriptUrl && appsScriptUrl.startsWith('http')) {
        await postToAppsScript(appsScriptUrl, {
          action: 'cancel',
          appointment_id: appointmentId,
          slot_id: target.slot_id,
          doctor_id: target.doctor_id,
          availability_status: 'Available',
          total_slots: counts.totalSlots,
          available_slots: counts.availableSlots,
          booked_slots: counts.bookedSlots,
          open_slot_times: counts.openSlotTimes,
          booked_slot_times: counts.bookedSlotTimes,
        });
      }
    },
    [appointments, slots, firebaseUser, appsScriptUrl]
  );

  const confirmAppointment = useCallback(
    async (appointmentId: string) => {
      setAppointments((prev) =>
        prev.map((appt) =>
          appt.id === appointmentId ? { ...appt, status: 'Confirmed' } : appt
        )
      );
      if (firebaseUser) {
        try {
          await updateDoc(doc(db, 'appointments', appointmentId), { status: 'Confirmed' });
        } catch {
          // Handled silently if local preview
        }
      }
      if (appsScriptUrl && appsScriptUrl.startsWith('http')) {
        await postToAppsScript(appsScriptUrl, {
          action: 'confirm',
          appointment_id: appointmentId,
        });
      }
    },
    [firebaseUser, appsScriptUrl]
  );

  // Hospital Staff DB: Add / Update / Remove Doctors
  const addDoctor = useCallback(
    async (payload: NewDoctorPayload): Promise<Doctor> => {
      const newDocId = `doc_${Date.now().toString(36)}`;
      const matchedHospital = hospitals.find((h) => h.id === payload.hospital_id);
      const cityName = payload.city?.trim() || matchedHospital?.district || 'City Center';
      const hospitalName = matchedHospital?.name || 'Partner Clinic';

      const newDoctor: Doctor = {
        id: newDocId,
        hospital_id: payload.hospital_id,
        name: payload.name.trim(),
        specialty: payload.specialty.trim(),
        city: cityName,
        ...(payload.credentials?.trim() ? { credentials: payload.credentials.trim() } : {}),
        bio: payload.bio.trim(),
        rating: 4.8,
        ...(payload.experienceYears ? { experienceYears: Number(payload.experienceYears) } : {}),
        clinicWing: payload.clinicWing?.trim() || `${hospitalName} · ${cityName}`,
        ...(payload.consultationFee ? { consultationFee: Number(payload.consultationFee) } : {}),
        languages: ['English'],
        avatarUrl: '',
        isActive: true,
      };

      setDoctors((prev) => [newDoctor, ...prev]);

      // Seed 3 upcoming slots for the newly created doctor
      const room = newDoctor.clinicWing.split('·').pop()?.trim() || 'Room 101';
      const today = getOffsetDateString(0);
      const tomorrow = getOffsetDateString(1);
      const starterSlots: Slot[] = [
        {
          id: `slot_${newDocId}_${today}_1000`,
          doctor_id: newDocId,
          hospital_id: newDoctor.hospital_id,
          start_at: `${today}T10:00:00`,
          end_at: `${today}T10:30:00`,
          status: 'available',
          room,
        },
        {
          id: `slot_${newDocId}_${today}_1400`,
          doctor_id: newDocId,
          hospital_id: newDoctor.hospital_id,
          start_at: `${today}T14:00:00`,
          end_at: `${today}T14:30:00`,
          status: 'available',
          room,
        },
        {
          id: `slot_${newDocId}_${tomorrow}_0930`,
          doctor_id: newDocId,
          hospital_id: newDoctor.hospital_id,
          start_at: `${tomorrow}T09:30:00`,
          end_at: `${tomorrow}T10:00:00`,
          status: 'available',
          room,
        },
      ];
      setSlots((prev) => [...starterSlots, ...prev]);

      if (firebaseUser) {
        try {
          await setDoc(doc(db, 'doctors', newDocId), newDoctor);
        } catch (err) {
          const info = buildFirestoreErrorInfo(err, OperationType.CREATE, `doctors/${newDocId}`);
          setFirebaseNotice(`Doctor saved locally; Firestore sync note: ${info.error}`);
        }
      }

      if (appsScriptUrl && appsScriptUrl.startsWith('http')) {
        await postToAppsScript(appsScriptUrl, {
          action: 'add_doctor',
          id: newDocId,
          name: newDoctor.name,
          specialty: newDoctor.specialty,
          city: cityName,
          hospital: hospitalName,
          bio: newDoctor.bio,
          rating: newDoctor.rating,
        });
      }

      return newDoctor;
    },
    [firebaseUser, hospitals, appsScriptUrl]
  );

  const updateDoctor = useCallback(
    async (doctorId: string, updates: Partial<Doctor>) => {
      setDoctors((prev) =>
        prev.map((d) => (d.id === doctorId ? { ...d, ...updates } : d))
      );
      if (firebaseUser) {
        try {
          await setDoc(doc(db, 'doctors', doctorId), updates, { merge: true });
        } catch (err) {
          const info = buildFirestoreErrorInfo(err, OperationType.UPDATE, `doctors/${doctorId}`);
          console.warn('Firestore doctor update note:', info.error);
        }
      }
    },
    [firebaseUser]
  );

  const removeDoctor = useCallback(
    async (doctorId: string) => {
      setDoctors((prev) => prev.filter((d) => d.id !== doctorId));
      setSlots((prev) => prev.filter((s) => s.doctor_id !== doctorId));
      if (firebaseUser) {
        try {
          await deleteDoc(doc(db, 'doctors', doctorId));
        } catch {
          // Local state already updated
        }
      }
    },
    [firebaseUser]
  );

  const addCustomSlot = useCallback(
    async (
      doctorId: string,
      dateStr: string,
      startTime: string,
      endTime: string,
      room: string
    ) => {
      const doctor = doctors.find((d) => d.id === doctorId);
      if (!doctor) return;
      const session = getSessionFromTime(startTime);
      const hospitalName =
        hospitals.find((h) => h.id === doctor.hospital_id)?.name || 'Partner Clinic';
      const newSlot: Slot = {
        id: `slot_${doctorId}_${dateStr}_${startTime.replace(':', '')}`,
        doctor_id: doctorId,
        hospital_id: doctor.hospital_id,
        start_at: `${dateStr}T${startTime}:00`,
        end_at: `${dateStr}T${endTime}:00`,
        status: 'available',
        room: room.trim() || 'Room 101',
        session,
      };
      const nextSlotsList = [newSlot, ...slots];
      const counts = computeDoctorSlotCounts(nextSlotsList, doctorId);
      setSlots(nextSlotsList);
      setDoctors((prev) =>
        prev.map((d) =>
          d.id === doctorId
            ? {
                ...d,
                totalSlots: counts.totalSlots,
                availableSlots: counts.availableSlots,
                bookedSlots: counts.bookedSlots,
                openSlotTimes: counts.openSlotTimes,
                bookedSlotTimes: counts.bookedSlotTimes,
              }
            : d
        )
      );

      if (firebaseUser) {
        try {
          await setDoc(doc(db, 'slots', newSlot.id), newSlot);
          await setDoc(
            doc(db, 'doctors', doctorId),
            {
              totalSlots: counts.totalSlots,
              availableSlots: counts.availableSlots,
              bookedSlots: counts.bookedSlots,
              openSlotTimes: counts.openSlotTimes,
              bookedSlotTimes: counts.bookedSlotTimes,
            },
            { merge: true }
          );
        } catch {
          // Sync gracefully
        }
      }

      if (appsScriptUrl && appsScriptUrl.startsWith('http')) {
        await postToAppsScript(appsScriptUrl, {
          action: 'add_slot',
          id: newSlot.id,
          doctor_id: doctorId,
          doctor_name: doctor.name,
          hospital: hospitalName,
          date: dateStr,
          start_at: formatSlotTime(newSlot.start_at),
          end_at: formatSlotTime(newSlot.end_at),
          session,
          room: newSlot.room,
          booked: false,
          availability_status: 'Available',
          total_slots: counts.totalSlots,
          available_slots: counts.availableSlots,
          booked_slots: counts.bookedSlots,
          open_slot_times: counts.openSlotTimes,
          booked_slot_times: counts.bookedSlotTimes,
        });
      }
    },
    [doctors, hospitals, slots, firebaseUser, appsScriptUrl]
  );

  const generateDayScheduleSlots = useCallback(
    async (doctorId: string, dateStr: string, room = 'OPD Room 101'): Promise<number> => {
      const doctor = doctors.find((d) => d.id === doctorId);
      if (!doctor) return 0;
      const hospitalName =
        hospitals.find((h) => h.id === doctor.hospital_id)?.name || 'Partner Clinic';

      const templates: Array<{ start: string; end: string; session: SlotSession }> = [
        { start: '09:00', end: '09:30', session: 'Morning' },
        { start: '10:00', end: '10:30', session: 'Morning' },
        { start: '11:00', end: '11:30', session: 'Morning' },
        { start: '14:00', end: '14:30', session: 'Afternoon' },
        { start: '15:00', end: '15:30', session: 'Afternoon' },
        { start: '17:00', end: '17:30', session: 'Evening' },
      ];

      const existingIds = new Set(slots.map((s) => s.id));
      const newSlots: Slot[] = templates
        .map((t) => ({
          id: `slot_${doctorId}_${dateStr}_${t.start.replace(':', '')}`,
          doctor_id: doctorId,
          hospital_id: doctor.hospital_id,
          start_at: `${dateStr}T${t.start}:00`,
          end_at: `${dateStr}T${t.end}:00`,
          status: 'available' as const,
          room,
          session: t.session,
        }))
        .filter((s) => !existingIds.has(s.id));

      if (newSlots.length === 0) return 0;

      const nextSlotsList = [...newSlots, ...slots];
      const counts = computeDoctorSlotCounts(nextSlotsList, doctorId);
      setSlots(nextSlotsList);
      setDoctors((prev) =>
        prev.map((d) =>
          d.id === doctorId
            ? {
                ...d,
                totalSlots: counts.totalSlots,
                availableSlots: counts.availableSlots,
                bookedSlots: counts.bookedSlots,
                openSlotTimes: counts.openSlotTimes,
                bookedSlotTimes: counts.bookedSlotTimes,
              }
            : d
        )
      );

      for (const s of newSlots) {
        if (firebaseUser) {
          try {
            await setDoc(doc(db, 'slots', s.id), s);
          } catch {
            // Sync gracefully
          }
        }
        if (appsScriptUrl && appsScriptUrl.startsWith('http')) {
          await postToAppsScript(appsScriptUrl, {
            action: 'add_slot',
            id: s.id,
            doctor_id: doctorId,
            doctor_name: doctor.name,
            hospital: hospitalName,
            date: dateStr,
            start_at: formatSlotTime(s.start_at),
            end_at: formatSlotTime(s.end_at),
            session: s.session,
            room: s.room,
            booked: false,
            availability_status: 'Available',
            total_slots: counts.totalSlots,
            available_slots: counts.availableSlots,
            booked_slots: counts.bookedSlots,
            open_slot_times: counts.openSlotTimes,
            booked_slot_times: counts.bookedSlotTimes,
          });
        }
      }

      return newSlots.length;
    },
    [doctors, hospitals, slots, firebaseUser, appsScriptUrl]
  );

  const toggleSlotBlocked = useCallback(
    async (slotId: string) => {
      const target = slots.find((s) => s.id === slotId);
      if (!target) return;

      const nextStatus: Slot['status'] =
        target.status === 'available'
          ? appsScriptStatus === 'connected'
            ? 'booked'
            : 'blocked'
          : 'available';

      const nextSlots = slots.map((slot) =>
        slot.id === slotId
          ? {
              ...slot,
              status: nextStatus,
              bookedBy: nextStatus === 'available' ? undefined : slot.bookedBy || 'Staff Hold',
            }
          : slot
      );
      const counts = computeDoctorSlotCounts(nextSlots, target.doctor_id);

      setSlots(nextSlots);
      setDoctors((prev) =>
        prev.map((d) =>
          d.id === target.doctor_id
            ? {
                ...d,
                totalSlots: counts.totalSlots,
                availableSlots: counts.availableSlots,
                bookedSlots: counts.bookedSlots,
                openSlotTimes: counts.openSlotTimes,
                bookedSlotTimes: counts.bookedSlotTimes,
              }
            : d
        )
      );

      if (firebaseUser) {
        try {
          await updateDoc(doc(db, 'slots', slotId), {
            status: nextStatus,
            bookedBy: nextStatus === 'available' ? '' : target.bookedBy || 'Staff Hold',
          });
        } catch {
          // Graceful local fallback
        }
      }

      if (appsScriptUrl && appsScriptUrl.startsWith('http')) {
        await postToAppsScript(appsScriptUrl, {
          action: 'toggle_slot',
          slot_id: slotId,
          doctor_id: target.doctor_id,
          booked: nextStatus !== 'available',
          availability_status: nextStatus === 'available' ? 'Available' : 'Booked',
          patient_name: nextStatus === 'available' ? '' : target.bookedBy || 'Staff Hold',
          total_slots: counts.totalSlots,
          available_slots: counts.availableSlots,
          booked_slots: counts.bookedSlots,
          open_slot_times: counts.openSlotTimes,
          booked_slot_times: counts.bookedSlotTimes,
        });
      }
    },
    [slots, appsScriptStatus, firebaseUser, appsScriptUrl]
  );

  const syncHospitalDatabaseToFirestore = useCallback(async (): Promise<{
    ok: boolean;
    message: string;
  }> => {
    if (!firebaseUser) {
      return {
        ok: false,
        message: 'Sign in with a Firebase Hospital Staff account first to push records to Firestore.',
      };
    }

    try {
      const batchDoctors = doctors.slice(0, 10);
      for (const d of batchDoctors) {
        await setDoc(doc(db, 'doctors', d.id), d, { merge: true });
      }
      for (const h of hospitals) {
        await setDoc(doc(db, 'hospitals', h.id), h, { merge: true });
      }
      return {
        ok: true,
        message: `Synced ${hospitals.length} hospitals and ${batchDoctors.length} doctors to Firestore.`,
      };
    } catch (err) {
      const info = buildFirestoreErrorInfo(err, OperationType.WRITE, 'doctors');
      return {
        ok: false,
        message: `Firestore sync blocked (${info.error}). Ensure Firestore Database is created and rules allow authenticated staff writes in docconnect-de3ae.`,
      };
    }
  }, [firebaseUser, doctors, hospitals]);

  const syncFromAppsScript = useCallback(
    async (customUrl?: string): Promise<{ ok: boolean; message: string }> => {
      const targetUrl = (customUrl ?? appsScriptUrl).trim();
      if (!targetUrl || !targetUrl.startsWith('http')) {
        setAppsScriptStatus('unconfigured');
        return {
          ok: false,
          message: 'Please paste a valid Google Apps Script Web App URL (https://script.google.com/...).',
        };
      }

      setAppsScriptUrl(targetUrl);
      try {
        localStorage.setItem(APPS_SCRIPT_STORAGE_KEY, targetUrl);
      } catch {
        // Ignore storage errors
      }

      const res = await fetchFromAppsScript(targetUrl);
      if (!res.ok) {
        setAppsScriptStatus('fallback');
        return {
          ok: false,
          message: `Google Sheet unreachable (${res.error}). Running on local fallback data so your demo continues safely.`,
        };
      }

      setAppsScriptStatus('connected');

      const nextHospitalsMap = new Map<string, Hospital>();
      const doctorHospitalLookup: Record<string, string> = {};

      if (Array.isArray(res.doctors) && res.doctors.length > 0) {
        const mappedDoctors: Doctor[] = res.doctors.map((d, idx) => {
          const docId = String(d.id || `sheet-doc-${idx + 1}`);
          const hospitalName = String(d.hospital || 'Partner Clinic');
          const cityName = String(d.city || 'City Center');
          const hospitalId = String(
            d.hospital_id ||
              `hosp-${hospitalName.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 28)}`
          );

          if (!nextHospitalsMap.has(hospitalId)) {
            nextHospitalsMap.set(hospitalId, {
              id: hospitalId,
              name: hospitalName,
              category: 'Medical Center',
              district: cityName,
              address: `${hospitalName}, ${cityName}`,
              phone: '',
              isFeatured: idx === 0,
              description: `Connected via Google Sheets · ${cityName}`,
            });
          }

          doctorHospitalLookup[docId] = hospitalId;

          const parsedRating = Number(d.rating);
          const parsedReviews = Number(d.reviewCount);
          const parsedExp = Number(d.experienceYears);
          const parsedFee = Number(d.consultationFee);

          return {
            id: docId,
            hospital_id: hospitalId,
            name: String(d.name || 'Specialist'),
            specialty: String(d.specialty || 'General Medicine'),
            city: cityName,
            ...(d.credentials ? { credentials: String(d.credentials) } : {}),
            bio: String(d.bio || `${hospitalName} · ${cityName}`),
            rating: !Number.isNaN(parsedRating) && parsedRating > 0 ? parsedRating : 4.8,
            ...(!Number.isNaN(parsedReviews) && parsedReviews > 0
              ? { reviewCount: parsedReviews }
              : {}),
            ...(!Number.isNaN(parsedExp) && parsedExp > 0 ? { experienceYears: parsedExp } : {}),
            clinicWing: `${hospitalName} · ${cityName}`,
            ...(!Number.isNaN(parsedFee) && parsedFee > 0 ? { consultationFee: parsedFee } : {}),
            languages: ['English'],
            avatarUrl: '',
            isActive: true,
          };
        });

        const nextHospitals = Array.from(nextHospitalsMap.values());
        setHospitals(nextHospitals);
        setDoctors(mappedDoctors);
        setSelectedHospitalId((prev) =>
          prev === 'all' || nextHospitalsMap.has(prev) ? prev : 'all'
        );
        if (mappedDoctors[0]) {
          setSelectedDoctorId(mappedDoctors[0].id);
        }
      }

      const mappedSlots: Slot[] = Array.isArray(res.slots)
        ? res.slots.map((s, idx) => {
            const docId = String(s.doctor_id || 'doc_1');
            const dateYmd = parseSheetDate(s.date, getOffsetDateString(0));
            const startHm = parseSheetTime(s.start_at, '09:00');
            const endHm = parseSheetTime(s.end_at, '09:30');
            const rawAvailStatus = String(s.availability_status || s.status || '').trim().toLowerCase();
            const isBlocked = rawAvailStatus === 'blocked' || rawAvailStatus === 'hold';
            const isBookedByText =
              rawAvailStatus === 'booked' || rawAvailStatus === 'reserved';
            const isBookedByBool = s.booked === true || String(s.booked).toLowerCase() === 'true';
            const resolvedStatus: Slot['status'] = isBlocked
              ? 'blocked'
              : isBookedByText || isBookedByBool
                ? 'booked'
                : 'available';

            return {
              id: String(s.id || `sheet-slot-${idx + 1}`),
              doctor_id: docId,
              hospital_id: String(
                s.hospital_id ||
                  doctorHospitalLookup[docId] ||
                  Array.from(nextHospitalsMap.keys())[0] ||
                  'hosp-1'
              ),
              start_at: `${dateYmd}T${startHm}:00`,
              end_at: `${dateYmd}T${endHm}:00`,
              status: resolvedStatus,
              room: String(s.room || 'OPD Room'),
              session: (s.session as SlotSession) || getSessionFromTime(startHm),
              bookedBy: s.patient_name ? String(s.patient_name) : undefined,
            };
          })
        : [];

      if (Array.isArray(res.slots)) {
        setSlots(mappedSlots);
        const firstOpen = mappedSlots.find((s) => s.status === 'available') || mappedSlots[0];
        if (firstOpen) {
          setSelectedDate(firstOpen.start_at.split('T')[0]);
        }
      }

      // Attach live slot counts & open/booked times to each doctor
      if (Array.isArray(res.doctors) && res.doctors.length > 0) {
        setDoctors((prevDocs) =>
          prevDocs.map((docItem, idx) => {
            const rawDoc = res.doctors?.[idx];
            const counts = computeDoctorSlotCounts(mappedSlots, docItem.id);
            const sheetTotal = Number(rawDoc?.total_slots);
            const sheetAvail = Number(rawDoc?.available_slots);
            const sheetBooked = Number(rawDoc?.booked_slots);
            return {
              ...docItem,
              totalSlots: !Number.isNaN(sheetTotal) && rawDoc?.total_slots !== undefined ? sheetTotal : counts.totalSlots,
              availableSlots:
                !Number.isNaN(sheetAvail) && rawDoc?.available_slots !== undefined
                  ? sheetAvail
                  : counts.availableSlots,
              bookedSlots:
                !Number.isNaN(sheetBooked) && rawDoc?.booked_slots !== undefined
                  ? sheetBooked
                  : counts.bookedSlots,
              openSlotTimes: rawDoc?.open_slot_times ? String(rawDoc.open_slot_times) : counts.openSlotTimes,
              bookedSlotTimes: rawDoc?.booked_slot_times
                ? String(rawDoc.booked_slot_times)
                : counts.bookedSlotTimes,
            };
          })
        );
      }

      if (Array.isArray(res.appointments)) {
        const mappedAppts: Appointment[] = res.appointments.map((a, idx) => {
          const docId = String(a.doctor_id || 'doc_1');
          return {
            id: String(a.id || `APT-S${idx + 1}`),
            slot_id: String(a.slot_id || ''),
            doctor_id: docId,
            hospital_id: String(
              a.hospital_id ||
                doctorHospitalLookup[docId] ||
                Array.from(nextHospitalsMap.keys())[0] ||
                'hosp-1'
            ),
            doctor_name: a.doctor_name ? String(a.doctor_name) : undefined,
            hospital_name: a.hospital ? String(a.hospital) : undefined,
            slot_date: a.date ? String(a.date) : undefined,
            slot_time: a.start_at ? String(a.start_at) : undefined,
            patient_id: String(a.patient_id || 'PT-101'),
            patient_name: String(a.patient_name || 'Patient'),
            contact_phone: String(a.phone || a.contact_phone || ''),
            contact_email: String(a.contact_email || ''),
            status: (String(a.status || 'Confirmed') as Appointment['status']),
            reason: String(a.reason || 'Consultation'),
            created_at: String(a.created_at || new Date().toISOString()),
          };
        });
        setAppointments(mappedAppts);
      }

      return {
        ok: true,
        message: `Connected! Loaded ${res.doctors?.length || 0} doctors, ${res.slots?.length || 0} slots, and ${res.appointments?.length || 0} appointments from your Google Sheet.`,
      };
    },
    [appsScriptUrl]
  );

  // Auto-sync live Google Sheet data once on startup when SCRIPT_URL is configured
  useEffect(() => {
    if (appsScriptUrl && appsScriptUrl.startsWith('http')) {
      syncFromAppsScript(appsScriptUrl);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const resetDemoData = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setDoctors(INITIAL_DOCTORS);
    setSlots(buildInitialSlots());
    setAppointments(buildInitialAppointments());
    setActivePatientId('PT-1042');
  }, []);

  return (
    <ClinicContext.Provider
      value={{
        theme,
        toggleTheme,
        route,
        navigate,
        hospitals,
        doctors,
        slots,
        appointments,
        selectedHospitalId,
        setSelectedHospitalId,
        selectedDoctorId,
        setSelectedDoctorId,
        selectedDate,
        setSelectedDate,
        activePatientId,
        setActivePatientId,
        authReady,
        firebaseUser,
        accountProfile,
        firebaseConnected,
        firebaseNotice,
        clearFirebaseNotice,
        signUpWithEmail,
        signInWithEmail,
        signInWithGoogle,
        startPreviewSession,
        signOutAccount,
        updateAccountProfile,
        openDoctorAvailability,
        bookAppointment,
        cancelAppointment,
        confirmAppointment,
        addDoctor,
        updateDoctor,
        removeDoctor,
        addCustomSlot,
        generateDayScheduleSlots,
        toggleSlotBlocked,
        syncHospitalDatabaseToFirestore,
        appsScriptUrl,
        appsScriptStatus,
        syncFromAppsScript,
        resetDemoData,
      }}
    >
      {children}
    </ClinicContext.Provider>
  );
}

export function useClinic(): ClinicContextValue {
  const ctx = useContext(ClinicContext);
  if (!ctx) {
    throw new Error('useClinic must be used within a ClinicProvider');
  }
  return ctx;
}

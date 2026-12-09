import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Database,
  LogIn,
  LogOut,
  ShieldCheck,
  User,
  UserPlus,
} from 'lucide-react';
import { useClinic } from '../context/ClinicContext';
import { AccountRole } from '../types/clinic';
import { DocConnectLogo } from '../components/DocConnectLogo';

type AuthMode = 'login' | 'signup';

export function AccountPage() {
  const {
    hospitals,
    accountProfile,
    firebaseUser,
    firebaseConnected,
    firebaseNotice,
    clearFirebaseNotice,
    signInWithEmail,
    signUpWithEmail,
    signInWithGoogle,
    startPreviewSession,
    signOutAccount,
    updateAccountProfile,
    appointments,
    navigate,
  } = useClinic();

  const [mode, setMode] = useState<AuthMode>('login');
  const [role, setRole] = useState<AccountRole>('patient');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [hospitalId, setHospitalId] = useState(hospitals[1]?.id || hospitals[0].id);
  const [departmentTitle, setDepartmentTitle] = useState('Clinic Operations Coordinator');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'error' | 'success'; text: string } | null>(
    null
  );

  // Editable profile fields when signed in
  const [editPhone, setEditPhone] = useState('');
  const [editBloodGroup, setEditBloodGroup] = useState('');
  const [editDob, setEditDob] = useState('');
  const [editEmergency, setEditEmergency] = useState('');
  const [editDeptTitle, setEditDeptTitle] = useState('');
  const [editHospitalId, setEditHospitalId] = useState('');
  const [profileSaved, setProfileSaved] = useState(false);

  useEffect(() => {
    if (!accountProfile) return;
    if (accountProfile.role === 'patient') {
      setEditPhone(accountProfile.phone || '');
      setEditBloodGroup(accountProfile.bloodGroup || '');
      setEditDob(accountProfile.dateOfBirth || '');
      setEditEmergency(accountProfile.emergencyContact || '');
    } else {
      setEditDeptTitle(accountProfile.departmentTitle || '');
      setEditHospitalId(accountProfile.hospitalId || hospitals[0].id);
    }
  }, [accountProfile, hospitals]);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setSubmitting(true);

    try {
      if (mode === 'login') {
        const res = await signInWithEmail({ email, password });
        if (!res.ok) {
          setFeedback({ type: 'error', text: res.message || 'Could not log in.' });
        }
      } else {
        if (!fullName.trim()) {
          setFeedback({ type: 'error', text: 'Please enter your full name.' });
          setSubmitting(false);
          return;
        }
        const res = await signUpWithEmail({
          fullName,
          email,
          password,
          role,
          phone,
          hospitalId,
          departmentTitle,
        });
        if (!res.ok) {
          setFeedback({ type: 'error', text: res.message || 'Could not create account.' });
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleAuth = async () => {
    setFeedback(null);
    setSubmitting(true);
    try {
      const res = await signInWithGoogle({
        role,
        phone,
        hospitalId,
        departmentTitle,
      });
      if (!res.ok) {
        setFeedback({ type: 'error', text: res.message || 'Google sign-in failed.' });
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accountProfile) return;
    if (accountProfile.role === 'patient') {
      await updateAccountProfile({
        phone: editPhone,
        bloodGroup: editBloodGroup,
        dateOfBirth: editDob,
        emergencyContact: editEmergency,
      });
    } else {
      await updateAccountProfile({
        hospitalId: editHospitalId,
        departmentTitle: editDeptTitle,
      });
    }
    setProfileSaved(true);
    setTimeout(() => setProfileSaved(false), 2500);
  };

  if (accountProfile) {
    const isStaff = accountProfile.role === 'staff';
    const staffHospital = isStaff
      ? hospitals.find((h) => h.id === accountProfile.hospitalId)
      : null;
    const myApptsCount = !isStaff
      ? appointments.filter((a) => a.patient_id === accountProfile.patientId).length
      : 0;

    return (
      <div className="page-enter max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800">
          <div>
            <p className="text-xs font-semibold text-teal-700 dark:text-teal-400">
              {isStaff ? 'Hospital Staff Account' : 'Patient Account Portal'}
            </p>
            <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
              {accountProfile.fullName}
            </h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              {accountProfile.email} ·{' '}
              <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">
                {isStaff ? accountProfile.staffBadgeId : accountProfile.patientId}
              </span>
            </p>
          </div>

          <button
            type="button"
            onClick={signOutAccount}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg transition-colors self-start sm:self-auto"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>

        {firebaseNotice && (
          <div className="mt-6 flex items-start justify-between gap-4 p-4 rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200">
            <p>{firebaseNotice}</p>
            <button
              type="button"
              onClick={clearFirebaseNotice}
              className="font-semibold underline shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}

        <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left: Account Summary & Database Connection */}
          <div className="lg:col-span-5 space-y-5">
            <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
              <div className="flex items-center gap-3">
                <div
                  className={`w-11 h-11 rounded-xl flex items-center justify-center ${
                    isStaff ? 'bg-slate-900 dark:bg-slate-800 text-white' : 'bg-teal-700 text-white'
                  }`}
                >
                  {isStaff ? <ShieldCheck className="w-5 h-5" /> : <User className="w-5 h-5" />}
                </div>
                <div>
                  <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                    {isStaff ? 'Hospital Staff Credentials' : 'Patient Record Summary'}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {firebaseUser ? 'Authenticated via Firebase Auth' : 'Preview Session Active'}
                  </p>
                </div>
              </div>

              <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 dark:text-slate-400">Database Partition</span>
                  <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">
                    {isStaff ? 'hospital_staff_db' : 'patients_db'}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 dark:text-slate-400">Firestore Link</span>
                  <span className="inline-flex items-center gap-1 font-semibold text-teal-700 dark:text-teal-400">
                    <Database className="w-3.5 h-3.5" />
                    {firebaseConnected ? 'Connected (docconnect-de3ae)' : 'Local Sync Ready'}
                  </span>
                </div>
                {isStaff ? (
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 dark:text-slate-400">Assigned Hospital</span>
                    <span className="font-semibold text-slate-900 dark:text-slate-100 text-right">
                      {staffHospital?.name || 'All Network Clinics'}
                    </span>
                  </div>
                ) : (
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 dark:text-slate-400">Booked Appointments</span>
                    <span className="font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                      {myApptsCount}
                    </span>
                  </div>
                )}
              </div>

              <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800">
                {isStaff ? (
                  <button
                    type="button"
                    onClick={() => navigate('clinic-console')}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 rounded-lg transition-colors"
                  >
                    <span>Open Clinic Console</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => navigate('my-appointments')}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors"
                  >
                    <span>View My Appointments</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                )}
              </div>
            </section>
          </div>

          {/* Right: Editable Account Information */}
          <section className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              {isStaff ? 'Hospital Staff Assignment' : 'Patient Health & Contact Info'}
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {isStaff
                ? 'This record authorizes doctor roster updates and slot availability management.'
                : 'Stored securely in the Patient Accounts database for fast appointment check-in.'}
            </p>

            <form onSubmit={handleSaveProfile} className="mt-5 space-y-4">
              {isStaff ? (
                <>
                  <div>
                    <label
                      htmlFor="staff-hospital-select"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                    >
                      Assigned Hospital / Clinic
                    </label>
                    <select
                      id="staff-hospital-select"
                      value={editHospitalId}
                      onChange={(e) => setEditHospitalId(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600"
                    >
                      {hospitals.map((h) => (
                        <option key={h.id} value={h.id}>
                          {h.name} ({h.category})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="staff-dept-title"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                    >
                      Staff Role / Title
                    </label>
                    <input
                      id="staff-dept-title"
                      type="text"
                      value={editDeptTitle}
                      onChange={(e) => setEditDeptTitle(e.target.value)}
                      className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
                    />
                  </div>
                </>
              ) : (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="profile-phone"
                        className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                      >
                        Phone Number
                      </label>
                      <input
                        id="profile-phone"
                        type="tel"
                        value={editPhone}
                        onChange={(e) => setEditPhone(e.target.value)}
                        className="w-full px-3 py-2 text-sm tabular-nums bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="profile-blood"
                        className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                      >
                        Blood Group
                      </label>
                      <select
                        id="profile-blood"
                        value={editBloodGroup}
                        onChange={(e) => setEditBloodGroup(e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600"
                      >
                        <option value="Not specified">Not specified</option>
                        <option value="A+">A+</option>
                        <option value="A-">A-</option>
                        <option value="B+">B+</option>
                        <option value="B-">B-</option>
                        <option value="O+">O+</option>
                        <option value="O-">O-</option>
                        <option value="AB+">AB+</option>
                        <option value="AB-">AB-</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="profile-dob"
                        className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                      >
                        Date of Birth
                      </label>
                      <input
                        id="profile-dob"
                        type="date"
                        value={editDob}
                        onChange={(e) => setEditDob(e.target.value)}
                        className="w-full px-3 py-2 text-sm tabular-nums bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="profile-emergency"
                        className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                      >
                        Emergency Contact
                      </label>
                      <input
                        id="profile-emergency"
                        type="text"
                        value={editEmergency}
                        onChange={(e) => setEditEmergency(e.target.value)}
                        placeholder="Name · Phone number"
                        className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
                      />
                    </div>
                  </div>
                </>
              )}

              <div className="pt-2 flex items-center justify-between gap-4">
                {profileSaved ? (
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                    <CheckCircle2 className="w-4 h-4" />
                    Changes saved
                  </span>
                ) : (
                  <span />
                )}

                <button
                  type="submit"
                  className="px-5 py-2 text-sm font-semibold text-white bg-gradient-to-r from-teal-700 to-blue-800 hover:from-teal-600 hover:to-blue-700 rounded-lg transition-all"
                >
                  Save Profile
                </button>
              </div>
            </form>
          </section>
        </div>
      </div>
    );
  }

  return (
    <div className="page-enter max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Dual-Database Architecture Info */}
        <div className="lg:col-span-5 space-y-6">
          <div>
            <div className="inline-flex items-center gap-2.5 mb-2">
              <DocConnectLogo className="w-8 h-8 shrink-0" />
              <p className="text-xs font-semibold text-teal-700 dark:text-teal-400">DocConnect Accounts</p>
            </div>
            <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight [text-wrap:balance]">
              Log in or create your DocConnect account.
            </h1>
            <p className="mt-2.5 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Patients and hospital staff access separate dedicated database workspaces tailored to
              their responsibilities.
            </p>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-lg bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 flex items-center justify-center shrink-0">
                <User className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Patient Accounts Database
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5 leading-relaxed">
                  Stores your patient profile, contact details, and booked appointments across any
                  hospital.
                </p>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-start gap-3">
              <div className="w-9 h-9 rounded-lg bg-slate-900 dark:bg-slate-800 text-white flex items-center justify-center shrink-0">
                <Building2 className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Hospital Staff Database
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5 leading-relaxed">
                  Restricted exclusively to hospital staff to add/edit doctors and manage daily
                  slot availability.
                </p>
              </div>
            </div>
          </div>

          {/* Instant Demo Role Access */}
          <div className="bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
            <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
              Quick Preview Access (No Setup Needed)
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
              Test the Patient or Hospital Staff database workflows immediately:
            </p>
            <div className="mt-3 flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => startPreviewSession('patient')}
                className="px-3.5 py-2 text-xs font-semibold text-teal-800 dark:text-teal-300 bg-white dark:bg-slate-800 hover:bg-teal-50 dark:hover:bg-teal-950/60 border border-teal-200 dark:border-teal-800 rounded-lg transition-colors"
              >
                Preview as Patient
              </button>
              <button
                type="button"
                onClick={() => startPreviewSession('staff', hospitalId)}
                className="px-3.5 py-2 text-xs font-semibold text-white bg-slate-900 dark:bg-teal-700 hover:bg-slate-800 dark:hover:bg-teal-600 rounded-lg transition-colors"
              >
                Preview as Hospital Staff
              </button>
            </div>
          </div>
        </div>

        {/* Right: Auth Card */}
        <section className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 sm:p-8 shadow-sm">
          {/* Login / Sign Up Switch */}
          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg mb-6">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setFeedback(null);
              }}
              className={`flex-1 inline-flex items-center justify-center gap-2 py-2 text-xs font-semibold rounded-md transition-all ${
                mode === 'login'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Log In</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('signup');
                setFeedback(null);
              }}
              className={`flex-1 inline-flex items-center justify-center gap-2 py-2 text-xs font-semibold rounded-md transition-all ${
                mode === 'signup'
                  ? 'bg-white dark:bg-slate-900 text-teal-800 dark:text-teal-300 shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Sign Up</span>
            </button>
          </div>

          {feedback && (
            <div
              role="alert"
              className={`mb-5 p-3.5 rounded-lg text-xs leading-relaxed border ${
                feedback.type === 'error'
                  ? 'bg-rose-50 dark:bg-rose-950/60 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200'
                  : 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
              }`}
            >
              {feedback.text}
            </div>
          )}

          {/* Account Role Selection */}
          <div className="mb-5">
            <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
              {mode === 'signup' ? 'Register Account As' : 'Account Role (for first-time Google sign-in)'}
            </span>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setRole('patient')}
                className={`p-3 rounded-lg border text-left transition-all ${
                  role === 'patient'
                    ? 'border-teal-600 bg-teal-50/70 dark:bg-teal-950/50 text-teal-950 dark:text-teal-200'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-600'
                }`}
              >
                <p className="text-xs font-bold">Patient</p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">Book & track visits</p>
              </button>

              <button
                type="button"
                onClick={() => setRole('staff')}
                className={`p-3 rounded-lg border text-left transition-all ${
                  role === 'staff'
                    ? 'border-slate-900 dark:border-teal-500 bg-slate-900 dark:bg-slate-800 text-white'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-600'
                }`}
              >
                <p className="text-xs font-bold">Hospital Staff</p>
                <p
                  className={`text-[11px] mt-0.5 ${
                    role === 'staff' ? 'text-slate-300' : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  Manage doctors &amp; slots
                </p>
              </button>
            </div>
          </div>

          <form onSubmit={handleAuthSubmit} className="space-y-4">
            {mode === 'signup' && (
              <div>
                <label
                  htmlFor="auth-full-name"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  Full Name
                </label>
                <input
                  id="auth-full-name"
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Dr. Jordan Reyes or Elena Rostova"
                  required
                  className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
              </div>
            )}

            <div>
              <label
                htmlFor="auth-email"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Email Address
              </label>
              <input
                id="auth-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                required
                className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>

            <div>
              <label
                htmlFor="auth-password"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Password
              </label>
              <input
                id="auth-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                required
                className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>

            {mode === 'signup' && role === 'patient' && (
              <div>
                <label
                  htmlFor="auth-phone"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  Phone Number
                </label>
                <input
                  id="auth-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="(555) 234-8910"
                  className="w-full px-3.5 py-2.5 text-sm tabular-nums bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
              </div>
            )}

            {role === 'staff' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div>
                  <label
                    htmlFor="auth-hospital"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                  >
                    Hospital / Clinic
                  </label>
                  <select
                    id="auth-hospital"
                    value={hospitalId}
                    onChange={(e) => setHospitalId(e.target.value)}
                    className="w-full px-3 py-2.5 text-xs font-medium border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600"
                  >
                    {hospitals.map((h) => (
                      <option key={h.id} value={h.id}>
                        {h.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="auth-dept-title"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                  >
                    Staff Title
                  </label>
                  <input
                    id="auth-dept-title"
                    type="text"
                    value={departmentTitle}
                    onChange={(e) => setDepartmentTitle(e.target.value)}
                    className="w-full px-3 py-2.5 text-xs bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-gradient-to-r from-teal-700 to-blue-800 hover:from-teal-600 hover:to-blue-700 disabled:opacity-60 rounded-lg shadow-xs transition-all"
            >
              {submitting
                ? 'Authenticating...'
                : mode === 'login'
                  ? 'Log In to DocConnect'
                  : `Create ${role === 'staff' ? 'Hospital Staff' : 'Patient'} Account`}
            </button>
          </form>

          <div className="my-5 flex items-center gap-3">
            <div className="h-px bg-slate-200 dark:bg-slate-800 flex-1" />
            <span className="text-xs text-slate-400">or</span>
            <div className="h-px bg-slate-200 dark:bg-slate-800 flex-1" />
          </div>

          <button
            type="button"
            disabled={submitting}
            onClick={handleGoogleAuth}
            className="w-full py-2.5 px-4 text-sm font-semibold text-slate-800 dark:text-slate-100 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 border border-slate-300 dark:border-slate-700 rounded-lg transition-colors flex items-center justify-center gap-2.5"
          >
            <span>Continue with Google ({role === 'staff' ? 'Staff' : 'Patient'})</span>
          </button>
        </section>
      </div>
    </div>
  );
}

import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Building2,
  CloudUpload,
  Lock,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Trash2,
  Unlock,
} from 'lucide-react';
import { useClinic } from '../context/ClinicContext';
import { formatReadableDate, formatSlotTime, getOffsetDateString } from '../data/mockClinicData';
import { Doctor } from '../types/clinic';

export function ClinicConsolePage() {
  const {
    hospitals,
    doctors,
    slots,
    appointments,
    accountProfile,
    navigate,
    startPreviewSession,
    toggleSlotBlocked,
    confirmAppointment,
    cancelAppointment,
    addDoctor,
    updateDoctor,
    removeDoctor,
    addCustomSlot,
    generateDayScheduleSlots,
    syncHospitalDatabaseToFirestore,
    appsScriptUrl,
    appsScriptStatus,
    syncFromAppsScript,
    resetDemoData,
  } = useClinic();

  const isStaffUser = accountProfile?.role === 'staff';
  const assignedHospitalId =
    accountProfile?.role === 'staff' ? accountProfile.hospitalId : hospitals[0]?.id || 'hosp-1';

  // Time-by-time database inspector filters (visible to everyone)
  const [slotTableDoctorFilter, setSlotTableDoctorFilter] = useState<string>('all');
  const [slotTableDateFilter, setSlotTableDateFilter] = useState<string>('all');
  const [slotTableStatusFilter, setSlotTableStatusFilter] = useState<'all' | 'available' | 'booked'>('all');

  // Staff console state
  const [consoleHospitalId, setConsoleHospitalId] = useState<string>('all');
  const [consoleDoctorId, setConsoleDoctorId] = useState<string>(doctors[0]?.id || 'doc_1');
  const [consoleDate, setConsoleDate] = useState<string>(() => getOffsetDateString(0));
  const [syncMessage, setSyncMessage] = useState<string | null>(null);
  const [sheetUrlInput, setSheetUrlInput] = useState<string>(appsScriptUrl);
  const [isSyncingSheet, setIsSyncingSheet] = useState(false);

  // Add / Edit Doctor Form state
  const [showDoctorForm, setShowDoctorForm] = useState(false);
  const [editingDoctorId, setEditingDoctorId] = useState<string | null>(null);
  const [docName, setDocName] = useState('');
  const [docSpecialty, setDocSpecialty] = useState('General Medicine');
  const [docCity, setDocCity] = useState('');
  const [docCredentials, setDocCredentials] = useState('');
  const [docHospitalId, setDocHospitalId] = useState(assignedHospitalId);
  const [docWing, setDocWing] = useState('OPD Room 101');
  const [docFee, setDocFee] = useState('');
  const [docExp, setDocExp] = useState('');
  const [docBio, setDocBio] = useState('');

  // Custom slot quick-add
  const [newSlotStart, setNewSlotStart] = useState('17:00');
  const [newSlotEnd, setNewSlotEnd] = useState('17:30');

  useEffect(() => {
    if (consoleHospitalId !== 'all' && !hospitals.some((h) => h.id === consoleHospitalId)) {
      setConsoleHospitalId('all');
    }
  }, [hospitals, consoleHospitalId]);

  useEffect(() => {
    if (doctors.length > 0 && !doctors.some((d) => d.id === consoleDoctorId)) {
      setConsoleDoctorId(doctors[0].id);
    }
  }, [doctors, consoleDoctorId]);

  useEffect(() => {
    const docDates = slots
      .filter((s) => s.doctor_id === consoleDoctorId)
      .map((s) => s.start_at.split('T')[0])
      .sort();
    if (docDates.length > 0 && !docDates.includes(consoleDate)) {
      setConsoleDate(docDates[0]);
    }
  }, [slots, consoleDoctorId, consoleDate]);

  const getHospitalName = (hospId: string) =>
    hospitals.find((h) => h.id === hospId)?.name || 'Partner Hospital';

  const getDoctorName = (doctorId: string) =>
    doctors.find((d) => d.id === doctorId)?.name || 'Specialist';

  const consoleDoctors = useMemo(() => {
    if (consoleHospitalId === 'all') return doctors;
    return doctors.filter((d) => d.hospital_id === consoleHospitalId);
  }, [doctors, consoleHospitalId]);

  const consoleSlotsForDay = useMemo(() => {
    return slots
      .filter((s) => s.doctor_id === consoleDoctorId && s.start_at.split('T')[0] === consoleDate)
      .sort((a, b) => a.start_at.localeCompare(b.start_at));
  }, [slots, consoleDoctorId, consoleDate]);

  const upcomingConsoleDates = useMemo(() => {
    const dates = Array.from(
      new Set(slots.filter((s) => s.doctor_id === consoleDoctorId).map((s) => s.start_at.split('T')[0]))
    ).sort();
    return dates.length > 0 ? dates.slice(0, 8) : [getOffsetDateString(0)];
  }, [slots, consoleDoctorId]);

  const getDoctorSlotStats = (doctorId: string) => {
    const docSlots = slots
      .filter((s) => s.doctor_id === doctorId)
      .sort((a, b) => a.start_at.localeCompare(b.start_at));
    const openSlots = docSlots.filter((s) => s.status === 'available');
    const booked = docSlots.filter((s) => s.status !== 'available').length;
    const openTimesPreview = openSlots
      .slice(0, 4)
      .map((s) => `${formatReadableDate(s.start_at.split('T')[0])} · ${formatSlotTime(s.start_at)}`)
      .join(', ');
    return {
      total: docSlots.length,
      available: openSlots.length,
      booked,
      openTimesPreview:
        openSlots.length > 4
          ? `${openTimesPreview} (+${openSlots.length - 4} more)`
          : openTimesPreview,
    };
  };

  const availableSlotDatesInDb = useMemo(() => {
    return Array.from(new Set(slots.map((s) => s.start_at.split('T')[0]))).sort();
  }, [slots]);

  const filteredDatabaseSlots = useMemo(() => {
    return slots
      .filter((s) => {
        if (slotTableDoctorFilter !== 'all' && s.doctor_id !== slotTableDoctorFilter) return false;
        const d = s.start_at.split('T')[0];
        if (slotTableDateFilter !== 'all' && d !== slotTableDateFilter) return false;
        if (slotTableStatusFilter === 'available' && s.status !== 'available') return false;
        if (slotTableStatusFilter === 'booked' && s.status === 'available') return false;
        return true;
      })
      .sort((a, b) => a.start_at.localeCompare(b.start_at));
  }, [slots, slotTableDoctorFilter, slotTableDateFilter, slotTableStatusFilter]);

  const openAddDoctorForm = () => {
    setEditingDoctorId(null);
    setDocName('');
    setDocSpecialty('General Medicine');
    setDocCity(hospitals[0]?.district || '');
    setDocCredentials('');
    setDocHospitalId(
      consoleHospitalId === 'all' ? hospitals[0]?.id || assignedHospitalId : consoleHospitalId
    );
    setDocWing('OPD Room 101');
    setDocFee('');
    setDocExp('');
    setDocBio('');
    setShowDoctorForm(true);
  };

  const openEditDoctorForm = (docItem: Doctor) => {
    setEditingDoctorId(docItem.id);
    setDocName(docItem.name);
    setDocSpecialty(docItem.specialty);
    setDocCity(docItem.city || hospitals.find((h) => h.id === docItem.hospital_id)?.district || '');
    setDocCredentials(docItem.credentials || '');
    setDocHospitalId(docItem.hospital_id);
    setDocWing(docItem.clinicWing);
    setDocFee(docItem.consultationFee ? String(docItem.consultationFee) : '');
    setDocExp(docItem.experienceYears ? String(docItem.experienceYears) : '');
    setDocBio(docItem.bio);
    setShowDoctorForm(true);
  };

  const handleSaveDoctor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!docName.trim()) return;

    if (editingDoctorId) {
      await updateDoctor(editingDoctorId, {
        name: docName.trim(),
        specialty: docSpecialty.trim(),
        city: docCity.trim() || undefined,
        credentials: docCredentials.trim() || undefined,
        hospital_id: docHospitalId,
        clinicWing: docWing.trim(),
        consultationFee: docFee ? Number(docFee) : undefined,
        experienceYears: docExp ? Number(docExp) : undefined,
        bio: docBio.trim(),
      });
    } else {
      const created = await addDoctor({
        hospital_id: docHospitalId,
        name: docName,
        specialty: docSpecialty,
        city: docCity.trim() || undefined,
        credentials: docCredentials.trim() || undefined,
        bio:
          docBio.trim() ||
          `Experienced ${docSpecialty} specialist seeing outpatient appointments at ${getHospitalName(docHospitalId)}.`,
        experienceYears: docExp ? Number(docExp) : undefined,
        clinicWing: docWing,
        consultationFee: docFee ? Number(docFee) : undefined,
      });
      setConsoleDoctorId(created.id);
    }
    setShowDoctorForm(false);
  };

  const handleFirestoreSync = async () => {
    const res = await syncHospitalDatabaseToFirestore();
    setSyncMessage(res.message);
    setTimeout(() => setSyncMessage(null), 5000);
  };

  const handleAppsScriptSync = async () => {
    setIsSyncingSheet(true);
    const res = await syncFromAppsScript(sheetUrlInput);
    setIsSyncingSheet(false);
    setSyncMessage(res.message);
    setTimeout(() => setSyncMessage(null), 6000);
  };

  return (
    <div className="page-enter max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 pb-6 border-b border-slate-200 dark:border-slate-800">
        <div>
          <p className="text-xs font-semibold text-teal-700 dark:text-teal-400">
            Hospital Database &amp; Google Sheets Control
          </p>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
            Clinic Console
          </h1>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
            Inspect live doctor slot counts, sync with your Google Sheet database, and manage doctors,
            slots, and appointments.
          </p>
        </div>

        {appsScriptUrl && (
          <button
            type="button"
            onClick={handleAppsScriptSync}
            disabled={isSyncingSheet}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-teal-800 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/60 border border-teal-200 dark:border-teal-800 rounded-lg transition-colors self-start lg:self-auto"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isSyncingSheet ? 'animate-spin' : ''}`} />
            <span>{isSyncingSheet ? 'Syncing Sheet...' : 'Refresh from Google Sheet'}</span>
          </button>
        )}
      </div>

      {/* Live Doctor & Slot Summary Table (Visible to everyone for quick database overview) */}
      <section className="mt-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Doctor &amp; Slot Availability Overview
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Live database snapshot showing each doctor&apos;s hospital, city, open slots, and booked
              slots.
            </p>
          </div>
          <span className="text-xs font-semibold text-teal-700 dark:text-teal-400">
            {appsScriptStatus === 'connected'
              ? 'Google Sheet Live'
              : appsScriptStatus === 'fallback'
                ? 'Fallback Data Active'
                : 'Local Database'}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/70 text-xs font-semibold text-slate-600 dark:text-slate-300">
                <th className="py-3 px-5">Doctor</th>
                <th className="py-3 px-5">Specialty &amp; Hospital</th>
                <th className="py-3 px-5 text-right">Total</th>
                <th className="py-3 px-5 text-right">Available (Khali)</th>
                <th className="py-3 px-5 text-right">Booked</th>
                <th className="py-3 px-5">Open Time Slots</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-sm">
              {doctors.map((doc) => {
                const stats = getDoctorSlotStats(doc.id);
                const hosp = hospitals.find((h) => h.id === doc.hospital_id);
                return (
                  <tr
                    key={doc.id}
                    className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition-colors"
                  >
                    <td className="py-3.5 px-5 font-semibold text-slate-900 dark:text-white whitespace-nowrap">
                      {doc.name}
                    </td>
                    <td className="py-3.5 px-5 text-xs">
                      <span className="text-teal-700 dark:text-teal-400 font-medium">
                        {doc.specialty}
                      </span>
                      <span className="block text-slate-500 dark:text-slate-400">
                        {hosp?.name || 'Partner Clinic'} · {doc.city || hosp?.district}
                      </span>
                    </td>
                    <td className="py-3.5 px-5 text-right font-mono font-semibold text-slate-900 dark:text-slate-200 tabular-nums">
                      {stats.total}
                    </td>
                    <td className="py-3.5 px-5 text-right font-mono font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
                      {stats.available}
                    </td>
                    <td className="py-3.5 px-5 text-right font-mono font-semibold text-amber-700 dark:text-amber-400 tabular-nums">
                      {stats.booked}
                    </td>
                    <td className="py-3.5 px-5 text-xs text-slate-600 dark:text-slate-300 max-w-xs">
                      {stats.openTimesPreview ? (
                        <span className="font-mono text-[11px] text-emerald-800 dark:text-emerald-300">
                          {stats.openTimesPreview}
                        </span>
                      ) : (
                        <span className="text-slate-400 dark:text-slate-500">No open times</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Time-by-Time Slot Database Schedule (Shows exact time slots that are Empty vs Booked) */}
      <section className="mt-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Time-by-Time Slot Database Schedule
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Exact time windows stored in the <code className="font-mono">slots</code> database — see
              which times are Available (Khali) vs Booked.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter slot schedule by doctor"
              value={slotTableDoctorFilter}
              onChange={(e) => setSlotTableDoctorFilter(e.target.value)}
              className="px-3 py-1.5 text-xs font-medium border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100"
            >
              <option value="all">All Doctors ({doctors.length})</option>
              {doctors.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter slot schedule by date"
              value={slotTableDateFilter}
              onChange={(e) => setSlotTableDateFilter(e.target.value)}
              className="px-3 py-1.5 text-xs font-medium border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100"
            >
              <option value="all">All Dates ({availableSlotDatesInDb.length})</option>
              {availableSlotDatesInDb.map((d) => (
                <option key={d} value={d}>
                  {formatReadableDate(d)}
                </option>
              ))}
            </select>

            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
              {(['all', 'available', 'booked'] as const).map((statusOpt) => (
                <button
                  key={statusOpt}
                  type="button"
                  onClick={() => setSlotTableStatusFilter(statusOpt)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md whitespace-nowrap transition-colors ${
                    slotTableStatusFilter === statusOpt
                      ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs font-semibold'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {statusOpt === 'all'
                    ? 'All Times'
                    : statusOpt === 'available'
                      ? 'Available Only'
                      : 'Booked Only'}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="overflow-x-auto max-h-96 overflow-y-auto">
          <table className="w-full text-left border-collapse">
            <thead className="sticky top-0 bg-slate-50 dark:bg-slate-800 z-10">
              <tr className="border-b border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300">
                <th className="py-3 px-5">Date</th>
                <th className="py-3 px-5">Time Window</th>
                <th className="py-3 px-5">Session</th>
                <th className="py-3 px-5">Doctor</th>
                <th className="py-3 px-5">Availability</th>
                <th className="py-3 px-5">Patient / Room</th>
                {isStaffUser && <th className="py-3 px-5 text-right">Quick Toggle</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-xs">
              {filteredDatabaseSlots.length === 0 ? (
                <tr>
                  <td
                    colSpan={isStaffUser ? 7 : 6}
                    className="py-8 text-center text-slate-500 dark:text-slate-400"
                  >
                    No time slots match your selected filters.
                  </td>
                </tr>
              ) : (
                filteredDatabaseSlots.map((slot) => {
                  const datePart = slot.start_at.split('T')[0];
                  const hourNum = Number(slot.start_at.split('T')[1].split(':')[0]);
                  const sessionLabel =
                    slot.session ||
                    (hourNum < 12 ? 'Morning' : hourNum < 17 ? 'Afternoon' : 'Evening');
                  const matchedAppt = appointments.find(
                    (a) => a.slot_id === slot.id && a.status !== 'Cancelled'
                  );
                  const bookedByLabel = slot.bookedBy || matchedAppt?.patient_name;

                  return (
                    <tr
                      key={slot.id}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition-colors"
                    >
                      <td className="py-3 px-5 font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap tabular-nums">
                        {formatReadableDate(datePart)}
                      </td>
                      <td className="py-3 px-5 font-mono font-semibold text-slate-900 dark:text-white whitespace-nowrap tabular-nums">
                        {formatSlotTime(slot.start_at)} – {formatSlotTime(slot.end_at)}
                      </td>
                      <td className="py-3 px-5 text-slate-600 dark:text-slate-400">{sessionLabel}</td>
                      <td className="py-3 px-5 font-medium text-slate-900 dark:text-slate-100">
                        {getDoctorName(slot.doctor_id)}
                      </td>
                      <td className="py-3 px-5 font-semibold whitespace-nowrap">
                        {slot.status === 'available' ? (
                          <span className="text-emerald-700 dark:text-emerald-400">
                            Available (Khali)
                          </span>
                        ) : slot.status === 'booked' ? (
                          <span className="text-amber-700 dark:text-amber-400">Booked</span>
                        ) : (
                          <span className="text-slate-500 dark:text-slate-400">Blocked</span>
                        )}
                      </td>
                      <td className="py-3 px-5 text-slate-600 dark:text-slate-400">
                        {slot.status === 'available'
                          ? slot.room
                          : bookedByLabel
                            ? `${bookedByLabel} · ${slot.room}`
                            : slot.room}
                      </td>
                      {isStaffUser && (
                        <td className="py-3 px-5 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => toggleSlotBlocked(slot.id)}
                            className={`px-2.5 py-1 rounded text-[11px] font-semibold border transition-colors ${
                              slot.status === 'available'
                                ? 'text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/60 hover:bg-amber-100 dark:hover:bg-amber-900/60 border-amber-200 dark:border-amber-800'
                                : 'text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 border-emerald-200 dark:border-emerald-800'
                            }`}
                          >
                            {slot.status === 'available' ? 'Mark Booked' : 'Mark Available'}
                          </button>
                        </td>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {!isStaffUser ? (
        /* Staff Database Access Gate */
        <section className="mt-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-8 sm:p-10 text-center max-w-2xl mx-auto">
          <div className="w-12 h-12 rounded-xl bg-slate-900 dark:bg-teal-700 text-white flex items-center justify-center mx-auto">
            <Lock className="w-6 h-6" />
          </div>
          <h2 className="mt-4 font-display text-xl font-bold text-slate-900 dark:text-white">
            Hospital Staff Access Required
          </h2>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            Editing doctors, adding or toggling appointment slots, and updating the Google Sheet
            connector require a Hospital Staff session.
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => navigate('account')}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 rounded-lg transition-colors"
            >
              <span>Log In / Register as Hospital Staff</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => startPreviewSession('staff', hospitals[0]?.id)}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-slate-800 dark:text-slate-100 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors"
            >
              <span>Quick Staff Preview</span>
            </button>
          </div>
        </section>
      ) : (
        /* Authenticated Hospital Staff Console */
        <div className="mt-8 space-y-8">
          {/* Staff Context Banner */}
          <div className="bg-slate-900 dark:bg-slate-900/95 border border-slate-800 text-white rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-lg bg-teal-600 flex items-center justify-center shrink-0">
                <Building2 className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs text-teal-300 font-medium inline-flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>
                    Staff Workspace · {accountProfile.fullName} ({accountProfile.staffBadgeId})
                  </span>
                </p>
                <p className="text-sm font-semibold">
                  Managing:{' '}
                  {consoleHospitalId === 'all'
                    ? 'All Connected Hospitals'
                    : getHospitalName(consoleHospitalId)}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <select
                aria-label="Select hospital workspace"
                value={consoleHospitalId}
                onChange={(e) => {
                  const nextHosp = e.target.value;
                  setConsoleHospitalId(nextHosp);
                  const firstDoc =
                    nextHosp === 'all'
                      ? doctors[0]
                      : doctors.find((d) => d.hospital_id === nextHosp);
                  if (firstDoc) setConsoleDoctorId(firstDoc.id);
                }}
                className="px-3 py-2 text-xs font-medium bg-slate-800 border border-slate-700 text-white rounded-lg"
              >
                <option value="all">All Network Hospitals</option>
                {hospitals.map((h) => (
                  <option key={h.id} value={h.id}>
                    {h.name}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={handleFirestoreSync}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-teal-600 hover:bg-teal-500 text-white rounded-lg transition-colors"
              >
                <CloudUpload className="w-3.5 h-3.5" />
                <span>Sync DB to Firestore</span>
              </button>

              <button
                type="button"
                onClick={resetDemoData}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Demo</span>
              </button>
            </div>
          </div>

          {syncMessage && (
            <div className="p-3.5 rounded-lg bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800 text-xs text-teal-900 dark:text-teal-200">
              {syncMessage}
            </div>
          )}

          {/* Google Sheets Apps Script Web App Connector */}
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
              <div>
                <h2 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                  Google Sheets Apps Script Web App URL
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Connected to <code className="font-mono">src/lib/appsScript.ts</code>. You can
                  also test a different deployment URL here.
                </p>
              </div>
              <span className="text-xs font-semibold text-teal-700 dark:text-teal-400">
                Status:{' '}
                {appsScriptStatus === 'connected'
                  ? 'Live Sheet Connected'
                  : appsScriptStatus === 'fallback'
                    ? 'Fallback Mode'
                    : 'Not Configured'}
              </span>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5">
              <input
                type="url"
                value={sheetUrlInput}
                onChange={(e) => setSheetUrlInput(e.target.value)}
                placeholder="https://script.google.com/macros/s/.../exec"
                aria-label="Google Apps Script Web App URL"
                className="flex-1 px-3 py-2 text-xs font-mono border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
              <button
                type="button"
                onClick={handleAppsScriptSync}
                className="px-4 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 rounded-lg whitespace-nowrap transition-colors"
              >
                Connect &amp; Sync Sheet
              </button>
            </div>
          </section>

          {/* 1. Hospital Doctors Database Management */}
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                  Hospital Doctors Database
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                  Add specialists, update hospital details, or remove physicians from the directory.
                </p>
              </div>
              <button
                type="button"
                onClick={openAddDoctorForm}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 rounded-lg transition-colors self-start sm:self-auto"
              >
                <Plus className="w-4 h-4" />
                <span>Add Doctor</span>
              </button>
            </div>

            {showDoctorForm && (
              <form
                onSubmit={handleSaveDoctor}
                className="mt-5 p-5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-4"
              >
                <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                  {editingDoctorId ? 'Edit Doctor Record' : 'Register New Doctor'}
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Doctor Name
                    </label>
                    <input
                      type="text"
                      value={docName}
                      onChange={(e) => setDocName(e.target.value)}
                      placeholder="Dr. Anita Verma"
                      required
                      className="w-full px-3 py-2 text-xs border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Specialty
                    </label>
                    <input
                      type="text"
                      value={docSpecialty}
                      onChange={(e) => setDocSpecialty(e.target.value)}
                      required
                      className="w-full px-3 py-2 text-xs border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      City
                    </label>
                    <input
                      type="text"
                      value={docCity}
                      onChange={(e) => setDocCity(e.target.value)}
                      placeholder="New York"
                      className="w-full px-3 py-2 text-xs border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Hospital Assignment
                    </label>
                    <select
                      value={docHospitalId}
                      onChange={(e) => setDocHospitalId(e.target.value)}
                      className="w-full px-3 py-2 text-xs border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                    >
                      {hospitals.map((h) => (
                        <option key={h.id} value={h.id}>
                          {h.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Credentials{' '}
                      <span className="font-normal text-slate-400 dark:text-slate-500">(opt.)</span>
                    </label>
                    <input
                      type="text"
                      value={docCredentials}
                      onChange={(e) => setDocCredentials(e.target.value)}
                      placeholder="MD"
                      className="w-full px-3 py-2 text-xs border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        Fee ($)
                      </label>
                      <input
                        type="number"
                        value={docFee}
                        onChange={(e) => setDocFee(e.target.value)}
                        placeholder="Opt."
                        className="w-full px-2.5 py-2 text-xs tabular-nums border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        Yrs Exp
                      </label>
                      <input
                        type="number"
                        value={docExp}
                        onChange={(e) => setDocExp(e.target.value)}
                        placeholder="Opt."
                        className="w-full px-2.5 py-2 text-xs tabular-nums border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Clinical Bio
                  </label>
                  <textarea
                    rows={2}
                    value={docBio}
                    onChange={(e) => setDocBio(e.target.value)}
                    placeholder="Short clinical summary..."
                    className="w-full px-3 py-2 text-xs border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 resize-none"
                  />
                </div>

                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowDoctorForm(false)}
                    className="px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 rounded-lg"
                  >
                    {editingDoctorId ? 'Update Doctor' : 'Save Doctor to Database'}
                  </button>
                </div>
              </form>
            )}

            <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-3">
              {consoleDoctors.map((docItem) => {
                const stats = getDoctorSlotStats(docItem.id);
                return (
                  <div
                    key={docItem.id}
                    className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/50 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="font-display text-sm font-bold text-slate-900 dark:text-white truncate">
                        {docItem.name}
                        {docItem.credentials && (
                          <span className="font-sans font-normal text-xs text-slate-500 dark:text-slate-400">
                            {' '}
                            ({docItem.credentials})
                          </span>
                        )}
                      </p>
                      <p className="text-xs text-teal-700 dark:text-teal-400 font-medium truncate">
                        {docItem.specialty} · {getHospitalName(docItem.hospital_id)}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
                        {docItem.city || docItem.clinicWing} · {stats.available} open / {stats.total}{' '}
                        slots
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEditDoctorForm(docItem)}
                        aria-label={`Edit ${docItem.name}`}
                        className="p-2 rounded-lg text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white transition-colors"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeDoctor(docItem.id)}
                        aria-label={`Remove ${docItem.name}`}
                        className="p-2 rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* 2. Slot Schedule & Patient Bookings Desk */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <section className="lg:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                Slot Availability &amp; Custom Slot Control
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                Toggle any slot between Available (Khali) and Booked, or publish a new slot directly
                to your database.
              </p>

              <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="console-doc-select"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                  >
                    Doctor
                  </label>
                  <select
                    id="console-doc-select"
                    value={consoleDoctorId}
                    onChange={(e) => setConsoleDoctorId(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-medium border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                  >
                    {consoleDoctors.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name} ({d.specialty})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="console-date-select"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                  >
                    Date
                  </label>
                  <div className="flex items-center gap-1.5">
                    <input
                      id="console-date-select"
                      type="date"
                      value={consoleDate}
                      onChange={(e) => setConsoleDate(e.target.value)}
                      className="w-full px-3 py-2 text-xs font-medium border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 tabular-nums"
                    />
                    {upcomingConsoleDates.length > 0 && (
                      <select
                        aria-label="Quick pick scheduled date"
                        value={upcomingConsoleDates.includes(consoleDate) ? consoleDate : ''}
                        onChange={(e) => {
                          if (e.target.value) setConsoleDate(e.target.value);
                        }}
                        className="px-2 py-2 text-xs border border-slate-300 dark:border-slate-700 rounded-lg bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100"
                      >
                        <option value="">Dates</option>
                        {upcomingConsoleDates.map((d) => (
                          <option key={d} value={d}>
                            {formatReadableDate(d)}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                </div>
              </div>

              {/* Add custom slot or generate standard day slots */}
              <div className="mt-3 flex flex-wrap items-center gap-2 p-3 bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg">
                <input
                  type="time"
                  value={newSlotStart}
                  onChange={(e) => setNewSlotStart(e.target.value)}
                  aria-label="New slot start time"
                  className="px-2 py-1 text-xs font-mono border border-slate-300 dark:border-slate-700 rounded bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                />
                <span className="text-xs text-slate-500 dark:text-slate-400">to</span>
                <input
                  type="time"
                  value={newSlotEnd}
                  onChange={(e) => setNewSlotEnd(e.target.value)}
                  aria-label="New slot end time"
                  className="px-2 py-1 text-xs font-mono border border-slate-300 dark:border-slate-700 rounded bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                />
                <button
                  type="button"
                  onClick={() =>
                    addCustomSlot(consoleDoctorId, consoleDate, newSlotStart, newSlotEnd, 'OPD Room')
                  }
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 rounded-md"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Slot</span>
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    const added = await generateDayScheduleSlots(consoleDoctorId, consoleDate);
                    setSyncMessage(
                      added > 0
                        ? `Published ${added} standard Morning/Afternoon/Evening slots for ${formatReadableDate(consoleDate)}.`
                        : `All 6 standard time slots already exist for ${formatReadableDate(consoleDate)}.`
                    );
                    setTimeout(() => setSyncMessage(null), 5000);
                  }}
                  className="ml-auto inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-teal-800 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/60 border border-teal-200 dark:border-teal-800 rounded-md"
                >
                  <span>+ Generate 6 Day Slots</span>
                </button>
              </div>

              <div className="mt-4 space-y-2 max-h-72 overflow-y-auto pr-1">
                {consoleSlotsForDay.length === 0 ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400 py-6 text-center">
                    No slots scheduled for this date. Add a slot above to publish it.
                  </p>
                ) : (
                  consoleSlotsForDay.map((slot) => (
                    <div
                      key={slot.id}
                      className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/50 text-xs"
                    >
                      <div>
                        <span className="font-mono font-semibold text-slate-900 dark:text-white tabular-nums">
                          {formatSlotTime(slot.start_at)} – {formatSlotTime(slot.end_at)}
                        </span>
                        <span
                          className={`ml-2 font-semibold ${
                            slot.status === 'available'
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : 'text-amber-700 dark:text-amber-400'
                          }`}
                        >
                          {slot.status === 'available'
                            ? 'Available (Empty)'
                            : slot.status === 'booked'
                              ? 'Booked'
                              : 'Blocked'}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => toggleSlotBlocked(slot.id)}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md font-semibold transition-colors ${
                          slot.status === 'available'
                            ? 'text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/60 hover:bg-amber-100 dark:hover:bg-amber-900/60 border border-amber-200 dark:border-amber-800'
                            : 'text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 border border-emerald-200 dark:border-emerald-800'
                        }`}
                      >
                        {slot.status === 'available' ? (
                          <>
                            <Lock className="w-3 h-3" />
                            <span>Mark Booked</span>
                          </>
                        ) : (
                          <>
                            <Unlock className="w-3 h-3" />
                            <span>Mark Available</span>
                          </>
                        )}
                      </button>
                    </div>
                  ))
                )}
              </div>
            </section>

            <section className="lg:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                Active Patient Bookings Desk
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                Confirm pending reservations or cancel appointments (cancelling frees the slot back
                to Available in the database).
              </p>

              <div className="mt-4 space-y-2.5 max-h-96 overflow-y-auto pr-1">
                {appointments.filter((a) => a.status !== 'Cancelled').length === 0 ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400 py-8 text-center">
                    No active appointments in the database yet.
                  </p>
                ) : (
                  appointments
                    .filter((a) => a.status !== 'Cancelled')
                    .map((appt) => (
                      <div
                        key={appt.id}
                        className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/50 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="font-semibold text-slate-900 dark:text-white truncate">
                            <span className="font-mono">{appt.id}</span> · {appt.patient_name} (
                            {appt.patient_id})
                          </p>
                          <p className="text-slate-600 dark:text-slate-400 mt-0.5 truncate">
                            {appt.doctor_name || getDoctorName(appt.doctor_id)} ·{' '}
                            {appt.hospital_name || getHospitalName(appt.hospital_id)} ·{' '}
                            <span className="font-semibold text-slate-800 dark:text-slate-200">
                              {appt.status}
                            </span>
                          </p>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          {appt.status === 'Pending' && (
                            <button
                              type="button"
                              onClick={() => confirmAppointment(appt.id)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 font-semibold text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 border border-emerald-200 dark:border-emerald-800 rounded-md transition-colors"
                            >
                              <span>Confirm</span>
                              <ArrowRight className="w-3 h-3" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => cancelAppointment(appt.id)}
                            className="px-2.5 py-1.5 font-semibold text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/60 hover:bg-rose-100 dark:hover:bg-rose-900/60 border border-rose-200 dark:border-rose-800 rounded-md transition-colors"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    ))
                )}
              </div>
            </section>
          </div>
        </div>
      )}
    </div>
  );
}

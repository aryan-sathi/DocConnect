import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  User,
  X,
  XCircle,
} from 'lucide-react';
import { useClinic } from '../context/ClinicContext';
import { formatReadableDate, formatSlotTime, getOffsetDateString } from '../data/mockClinicData';
import { Appointment, AppointmentStatus } from '../types/clinic';
import { ClinicImage } from '../components/ClinicImage';

type StatusFilter = 'All' | AppointmentStatus;

export function MyAppointmentsPage() {
  const {
    hospitals,
    appointments,
    doctors,
    slots,
    accountProfile,
    activePatientId,
    setActivePatientId,
    cancelAppointment,
    appsScriptStatus,
    navigate,
  } = useClinic();

  const [statusFilter, setStatusFilter] = useState<StatusFilter>('All');
  const [showAllPatients, setShowAllPatients] = useState(
    () => appsScriptStatus === 'connected' && !accountProfile
  );
  const [pendingCancelAppt, setPendingCancelAppt] = useState<Appointment | null>(null);

  const uniquePatientIds = useMemo(() => {
    const ids = Array.from(new Set(appointments.map((a) => a.patient_id)));
    if (!ids.includes(activePatientId)) ids.unshift(activePatientId);
    return ids;
  }, [appointments, activePatientId]);

  const filteredAppointments = useMemo(() => {
    return appointments.filter((appt) => {
      const matchesPatient = showAllPatients || appt.patient_id === activePatientId;
      const matchesStatus = statusFilter === 'All' || appt.status === statusFilter;
      return matchesPatient && matchesStatus;
    });
  }, [appointments, showAllPatients, activePatientId, statusFilter]);

  const statusSummary = useMemo(() => {
    const base = appointments.filter(
      (a) => showAllPatients || a.patient_id === activePatientId
    );
    return {
      confirmed: base.filter((a) => a.status === 'Confirmed').length,
      pending: base.filter((a) => a.status === 'Pending').length,
      cancelled: base.filter((a) => a.status === 'Cancelled').length,
    };
  }, [appointments, showAllPatients, activePatientId]);

  const renderStatusBadge = (status: AppointmentStatus) => {
    switch (status) {
      case 'Confirmed':
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 px-2.5 py-1 rounded-md whitespace-nowrap">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
            Confirmed
          </span>
        );
      case 'Pending':
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 px-2.5 py-1 rounded-md whitespace-nowrap">
            <Clock className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400" />
            Pending
          </span>
        );
      case 'Cancelled':
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-800 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 px-2.5 py-1 rounded-md whitespace-nowrap">
            <XCircle className="w-3.5 h-3.5 text-rose-700 dark:text-rose-400" />
            Cancelled
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-2.5 py-1 rounded-md whitespace-nowrap">
            Completed
          </span>
        );
    }
  };

  const getSlotSchedule = (slotId: string) => {
    const slot = slots.find((s) => s.id === slotId);
    if (slot) {
      const dateStr = slot.start_at.split('T')[0];
      return {
        date: formatReadableDate(dateStr),
        time: `${formatSlotTime(slot.start_at)} – ${formatSlotTime(slot.end_at)}`,
        room: slot.room,
      };
    }
    return {
      date: formatReadableDate(getOffsetDateString(-3)),
      time: '10:30 AM – 11:00 AM',
      room: 'Suite 108',
    };
  };

  return (
    <div className="page-enter max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b border-slate-200 dark:border-slate-800">
        <div>
          <p className="text-xs font-semibold text-teal-700 dark:text-teal-400">Patient Accounts & Appointments DB</p>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
            My Appointments
          </h1>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
            Track scheduled visits across all partner hospitals or cancel reservations to release
            the slot back to the calendar.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2">
            <User className="w-4 h-4 text-slate-500 dark:text-slate-400" />
            <label htmlFor="patient-select" className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Patient:
            </label>
            <select
              id="patient-select"
              value={showAllPatients ? 'ALL' : activePatientId}
              onChange={(e) => {
                if (e.target.value === 'ALL') {
                  setShowAllPatients(true);
                } else {
                  setShowAllPatients(false);
                  setActivePatientId(e.target.value);
                }
              }}
              className="text-xs font-mono font-semibold text-slate-900 dark:text-slate-100 bg-transparent focus:outline-none cursor-pointer"
            >
              {uniquePatientIds.map((pid) => (
                <option key={pid} value={pid} className="bg-white dark:bg-slate-900">
                  {pid}
                </option>
              ))}
              <option value="ALL" className="bg-white dark:bg-slate-900">All Network Patients</option>
            </select>
          </div>

          <button
            type="button"
            onClick={() => navigate('available-slots')}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-gradient-to-r from-teal-700 to-blue-800 hover:from-teal-600 hover:to-blue-700 rounded-lg shadow-xs transition-all duration-150 whitespace-nowrap"
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>Book New Visit</span>
          </button>
        </div>
      </div>

      {/* Account Prompt if not logged in */}
      {!accountProfile && (
        <div className="mt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-3.5 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300">
            Sign in or create a Patient Account to save your appointments and health contact
            details permanently in your account database.
          </p>
          <button
            type="button"
            onClick={() => navigate('account')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-800 dark:text-teal-400 hover:text-teal-950 dark:hover:text-teal-300 whitespace-nowrap shrink-0"
          >
            <span>Log In / Sign Up</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Filter & Metrics Strip */}
      <div className="mt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div
          className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg self-start"
          role="tablist"
          aria-label="Filter appointments by status"
        >
          {(['All', 'Confirmed', 'Pending', 'Cancelled'] as StatusFilter[]).map((status) => {
            const active = statusFilter === status;
            return (
              <button
                key={status}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setStatusFilter(status)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs font-semibold'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {status}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-4 text-xs text-slate-600 dark:text-slate-400 tabular-nums">
          <span>
            <strong className="text-slate-900 dark:text-white">{statusSummary.confirmed}</strong> Confirmed
          </span>
          <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
            ·
          </span>
          <span>
            <strong className="text-slate-900 dark:text-white">{statusSummary.pending}</strong> Pending
          </span>
          <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
            ·
          </span>
          <span>
            <strong className="text-slate-900 dark:text-white">{statusSummary.cancelled}</strong> Cancelled
          </span>
        </div>
      </div>

      {/* Appointments List */}
      <div className="mt-6 space-y-4">
        {filteredAppointments.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center">
            <Calendar className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
              No appointments found
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              {statusFilter === 'All'
                ? 'Schedule a visit with any partner hospital to see it listed here.'
                : `No ${statusFilter.toLowerCase()} appointments for ${
                    showAllPatients ? 'selected filters' : activePatientId
                  }.`}
            </p>
            <button
              type="button"
              onClick={() => navigate('available-slots')}
              className="mt-5 inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors"
            >
              <span>Explore Available Slots</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        ) : (
          filteredAppointments.map((appt) => {
            const doctor = doctors.find((d) => d.id === appt.doctor_id);
            const hospital = hospitals.find(
              (h) => h.id === (appt.hospital_id || doctor?.hospital_id)
            );
            const schedule = getSlotSchedule(appt.slot_id);
            const isCancelled = appt.status === 'Cancelled' || appt.status === 'Completed';

            return (
              <article
                key={appt.id}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-6 transition-all duration-150 hover:border-slate-300 dark:hover:border-slate-700 hover:shadow-sm"
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
                  <div className="flex items-start gap-4 min-w-0">
                    {doctor && (
                      <div className="w-14 h-14 rounded-xl overflow-hidden shrink-0 border border-slate-200 dark:border-slate-700 hidden sm:block">
                        <ClinicImage
                          src={doctor.avatarUrl}
                          alt={doctor.name}
                          className="w-full h-full object-cover"
                          fallbackLabel={doctor.name}
                        />
                      </div>
                    )}

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                        <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">{appt.id}</span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {appt.patient_name} ({appt.patient_id})
                        </span>
                      </div>

                      <div className="mt-1.5 flex flex-wrap items-center gap-3">
                        <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                          {doctor?.name || 'Clinic Specialist'}
                        </h2>
                        <span className="text-xs font-medium text-teal-700 dark:text-teal-400">
                          {doctor?.specialty}
                        </span>
                        {renderStatusBadge(appt.status)}
                      </div>

                      {hospital && (
                        <p className="mt-1 inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300">
                          <Building2 className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400 shrink-0" />
                          <span>
                            {hospital.name} · {hospital.address}
                          </span>
                        </p>
                      )}

                      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs sm:text-sm text-slate-700 dark:text-slate-300 tabular-nums">
                        <span className="inline-flex items-center gap-1.5 font-medium">
                          <Calendar className="w-3.5 h-3.5 text-slate-400" />
                          {schedule.date}
                        </span>
                        <span className="inline-flex items-center gap-1.5 font-mono text-xs">
                          <Clock className="w-3.5 h-3.5 text-slate-400" />
                          {schedule.time}
                        </span>
                        <span className="text-slate-500 dark:text-slate-400 text-xs">{schedule.room}</span>
                      </div>

                      <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                        <span className="font-medium text-slate-800 dark:text-slate-200">Reason:</span> {appt.reason}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap sm:flex-nowrap items-center gap-3 shrink-0 pt-3 lg:pt-0 border-t lg:border-t-0 border-slate-100 dark:border-slate-800">
                    {!isCancelled && (
                      <button
                        type="button"
                        onClick={() => setPendingCancelAppt(appt)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-rose-700 dark:text-rose-300 bg-white dark:bg-slate-800 hover:bg-rose-50 dark:hover:bg-rose-950/60 border border-rose-200 dark:border-rose-800 hover:border-rose-300 rounded-lg transition-colors whitespace-nowrap"
                      >
                        <span>Cancel Appointment</span>
                      </button>
                    )}

                    {appt.status === 'Cancelled' && (
                      <button
                        type="button"
                        onClick={() => navigate('available-slots')}
                        className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors whitespace-nowrap"
                      >
                        <span>Rebook Slot</span>
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })
        )}
      </div>

      {/* Cancel Confirmation Modal */}
      {pendingCancelAppt && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 dark:bg-black/75 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="cancel-modal-title"
        >
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl w-full max-w-md overflow-hidden page-enter">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60">
              <div className="flex items-center gap-2.5">
                <AlertTriangle className="w-5 h-5 text-rose-600 dark:text-rose-400" />
                <h2 id="cancel-modal-title" className="font-display text-base font-bold text-slate-900 dark:text-white">
                  Cancel Appointment {pendingCancelAppt.id}?
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setPendingCancelAppt(null)}
                aria-label="Close confirmation dialog"
                className="p-1 rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5">
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                This will release your reserved time slot back to the hospital calendar so another
                patient can book it.
              </p>

              <div className="mt-5 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setPendingCancelAppt(null)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
                >
                  Keep Appointment
                </button>
                <button
                  type="button"
                  onClick={() => {
                    cancelAppointment(pendingCancelAppt.id);
                    setPendingCancelAppt(null);
                  }}
                  className="px-4 py-2 text-sm font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg transition-colors"
                >
                  Confirm Cancellation
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

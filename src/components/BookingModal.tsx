import React, { useEffect, useState } from 'react';
import { Building2, Calendar, CheckCircle2, Clock, MapPin, User, X } from 'lucide-react';
import { Appointment, Doctor, Slot } from '../types/clinic';
import { formatReadableDate, formatSlotTime } from '../data/mockClinicData';
import { useClinic } from '../context/ClinicContext';

interface BookingModalProps {
  isOpen: boolean;
  slot: Slot | null;
  doctor: Doctor | null;
  onClose: () => void;
}

export function BookingModal({ isOpen, slot, doctor, onClose }: BookingModalProps) {
  const {
    hospitals,
    activePatientId,
    accountProfile,
    bookAppointment,
    appsScriptUrl,
    navigate,
  } = useClinic();

  const defaultPatientId =
    accountProfile?.role === 'patient' ? accountProfile.patientId : activePatientId || 'PT-101';
  const defaultName =
    accountProfile?.role === 'patient' ? accountProfile.fullName : '';
  const defaultPhone =
    accountProfile?.role === 'patient' ? accountProfile.phone : '';
  const defaultEmail =
    accountProfile?.role === 'patient' ? accountProfile.email : '';

  const [patientId, setPatientId] = useState(defaultPatientId);
  const [patientName, setPatientName] = useState(defaultName);
  const [reason, setReason] = useState('');
  const [contactPhone, setContactPhone] = useState(defaultPhone);
  const [contactEmail, setContactEmail] = useState(defaultEmail);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmedAppt, setConfirmedAppt] = useState<Appointment | null>(null);
  const [dbSyncNote, setDbSyncNote] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setPatientId(defaultPatientId);
      setPatientName(defaultName);
      setContactPhone(defaultPhone);
      setContactEmail(defaultEmail);
      setReason('');
      setError(null);
      setConfirmedAppt(null);
      setDbSyncNote(null);
    }
  }, [isOpen, slot?.id, defaultPatientId, defaultName, defaultPhone, defaultEmail]);

  if (!isOpen || !slot || !doctor) return null;

  const hospital = hospitals.find((h) => h.id === doctor.hospital_id);
  const dateStr = slot.start_at.split('T')[0];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!patientId.trim()) {
      setError('Please enter your Patient ID.');
      return;
    }
    if (!patientName.trim()) {
      setError('Please enter your full name.');
      return;
    }
    if (!reason.trim() || reason.trim().length < 4) {
      setError('Please provide a brief reason for your visit.');
      return;
    }
    if (!contactPhone.trim()) {
      setError('Please provide a valid phone number.');
      return;
    }
    if (contactEmail.trim() && !contactEmail.includes('@')) {
      setError('Please enter a valid email address or leave email blank.');
      return;
    }

    setSubmitting(true);
    try {
      const result = await bookAppointment({
        slotId: slot.id,
        patientId,
        patientName,
        reason,
        contactPhone,
        contactEmail,
      });

      if (!result.appointment) {
        setError(
          result.sheetError || 'This slot is no longer available. Please select another time.'
        );
        return;
      }

      setConfirmedAppt(result.appointment);
      if (appsScriptUrl && appsScriptUrl.startsWith('http')) {
        setDbSyncNote(
          result.sheetSynced
            ? 'Google Sheet updated: Slot marked booked, doctor slot count updated, and appointment saved.'
            : `Saved locally (${result.sheetError || 'Update Code.gs doPost to write directly into your Google Sheet'}).`
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/65 dark:bg-black/75 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-modal-title"
    >
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl w-full max-w-lg overflow-hidden page-enter">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60">
          <div>
            <h2 id="booking-modal-title" className="font-display text-lg font-bold text-slate-900 dark:text-white">
              {confirmedAppt ? 'Appointment Confirmed' : 'Confirm Appointment Booking'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {doctor.name} · {doctor.specialty}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close booking dialog"
            className="w-9 h-9 inline-flex items-center justify-center rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-700 hover:text-slate-900 dark:hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Slot Summary Strip */}
        <div className="px-6 py-3.5 bg-teal-50/70 dark:bg-teal-950/50 border-b border-teal-100 dark:border-teal-900/60 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-teal-900 dark:text-teal-200">
          {hospital && (
            <span className="inline-flex items-center gap-1.5 font-semibold">
              <Building2 className="w-3.5 h-3.5 text-teal-700" />
              <span>{hospital.name}</span>
            </span>
          )}
          <span className="inline-flex items-center gap-1.5 font-medium">
            <Calendar className="w-3.5 h-3.5 text-teal-700" />
            <span className="tabular-nums">{formatReadableDate(dateStr)}</span>
          </span>
          <span className="inline-flex items-center gap-1.5 font-medium">
            <Clock className="w-3.5 h-3.5 text-teal-700" />
            <span className="font-mono tabular-nums">
              {formatSlotTime(slot.start_at)} – {formatSlotTime(slot.end_at)}
            </span>
          </span>
          <span className="inline-flex items-center gap-1.5 font-medium">
            <MapPin className="w-3.5 h-3.5 text-teal-700" />
            <span>{slot.room}</span>
          </span>
        </div>

        {confirmedAppt ? (
          <div className="p-6 space-y-5">
            <div className="flex items-start gap-3.5 p-4 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-900/60">
              <CheckCircle2 className="w-6 h-6 text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-emerald-950 dark:text-emerald-200">
                  Booking reference {confirmedAppt.id} is confirmed
                </p>
                <p className="text-xs text-emerald-800 dark:text-emerald-300 mt-1 leading-relaxed">
                  {dbSyncNote ||
                    `Your slot with ${doctor.name} at ${hospital?.name || 'the clinic'} is now reserved.`}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs border border-slate-200 dark:border-slate-800 rounded-lg p-4 bg-slate-50 dark:bg-slate-800/60">
              <div>
                <span className="text-slate-500 dark:text-slate-400 block">Patient ID</span>
                <span className="font-mono font-semibold text-slate-900 dark:text-slate-100 mt-0.5 block">
                  {confirmedAppt.patient_id}
                </span>
              </div>
              <div>
                <span className="text-slate-500 dark:text-slate-400 block">Status</span>
                <span className="font-semibold text-emerald-700 dark:text-emerald-400 mt-0.5 block">
                  {confirmedAppt.status}
                </span>
              </div>
              <div className="col-span-2 pt-2 border-t border-slate-200 dark:border-slate-700">
                <span className="text-slate-500 dark:text-slate-400 block">Reason for Visit</span>
                <span className="text-slate-900 dark:text-slate-100 font-medium mt-0.5 block">
                  {confirmedAppt.reason}
                </span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 pt-1">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  navigate('my-appointments');
                }}
                className="flex-1 px-4 py-2.5 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors"
              >
                View My Appointments
              </button>
              <button
                type="button"
                onClick={onClose}
                className="flex-1 px-4 py-2.5 text-sm font-semibold text-slate-800 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 space-y-4">
            {error && (
              <div
                role="alert"
                className="px-3.5 py-2.5 rounded-lg bg-red-50 dark:bg-rose-950/60 border border-red-200 dark:border-rose-800 text-xs font-medium text-red-800 dark:text-rose-200"
              >
                {error}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="booking-patient-id"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  Patient ID
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    id="booking-patient-id"
                    type="text"
                    value={patientId}
                    onChange={(e) => setPatientId(e.target.value)}
                    placeholder="PT-1042"
                    className="w-full pl-9 pr-3 py-2 text-sm font-mono bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-teal-600"
                    required
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="booking-patient-name"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  Full Name
                </label>
                <input
                  id="booking-patient-name"
                  type="text"
                  value={patientName}
                  onChange={(e) => setPatientName(e.target.value)}
                  placeholder="Patient full name"
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-teal-600"
                  required
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="booking-reason"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Appointment Reason
              </label>
              <textarea
                id="booking-reason"
                rows={3}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Briefly describe symptoms, follow-up notes, or screening request..."
                className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-teal-600 resize-none"
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="booking-phone"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  Contact Phone
                </label>
                <input
                  id="booking-phone"
                  type="tel"
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  placeholder="9876543210"
                  className="w-full px-3 py-2 text-sm tabular-nums bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-teal-600"
                  required
                />
              </div>

              <div>
                <label
                  htmlFor="booking-email"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  Contact Email <span className="font-normal text-slate-400">(optional)</span>
                </label>
                <input
                  id="booking-email"
                  type="email"
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                  placeholder="Optional"
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-teal-600"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2 text-sm font-semibold text-white bg-gradient-to-r from-teal-700 to-blue-800 hover:from-teal-600 hover:to-blue-700 disabled:opacity-60 rounded-lg shadow-sm transition-all duration-200"
              >
                {submitting ? 'Confirming...' : 'Confirm Booking'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Building2,
  Calendar as CalendarIcon,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Lock,
  MapPin,
} from 'lucide-react';
import { useClinic } from '../context/ClinicContext';
import { formatReadableDate, formatSlotTime } from '../data/mockClinicData';
import { Slot } from '../types/clinic';
import { ClinicImage } from '../components/ClinicImage';
import { BookingModal } from '../components/BookingModal';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function formatYearMonth(year: number, monthIndex: number): string {
  return new Date(year, monthIndex, 1).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });
}

function toYMD(year: number, monthIndex: number, day: number): string {
  return `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function AvailableSlotsPage() {
  const {
    hospitals,
    doctors,
    slots,
    selectedDoctorId,
    setSelectedDoctorId,
    selectedDate,
    setSelectedDate,
  } = useClinic();

  const [hospitalFilter, setHospitalFilter] = useState<string>('all');

  const visibleDoctors = useMemo(() => {
    if (hospitalFilter === 'all') return doctors;
    return doctors.filter((d) => d.hospital_id === hospitalFilter);
  }, [doctors, hospitalFilter]);

  const selectedDoctor = useMemo(
    () =>
      doctors.find((d) => d.id === selectedDoctorId) || visibleDoctors[0] || doctors[0],
    [doctors, visibleDoctors, selectedDoctorId]
  );

  const selectedHospital = useMemo(
    () => hospitals.find((h) => h.id === selectedDoctor?.hospital_id),
    [hospitals, selectedDoctor]
  );

  const [viewYear, setViewYear] = useState<number>(() => Number(selectedDate.split('-')[0]));
  const [viewMonth, setViewMonth] = useState<number>(() => Number(selectedDate.split('-')[1]) - 1);
  const [bookingSlot, setBookingSlot] = useState<Slot | null>(null);

  useEffect(() => {
    const parts = selectedDate.split('-').map(Number);
    if (parts.length === 3 && !Number.isNaN(parts[0]) && !Number.isNaN(parts[1])) {
      setViewYear(parts[0]);
      setViewMonth(parts[1] - 1);
    }
  }, [selectedDate]);

  const doctorSlots = useMemo(
    () => (selectedDoctor ? slots.filter((s) => s.doctor_id === selectedDoctor.id) : []),
    [slots, selectedDoctor]
  );

  const availabilityByDate = useMemo(() => {
    const map: Record<string, { available: number; booked: number; blocked: number }> = {};
    for (const slot of doctorSlots) {
      const dateKey = slot.start_at.split('T')[0];
      if (!map[dateKey]) {
        map[dateKey] = { available: 0, booked: 0, blocked: 0 };
      }
      map[dateKey][slot.status] += 1;
    }
    return map;
  }, [doctorSlots]);

  const slotsForSelectedDate = useMemo(() => {
    return doctorSlots
      .filter((s) => s.start_at.split('T')[0] === selectedDate)
      .sort((a, b) => a.start_at.localeCompare(b.start_at));
  }, [doctorSlots, selectedDate]);

  const morningSlots = slotsForSelectedDate.filter((s) => {
    const hour = Number(s.start_at.split('T')[1].split(':')[0]);
    return hour < 12;
  });

  const afternoonSlots = slotsForSelectedDate.filter((s) => {
    const hour = Number(s.start_at.split('T')[1].split(':')[0]);
    return hour >= 12 && hour < 17;
  });

  const eveningSlots = slotsForSelectedDate.filter((s) => {
    const hour = Number(s.start_at.split('T')[1].split(':')[0]);
    return hour >= 17;
  });

  const calendarCells = useMemo(() => {
    const firstDayOfMonth = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells: (number | null)[] = [];
    for (let i = 0; i < firstDayOfMonth; i++) cells.push(null);
    for (let day = 1; day <= daysInMonth; day++) cells.push(day);
    return cells;
  }, [viewYear, viewMonth]);

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleSelectDoctor = (doctorId: string) => {
    setSelectedDoctorId(doctorId);
    const firstOpen = slots
      .filter((s) => s.doctor_id === doctorId && s.status === 'available')
      .sort((a, b) => a.start_at.localeCompare(b.start_at))[0];

    if (firstOpen) {
      const nextDate = firstOpen.start_at.split('T')[0];
      setSelectedDate(nextDate);
      setViewYear(Number(nextDate.split('-')[0]));
      setViewMonth(Number(nextDate.split('-')[1]) - 1);
    }
  };

  const handleHospitalFilterChange = (nextHospId: string) => {
    setHospitalFilter(nextHospId);
    if (nextHospId !== 'all') {
      const firstInHospital = doctors.find((d) => d.hospital_id === nextHospId);
      if (firstInHospital) {
        handleSelectDoctor(firstInHospital.id);
      }
    }
  };

  const jumpToNextAvailable = () => {
    const nextOpen = doctorSlots
      .filter((s) => s.status === 'available')
      .sort((a, b) => a.start_at.localeCompare(b.start_at))[0];
    if (nextOpen) {
      const nextDate = nextOpen.start_at.split('T')[0];
      setSelectedDate(nextDate);
      setViewYear(Number(nextDate.split('-')[0]));
      setViewMonth(Number(nextDate.split('-')[1]) - 1);
    }
  };

  const renderSlotRow = (slot: Slot) => {
    const isAvailable = slot.status === 'available';
    const isBooked = slot.status === 'booked';

    return (
      <div
        key={slot.id}
        className={`group flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl border transition-all duration-150 ${
          isAvailable
            ? 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-teal-400 dark:hover:border-teal-600 hover:bg-teal-50/35 dark:hover:bg-teal-950/30 hover:shadow-sm'
            : 'bg-slate-50 dark:bg-slate-800/50 border-slate-200/80 dark:border-slate-800 opacity-85'
        }`}
      >
        <div className="flex items-center gap-4">
          <div
            className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${
              isAvailable
                ? 'bg-teal-50 dark:bg-teal-950/70 text-teal-700 dark:text-teal-300'
                : 'bg-slate-200/70 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
            }`}
          >
            {isAvailable ? <Clock className="w-5 h-5" /> : <Lock className="w-4 h-4" />}
          </div>
          <div>
            <p className="font-mono text-sm font-semibold text-slate-900 dark:text-white tabular-nums">
              {formatSlotTime(slot.start_at)} – {formatSlotTime(slot.end_at)}
            </p>
            <div className="mt-1 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-1">
                <MapPin className="w-3 h-3" />
                {slot.room}
              </span>
              <span aria-hidden="true">·</span>
              {isAvailable ? (
                <span className="inline-flex items-center gap-1 font-semibold text-emerald-700 dark:text-emerald-400">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Available
                </span>
              ) : isBooked ? (
                <span className="font-semibold text-amber-700 dark:text-amber-400">Booked</span>
              ) : (
                <span className="font-semibold text-slate-500 dark:text-slate-400">Unavailable (Held)</span>
              )}
            </div>
          </div>
        </div>

        <div className="shrink-0">
          {isAvailable ? (
            <button
              type="button"
              onClick={() => setBookingSlot(slot)}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-gradient-to-r from-teal-700 to-blue-800 hover:from-teal-600 hover:to-blue-700 rounded-lg shadow-xs transition-all duration-200 group/btn whitespace-nowrap"
            >
              <span>Book Now</span>
              <ArrowRight className="w-3.5 h-3.5 transition-transform duration-150 group-hover/btn:translate-x-0.5" />
            </button>
          ) : (
            <span className="inline-flex items-center px-3 py-1.5 text-xs font-medium text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 rounded-lg">
              {isBooked ? 'Reserved' : 'Blocked by Staff'}
            </span>
          )}
        </div>
      </div>
    );
  };

  if (!selectedDoctor) return null;

  return (
    <div className="page-enter max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800">
        <div>
          <p className="text-xs font-semibold text-teal-700 dark:text-teal-400">Multi-Hospital Slot Calendar</p>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
            Available Appointment Slots
          </h1>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
            Filter by hospital, choose a physician, and select a highlighted date to book a
            30-minute consultation.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            aria-label="Filter doctors by hospital"
            value={hospitalFilter}
            onChange={(e) => handleHospitalFilterChange(e.target.value)}
            className="px-3 py-2 text-xs font-medium border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100"
          >
            <option value="all">All Hospitals ({hospitals.length})</option>
            {hospitals.map((h) => (
              <option key={h.id} value={h.id}>
                {h.name}
              </option>
            ))}
          </select>

          {typeof selectedDoctor.consultationFee === 'number' && (
            <div className="text-xs text-slate-600 dark:text-slate-400 tabular-nums">
              Fee:{' '}
              <span className="font-semibold text-slate-900 dark:text-white">
                ${selectedDoctor.consultationFee}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Doctor Selection Strip */}
      <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {visibleDoctors.map((doc) => {
          const isSelected = doc.id === selectedDoctor.id;
          const openCount = slots.filter(
            (s) => s.doctor_id === doc.id && s.status === 'available'
          ).length;
          const docHosp = hospitals.find((h) => h.id === doc.hospital_id);

          return (
            <button
              key={doc.id}
              type="button"
              onClick={() => handleSelectDoctor(doc.id)}
              className={`flex items-center gap-3 p-3.5 rounded-xl border text-left transition-all duration-150 ${
                isSelected
                  ? 'bg-teal-50/70 dark:bg-teal-950/50 border-teal-600 dark:border-teal-500 shadow-sm'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-teal-300 dark:hover:border-teal-700 hover:bg-slate-50 dark:hover:bg-slate-800/70'
              }`}
            >
              <div className="w-12 h-12 rounded-lg overflow-hidden shrink-0 border border-slate-200 dark:border-slate-700">
                <ClinicImage
                  src={doc.avatarUrl}
                  alt={doc.name}
                  className="w-full h-full object-cover"
                  fallbackLabel={doc.name}
                />
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-display text-sm font-bold text-slate-900 dark:text-white truncate">
                  {doc.name}
                </p>
                <p className="text-xs text-teal-700 dark:text-teal-400 font-medium truncate">
                  {doc.specialty} · <span className="tabular-nums">{openCount} open</span>
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{docHosp?.name}</p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Main Split: Calendar (Left) & Hourly Slots Panel (Right) */}
      <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <section
          aria-label="Appointment Calendar"
          className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-6"
        >
          <div className="flex items-center justify-between mb-5">
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              {formatYearMonth(viewYear, viewMonth)}
            </h2>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handlePrevMonth}
                aria-label="Previous month"
                className="w-9 h-9 inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleNextMonth}
                aria-label="Next month"
                className="w-9 h-9 inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1.5 text-center mb-2">
            {WEEKDAYS.map((day) => (
              <div key={day} className="text-xs font-semibold text-slate-500 dark:text-slate-400 py-1">
                {day}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {calendarCells.map((dayNum, idx) => {
              if (!dayNum) {
                return <div key={`empty-${idx}`} className="h-12 sm:h-13" />;
              }

              const dateStr = toYMD(viewYear, viewMonth, dayNum);
              const stats = availabilityByDate[dateStr];
              const availableCount = stats?.available ?? 0;
              const hasAnySlots = Boolean(stats && stats.available + stats.booked > 0);
              const isSelected = dateStr === selectedDate;

              return (
                <button
                  key={dateStr}
                  type="button"
                  onClick={() => setSelectedDate(dateStr)}
                  aria-label={`${formatReadableDate(dateStr)}, ${availableCount} available slots`}
                  aria-pressed={isSelected}
                  className={`relative h-12 sm:h-13 rounded-lg border flex flex-col items-center justify-center transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 ${
                    isSelected
                      ? 'bg-teal-700 border-teal-700 text-white shadow-sm'
                      : availableCount > 0
                        ? 'bg-teal-50/45 dark:bg-teal-950/40 border-teal-200 dark:border-teal-800 text-slate-900 dark:text-slate-100 hover:bg-teal-100/70 dark:hover:bg-teal-900/50 hover:border-teal-400 hover:-translate-y-0.5'
                        : hasAnySlots
                          ? 'bg-amber-50/50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-900 text-slate-700 dark:text-amber-200 hover:bg-amber-50 dark:hover:bg-amber-950/50'
                          : 'bg-white dark:bg-slate-900 border-slate-100 dark:border-slate-800 text-slate-400 dark:text-slate-500 hover:border-slate-300 dark:hover:border-slate-700 hover:text-slate-700 dark:hover:text-slate-300'
                  }`}
                >
                  <span className="text-sm font-semibold tabular-nums leading-none">{dayNum}</span>
                  {availableCount > 0 && (
                    <span
                      className={`mt-1 text-[10px] font-mono font-medium tabular-nums leading-none ${
                        isSelected ? 'text-teal-100' : 'text-teal-700 dark:text-teal-400'
                      }`}
                    >
                      {availableCount} open
                    </span>
                  )}
                  {availableCount === 0 && hasAnySlots && (
                    <span
                      className={`mt-1 text-[10px] font-medium leading-none ${
                        isSelected ? 'text-teal-100' : 'text-amber-700 dark:text-amber-400'
                      }`}
                    >
                      Full
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-4 text-xs text-slate-600 dark:text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3.5 h-3.5 rounded bg-teal-50 dark:bg-teal-950/60 border border-teal-300 dark:border-teal-700 inline-block" />
              Open slots
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3.5 h-3.5 rounded bg-teal-700 inline-block" />
              Selected date
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3.5 h-3.5 rounded bg-amber-50 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-800 inline-block" />
              Fully booked
            </span>
          </div>
        </section>

        <section
          aria-label="Time Slots for Selected Date"
          className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-6"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                {selectedDoctor.name} ·{' '}
                <span className="tabular-nums">{formatReadableDate(selectedDate)}</span>
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5 inline-flex items-center gap-1.5">
                <Building2 className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
                <span>
                  {selectedHospital?.name} · {selectedDoctor.clinicWing}
                </span>
              </p>
            </div>
            <div className="text-xs font-medium text-slate-600 dark:text-slate-400 tabular-nums">
              <span className="text-emerald-700 dark:text-emerald-400 font-semibold">
                {slotsForSelectedDate.filter((s) => s.status === 'available').length} open
              </span>
              {' · '}
              <span className="text-amber-700 dark:text-amber-400 font-semibold">
                {slotsForSelectedDate.filter((s) => s.status !== 'available').length} booked
              </span>{' '}
              ({slotsForSelectedDate.length} total)
            </div>
          </div>

          {slotsForSelectedDate.length === 0 ? (
            <div className="py-12 text-center">
              <CalendarIcon className="w-9 h-9 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
              <p className="font-display text-base font-semibold text-slate-900 dark:text-white">
                No clinic hours scheduled for {formatReadableDate(selectedDate)}
              </p>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                Select a highlighted date on the calendar or jump straight to the next open slot.
              </p>
              <button
                type="button"
                onClick={jumpToNextAvailable}
                className="mt-5 inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors"
              >
                <span>Jump to Next Available Date</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="mt-5 space-y-6">
              {morningSlots.length > 0 && (
                <div>
                  <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-3">Morning Session</h3>
                  <div className="space-y-2.5">{morningSlots.map(renderSlotRow)}</div>
                </div>
              )}

              {afternoonSlots.length > 0 && (
                <div>
                  <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-3">Afternoon Session</h3>
                  <div className="space-y-2.5">{afternoonSlots.map(renderSlotRow)}</div>
                </div>
              )}

              {eveningSlots.length > 0 && (
                <div>
                  <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-3">Evening Session</h3>
                  <div className="space-y-2.5">{eveningSlots.map(renderSlotRow)}</div>
                </div>
              )}
            </div>
          )}
        </section>
      </div>

      <BookingModal
        isOpen={Boolean(bookingSlot)}
        slot={bookingSlot}
        doctor={selectedDoctor}
        onClose={() => setBookingSlot(null)}
      />
    </div>
  );
}

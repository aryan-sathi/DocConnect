import { useMemo, useState } from 'react';
import { ArrowRight, Building2, Calendar, MapPin, Search, Star, X } from 'lucide-react';
import { useClinic } from '../context/ClinicContext';
import { CLINIC_ASSETS, formatReadableDate, formatSlotTime } from '../data/mockClinicData';
import { ClinicImage } from '../components/ClinicImage';

export function FindDoctorPage() {
  const {
    hospitals,
    doctors,
    slots,
    selectedHospitalId,
    setSelectedHospitalId,
    openDoctorAvailability,
    navigate,
  } = useClinic();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCity, setSelectedCity] = useState<string>('All');
  const [selectedSpecialty, setSelectedSpecialty] = useState<string>('All');
  const [hospitalTierFilter, setHospitalTierFilter] = useState<'all' | 'local'>('all');

  const cities = useMemo(() => {
    const unique = Array.from(
      new Set(
        doctors
          .map((d) => d.city || hospitals.find((h) => h.id === d.hospital_id)?.district)
          .filter((c): c is string => Boolean(c))
      )
    );
    return ['All', ...unique];
  }, [doctors, hospitals]);

  const specialties = useMemo(() => {
    const unique = Array.from(new Set(doctors.map((d) => d.specialty)));
    return ['All', ...unique];
  }, [doctors]);

  const hasLocalClinics = useMemo(
    () =>
      hospitals.some(
        (h) => h.category === 'Community Clinic' || h.category === 'Local Hospital'
      ),
    [hospitals]
  );

  const visibleHospitals = useMemo(() => {
    let base = hospitals;
    if (selectedCity !== 'All') {
      base = base.filter((h) => h.district === selectedCity);
    }
    if (hospitalTierFilter === 'local' && hasLocalClinics) {
      return base.filter(
        (h) => h.category === 'Community Clinic' || h.category === 'Local Hospital'
      );
    }
    return base;
  }, [hospitals, selectedCity, hospitalTierFilter, hasLocalClinics]);

  const filteredDoctors = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return doctors.filter((doc) => {
      const hospital = hospitals.find((h) => h.id === doc.hospital_id);
      const docCity = doc.city || hospital?.district || '';
      const matchesHospital =
        selectedHospitalId === 'all' || doc.hospital_id === selectedHospitalId;
      const matchesCity = selectedCity === 'All' || docCity === selectedCity;
      const matchesTier =
        hospitalTierFilter === 'all' ||
        !hasLocalClinics ||
        hospital?.category === 'Community Clinic' ||
        hospital?.category === 'Local Hospital';
      const matchesSpecialty =
        selectedSpecialty === 'All' || doc.specialty === selectedSpecialty;
      const matchesQuery =
        !q ||
        doc.name.toLowerCase().includes(q) ||
        doc.specialty.toLowerCase().includes(q) ||
        doc.bio.toLowerCase().includes(q) ||
        docCity.toLowerCase().includes(q) ||
        (hospital?.name.toLowerCase().includes(q) ?? false);

      return matchesHospital && matchesCity && matchesTier && matchesSpecialty && matchesQuery;
    });
  }, [
    doctors,
    hospitals,
    searchQuery,
    selectedCity,
    selectedSpecialty,
    selectedHospitalId,
    hospitalTierFilter,
    hasLocalClinics,
  ]);

  const getDoctorAvailabilitySummary = (doctorId: string) => {
    const allDocSlots = slots.filter((s) => s.doctor_id === doctorId);
    const openSlots = allDocSlots
      .filter((s) => s.status === 'available')
      .sort((a, b) => a.start_at.localeCompare(b.start_at));
    const nextTimes = openSlots
      .slice(0, 2)
      .map((s) => formatSlotTime(s.start_at))
      .join(', ');
    return {
      count: openSlots.length,
      totalCount: allDocSlots.length,
      nextDate: openSlots[0] ? formatReadableDate(openSlots[0].start_at.split('T')[0]) : null,
      nextTimes: openSlots.length > 2 ? `${nextTimes}…` : nextTimes,
    };
  };

  return (
    <div className="page-enter">
      {/* Multi-Hospital Hero Section */}
      <section className="relative overflow-hidden bg-slate-900">
        <div className="absolute inset-0">
          <ClinicImage
            src={CLINIC_ASSETS.heroAtrium}
            alt="DocConnect partner hospital atrium and reception"
            className="w-full h-full object-cover object-center"
            fallbackLabel="DocConnect Partner Network"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#091C30]/95 via-[#0F2942]/84 to-[#0F2942]/45" />
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
          <div className="max-w-2xl">
            <p className="text-xs sm:text-sm font-medium text-teal-300 tracking-wide">
              DocConnect Network · {hospitals.length} Connected{' '}
              {hospitals.length === 1 ? 'Hospital' : 'Hospitals'}
            </p>
            <h1
              className="mt-3 font-display font-bold text-white tracking-tight leading-[1.1] [text-wrap:balance]"
              style={{ fontSize: 'clamp(2.25rem, 4vw, 3.5rem)' }}
            >
              Find doctors across major hospitals and neighborhood clinics.
            </h1>
            <p className="mt-5 text-base sm:text-lg text-slate-200 leading-relaxed max-w-xl">
              Compare live slot availability across partner medical centers and book directly with
              your chosen specialist.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => navigate('available-slots')}
                className="inline-flex items-center gap-2.5 px-6 py-3 text-sm font-semibold text-white bg-gradient-to-r from-teal-600 to-teal-700 hover:from-teal-500 hover:to-blue-700 rounded-lg shadow-lg transition-all duration-200 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-300"
              >
                <Calendar className="w-4 h-4" />
                <span>Browse Available Slots</span>
                <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
              </button>

              <button
                type="button"
                onClick={() => navigate('account')}
                className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium text-white bg-white/10 hover:bg-white/20 border border-white/25 rounded-lg backdrop-blur-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
              >
                <span>Patient & Staff Account</span>
              </button>
            </div>
          </div>

          {/* Search, City, Hospital & Specialty Filter Bar */}
          <div className="mt-10 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 shadow-lg max-w-5xl space-y-3">
            <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search doctor, hospital, city, or specialty..."
                  aria-label="Search doctors or hospitals"
                  className="w-full pl-10 pr-9 py-2.5 text-sm text-slate-900 dark:text-slate-100 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:bg-white dark:focus:bg-slate-900 focus:ring-2 focus:ring-teal-600 focus:border-teal-600 transition-colors"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear search query"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 p-1"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                <select
                  aria-label="Filter by city"
                  value={selectedCity}
                  onChange={(e) => {
                    setSelectedCity(e.target.value);
                    setSelectedHospitalId('all');
                  }}
                  className="w-full sm:w-44 px-3 py-2.5 text-xs font-medium text-slate-800 dark:text-slate-100 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
                >
                  <option value="All">All Cities ({cities.length - 1})</option>
                  {cities
                    .filter((c) => c !== 'All')
                    .map((city) => (
                      <option key={city} value={city}>
                        {city}
                      </option>
                    ))}
                </select>

                <select
                  aria-label="Filter by hospital"
                  value={selectedHospitalId}
                  onChange={(e) => setSelectedHospitalId(e.target.value)}
                  className="w-full md:w-60 px-3 py-2.5 text-xs font-medium text-slate-800 dark:text-slate-100 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
                >
                  <option value="all">All Hospitals ({visibleHospitals.length})</option>
                  {visibleHospitals.map((h) => (
                    <option key={h.id} value={h.id}>
                      {h.name} · {h.district}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
              <div
                className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg overflow-x-auto"
                role="tablist"
                aria-label="Filter by specialty"
              >
                {specialties.map((spec) => {
                  const active = selectedSpecialty === spec;
                  return (
                    <button
                      key={spec}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setSelectedSpecialty(spec)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 transition-all duration-150 ${
                        active
                          ? 'bg-white dark:bg-slate-900 text-teal-800 dark:text-teal-300 shadow-xs font-semibold'
                          : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      {spec}
                    </button>
                  );
                })}
              </div>

              {hasLocalClinics && (
                <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg self-start">
                  <button
                    type="button"
                    onClick={() => setHospitalTierFilter('all')}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap transition-colors ${
                      hospitalTierFilter === 'all'
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs font-semibold'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    All Hospitals
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setHospitalTierFilter('local');
                      setSelectedHospitalId('all');
                    }}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap transition-colors ${
                      hospitalTierFilter === 'local'
                        ? 'bg-white dark:bg-slate-900 text-teal-800 dark:text-teal-300 shadow-xs font-semibold'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    Local & Community Clinics
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Partner Hospitals Directory Strip */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
              Partner Hospitals & Neighborhood Clinics
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
              Click any hospital below—including smaller local clinics with shorter waits—to filter
              specialists.
            </p>
          </div>
          {selectedHospitalId !== 'all' && (
            <button
              type="button"
              onClick={() => setSelectedHospitalId('all')}
              className="text-xs font-semibold text-teal-700 dark:text-teal-400 hover:text-teal-900 dark:hover:text-teal-300 underline self-start sm:self-auto"
            >
              Show All Hospitals
            </button>
          )}
        </div>

        <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {visibleHospitals.map((hospital) => {
            const isSelected = selectedHospitalId === hospital.id;
            const docCount = doctors.filter((d) => d.hospital_id === hospital.id).length;

            return (
              <button
                key={hospital.id}
                type="button"
                onClick={() =>
                  setSelectedHospitalId(isSelected ? 'all' : hospital.id)
                }
                className={`text-left p-4 rounded-xl border transition-all duration-150 ${
                  isSelected
                    ? 'bg-teal-50/70 dark:bg-teal-950/50 border-teal-600 dark:border-teal-500 shadow-sm'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-teal-300 dark:hover:border-teal-700 hover:-translate-y-0.5'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span className="font-medium text-teal-700 dark:text-teal-400">{hospital.category}</span>
                  <span className="tabular-nums">{docCount} specialists</span>
                </div>
                <p className="mt-1 font-display text-base font-bold text-slate-900 dark:text-white">
                  {hospital.name}
                </p>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 line-clamp-2">{hospital.description}</p>
                <p className="mt-2.5 inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                  <MapPin className="w-3.5 h-3.5 text-slate-400" />
                  <span>{hospital.district}</span>
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Specialist Directory Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-14">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
              Available Physicians
            </h2>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
              Select any physician to inspect live calendar openings at their hospital.
            </p>
          </div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400 tabular-nums">
            Showing {filteredDoctors.length} of {doctors.length} doctors
          </p>
        </div>

        {filteredDoctors.length === 0 ? (
          <div className="mt-10 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center">
            <p className="font-display text-lg font-semibold text-slate-900 dark:text-white">
              No doctors match your active filters
            </p>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
              Reset the hospital or specialty filters to explore all network clinics.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedCity('All');
                setSelectedSpecialty('All');
                setSelectedHospitalId('all');
                setHospitalTierFilter('all');
              }}
              className="mt-5 px-4 py-2 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors"
            >
              Reset All Filters
            </button>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-6">
            {filteredDoctors.map((doctor) => {
              const availability = getDoctorAvailabilitySummary(doctor.id);
              const hospital = hospitals.find((h) => h.id === doctor.hospital_id);
              const cityLabel = doctor.city || hospital?.district;

              return (
                <article
                  key={doctor.id}
                  className="group bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col sm:flex-row gap-6 transition-all duration-200 hover:-translate-y-1 hover:shadow-xl hover:border-teal-300 dark:hover:border-teal-700"
                >
                  <div className="w-28 h-28 sm:w-36 sm:h-36 rounded-xl overflow-hidden bg-slate-100 dark:bg-slate-800 shrink-0 border border-slate-200/80 dark:border-slate-700">
                    <ClinicImage
                      src={doctor.avatarUrl}
                      alt={`${doctor.name}, ${doctor.specialty}`}
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                      fallbackLabel={doctor.name}
                    />
                  </div>

                  <div className="flex-1 min-w-0 flex flex-col justify-between">
                    <div>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-teal-700 dark:text-teal-400">
                        <span>{doctor.specialty}</span>
                        {cityLabel && (
                          <>
                            <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
                              ·
                            </span>
                            <span className="text-slate-500 dark:text-slate-400">{cityLabel}</span>
                          </>
                        )}
                        {doctor.credentials && (
                          <>
                            <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
                              ·
                            </span>
                            <span className="text-slate-500 dark:text-slate-400">{doctor.credentials}</span>
                          </>
                        )}
                        {typeof doctor.experienceYears === 'number' && (
                          <>
                            <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
                              ·
                            </span>
                            <span className="text-slate-500 dark:text-slate-400 tabular-nums">
                              {doctor.experienceYears} yrs exp
                            </span>
                          </>
                        )}
                      </div>

                      <h3 className="mt-1.5 font-display text-xl font-bold text-slate-900 dark:text-white tracking-tight">
                        {doctor.name}
                      </h3>

                      {hospital && (
                        <p className="mt-1 inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300">
                          <Building2 className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400 shrink-0" />
                          <span>{hospital.name}</span>
                        </p>
                      )}

                      <div className="mt-1.5 flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
                        <span
                          className="inline-flex items-center gap-0.5 text-amber-500"
                          aria-label={`Rated ${doctor.rating} out of 5`}
                        >
                          {Array.from({ length: 5 }).map((_, idx) => (
                            <Star
                              key={idx}
                              className="w-3.5 h-3.5 fill-amber-400 text-amber-400"
                            />
                          ))}
                        </span>
                        <span className="font-semibold text-slate-900 dark:text-white tabular-nums">
                          {doctor.rating.toFixed(1)}
                        </span>
                        {typeof doctor.reviewCount === 'number' && (
                          <span className="text-slate-500 dark:text-slate-400 tabular-nums">
                            ({doctor.reviewCount})
                          </span>
                        )}
                        {typeof doctor.consultationFee === 'number' && (
                          <>
                            <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
                              ·
                            </span>
                            <span className="text-slate-500 dark:text-slate-400 truncate">
                              ${doctor.consultationFee}
                            </span>
                          </>
                        )}
                      </div>

                      <p className="mt-2.5 text-sm text-slate-600 dark:text-slate-400 leading-relaxed line-clamp-2">
                        {doctor.bio}
                      </p>
                    </div>

                    <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
                      <div className="text-xs text-slate-600 dark:text-slate-400">
                        <span className="font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                          {availability.count} open of {availability.totalCount} slots
                        </span>
                        {availability.nextDate && (
                          <span className="block text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                            Next open: {availability.nextDate}
                            {availability.nextTimes ? ` · ${availability.nextTimes}` : ''}
                          </span>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => openDoctorAvailability(doctor.id)}
                        className="group/btn inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-gradient-to-r from-teal-700 to-blue-800 hover:from-teal-600 hover:to-blue-700 rounded-lg shadow-xs transition-all duration-200 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
                      >
                        <span>View Availability</span>
                        <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover/btn:translate-x-1" />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Diagnostic Facilities & Multi-Hospital Standards */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-6">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-6 min-h-[260px] lg:min-h-[360px]">
            <ClinicImage
              src={CLINIC_ASSETS.diagnosticSuite}
              alt="DocConnect diagnostic imaging and patient telemetry suite"
              className="w-full h-full object-cover"
              fallbackLabel="Diagnostic Imaging Suite"
            />
          </div>

          <div className="lg:col-span-6 p-8 sm:p-10 flex flex-col justify-center">
            <p className="text-xs font-semibold text-teal-700 dark:text-teal-400 tracking-wide">
              Unified Multi-Hospital Care
            </p>
            <h2 className="mt-2 font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight [text-wrap:balance]">
              Major centers and local community clinics, synchronized live.
            </h2>

            <div className="mt-6 space-y-5">
              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  01. Equal Visibility for Every Clinic &amp; Hospital
                </h3>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  Every connected hospital and neighborhood clinic publishes real-time open and
                  booked time slots in one shared patient portal.
                </p>
              </div>
              <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  02. Dedicated Hospital Staff Database
                </h3>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  Each hospital&apos;s staff manages their own doctor roster, time slots, and slot
                  availability directly inside the Clinic Console.
                </p>
              </div>
              <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  03. Personal Patient Account Portal
                </h3>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  Sign in once to store your contact profile and track or cancel your confirmed
                  appointments across any hospital.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

import { Phone, MapPin, Clock } from 'lucide-react';
import { useClinic } from '../context/ClinicContext';
import { DocConnectLogo } from './DocConnectLogo';

export function Footer() {
  const { navigate } = useClinic();

  return (
    <footer className="bg-slate-900 dark:bg-slate-950 text-slate-300 border-t border-slate-800 dark:border-slate-900 mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
          <div>
            <div className="inline-flex items-center gap-2.5">
              <DocConnectLogo className="w-7 h-7 shrink-0" />
              <h2 className="font-display text-lg font-bold text-white tracking-tight">
                DocConnect
              </h2>
            </div>
            <p className="mt-3 text-sm text-slate-400 leading-relaxed max-w-sm">
              Connecting patients with partner hospitals and specialists through real-time slot
              scheduling and unified appointment management.
            </p>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white mb-3">Platform Navigation</h3>
            <ul className="space-y-2 text-sm">
              <li>
                <button
                  type="button"
                  onClick={() => navigate('find-doctor')}
                  className="text-slate-400 hover:text-teal-300 transition-colors"
                >
                  Find Hospitals & Doctors
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('available-slots')}
                  className="text-slate-400 hover:text-teal-300 transition-colors"
                >
                  Available Calendar Slots
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('my-appointments')}
                  className="text-slate-400 hover:text-teal-300 transition-colors"
                >
                  My Appointments
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('clinic-console')}
                  className="text-slate-400 hover:text-teal-300 transition-colors"
                >
                  Clinic Console
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('account')}
                  className="text-slate-400 hover:text-teal-300 transition-colors"
                >
                  Account Login / Sign Up
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white mb-3">Network Support</h3>
            <ul className="space-y-2.5 text-sm text-slate-400">
              <li className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-teal-400 shrink-0 mt-0.5" />
                <span>Multi-Hospital Appointment &amp; Slot Directory</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-teal-400 shrink-0" />
                <span className="tabular-nums">(555) 390-4400 · Network Dispatch</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Clock className="w-4 h-4 text-teal-400 shrink-0" />
                <span className="tabular-nums">Mon–Sat · 08:30 AM – 06:00 PM</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-slate-800 dark:border-slate-900 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-500">
          <p>© {new Date().getFullYear()} DocConnect Healthcare Network. All rights reserved.</p>
          <p>For medical emergencies, please call 911 or visit the nearest emergency department.</p>
        </div>
      </div>
    </footer>
  );
}

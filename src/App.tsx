/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { ClinicProvider, useClinic } from './context/ClinicContext';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { FindDoctorPage } from './pages/FindDoctorPage';
import { AvailableSlotsPage } from './pages/AvailableSlotsPage';
import { MyAppointmentsPage } from './pages/MyAppointmentsPage';
import { ClinicConsolePage } from './pages/ClinicConsolePage';
import { AccountPage } from './pages/AccountPage';

function ClinicShell() {
  const { route } = useClinic();

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors duration-200">
      <Navbar />
      <main className="flex-1">
        {route === 'find-doctor' && <FindDoctorPage />}
        {route === 'available-slots' && <AvailableSlotsPage />}
        {route === 'my-appointments' && <MyAppointmentsPage />}
        {route === 'clinic-console' && <ClinicConsolePage />}
        {route === 'account' && <AccountPage />}
      </main>
      <Footer />
    </div>
  );
}

export default function App() {
  return (
    <ClinicProvider>
      <ClinicShell />
    </ClinicProvider>
  );
}

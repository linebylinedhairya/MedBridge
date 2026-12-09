import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { AdminShell, Protected, Shell } from './components/Layout'
import Landing from './pages/Landing'
import { AdminLogin, Login, Register } from './pages/Auth'
import Demo from './pages/Demo'
import PatientDashboard from './pages/PatientDashboard'
import Explore from './pages/Explore'
import DoctorProfile from './pages/DoctorProfile'
import Appointments from './pages/Appointments'
import Assistance from './pages/Assistance'
import Volunteer from './pages/Volunteer'
import Volunteers from './pages/Volunteers'
import Transport from './pages/Transport'
import { DoctorDashboard, DoctorVerification } from './pages/Doctor'
import { AdminAudit, AdminDashboard, AdminDonors, AdminProviders, AdminRequests, AdminResponse, AdminUsers, AdminVerification } from './pages/Admin'

const DoctorChatPage = lazy(() => import('./pages/DoctorChat').then((module) => ({ default: module.DoctorChatPage })))
const DoctorInboxPage = lazy(() => import('./pages/DoctorChat').then((module) => ({ default: module.DoctorInboxPage })))

export default function App() {
  return (
    <Routes>
      <Route element={<Shell />}>
        <Route path="/" element={<Landing />} />
        <Route path="/demo" element={<Demo />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/explore" element={<Explore />} />
        <Route path="/volunteers" element={<Volunteers />} />
        <Route path="/doctors/:id" element={<DoctorProfile />} />
        <Route path="/patient/dashboard" element={<Protected roles={['patient']}><PatientDashboard /></Protected>} />
        <Route path="/appointments" element={<Protected roles={['patient']}><Appointments /></Protected>} />
        <Route path="/transport" element={<Protected roles={['patient']}><Transport /></Protected>} />
        <Route path="/assistance" element={<Protected roles={['patient']}><Assistance /></Protected>} />
        <Route path="/blood-requests" element={<Protected roles={['patient']}><Assistance initialTab="blood" /></Protected>} />
        <Route path="/volunteer/dashboard" element={<Protected roles={['volunteer']}><Volunteer /></Protected>} />
        <Route path="/doctor/dashboard" element={<Protected roles={['doctor']}><DoctorDashboard /></Protected>} />
        <Route path="/doctor/verification" element={<Protected roles={['doctor']}><DoctorVerification /></Protected>} />
        <Route path="/messages" element={<Protected roles={['patient', 'doctor']}><Suspense fallback={<div className="py-8 text-sm text-slate-600">Loading private chats…</div>}><DoctorInboxPage /></Suspense></Protected>} />
        <Route path="/messages/:chatId" element={<Protected roles={['patient', 'doctor']}><Suspense fallback={<div className="py-8 text-sm text-slate-600">Loading private chat…</div>}><DoctorChatPage /></Suspense></Protected>} />
      </Route>
      <Route path="/admin/login" element={<Shell />}>
        <Route index element={<AdminLogin />} />
      </Route>
      <Route element={<Protected roles={['admin']} admin><AdminShell /></Protected>}>
        <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
        <Route path="/admin/dashboard" element={<AdminDashboard />} />
        <Route path="/admin/response" element={<AdminResponse />} />
        <Route path="/admin/doctor-verification" element={<AdminVerification />} />
        <Route path="/admin/donor-verification" element={<AdminDonors />} />
        <Route path="/admin/users" element={<AdminUsers />} />
        <Route path="/admin/providers" element={<AdminProviders />} />
        <Route path="/admin/requests" element={<AdminRequests />} />
        <Route path="/admin/audit-logs" element={<AdminAudit />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

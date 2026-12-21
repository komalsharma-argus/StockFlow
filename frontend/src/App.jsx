import { Navigate, Route, Routes } from 'react-router-dom'
import ProtectedRoute from './auth/ProtectedRoute.jsx'
import PublicOnlyRoute from './auth/PublicOnlyRoute.jsx'
import AppLayout from './layouts/AppLayout.jsx'
import { P } from './config/permissions.js'

import Login from './pages/auth/Login.jsx'
import ForgotPassword from './pages/auth/ForgotPassword.jsx'
import ResetPassword from './pages/auth/ResetPassword.jsx'
import SetPassword from './pages/auth/SetPassword.jsx'
import VerifyEmail from './pages/auth/VerifyEmail.jsx'
import ChangePasswordRequired from './pages/auth/ChangePasswordRequired.jsx'

import Dashboard from './pages/Dashboard.jsx'
import Account from './pages/account/Account.jsx'
import UsersPage from './pages/users/UsersPage.jsx'
import NotFound from './pages/NotFound.jsx'

export default function App() {
  return (
    <Routes>
      {/* Only for people who are NOT logged in */}
      <Route element={<PublicOnlyRoute />}>
        <Route path="/login" element={<Login />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
      </Route>

      {/* Links from emails: work whether or not you are logged in */}
      <Route path="/reset-password" element={<ResetPassword />} />
      <Route path="/set-password" element={<SetPassword />} />
      <Route path="/verify-email" element={<VerifyEmail />} />

      {/* Everything below needs a login */}
      <Route element={<ProtectedRoute />}>
        <Route path="/change-password-required" element={<ChangePasswordRequired />} />

        <Route element={<AppLayout />}>
          <Route index element={<Dashboard />} />
          <Route path="account" element={<Account />} />

          {/* Needs a specific permission as well */}
          <Route element={<ProtectedRoute permission={P.USERS_MANAGE} />}>
            <Route path="users" element={<UsersPage />} />
          </Route>
        </Route>
      </Route>

      <Route path="/index.html" element={<Navigate to="/" replace />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  )
}

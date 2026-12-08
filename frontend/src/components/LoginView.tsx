import React, { useState } from 'react';
import { KeyRound, Phone, ShieldCheck, Users } from 'lucide-react';
import { useAcademy } from '../context/AcademyContext';

export function LoginView() {
  const { loginAsParent, loginAsAdmin, getStudentsByPhone } = useAcademy();
  const [mode, setMode] = useState<'parent' | 'admin'>('parent');
  const [phone, setPhone] = useState('');
  const [pin, setPin] = useState('');
  const [adminPass, setAdminPass] = useState('');
  const [error, setError] = useState('');

  const cleanPhone = phone.replace(/\D/g, '');
  const matchedStudents = cleanPhone.length === 10 ? getStudentsByPhone(cleanPhone) : [];

  const handleParentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const res = loginAsParent(phone, pin, false);
    if (!res.ok) setError(res.error || 'Login failed');
  };

  const handleAdminSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (adminPass.trim().length < 4) {
      setError('Enter your admin passcode.');
      return;
    }
    loginAsAdmin();
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-sky-100 via-white to-orange-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-3xl shadow-xl overflow-hidden border border-sky-200">
        {/* Top Academy Logo Header */}
        <div className="px-8 pt-7 pb-4 text-center border-b-2 border-sky-100">
          <img
            src="/logo.png"
            alt="Samskruthi Academy — Education builds character"
            className="h-16 w-auto mx-auto object-contain"
          />
        </div>

        {/* Login Form */}
        <div className="p-7 flex flex-col justify-center">
          <div className="flex p-0.5 rounded-lg bg-sky-50 border border-sky-100 mb-5">
            <button
              type="button"
              onClick={() => { setMode('parent'); setError(''); }}
              className={`flex-1 py-1.5 px-2.5 rounded-md text-xs font-semibold flex items-center justify-center gap-1.5 whitespace-nowrap transition cursor-pointer ${
                mode === 'parent' ? 'bg-white text-sky-700 shadow-xs' : 'text-slate-600 hover:text-sky-700'
              }`}
            >
              <Users className="w-3.5 h-3.5 shrink-0" />
              Student / Parent Portal
            </button>
            <button
              type="button"
              onClick={() => { setMode('admin'); setError(''); }}
              className={`flex-1 py-1.5 px-2.5 rounded-md text-xs font-semibold flex items-center justify-center gap-1.5 whitespace-nowrap transition cursor-pointer ${
                mode === 'admin' ? 'bg-white text-orange-600 shadow-xs' : 'text-slate-600 hover:text-orange-600'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
              Admin Panel
            </button>
          </div>

          {mode === 'parent' ? (
            <form onSubmit={handleParentSubmit} className="space-y-4">
              <div>
                <h2 className="text-xl font-bold text-slate-900">Parent &amp; Student Login</h2>
                <p className="text-sm text-slate-500 mt-1">
                  Enter the mobile number registered with Samskruthi Academy.
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                  Registered Mobile Number
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    type="tel"
                    maxLength={10}
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="Enter 10-digit mobile number"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20 outline-none text-sm font-medium"
                  />
                </div>
                {matchedStudents.length > 0 && (
                  <p className="text-xs text-emerald-700 mt-1.5 font-medium">
                    {matchedStudents.length} student profile(s) linked to this number
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                  Portal PIN
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    type="password"
                    maxLength={6}
                    required
                    value={pin}
                    onChange={(e) => setPin(e.target.value)}
                    placeholder="Enter your 4-digit PIN"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20 outline-none text-sm font-medium"
                  />
                </div>
              </div>

              {error && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
                  {error}
                </div>
              )}

              <button
                type="submit"
                className="w-full py-2.5 px-4 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-semibold text-sm shadow-sm transition cursor-pointer"
              >
                Sign In
              </button>
            </form>
          ) : (
            <form onSubmit={handleAdminSubmit} className="space-y-4">
              <div>
                <h2 className="text-xl font-bold text-slate-900">Admin Panel Login</h2>
                <p className="text-sm text-slate-500 mt-1">
                  Sign in to manage Samskruthi Academy students, attendance, reports, timetables, and payments.
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                  Admin Passcode
                </label>
                <input
                  type="password"
                  required
                  value={adminPass}
                  onChange={(e) => setAdminPass(e.target.value)}
                  placeholder="Enter admin passcode"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20 outline-none text-sm"
                />
              </div>

              {error && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
                  {error}
                </div>
              )}

              <button
                type="submit"
                className="w-full py-2.5 px-4 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-semibold text-sm shadow-sm transition cursor-pointer"
              >
                Sign In to Admin Panel
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

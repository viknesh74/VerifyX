import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight, ShieldPlus } from 'lucide-react';
import { Logo } from '../components/Logo';
import { useAuth } from '../hooks/useAuth';

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    full_name: '',
    username: '',
    email: '',
    organization: 'Digital Forensics Division',
    role: 'Forensic Investigator',
    password: '',
    confirmPassword: '',
  });
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (form.password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    setSubmitting(true);
    try {
      await register({
        full_name: form.full_name.trim(),
        username: form.username.trim(),
        email: form.email.trim(),
        organization: form.organization.trim(),
        role: form.role,
        password: form.password,
      });
      navigate('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#080D19] forensic-grid flex flex-col justify-center items-center p-4 py-10">
      <div className="w-full max-w-lg space-y-6">
        <div className="flex justify-center">
          <Logo to="/" />
        </div>

        <div className="forensic-panel rounded-2xl p-7 space-y-5">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-widest text-[#00E5FF]">
              <ShieldPlus className="h-3.5 w-3.5" />
              Investigator Onboarding
            </span>
            <h1 className="font-display text-2xl font-bold text-[#F5F7FF]">Create VerifyX Account</h1>
            <p className="text-sm text-[#8994A8]">
              Credentials are protected with bcrypt cryptographic hashing.
            </p>
          </div>

          {error && (
            <div className="rounded-xl border border-[#FF4D67]/45 bg-[#FF4D67]/10 px-4 py-3 text-xs text-[#FF4D67] flex items-start gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#8994A8] mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={form.full_name}
                  onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                  placeholder="Lt. Tariq Al Mansoori"
                  className="w-full rounded-xl border border-[#22314F] bg-[#080D19] px-3.5 py-2.5 text-sm text-[#F5F7FF] focus:border-[#00E5FF]/60 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#8994A8] mb-1">Username</label>
                <input
                  type="text"
                  required
                  pattern="^[a-zA-Z0-9_.-]+$"
                  value={form.username}
                  onChange={(e) => setForm({ ...form, username: e.target.value })}
                  placeholder="tariq_forensics"
                  className="w-full rounded-xl border border-[#22314F] bg-[#080D19] px-3.5 py-2.5 text-sm text-[#F5F7FF] focus:border-[#00E5FF]/60 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#8994A8] mb-1">Official Email</label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="investigator@agency.gov"
                className="w-full rounded-xl border border-[#22314F] bg-[#080D19] px-3.5 py-2.5 text-sm text-[#F5F7FF] focus:border-[#00E5FF]/60 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#8994A8] mb-1">Organization</label>
                <input
                  type="text"
                  value={form.organization}
                  onChange={(e) => setForm({ ...form, organization: e.target.value })}
                  className="w-full rounded-xl border border-[#22314F] bg-[#080D19] px-3.5 py-2.5 text-sm text-[#F5F7FF] focus:border-[#00E5FF]/60 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#8994A8] mb-1">Role</label>
                <select
                  value={form.role}
                  onChange={(e) => setForm({ ...form, role: e.target.value })}
                  className="w-full rounded-xl border border-[#22314F] bg-[#080D19] px-3.5 py-2.5 text-sm text-[#F5F7FF] focus:border-[#00E5FF]/60 focus:outline-none"
                >
                  <option>Forensic Investigator</option>
                  <option>Cybercrime Analyst</option>
                  <option>Media Verification Specialist</option>
                  <option>Security Researcher</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#8994A8] mb-1">Password (min 8 chars)</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  className="w-full rounded-xl border border-[#22314F] bg-[#080D19] px-3.5 py-2.5 text-sm text-[#F5F7FF] focus:border-[#00E5FF]/60 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#8994A8] mb-1">Confirm Password</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={form.confirmPassword}
                  onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                  className="w-full rounded-xl border border-[#22314F] bg-[#080D19] px-3.5 py-2.5 text-sm text-[#F5F7FF] focus:border-[#00E5FF]/60 focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#00E5FF] to-[#3867FF] px-5 py-3 text-sm font-bold text-[#080D19] shadow-glow-sm hover:brightness-110 transition disabled:opacity-50"
            >
              <span>{submitting ? 'Provisioning Account...' : 'Create Investigator Account'}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <div className="pt-4 border-t border-[#1D2B44] text-center text-xs text-[#8994A8]">
            Already registered?{' '}
            <Link to="/login" className="text-[#00E5FF] font-semibold hover:underline">
              Sign In
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight, Lock, UserCheck } from 'lucide-react';
import { Logo } from '../components/Logo';
import { useAuth } from '../hooks/useAuth';

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await login(identifier.trim(), password);
      navigate('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#080D19] forensic-grid flex flex-col justify-center items-center p-4">
      <div className="w-full max-w-md space-y-6">
        <div className="flex justify-center">
          <Logo to="/" />
        </div>

        <div className="forensic-panel rounded-2xl p-7 space-y-6">
          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-widest text-[#00E5FF]">
              <Lock className="h-3.5 w-3.5" />
              Investigator Access Portal
            </span>
            <h1 className="font-display text-2xl font-bold text-[#F5F7FF]">Sign In to VerifyX</h1>
            <p className="text-sm text-[#8994A8]">
              Authenticate to access the forensic analysis console and case dossiers.
            </p>
          </div>

          {error && (
            <div className="rounded-xl border border-[#FF4D67]/45 bg-[#FF4D67]/10 px-4 py-3 text-xs text-[#FF4D67] flex items-start gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-[#8994A8] mb-1.5">
                Username or Email
              </label>
              <input
                type="text"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="investigator_id or email@agency.gov"
                className="w-full rounded-xl border border-[#22314F] bg-[#080D19] px-3.5 py-2.5 text-sm text-[#F5F7FF] placeholder:text-[#526079] focus:border-[#00E5FF]/60 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#8994A8] mb-1.5">
                Password
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your secure password"
                className="w-full rounded-xl border border-[#22314F] bg-[#080D19] px-3.5 py-2.5 text-sm text-[#F5F7FF] placeholder:text-[#526079] focus:border-[#00E5FF]/60 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#00E5FF] to-[#3867FF] px-5 py-3 text-sm font-bold text-[#080D19] shadow-glow-sm hover:brightness-110 transition disabled:opacity-50"
            >
              <UserCheck className="h-4 w-4" />
              <span>{submitting ? 'Verifying Credentials...' : 'Access Forensic Console'}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <div className="pt-4 border-t border-[#1D2B44] text-center text-xs text-[#8994A8]">
            Need an investigator account?{' '}
            <Link to="/register" className="text-[#00E5FF] font-semibold hover:underline">
              Register New Account
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

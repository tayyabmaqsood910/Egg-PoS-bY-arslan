import React, { useState } from 'react';
import { LogIn, Key, Phone, Mail, ShieldCheck, ArrowRight } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';

export const LoginPage = ({ onNavigateToSignup, onNavigateToForgot, onLoginSuccess }) => {
  const { login, loading } = useAuth();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('owner');
  const [error, setError] = useState('');

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await login({ identifier, password, role });
      if (onLoginSuccess) onLoginSuccess();
    } catch (err) {
      setError('Login failed. Please verify your credentials or PIN.');
    }
  };

  return (
    <div dir="ltr" className="min-h-screen bg-background flex flex-col justify-center py-12 sm:px-6 lg:px-8 text-left">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <div className="w-14 h-14 rounded-2xl bg-primary text-white flex items-center justify-center text-3xl mx-auto shadow-md">
          🥚
        </div>
        <h2 className="mt-4 text-3xl font-extrabold text-eggtext tracking-tight">
          EggLedger POS
        </h2>
        <p className="mt-1 text-xs text-eggtext-muted">
          Wholesale Mandi Trading, Billing & Multi-Device Sync
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md px-4">
        <div className="bg-white py-8 px-6 shadow-soft-md rounded-2xl border border-border sm:px-10">
          <div className="mb-5 p-3 bg-primary-50/50 rounded-xl border border-primary-200/50 text-xs text-center text-eggtext-muted">
            <span className="text-[11px]">
              Initial Access PIN: <strong className="text-primary font-bold">1111</strong> (Owner) &bull; <strong className="text-secondary font-bold">2222</strong> (Cashier)
            </span>
          </div>

          {error && (
            <div className="mb-4 p-3 rounded-xl bg-danger-50 border border-danger-100 text-danger text-xs font-medium">
              {error}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-eggtext-muted mb-1">
                Email or Mobile Number
              </label>
              <div className="relative">
                <input
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="e.g. owner@eggledger.com or +92 300..."
                  className="w-full pl-3 pr-4 py-2.5 text-sm bg-background border border-border rounded-xl focus:outline-none focus:border-primary text-eggtext"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-semibold text-eggtext-muted">
                  PIN / Password
                </label>
                <button
                  type="button"
                  onClick={onNavigateToForgot}
                  className="text-xs text-primary font-medium hover:underline"
                >
                  Forgot PIN?
                </button>
              </div>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="****"
                className="w-full px-3 py-2.5 text-sm bg-background border border-border rounded-xl focus:outline-none focus:border-primary text-eggtext"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center space-x-2 py-3 px-4 bg-primary text-white rounded-xl font-bold text-sm hover:bg-primary-600 transition shadow-sm disabled:opacity-50 mt-2"
            >
              <LogIn className="w-4 h-4" />
              <span>{loading ? 'Authenticating...' : 'Sign In to Mandi Account'}</span>
            </button>
          </form>

          <div className="mt-6 pt-4 border-t border-border flex items-center justify-between text-xs">
            <span className="text-eggtext-muted">New wholesale business?</span>
            <button
              type="button"
              onClick={onNavigateToSignup}
              className="font-bold text-primary hover:underline"
            >
              Create Account
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

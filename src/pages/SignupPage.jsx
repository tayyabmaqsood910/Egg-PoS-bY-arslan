import React, { useState } from 'react';
import { UserPlus, ArrowLeft, Building, Phone, Mail, Lock } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';

export const SignupPage = ({ onNavigateToLogin, onSignupSuccess }) => {
  const { signup, loading } = useAuth();

  const [formData, setFormData] = useState({
    name: '',
    businessName: '',
    phone: '',
    email: '',
    password: '',
  });

  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name || !formData.businessName) {
      setError('Please fill in your name and business name.');
      return;
    }
    setError('');
    try {
      await signup(formData);
      if (onSignupSuccess) onSignupSuccess();
    } catch (err) {
      setError('Signup failed. Please try again.');
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <div className="w-14 h-14 rounded-2xl bg-secondary text-white flex items-center justify-center text-3xl mx-auto shadow-md">
          🥚
        </div>
        <h2 className="mt-4 text-3xl font-extrabold text-eggtext tracking-tight">
          Register Mandi Account
        </h2>
        <p className="mt-1 text-xs text-eggtext-muted">
          Setup your egg wholesale billing, khata book and stock ledger
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md px-4">
        <div className="bg-white py-8 px-6 shadow-soft-md rounded-2xl border border-border sm:px-10">
          {error && (
            <div className="mb-4 p-3 rounded-xl bg-danger-50 border border-danger-100 text-danger text-xs font-medium">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-eggtext-muted mb-1">
                Your Full Name *
              </label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g. Mohammad Tariq"
                className="w-full px-3 py-2 text-sm bg-background border border-border rounded-xl focus:outline-none focus:border-secondary text-eggtext"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-eggtext-muted mb-1">
                Wholesale Business Name *
              </label>
              <input
                type="text"
                required
                value={formData.businessName}
                onChange={(e) => setFormData({ ...formData, businessName: e.target.value })}
                placeholder="e.g. Al-Madina Egg Traders"
                className="w-full px-3 py-2 text-sm bg-background border border-border rounded-xl focus:outline-none focus:border-secondary text-eggtext"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-eggtext-muted mb-1">
                  Mobile Number
                </label>
                <input
                  type="text"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  placeholder="+92 300..."
                  className="w-full px-3 py-2 text-sm bg-background border border-border rounded-xl focus:outline-none focus:border-secondary text-eggtext"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-eggtext-muted mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="name@mandi.com"
                  className="w-full px-3 py-2 text-sm bg-background border border-border rounded-xl focus:outline-none focus:border-secondary text-eggtext"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-eggtext-muted mb-1">
                Password / Secure PIN *
              </label>
              <input
                type="password"
                required
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                placeholder="4-digit PIN or password"
                className="w-full px-3 py-2 text-sm bg-background border border-border rounded-xl focus:outline-none focus:border-secondary text-eggtext"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center space-x-2 py-3 px-4 bg-secondary text-white rounded-xl font-bold text-sm hover:bg-secondary-600 transition shadow-sm disabled:opacity-50 mt-2"
            >
              <UserPlus className="w-4 h-4" />
              <span>{loading ? 'Creating...' : 'Create Wholesale Account'}</span>
            </button>
          </form>

          <div className="mt-6 pt-4 border-t border-border flex items-center justify-between text-xs">
            <span className="text-eggtext-muted">Already registered?</span>
            <button
              type="button"
              onClick={onNavigateToLogin}
              className="font-bold text-secondary-800 hover:underline"
            >
              Back to Sign In
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

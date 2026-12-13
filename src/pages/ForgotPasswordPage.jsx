import React, { useState } from 'react';
import { KeyRound, ArrowLeft, Mail, CheckCircle } from 'lucide-react';
import { authService } from '../services/authService';

export const ForgotPasswordPage = ({ onNavigateToLogin }) => {
  const [identifier, setIdentifier] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await authService.forgotPassword(identifier);
      setMessage(res.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <div className="w-14 h-14 rounded-2xl bg-primary-100 text-primary-800 flex items-center justify-center text-3xl mx-auto shadow-md">
          <KeyRound className="w-7 h-7" />
        </div>
        <h2 className="mt-4 text-2xl font-bold text-eggtext tracking-tight">
          Reset Counter PIN
        </h2>
        <p className="mt-1 text-xs text-eggtext-muted">
          Enter your registered email or phone to receive a reset authorization
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md px-4">
        <div className="bg-white py-8 px-6 shadow-soft-md rounded-2xl border border-border sm:px-10">
          {message ? (
            <div className="p-4 rounded-xl bg-success-50 border border-success-200 text-center space-y-3">
              <CheckCircle className="w-8 h-8 text-success-600 mx-auto" />
              <p className="text-xs font-medium text-success-800">{message}</p>
              <button
                onClick={onNavigateToLogin}
                className="mt-2 w-full py-2 px-4 bg-primary text-white rounded-xl text-xs font-semibold hover:bg-primary-600 transition"
              >
                Return to Login
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-eggtext-muted mb-1">
                  Email or Registered Mobile Number
                </label>
                <input
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="owner@eggledger.com or +92 300..."
                  className="w-full px-3 py-2 text-sm bg-background border border-border rounded-xl focus:outline-none focus:border-primary text-eggtext"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full flex items-center justify-center space-x-2 py-2.5 px-4 bg-primary text-white rounded-xl font-bold text-sm hover:bg-primary-600 transition shadow-sm disabled:opacity-50"
              >
                <span>{loading ? 'Sending...' : 'Send Recovery OTP / PIN'}</span>
              </button>

              <button
                type="button"
                onClick={onNavigateToLogin}
                className="w-full flex items-center justify-center space-x-1.5 py-2 text-xs font-semibold text-eggtext-muted hover:text-eggtext"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Cancel and Return to Sign In</span>
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

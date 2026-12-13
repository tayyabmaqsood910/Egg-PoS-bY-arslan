import React, { useState } from 'react';
import {
  Database,
  Copy,
  Save,
  Radio,
  Code,
  UploadCloud,
  DownloadCloud,
} from 'lucide-react';
import {
  getSupabaseConfig,
  saveSupabaseConfig,
  isSupabaseConfigured,
  getSupabaseClient,
} from '../services/supabaseClient';
import { useApp } from '../hooks/useApp';
import { SUPABASE_SCHEMA_SQL, SUPABASE_APP_SYNC_SQL } from '../services/supabaseSchema';
import { countCloudRows, probeCloudWrite } from '../services/cloudSync';

export const SupabaseIntegrationPage = () => {
  const { showToast, pushToCloud, pullFromCloud } = useApp();
  const [config, setConfig] = useState(() => getSupabaseConfig());
  const [testing, setTesting] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [testResult, setTestResult] = useState(null);
  const [copied, setCopied] = useState(false);
  const [copiedSync, setCopiedSync] = useState(false);

  const configured = isSupabaseConfigured();

  const handleSave = (e) => {
    e.preventDefault();
    const client = saveSupabaseConfig(config.supabaseUrl, config.supabaseAnonKey);
    if (!client) {
      setTestResult({
        success: false,
        message: 'URL or Anon Key is not valid. Use Project URL like https://xxxx.supabase.co and the anon public key from Project Settings → API.',
      });
      return;
    }
    showToast('Supabase settings updated!', 'success');
  };

  const ensureClient = () => {
    const client = saveSupabaseConfig(config.supabaseUrl, config.supabaseAnonKey) || getSupabaseClient();
    if (!client) {
      throw new Error('Enter a valid Project URL (https://xxxx.supabase.co) and Anon Key, then click Save Credentials.');
    }
    return client;
  };

  const projectRef = (() => {
    try {
      return new URL(config.supabaseUrl).hostname.split('.')[0] || '';
    } catch {
      return '';
    }
  })();

  const handleTestConnection = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      ensureClient();
      const counts = await countCloudRows();
      const summary = Object.entries(counts).map(([table, n]) => `${table}: ${n}`).join(' · ');
      const allEmpty = Object.values(counts).every((n) => !n);
      if (allEmpty) {
        try {
          await probeCloudWrite();
        } catch (writeErr) {
          throw new Error(
            `${writeErr.message} Copy “Allow app sync” SQL, paste it in this project’s SQL Editor, click Run, then Test again.`
          );
        }
      }
      setTestResult({
        success: true,
        message: `Connected to project ${projectRef || 'Supabase'}. Cloud rows — ${summary || 'none yet'}. Click Upload POS data, then refresh Table Editor.`,
      });
      showToast('Live Supabase connection successful!', 'success');
    } catch (err) {
      setTestResult({
        success: false,
        message: err.message || 'Connection test failed. Copy “Allow app sync” SQL, run it in Supabase, then test again.',
      });
    } finally {
      setTesting(false);
    }
  };

  const handleUpload = async () => {
    setSyncing(true);
    setTestResult(null);
    try {
      ensureClient();
      const result = await pushToCloud();
      const summary = Object.entries(result.counts)
        .filter(([, n]) => n)
        .map(([table, n]) => `${table}: ${n}`)
        .join(' · ');
      setTestResult({
        success: true,
        message: `Uploaded POS data to Supabase. ${summary}. Open Table Editor and click Refresh.`,
      });
      showToast('POS data uploaded to Supabase', 'success');
    } catch (err) {
      setTestResult({ success: false, message: err.message });
    } finally {
      setSyncing(false);
    }
  };

  const handleDownload = async () => {
    setSyncing(true);
    setTestResult(null);
    try {
      ensureClient();
      const result = await pullFromCloud();
      if (result.empty) {
        setTestResult({
          success: true,
          message: 'Cloud tables are empty. Click Upload POS data first so customers and farms appear in Supabase.',
        });
      } else {
        const summary = Object.entries(result.counts || {})
          .map(([table, n]) => `${table}: ${n}`)
          .join(' · ');
        setTestResult({
          success: true,
          message: `Loaded from cloud. ${summary}`,
        });
        showToast('Cloud data loaded into POS', 'success');
      }
    } catch (err) {
      setTestResult({ success: false, message: err.message });
    } finally {
      setSyncing(false);
    }
  };

  const copySql = () => {
    navigator.clipboard.writeText(SUPABASE_SCHEMA_SQL);
    setCopied(true);
    setTimeout(() => setCopied(false), 3000);
    showToast('SQL DDL script copied to clipboard!', 'info');
  };

  const copySyncSql = () => {
    navigator.clipboard.writeText(SUPABASE_APP_SYNC_SQL);
    setCopiedSync(true);
    setTimeout(() => setCopiedSync(false), 3000);
    showToast('Allow-app-sync SQL copied. Paste it in Supabase SQL Editor and Run.', 'info');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold text-eggtext tracking-tight">
          Module 13 — Supabase Cloud & Multi-Device Sync
        </h2>
        <p className="text-sm text-eggtext-muted">
          Connect EggLedger to Supabase Auth, PostgreSQL tables, Row-Level Security & Realtime subscriptions
        </p>
      </div>

      {/* Sync Status Banner */}
      <div className="egg-card p-6 bg-gradient-to-r from-surface to-background border-secondary/30">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center space-x-3">
            <div
              className={`w-12 h-12 rounded-2xl flex items-center justify-center text-white ${
                configured ? 'bg-secondary' : 'bg-primary'
              }`}
            >
              <Radio className="w-6 h-6 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h3 className="font-bold text-base text-eggtext">
                  Multi-Device Synchronization Mode
                </h3>
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                    configured
                      ? 'bg-success-100 text-success-800'
                      : 'bg-primary-100 text-primary-800'
                  }`}
                >
                  {configured ? 'Supabase Live Cloud' : 'Browser Broadcast Channel'}
                </span>
              </div>
              <p className="text-xs text-eggtext-muted mt-1">
                {configured
                  ? 'Connected to Supabase PostgreSQL with real-time websocket replication.'
                  : 'Currently operating in Zero-Latency Offline/Local mode with real-time cross-tab & cross-window sync.'}
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <span className="w-2.5 h-2.5 rounded-full bg-success-500 animate-ping"></span>
            <span className="text-xs font-semibold text-success-700">Sync Engine Ready</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Credentials Form */}
        <div className="egg-card p-6 space-y-4">
          <div className="flex items-center space-x-2 border-b border-border pb-3">
            <Database className="w-5 h-5 text-primary" />
            <h3 className="font-bold text-base text-eggtext">Supabase API Credentials</h3>
          </div>

          <form onSubmit={handleSave} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-eggtext-muted mb-1">
                Project URL (VITE_SUPABASE_URL)
              </label>
              <input
                type="text"
                value={config.supabaseUrl}
                onChange={(e) => setConfig({ ...config, supabaseUrl: e.target.value })}
                placeholder="https://xyzcompany.supabase.co"
                className="w-full px-3 py-2 text-xs bg-background border border-border rounded-xl focus:outline-none focus:border-primary text-eggtext font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-eggtext-muted mb-1">
                Public Anon Key (VITE_SUPABASE_ANON_KEY)
              </label>
              <textarea
                rows={3}
                value={config.supabaseAnonKey}
                onChange={(e) => setConfig({ ...config, supabaseAnonKey: e.target.value })}
                placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
                className="w-full px-3 py-2 text-xs bg-background border border-border rounded-xl focus:outline-none focus:border-primary text-eggtext font-mono"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-2">
              <button
                type="button"
                onClick={handleTestConnection}
                disabled={testing || syncing}
                className="px-4 py-2 bg-surface border border-border text-eggtext text-xs font-semibold rounded-xl hover:bg-background transition"
              >
                {testing ? 'Testing...' : 'Test Connection'}
              </button>
              <button
                type="button"
                onClick={handleUpload}
                disabled={syncing || !config.supabaseUrl || !config.supabaseAnonKey}
                className="flex items-center space-x-1.5 px-4 py-2 bg-secondary text-white text-xs font-semibold rounded-xl hover:bg-secondary-600 transition disabled:opacity-50"
              >
                <UploadCloud className="w-3.5 h-3.5" />
                <span>{syncing ? 'Syncing...' : 'Upload POS data'}</span>
              </button>
              <button
                type="button"
                onClick={handleDownload}
                disabled={syncing || !config.supabaseUrl || !config.supabaseAnonKey}
                className="flex items-center space-x-1.5 px-4 py-2 bg-surface border border-border text-eggtext text-xs font-semibold rounded-xl hover:bg-background transition disabled:opacity-50"
              >
                <DownloadCloud className="w-3.5 h-3.5" />
                <span>Load from cloud</span>
              </button>
              <button
                type="submit"
                className="flex items-center space-x-2 px-5 py-2 bg-primary text-white text-xs font-semibold rounded-xl hover:bg-primary-600 transition shadow-sm ml-auto"
              >
                <Save className="w-4 h-4" />
                <span>Save Credentials</span>
              </button>
            </div>
          </form>

          <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-900 leading-relaxed space-y-2">
            <p className="font-semibold">Connection ≠ data. Tables stay empty until you do these 3 steps:</p>
            <ol className="list-decimal pl-4 space-y-1">
              <li>Click <strong>Copy Allow app sync SQL</strong>, paste in Supabase SQL Editor of project <strong>{projectRef || 'your project'}</strong>, then Run.</li>
              <li>Come back here and click <strong>Upload POS data</strong> (Test Connection does not send customers).</li>
              <li>In Table Editor open <strong>customers</strong> and click Refresh.</li>
            </ol>
            {projectRef && (
              <p>
                App is talking to <span className="font-mono">{projectRef}</span>. Open that same project in the dashboard, not a different one.
              </p>
            )}
            <button
              type="button"
              onClick={copySyncSql}
              className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-amber-100 text-amber-900 text-xs font-semibold hover:bg-amber-200 transition"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>{copiedSync ? 'Copied! Paste in SQL Editor → Run' : 'Copy Allow app sync SQL'}</span>
            </button>
          </div>

          {testResult && (
            <div
              className={`p-3.5 rounded-xl border text-xs font-medium ${
                testResult.success
                  ? 'bg-success-50 text-success-800 border-success-200'
                  : 'bg-danger-50 text-danger border-danger-200'
              }`}
            >
              {testResult.message}
            </div>
          )}

          {/* Scoped Tables List */}
          <div className="pt-3 border-t border-border space-y-2">
            <span className="text-[11px] font-bold text-eggtext uppercase tracking-wider block">
              Configured Supabase Tables (Scoped by business_id)
            </span>
            <div className="grid grid-cols-2 gap-2 text-[11px] text-eggtext-muted font-mono">
              <div className="p-2 bg-background rounded-lg border border-border">businesses</div>
              <div className="p-2 bg-background rounded-lg border border-border">users (auth link)</div>
              <div className="p-2 bg-background rounded-lg border border-border">customers</div>
              <div className="p-2 bg-background rounded-lg border border-border">suppliers</div>
              <div className="p-2 bg-background rounded-lg border border-border">invoices (realtime)</div>
              <div className="p-2 bg-background rounded-lg border border-border">invoice_items</div>
              <div className="p-2 bg-background rounded-lg border border-border">payments (realtime)</div>
              <div className="p-2 bg-background rounded-lg border border-border">stock_transactions (realtime)</div>
              <div className="p-2 bg-background rounded-lg border border-border">expenses</div>
              <div className="p-2 bg-background rounded-lg border border-border">settings</div>
            </div>
          </div>
        </div>

        {/* SQL Migration Script Viewer */}
        <div className="egg-card p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between border-b border-border pb-3 mb-3">
              <div className="flex items-center space-x-2">
                <Code className="w-5 h-5 text-secondary" />
                <h3 className="font-bold text-base text-eggtext">Supabase SQL DDL Schema</h3>
              </div>
              <button
                onClick={copySql}
                className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-secondary-100 text-secondary-800 text-xs font-semibold hover:bg-secondary-200 transition"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>{copied ? 'Copied!' : 'Copy SQL'}</span>
              </button>
            </div>

            <p className="text-xs text-eggtext-muted mb-3">
              Copy and run this SQL in the Supabase SQL Editor. It creates tables, adds users.role, and enforces owner vs cashier Row Level Security (SELECT/INSERT for both; same-day UPDATE for cashiers; DELETE owner-only).
            </p>

            <div className="h-96 overflow-y-auto bg-gray-900 text-green-400 p-4 rounded-xl text-[11px] font-mono leading-relaxed border border-gray-800">
              <pre>{SUPABASE_SCHEMA_SQL}</pre>
            </div>
          </div>

          <div className="pt-4 text-xs text-eggtext-muted flex items-center justify-between">
            <span>RLS: owner vs cashier (not UI-only)</span>
            <span>Realtime: 3 tables subscribed</span>
          </div>
        </div>
      </div>
    </div>
  );
};

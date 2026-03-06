import React, { useState, useEffect } from 'react';
import { 
  Settings as SettingsIcon, 
  Save, 
  RotateCcw, 
  MessageSquare, 
  AlertTriangle,
  CheckCircle2,
  Info
} from 'lucide-react';
import { motion } from 'motion/react';
import { Setting } from '../types';

const Settings: React.FC = () => {
  const [settings, setSettings] = useState<Setting[]>([]);
  const [waTemplate, setWaTemplate] = useState('');
  const [loading, setLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const response = await fetch('/api/settings');
      if (response.ok) {
        const data = await response.json();
        setSettings(data);
        const wa = data.find((s: Setting) => s.key === 'wa_template');
        if (wa) setWaTemplate(wa.value);
      }
    } catch (err) {
      console.error('Failed to fetch settings', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveTemplate = async () => {
    setIsSaving(true);
    try {
      const response = await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key: 'wa_template', value: waTemplate }),
      });
      if (response.ok) {
        setSuccessMessage('Template WhatsApp berhasil disimpan!');
        setTimeout(() => setSuccessMessage(''), 3000);
      }
    } catch (err) {
      alert('Gagal menyimpan template');
    } finally {
      setIsSaving(false);
    }
  };

  const handleResetPoints = async () => {
    if (!confirm('PERINGATAN: Tindakan ini akan menghapus SEMUA poin pelanggaran siswa (Kenaikan Kelas). Apakah Anda yakin?')) return;
    
    setIsResetting(true);
    try {
      const response = await fetch('/api/students/reset-points', { method: 'POST' });
      if (response.ok) {
        alert('Semua poin siswa telah direset ke 0.');
      }
    } catch (err) {
      alert('Gagal mereset poin');
    } finally {
      setIsResetting(false);
    }
  };

  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-3xl font-bold text-slate-900">Pengaturan</h1>
        <p className="text-slate-500">Konfigurasi sistem dan pemeliharaan data</p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white p-8 rounded-3xl shadow-sm border border-slate-100 space-y-6"
        >
          <div className="flex items-center gap-3 mb-2">
            <MessageSquare className="w-6 h-6 text-emerald-500" />
            <h2 className="text-xl font-bold text-slate-900">Template WhatsApp</h2>
          </div>

          <div className="bg-blue-50 p-4 rounded-2xl border border-blue-100 flex gap-3">
            <Info className="w-5 h-5 text-blue-500 flex-shrink-0" />
            <div className="text-xs text-blue-700 space-y-1">
              <p className="font-bold">Variabel yang tersedia:</p>
              <ul className="list-disc list-inside">
                <li><code className="bg-white px-1 rounded">{"{{nama}}"}</code> - Nama Siswa</li>
                <li><code className="bg-white px-1 rounded">{"{{nisn}}"}</code> - NISN Siswa</li>
                <li><code className="bg-white px-1 rounded">{"{{pelanggaran}}"}</code> - Nama Pelanggaran</li>
                <li><code className="bg-white px-1 rounded">{"{{poin}}"}</code> - Poin Pelanggaran</li>
                <li><code className="bg-white px-1 rounded">{"{{total_poin}}"}</code> - Total Poin Siswa</li>
              </ul>
            </div>
          </div>

          <div className="space-y-2">
            <textarea
              value={waTemplate}
              onChange={(e) => setWaTemplate(e.target.value)}
              className="w-full h-48 px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-emerald-500 outline-none resize-none font-mono text-sm"
              placeholder="Masukkan template pesan..."
            />
          </div>

          <button
            onClick={handleSaveTemplate}
            disabled={isSaving}
            className="w-full bg-emerald-500 hover:bg-emerald-600 text-white font-bold py-4 rounded-2xl shadow-lg shadow-emerald-500/30 transition-all flex items-center justify-center gap-3 disabled:opacity-50"
          >
            {isSaving ? (
              <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
            ) : (
              <>
                <Save className="w-5 h-5" />
                <span>Simpan Template</span>
              </>
            )}
          </button>

          {successMessage && (
            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex items-center justify-center gap-2 text-emerald-600 font-medium text-sm"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{successMessage}</span>
            </motion.div>
          )}
        </motion.div>

        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-white p-8 rounded-3xl shadow-sm border border-slate-100 space-y-6"
        >
          <div className="flex items-center gap-3 mb-2">
            <RotateCcw className="w-6 h-6 text-red-500" />
            <h2 className="text-xl font-bold text-slate-900">Pemeliharaan Data</h2>
          </div>

          <div className="bg-red-50 p-6 rounded-3xl border border-red-100 space-y-4">
            <div className="flex items-center gap-3 text-red-600">
              <AlertTriangle className="w-6 h-6" />
              <h3 className="font-bold">Reset Poin Siswa</h3>
            </div>
            <p className="text-sm text-red-700">
              Gunakan fitur ini saat pergantian tahun ajaran (Kenaikan Kelas). 
              Tindakan ini akan mereset semua akumulasi poin siswa menjadi 0. 
              <strong> Tindakan ini tidak dapat dibatalkan!</strong>
            </p>
            <button
              onClick={handleResetPoints}
              disabled={isResetting}
              className="w-full bg-red-500 hover:bg-red-600 text-white font-bold py-4 rounded-2xl shadow-lg shadow-red-500/30 transition-all flex items-center justify-center gap-3 disabled:opacity-50"
            >
              {isResetting ? (
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              ) : (
                <>
                  <RotateCcw className="w-5 h-5" />
                  <span>Reset Semua Poin Siswa</span>
                </>
              )}
            </button>
          </div>

          <div className="p-6 bg-slate-50 rounded-3xl border border-slate-100 space-y-4">
            <div className="flex items-center gap-3 text-slate-700">
              <SettingsIcon className="w-6 h-6" />
              <h3 className="font-bold">Informasi Sistem</h3>
            </div>
            <div className="space-y-2 text-sm text-slate-500">
              <div className="flex justify-between">
                <span>Versi Aplikasi</span>
                <span className="font-mono">1.0.0-stable</span>
              </div>
              <div className="flex justify-between">
                <span>Database</span>
                <span className="font-mono">SQLite 3</span>
              </div>
              <div className="flex justify-between">
                <span>WhatsApp Gateway</span>
                <span className="text-emerald-600 font-bold">Aktif (Mock)</span>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default Settings;

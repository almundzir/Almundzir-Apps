import React, { useState, useEffect, useRef } from 'react';
import { 
  AlertTriangle, 
  Search, 
  User, 
  ShieldAlert, 
  FileText, 
  Send,
  History,
  CheckCircle2,
  X
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Student, Category, Violation } from '../types';

const Violations: React.FC = () => {
  const [students, setStudents] = useState<Student[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [violations, setViolations] = useState<Violation[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Form State
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<Category | null>(null);
  const [description, setDescription] = useState('');
  const [studentSearch, setStudentSearch] = useState('');
  const [showStudentResults, setShowStudentResults] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');

  const studentSearchRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetchData();
    
    const handleClickOutside = (event: MouseEvent) => {
      if (studentSearchRef.current && !studentSearchRef.current.contains(event.target as Node)) {
        setShowStudentResults(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const fetchData = async () => {
    try {
      const [sRes, cRes, vRes] = await Promise.all([
        fetch('/api/students'),
        fetch('/api/categories'),
        fetch('/api/violations')
      ]);
      
      if (sRes.ok) setStudents(await sRes.json());
      if (cRes.ok) setCategories(await cRes.json());
      if (vRes.ok) setViolations(await vRes.json());
    } catch (err) {
      console.error('Failed to fetch data', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudent || !selectedCategory) return;

    setIsSubmitting(true);
    try {
      const response = await fetch('/api/violations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          student_id: selectedStudent.id,
          category_id: selectedCategory.id,
          description
        }),
      });

      if (response.ok) {
        setSuccessMessage('Pelanggaran berhasil dicatat dan notifikasi WhatsApp telah dikirim!');
        setSelectedStudent(null);
        setSelectedCategory(null);
        setDescription('');
        setStudentSearch('');
        fetchData();
        setTimeout(() => setSuccessMessage(''), 5000);
      }
    } catch (err) {
      alert('Gagal mencatat pelanggaran');
    } finally {
      setIsSubmitting(false);
    }
  };

  const filteredStudents = students.filter(s => 
    s.name.toLowerCase().includes(studentSearch.toLowerCase()) ||
    s.nisn.includes(studentSearch)
  ).slice(0, 5);

  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-3xl font-bold text-slate-900">Input Pelanggaran</h1>
        <p className="text-slate-500">Catat pelanggaran siswa dan kirim notifikasi otomatis</p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white p-8 rounded-3xl shadow-sm border border-slate-100"
          >
            <form onSubmit={handleSubmit} className="space-y-6">
              {successMessage && (
                <motion.div 
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  className="bg-emerald-50 text-emerald-600 p-4 rounded-xl flex items-center gap-3 border border-emerald-100"
                >
                  <CheckCircle2 className="w-5 h-5 flex-shrink-0" />
                  <p className="text-sm font-medium">{successMessage}</p>
                </motion.div>
              )}

              <div className="space-y-2 relative" ref={studentSearchRef}>
                <label className="text-sm font-semibold text-slate-700 ml-1">Cari Siswa</label>
                <div className="relative">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                  <input
                    type="text"
                    value={selectedStudent ? selectedStudent.name : studentSearch}
                    onChange={(e) => {
                      setStudentSearch(e.target.value);
                      setSelectedStudent(null);
                      setShowStudentResults(true);
                    }}
                    onFocus={() => setShowStudentResults(true)}
                    placeholder="Ketik nama atau NISN siswa..."
                    className="w-full pl-12 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none transition-all"
                    required
                  />
                  {selectedStudent && (
                    <button 
                      type="button"
                      onClick={() => {
                        setSelectedStudent(null);
                        setStudentSearch('');
                      }}
                      className="absolute right-4 top-1/2 -translate-y-1/2 p-1 hover:bg-slate-200 rounded-full"
                    >
                      <X className="w-4 h-4 text-slate-500" />
                    </button>
                  )}
                </div>

                <AnimatePresence>
                  {showStudentResults && studentSearch && !selectedStudent && (
                    <motion.div 
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      className="absolute z-10 w-full mt-2 bg-white border border-slate-200 rounded-2xl shadow-xl overflow-hidden"
                    >
                      {filteredStudents.length > 0 ? (
                        filteredStudents.map(student => (
                          <button
                            key={student.id}
                            type="button"
                            onClick={() => {
                              setSelectedStudent(student);
                              setShowStudentResults(false);
                            }}
                            className="w-full flex items-center gap-4 p-4 hover:bg-slate-50 text-left transition-all border-b border-slate-50 last:border-none"
                          >
                            <div className="w-10 h-10 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center font-bold">
                              {student.name.charAt(0)}
                            </div>
                            <div>
                              <p className="font-bold text-slate-900">{student.name}</p>
                              <p className="text-xs text-slate-500">{student.nisn} • {student.class}</p>
                            </div>
                          </button>
                        ))
                      ) : (
                        <div className="p-4 text-center text-slate-400 text-sm italic">Siswa tidak ditemukan</div>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700 ml-1">Kategori Pelanggaran</label>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {categories.map(category => (
                    <button
                      key={category.id}
                      type="button"
                      onClick={() => setSelectedCategory(category)}
                      className={`p-4 rounded-2xl border text-left transition-all flex items-center justify-between ${
                        selectedCategory?.id === category.id 
                          ? 'bg-emerald-50 border-emerald-500 ring-1 ring-emerald-500' 
                          : 'bg-white border-slate-200 hover:border-emerald-200 hover:bg-slate-50'
                      }`}
                    >
                      <div>
                        <p className="font-bold text-slate-900 text-sm">{category.name}</p>
                        <p className="text-xs text-slate-500">{category.points} Poin</p>
                      </div>
                      {selectedCategory?.id === category.id && (
                        <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                      )}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700 ml-1">Keterangan Tambahan</label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Contoh: Terlambat 15 menit saat upacara bendera..."
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none h-32 resize-none"
                />
              </div>

              <button
                type="submit"
                disabled={!selectedStudent || !selectedCategory || isSubmitting}
                className="w-full bg-emerald-500 hover:bg-emerald-600 text-white font-bold py-4 rounded-2xl shadow-lg shadow-emerald-500/30 transition-all flex items-center justify-center gap-3 disabled:opacity-50 disabled:shadow-none"
              >
                {isSubmitting ? (
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                ) : (
                  <>
                    <Send className="w-5 h-5" />
                    <span>Simpan Pelanggaran & Kirim WA</span>
                  </>
                )}
              </button>
            </form>
          </motion.div>
        </div>

        <div className="space-y-6">
          <motion.div 
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100"
          >
            <div className="flex items-center gap-3 mb-6">
              <History className="w-6 h-6 text-emerald-500" />
              <h2 className="text-xl font-bold text-slate-900">Riwayat Terbaru</h2>
            </div>
            <div className="space-y-4">
              {violations.slice(0, 5).map((v) => (
                <div key={v.id} className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                  <div className="flex justify-between items-start mb-2">
                    <p className="font-bold text-slate-900 text-sm">{v.student_name}</p>
                    <span className="text-[10px] text-slate-400">{new Date(v.created_at).toLocaleDateString('id-ID')}</span>
                  </div>
                  <p className="text-xs text-slate-600 mb-2">{v.category_name}</p>
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] px-2 py-0.5 bg-amber-100 text-amber-600 rounded-full font-bold">
                      +{v.points} Poin
                    </span>
                    <span className="text-[10px] text-slate-400 italic">Oleh: {v.admin_name}</span>
                  </div>
                </div>
              ))}
              {violations.length === 0 && (
                <p className="text-center text-slate-400 py-8 text-sm">Belum ada riwayat.</p>
              )}
            </div>
          </motion.div>

          <motion.div 
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.1 }}
            className="bg-emerald-500 p-6 rounded-3xl shadow-lg shadow-emerald-500/20 text-white"
          >
            <div className="flex items-center gap-3 mb-4">
              <ShieldAlert className="w-6 h-6" />
              <h2 className="text-xl font-bold">Ambang Batas Sanksi</h2>
            </div>
            <ul className="space-y-3 text-sm">
              <li className="flex items-center gap-3 bg-white/10 p-3 rounded-xl">
                <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center font-bold">50</div>
                <span>Surat Panggilan 1 (SP1)</span>
              </li>
              <li className="flex items-center gap-3 bg-white/10 p-3 rounded-xl">
                <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center font-bold">75</div>
                <span>Surat Panggilan 2 (SP2)</span>
              </li>
              <li className="flex items-center gap-3 bg-white/10 p-3 rounded-xl">
                <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center font-bold">100</div>
                <span>Surat Pengunduran Diri</span>
              </li>
            </ul>
          </motion.div>
        </div>
      </div>
    </div>
  );
};

export default Violations;

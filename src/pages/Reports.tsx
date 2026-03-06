import React, { useState, useEffect } from 'react';
import { 
  FileText, 
  Download, 
  Printer, 
  Filter, 
  Search,
  ChevronRight,
  UserX,
  AlertCircle
} from 'lucide-react';
import { motion } from 'motion/react';
import { Student, Violation } from '../types';
import * as XLSX from 'xlsx';

const Reports: React.FC = () => {
  const [students, setStudents] = useState<Student[]>([]);
  const [violations, setViolations] = useState<Violation[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterClass, setFilterClass] = useState('Semua');
  const [filterMajor, setFilterMajor] = useState('Semua');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [sRes, vRes] = await Promise.all([
        fetch('/api/students'),
        fetch('/api/violations')
      ]);
      if (sRes.ok) setStudents(await sRes.json());
      if (vRes.ok) setViolations(await vRes.json());
    } catch (err) {
      console.error('Failed to fetch data', err);
    } finally {
      setLoading(false);
    }
  };

  const exportToExcel = () => {
    const data = students.map(s => ({
      'Nama': s.name,
      'NISN': s.nisn,
      'Kelas': s.class,
      'Jurusan': s.major,
      'Total Poin': s.total_points,
      'Status': s.total_points >= 100 ? 'DO/Undur Diri' : 
                s.total_points >= 75 ? 'SP 2' : 
                s.total_points >= 50 ? 'SP 1' : 'Aman'
    }));

    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Laporan Poin");
    XLSX.writeFile(wb, `Laporan_Poin_Siswa_${new Date().toLocaleDateString()}.xlsx`);
  };

  const generateSP = (student: Student, type: 'SP1' | 'SP2' | 'SP3') => {
    const title = type === 'SP3' ? 'SURAT PENGUNDURAN DIRI / PENGELUARAN' : `SURAT PERINGATAN ${type === 'SP1' ? '1' : '2'}`;
    const content = `
      <html>
        <head>
          <title>${title} - ${student.name}</title>
          <style>
            body { font-family: 'Times New Roman', serif; padding: 50px; line-height: 1.6; }
            .header { text-align: center; border-bottom: 3px double #000; padding-bottom: 20px; margin-bottom: 30px; }
            .header h1 { margin: 0; font-size: 24px; }
            .header p { margin: 5px 0; font-size: 14px; }
            .content { margin-bottom: 40px; }
            .content h2 { text-align: center; text-decoration: underline; margin-bottom: 30px; }
            .details { margin-bottom: 30px; }
            .details table { width: 100%; }
            .details td { padding: 5px 0; }
            .footer { margin-top: 50px; display: flex; justify-content: space-between; }
            .signature { text-align: center; width: 200px; }
            .signature p { margin-top: 80px; font-weight: bold; border-top: 1px solid #000; }
            @media print { .no-print { display: none; } }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>YAYASAN ALHADI BANDUNG</h1>
            <h1>SMK ALHADI BANDUNG</h1>
            <p>Jl. AH. Nasution No. 25, Cigending, Kec. Ujung Berung, Kota Bandung, Jawa Barat 40611</p>
            <p>Email: smkalhadi@gmail.com | Telp: (022) 1234567</p>
          </div>
          
          <div class="content">
            <h2>${title}</h2>
            <p>Berdasarkan catatan kedisiplinan siswa SMK ALHADI Bandung, dengan ini diberikan surat peringatan kepada:</p>
            
            <div class="details">
              <table>
                <tr><td width="150">Nama</td><td>: <strong>${student.name}</strong></td></tr>
                <tr><td>NISN</td><td>: ${student.nisn}</td></tr>
                <tr><td>Kelas/Jurusan</td><td>: ${student.class} / ${student.major}</td></tr>
                <tr><td>Akumulasi Poin</td><td>: <strong>${student.total_points} Poin</strong></td></tr>
              </table>
            </div>
            
            <p>Dikarenakan akumulasi poin pelanggaran telah mencapai ambang batas yang ditentukan (${type === 'SP1' ? '50' : type === 'SP2' ? '75' : '100'} poin), maka dengan ini sekolah memberikan sanksi sesuai dengan peraturan yang berlaku.</p>
            
            <p>Demikian surat ini disampaikan agar menjadi perhatian bagi siswa dan orang tua/wali murid.</p>
          </div>
          
          <div class="footer">
            <div class="signature">
              <p>Orang Tua/Wali</p>
              <p>( ............................ )</p>
            </div>
            <div class="signature">
              <p>Bandung, ${new Date().toLocaleDateString('id-ID')}</p>
              <p>Kepala Sekolah / Kesiswaan</p>
              <p>( ............................ )</p>
            </div>
          </div>
          
          <div class="no-print" style="margin-top: 50px; text-align: center;">
            <button onclick="window.print()" style="padding: 10px 20px; background: #10b981; color: white; border: none; border-radius: 5px; cursor: pointer;">Cetak Surat</button>
          </div>
        </body>
      </html>
    `;
    
    const win = window.open('', '_blank');
    win?.document.write(content);
    win?.document.close();
  };

  const classes = ['Semua', ...Array.from(new Set(students.map(s => s.class)))];
  const majors = ['Semua', ...Array.from(new Set(students.map(s => s.major)))];

  const filteredStudents = students.filter(s => {
    const matchSearch = s.name.toLowerCase().includes(searchTerm.toLowerCase()) || s.nisn.includes(searchTerm);
    const matchClass = filterClass === 'Semua' || s.class === filterClass;
    const matchMajor = filterMajor === 'Semua' || s.major === filterMajor;
    return matchSearch && matchClass && matchMajor;
  });

  return (
    <div className="space-y-8">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Laporan & Surat</h1>
          <p className="text-slate-500">Ekspor data dan pembuatan surat peringatan digital</p>
        </div>
        <button
          onClick={exportToExcel}
          className="flex items-center gap-2 px-6 py-2 bg-emerald-500 text-white rounded-xl hover:bg-emerald-600 transition-all font-bold shadow-lg shadow-emerald-500/20"
        >
          <Download className="w-5 h-5" />
          <span>Ekspor Excel</span>
        </button>
      </header>

      <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100">
        <div className="flex flex-wrap gap-4 items-end">
          <div className="flex-1 min-w-[250px] space-y-2">
            <label className="text-xs font-bold text-slate-400 uppercase ml-1">Cari Siswa</label>
            <div className="relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
              <input
                type="text"
                placeholder="Nama atau NISN..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-12 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none"
              />
            </div>
          </div>
          <div className="w-48 space-y-2">
            <label className="text-xs font-bold text-slate-400 uppercase ml-1">Filter Kelas</label>
            <select
              value={filterClass}
              onChange={(e) => setFilterClass(e.target.value)}
              className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none"
            >
              {classes.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div className="w-48 space-y-2">
            <label className="text-xs font-bold text-slate-400 uppercase ml-1">Filter Jurusan</label>
            <select
              value={filterMajor}
              onChange={(e) => setFilterMajor(e.target.value)}
              className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none"
            >
              {majors.map(m => <option key={m} value={m}>{m}</option>)}
            </select>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {filteredStudents.map((student) => (
          <motion.div
            key={student.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-6"
          >
            <div className="flex items-center gap-4">
              <div className={`w-14 h-14 rounded-2xl flex items-center justify-center font-bold text-xl ${
                student.total_points >= 100 ? 'bg-red-100 text-red-600' :
                student.total_points >= 50 ? 'bg-amber-100 text-amber-600' :
                'bg-emerald-100 text-emerald-600'
              }`}>
                {student.total_points}
              </div>
              <div>
                <h3 className="font-bold text-slate-900 text-lg">{student.name}</h3>
                <p className="text-sm text-slate-500">{student.nisn} • {student.class} • {student.major}</p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {student.total_points >= 50 && (
                <button
                  onClick={() => generateSP(student, 'SP1')}
                  className="flex items-center gap-2 px-4 py-2 bg-amber-50 text-amber-600 rounded-xl hover:bg-amber-100 transition-all font-bold text-sm"
                >
                  <FileText className="w-4 h-4" />
                  <span>Cetak SP 1</span>
                </button>
              )}
              {student.total_points >= 75 && (
                <button
                  onClick={() => generateSP(student, 'SP2')}
                  className="flex items-center gap-2 px-4 py-2 bg-orange-50 text-orange-600 rounded-xl hover:bg-orange-100 transition-all font-bold text-sm"
                >
                  <FileText className="w-4 h-4" />
                  <span>Cetak SP 2</span>
                </button>
              )}
              {student.total_points >= 100 && (
                <button
                  onClick={() => generateSP(student, 'SP3')}
                  className="flex items-center gap-2 px-4 py-2 bg-red-50 text-red-600 rounded-xl hover:bg-red-100 transition-all font-bold text-sm"
                >
                  <UserX className="w-4 h-4" />
                  <span>Cetak Surat DO</span>
                </button>
              )}
              {student.total_points < 50 && (
                <div className="flex items-center gap-2 px-4 py-2 bg-slate-50 text-slate-400 rounded-xl font-medium text-sm">
                  <AlertCircle className="w-4 h-4" />
                  <span>Belum ada sanksi</span>
                </div>
              )}
            </div>
          </motion.div>
        ))}
        {filteredStudents.length === 0 && (
          <div className="bg-white p-12 rounded-3xl shadow-sm border border-slate-100 text-center text-slate-400">
            Tidak ada data siswa ditemukan untuk filter ini.
          </div>
        )}
      </div>
    </div>
  );
};

export default Reports;

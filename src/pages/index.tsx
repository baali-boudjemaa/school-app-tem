import { useEffect, useState } from 'react';
import Link from 'next/link';

declare global {
  interface Window {
    schoolApp?: {
      backupDatabase: () => Promise<{ ok: boolean; path?: string }>;
    };
  }
}

export default function Dashboard() {
  const [counts, setCounts] = useState<{ students: number; classes: number } | null>(null);
  const [backupMsg, setBackupMsg] = useState('');

  useEffect(() => {
    Promise.all([fetch('/api/students').then((r) => r.json()), fetch('/api/classes').then((r) => r.json())]).then(
      ([students, classes]) => setCounts({ students: students.length, classes: classes.length }),
    );
  }, []);

  async function handleBackup() {
    if (!window.schoolApp) {
      setBackupMsg('النسخ الاحتياطي متاح فقط داخل التطبيق (Electron)');
      return;
    }
    const result = await window.schoolApp.backupDatabase();
    setBackupMsg(result.ok ? `تم الحفظ في: ${result.path}` : 'تم الإلغاء');
  }

  return (
    <div className="container">
      <h1>لوحة تحكم المدرسة</h1>

      <div className="card">
        <h3>نظرة عامة</h3>
        <p>عدد الطلاب: {counts ? counts.students : '...'}</p>
        <p>عدد الصفوف: {counts ? counts.classes : '...'}</p>
      </div>

      <div className="card">
        <h3>روابط سريعة</h3>
        <p><Link href="/students">إدارة الطلاب</Link></p>
        <p><Link href="/classes">إدارة الصفوف</Link></p>
      </div>

      <div className="card">
        <h3>النسخ الاحتياطي</h3>
        <button onClick={handleBackup}>حفظ نسخة احتياطية الآن</button>
        {backupMsg && <p>{backupMsg}</p>}
      </div>
    </div>
  );
}

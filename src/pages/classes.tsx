import { useEffect, useState } from 'react';
import Link from 'next/link';

type SchoolClass = {
  id: string;
  name: string;
  level?: string | null;
  students: { id: string }[];
};

export default function ClassesPage() {
  const [classes, setClasses] = useState<SchoolClass[]>([]);
  const [name, setName] = useState('');
  const [level, setLevel] = useState('');

  async function load() {
    const res = await fetch('/api/classes');
    setClasses(await res.json());
  }

  useEffect(() => {
    load();
  }, []);

  async function addClass() {
    if (!name) return;
    await fetch('/api/classes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, level }),
    });
    setName('');
    setLevel('');
    load();
  }

  return (
    <div className="container">
      <p><Link href="/">&larr; العودة للوحة التحكم</Link></p>
      <h1>إدارة الصفوف</h1>

      <div className="card">
        <h3>إضافة صف</h3>
        <input placeholder="اسم الصف (مثال: الصف 5 - أ)" value={name} onChange={(e) => setName(e.target.value)} />
        {' '}
        <input placeholder="المستوى (اختياري)" value={level} onChange={(e) => setLevel(e.target.value)} />
        {' '}
        <button onClick={addClass}>إضافة</button>
      </div>

      <div className="card">
        <table>
          <thead>
            <tr><th>اسم الصف</th><th>المستوى</th><th>عدد الطلاب</th></tr>
          </thead>
          <tbody>
            {classes.map((c) => (
              <tr key={c.id}>
                <td>{c.name}</td>
                <td>{c.level || '—'}</td>
                <td>{c.students.length}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

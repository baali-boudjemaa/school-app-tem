import { useEffect, useState } from 'react';
import Link from 'next/link';

type Student = {
  id: string;
  firstName: string;
  lastName: string;
  class?: { name: string } | null;
};

export default function StudentsPage() {
  const [students, setStudents] = useState<Student[]>([]);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');

  async function load() {
    const res = await fetch('/api/students');
    setStudents(await res.json());
  }

  useEffect(() => {
    load();
  }, []);

  async function addStudent() {
    if (!firstName || !lastName) return;
    await fetch('/api/students', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ firstName, lastName }),
    });
    setFirstName('');
    setLastName('');
    load();
  }

  return (
    <div className="container">
      <p><Link href="/">&larr; العودة للوحة التحكم</Link></p>
      <h1>إدارة الطلاب</h1>

      <div className="card">
        <h3>إضافة طالب</h3>
        <input placeholder="الاسم الأول" value={firstName} onChange={(e) => setFirstName(e.target.value)} />
        {' '}
        <input placeholder="اسم العائلة" value={lastName} onChange={(e) => setLastName(e.target.value)} />
        {' '}
        <button onClick={addStudent}>إضافة</button>
      </div>

      <div className="card">
        <table>
          <thead>
            <tr><th>الاسم</th><th>الصف</th></tr>
          </thead>
          <tbody>
            {students.map((s) => (
              <tr key={s.id}>
                <td>{s.firstName} {s.lastName}</td>
                <td>{s.class?.name || '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

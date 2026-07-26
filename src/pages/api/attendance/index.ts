import type { NextApiRequest, NextApiResponse } from 'next';
import { prisma } from '@/lib/prisma';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method === 'GET') {
    const { date, classId } = req.query as { date?: string; classId?: string };
    const attendances = await prisma.attendance.findMany({
      where: {
        date: date ? new Date(date) : undefined,
        student: classId ? { classId } : undefined,
      },
      include: { student: true },
    });
    return res.status(200).json(attendances);
  }

  if (req.method === 'POST') {
    // تسجيل حضور جماعي لصف كامل في يوم محدد
    // body: { date: string, records: { studentId: string, status: 'PRESENT'|'ABSENT'|'LATE'|'EXCUSED' }[] }
    const { date, records } = req.body as {
      date: string;
      records: { studentId: string; status: string }[];
    };
    if (!date || !Array.isArray(records)) {
      return res.status(400).json({ message: 'التاريخ وقائمة الطلاب مطلوبة' });
    }

    const results = await prisma.$transaction(
      records.map((r) =>
        prisma.attendance.upsert({
          where: { studentId_date: { studentId: r.studentId, date: new Date(date) } },
          update: { status: r.status as any },
          create: { studentId: r.studentId, date: new Date(date), status: r.status as any },
        }),
      ),
    );
    return res.status(200).json(results);
  }

  res.setHeader('Allow', ['GET', 'POST']);
  return res.status(405).end(`Method ${req.method} Not Allowed`);
}

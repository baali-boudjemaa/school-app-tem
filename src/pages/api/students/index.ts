import type { NextApiRequest, NextApiResponse } from 'next';
import { prisma } from '@/lib/prisma';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method === 'GET') {
    const students = await prisma.student.findMany({
      include: { class: true },
      orderBy: { lastName: 'asc' },
    });
    return res.status(200).json(students);
  }

  if (req.method === 'POST') {
    const { firstName, lastName, dateOfBirth, guardianName, guardianPhone, address, classId } = req.body;
    if (!firstName || !lastName) {
      return res.status(400).json({ message: 'الاسم الأول والأخير مطلوبان' });
    }
    const student = await prisma.student.create({
      data: {
        firstName,
        lastName,
        dateOfBirth: dateOfBirth ? new Date(dateOfBirth) : undefined,
        guardianName,
        guardianPhone,
        address,
        classId: classId || undefined,
      },
    });
    return res.status(201).json(student);
  }

  res.setHeader('Allow', ['GET', 'POST']);
  return res.status(405).end(`Method ${req.method} Not Allowed`);
}

import type { NextApiRequest, NextApiResponse } from 'next';
import { prisma } from '@/lib/prisma';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const { id } = req.query as { id: string };

  if (req.method === 'GET') {
    const student = await prisma.student.findUnique({
      where: { id },
      include: { class: true, attendances: true, grades: { include: { subject: true } } },
    });
    if (!student) return res.status(404).json({ message: 'الطالب غير موجود' });
    return res.status(200).json(student);
  }

  if (req.method === 'PATCH') {
    const student = await prisma.student.update({ where: { id }, data: req.body });
    return res.status(200).json(student);
  }

  if (req.method === 'DELETE') {
    await prisma.student.delete({ where: { id } });
    return res.status(204).end();
  }

  res.setHeader('Allow', ['GET', 'PATCH', 'DELETE']);
  return res.status(405).end(`Method ${req.method} Not Allowed`);
}

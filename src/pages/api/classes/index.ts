import type { NextApiRequest, NextApiResponse } from 'next';
import { prisma } from '@/lib/prisma';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method === 'GET') {
    const classes = await prisma.schoolClass.findMany({
      include: { students: true, subjects: true },
      orderBy: { name: 'asc' },
    });
    return res.status(200).json(classes);
  }

  if (req.method === 'POST') {
    const { name, level } = req.body;
    if (!name) return res.status(400).json({ message: 'اسم الصف مطلوب' });
    const schoolClass = await prisma.schoolClass.create({ data: { name, level } });
    return res.status(201).json(schoolClass);
  }

  res.setHeader('Allow', ['GET', 'POST']);
  return res.status(405).end(`Method ${req.method} Not Allowed`);
}

import { Router } from 'express';
import { prisma } from '../db.js';
import { requireAuth } from '../middleware/auth.js';
import { buildLeadWhere } from '../utils/filters.js';

const router = Router();

router.use(requireAuth);

// Create lead
router.post('/', async (req, res) => {
  try {
    const data = req.body;
    // prevent client from changing ownership
    delete data.userId;
    const lead = await prisma.lead.create({ data: { ...data, userId: req.user.id } });
    res.status(201).json(lead);
  } catch (e) {
    if (e.code === 'P2002') return res.status(409).json({ message: 'Lead email must be unique' });
    res.status(400).json({ message: 'Invalid payload' });
  }
});

// List leads with pagination & filters
router.get('/', async (req, res) => {
  const page = Math.max(parseInt(req.query.page || '1', 10), 1);
  const limitRaw = parseInt(req.query.limit || '20', 10);
  const limit = Math.min(Math.max(limitRaw, 1), 100);
  const skip = (page - 1) * limit;

  const where = buildLeadWhere(req.query, req.user.id);

  const [total, data] = await Promise.all([
    prisma.lead.count({ where }),
    prisma.lead.findMany({ where, skip, take: limit, orderBy: { created_at: 'desc' } })
  ]);
  res.json({ data, page, limit, total, totalPages: Math.ceil(total / limit) });
});

// Get one
router.get('/:id', async (req, res) => {
  const id = Number(req.params.id);
  const lead = await prisma.lead.findFirst({ where: { id, userId: req.user.id } });
  if (!lead) return res.status(404).json({ message: 'Not found' });
  res.json(lead);
});

// Update (with ownership check BEFORE update)
router.put('/:id', async (req, res) => {
  const id = Number(req.params.id);
  const existing = await prisma.lead.findFirst({ where: { id, userId: req.user.id } });
  if (!existing) return res.status(404).json({ message: 'Not found' });
  try {
    const data = { ...req.body };
    delete data.userId;
    const lead = await prisma.lead.update({ where: { id }, data });
    res.json(lead);
  } catch (e) {
    if (e.code === 'P2002') return res.status(409).json({ message: 'Lead email must be unique' });
    return res.status(400).json({ message: 'Invalid payload' });
  }
});

// Delete
router.delete('/:id', async (req, res) => {
  const id = Number(req.params.id);
  try {
    const existing = await prisma.lead.findFirst({ where: { id, userId: req.user.id } });
    if (!existing) return res.status(404).json({ message: 'Not found' });
    await prisma.lead.delete({ where: { id } });
    res.json({ message: 'Deleted' });
  } catch {
    res.status(400).json({ message: 'Bad request' });
  }
});

export default router;

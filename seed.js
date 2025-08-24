import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import { faker } from '@faker-js/faker';
import { prisma } from './db.js';

dotenv.config();

async function main() {
  const email = 'test@erino.io';
  const password = 'Password123!';
  const hash = await bcrypt.hash(password, 10);

  let user = await prisma.user.findUnique({ where: { email } });
  if (!user) user = await prisma.user.create({ data: { email, password: hash } });

  const sources = ['website','facebook_ads','google_ads','referral','events','other'];
  const statuses = ['new','contacted','qualified','lost','won'];

  const existing = await prisma.lead.count({ where: { userId: user.id } });
  const target = 120;
  const toCreate = Math.max(0, target - existing);

  const payload = Array.from({ length: toCreate }).map(() => {
    const first = faker.person.firstName();
    const last = faker.person.lastName();
    return {
      first_name: first,
      last_name: last,
      email: faker.internet.email({ firstName: first, lastName: last }).toLowerCase(),
      phone: faker.phone.number(),
      company: faker.company.name(),
      city: faker.location.city(),
      state: faker.location.state(),
      source: faker.helpers.arrayElement(sources),
      status: faker.helpers.arrayElement(statuses),
      score: faker.number.int({ min: 0, max: 100 }),
      lead_value: faker.number.float({ min: 100, max: 10000, fractionDigits: 2 }),
      last_activity_at: faker.helpers.maybe(() => faker.date.recent({ days: 60 }), { probability: 0.7 }),
      is_qualified: faker.datatype.boolean(),
      userId: user.id
    };
  });

  if (payload.length) await prisma.lead.createMany({ data: payload, skipDuplicates: true });
  console.log('Seed complete:', { user: email, password, added: payload.length });
}

main().then(() => process.exit(0)).catch((e) => { console.error(e); process.exit(1); });

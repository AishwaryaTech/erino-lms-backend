// Build Prisma `where` from query params per spec
export function buildLeadWhere(query, userId) {
  const and = [{ userId }];

  // Strings: email, company, city (equals, contains)
  ['email', 'company', 'city'].forEach((f) => {
    if (query[f]) and.push({ [f]: { equals: String(query[f]) } });
    const keyContains = `${f}_contains`;
    if (query[keyContains]) and.push({ [f]: { contains: String(query[keyContains]), mode: 'insensitive' } });
  });

  // Enums: status, source (equals, in)
  if (query.status) and.push({ status: { equals: query.status } });
  if (query.status_in) and.push({ status: { in: String(query.status_in).split(',').filter(Boolean) } });
  if (query.source) and.push({ source: { equals: query.source } });
  if (query.source_in) and.push({ source: { in: String(query.source_in).split(',').filter(Boolean) } });

  // Numbers: score, lead_value (eq, gt, lt, between)
  [['score','Int'], ['lead_value','Float']].forEach(([f]) => {
    if (query[`${f}`] !== undefined) and.push({ [f]: Number(query[f]) });
    if (query[`${f}_gt`] !== undefined) and.push({ [f]: { gt: Number(query[`${f}_gt`]) } });
    if (query[`${f}_lt`] !== undefined) and.push({ [f]: { lt: Number(query[`${f}_lt`]) } });
    if (query[`${f}_between`]) {
      const [a,b] = String(query[`${f}_between`]).split(',');
      if (a && b) and.push({ [f]: { gte: Number(a), lte: Number(b) } });
    }
  });

  // Dates: created_at, last_activity_at (on, before, after, between)
  ['created_at', 'last_activity_at'].forEach((f) => {
    if (query[`${f}_on`]) {
      const d = new Date(query[`${f}_on`]);
      const next = new Date(d); next.setDate(next.getDate() + 1);
      and.push({ [f]: { gte: d, lt: next } });
    }
    if (query[`${f}_before`]) and.push({ [f]: { lt: new Date(query[`${f}_before`]) } });
    if (query[`${f}_after`]) and.push({ [f]: { gt: new Date(query[`${f}_after`]) } });
    if (query[`${f}_between`]) {
      const [a,b] = String(query[`${f}_between`]).split(',');
      if (a && b) and.push({ [f]: { gte: new Date(a), lte: new Date(b) } });
    }
  });

  // Boolean: is_qualified (equals)
  if (query.is_qualified !== undefined) {
    const v = String(query.is_qualified).toLowerCase();
    if (['true','false'].includes(v)) and.push({ is_qualified: v === 'true' });
  }

  return { AND: and };
}

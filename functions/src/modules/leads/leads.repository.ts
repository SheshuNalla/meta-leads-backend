
import { desc } from 'drizzle-orm'
import { db } from '../../db'
import { leads } from '../../db/schema/leads.schema'

export async function findAllLeads() {
  return db
    .select()
    .from(leads)
    .orderBy(desc(leads.createdAt))
}

export async function createLead(data: {
  name: string
  email: string
  phone: string
  source?: 'meta' | 'linkedin'
}) {
  const [newLead] = await db
    .insert(leads)
    .values({
      ...data,
      source: data.source ?? 'meta',
    })
    .returning()

  return newLead
}

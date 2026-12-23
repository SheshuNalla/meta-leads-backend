import { createLead } from '../leads/leads.repository'

export async function syncLinkedInLead(leadData: {
  name: string
  email: string
  phone: string
}) {
  const savedLead = await createLead({
    name: leadData.name,
    email: leadData.email,
    phone: leadData.phone,
    source: 'linkedin',
  })

  console.log('LinkedIn lead saved successfully')

  return savedLead
}
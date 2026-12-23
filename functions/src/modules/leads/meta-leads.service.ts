
import { createLead } from './leads.repository'
import { sendNewLeadNotification } from '../whatsapp/whatsapp.service'

const GRAPH_API_VERSION = 'v27.0'

const PAGE_ACCESS_TOKEN = process.env.META_PAGE_ACCESS_TOKEN

type MetaLeadField = {
  name: string
  values: string[]
}

type MetaLeadResponse = {
  id: string
  created_time: string
  field_data: MetaLeadField[]
}

export async function fetchMetaLead(
  leadgenId: string,
): Promise<MetaLeadResponse> {
  if (!PAGE_ACCESS_TOKEN) {
    throw new Error('META_PAGE_ACCESS_TOKEN is missing')
  }

  const url = new URL(
    `https://graph.facebook.com/${GRAPH_API_VERSION}/${leadgenId}`,
  )

  url.searchParams.set('fields', 'id,created_time,field_data')
  url.searchParams.set('access_token', PAGE_ACCESS_TOKEN)

  const response = await fetch(url)
  const result = await response.json()

  if (!response.ok) {
    console.error('Meta API error:', result)
    throw new Error('Failed to retrieve lead from Meta')
  }

  return result as MetaLeadResponse
}

function getFieldValue(
  fields: MetaLeadField[],
  possibleNames: string[],
): string {
  const field = fields.find((item) =>
    possibleNames.includes(item.name),
  )

  return field?.values?.[0] ?? ''
}

export async function syncMetaLead(leadgenId: string) {
  const metaLead = await fetchMetaLead(leadgenId)

  const name = getFieldValue(metaLead.field_data, [
    'full_name',
    'name',
  ])

  const email = getFieldValue(metaLead.field_data, [
    'email',
  ])

  const phone = getFieldValue(metaLead.field_data, [
    'phone_number',
    'phone',
  ])

  if (!name) {
    throw new Error('Lead name is missing from Meta lead data')
  }

  // 1. Save the lead in the database
  const savedLead = await createLead({
    name,
    email,
    phone,
    source: 'meta'
  })

  console.log('Meta lead saved successfully')

  // 2. Notify the customer on WhatsApp
  try {
    await sendNewLeadNotification({
      name: savedLead.name,
      email: savedLead.email,
      phone: savedLead.phone,
      campaignName: 'Meta Ads Campaign',
    })

    console.log('WhatsApp notification sent successfully')
  } catch (error) {
    console.error('WhatsApp notification failed:', error)
  }

  return savedLead
}

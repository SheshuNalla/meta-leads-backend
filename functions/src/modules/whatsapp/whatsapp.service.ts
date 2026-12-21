
const API_VERSION = process.env.WHATSAPP_API_VERSION
const ACCESS_TOKEN = process.env.WHATSAPP_ACCESS_TOKEN
const PHONE_NUMBER_ID = process.env.WHATSAPP_PHONE_NUMBER_ID
const NOTIFICATION_TO = process.env.WHATSAPP_NOTIFICATION_TO

interface LeadNotification {
  name: string
  email: string | null
  phone: string | null
  campaignName?: string
}

export async function sendNewLeadNotification(
  lead: LeadNotification,
) {
  if (!API_VERSION || !ACCESS_TOKEN || !PHONE_NUMBER_ID) {
    throw new Error('WhatsApp environment variables are missing')
  }

  if (!NOTIFICATION_TO) {
    throw new Error('WhatsApp notification recipient is missing')
  }

  const recipient = NOTIFICATION_TO.replace(/\D/g, '')

  const url =
    `https://graph.facebook.com/${API_VERSION}/${PHONE_NUMBER_ID}/messages`

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${ACCESS_TOKEN}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      messaging_product: 'whatsapp',
      recipient_type: 'individual',
      to: recipient,
      type: 'template',
      template: {
        name: 'new_lead_notification',
        language: {
          code: 'en',
        },
        components: [
          {
            type: 'body',
            parameters: [
              { type: 'text', text: lead.name || 'Not provided' },
              { type: 'text', text: lead.phone || 'Not provided' },
              { type: 'text', text: lead.email || 'Not provided' },
              {
                type: 'text',
                text: lead.campaignName || 'Meta Ads Campaign',
              },
            ],
          },
        ],
      },
    }),
  })

  const result = await response.json()

  if (!response.ok) {
    console.error('WhatsApp API error:', result)
    throw new Error('Failed to send WhatsApp lead notification')
  }

  console.log('WhatsApp lead notification accepted by Meta')

  return result
}


import { onRequest } from 'firebase-functions/v2/https'
import express from 'express'
import cors from 'cors'
import { syncMetaLead } from './modules/leads/meta-leads.service'
import { findAllLeads } from './modules/leads/leads.repository'
import { syncLinkedInLead } from './modules/linkedin/linkedin.service'

const app = express()

// Allowed frontend origins
const allowedOrigins = [
  'http://localhost:5173',
  'https://meta-leads-frontend.vercel.app',
  'https://meta-leads-frontend-3ug2ik85r-sheshu2.vercel.app',
]

// CORS configuration
app.use(
  cors({
    origin: allowedOrigins,
    methods: ['GET', 'POST', 'OPTIONS'],
    allowedHeaders: [
      'Content-Type',
      'Authorization',
      'ngrok-skip-browser-warning',
    ],
  }),
)

app.use(express.json())

// Health check
app.get('/health', (_req, res) => {
  res.status(200).json({
    success: true,
    message: 'Meta Leads API is running',
  })
})

// Fetch saved leads
app.get('/leads', async (_req, res) => {
  try {
    const leads = await findAllLeads()

    res.status(200).json(leads)
  } catch (error) {
    console.error('Failed to fetch leads:', error)

    res.status(500).json({
      success: false,
      message: 'Failed to fetch leads',
    })
  }
})

// Meta webhook verification
app.get('/webhooks/meta', (req, res) => {
  const mode = req.query['hub.mode']
  const token = req.query['hub.verify_token']
  const challenge = req.query['hub.challenge']

  const verifyToken = process.env.META_VERIFY_TOKEN

  if (
    mode === 'subscribe' &&
    token === verifyToken &&
    typeof challenge === 'string'
  ) {
    console.log('Meta webhook verified')
    res.status(200).send(challenge)
    return
  }

  res.sendStatus(403)
})

// Meta lead notification
app.post('/webhooks/meta', async (req, res) => {
  try {
    const body = req.body

    if (body.object !== 'page') {
      res.sendStatus(404)
      return
    }

    const changes = (body.entry ?? []).flatMap(
      (entry: any) => entry.changes ?? [],
    )

    const leadChanges = changes.filter(
      (change: any) =>
        change.field === 'leadgen' &&
        change.value?.leadgen_id,
    )

    for (const change of leadChanges) {
      const leadgenId = String(change.value.leadgen_id)

      await syncMetaLead(leadgenId)

      console.log('Meta lead saved successfully')
    }

    res.status(200).json({
      success: true,
      message: 'Webhook notification processed',
    })
  } catch (error) {
    console.error('Meta webhook processing failed:', error)

    res.status(500).json({
      success: false,
      message: 'Webhook processing failed',
    })
  }
})
app.post('/linkedin/sync', async (req, res) => {
  try {
    const lead = await syncLinkedInLead(req.body)

    res.status(201).json({
      message: 'LinkedIn lead saved successfully',
      data: lead,
    })
  } catch (error) {
    console.error('LinkedIn sync error:', error)
    res.status(500).json({
      message: 'Failed to sync LinkedIn lead',
    })
  }
})

export const api = onRequest(app)

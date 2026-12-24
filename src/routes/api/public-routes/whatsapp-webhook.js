// Stub. Verify X-Hub-Signature-256 before processing messages.
export default async function handler(req, res) {
  if (req.method === 'GET') {
    const q = req.query
    const token = process.env.WHATSAPP_VERIFY_TOKEN
    const ok = token && q['hub.mode'] === 'subscribe' && q['hub.verify_token'] === token
    return ok ? res.status(200).send(q['hub.challenge']) : res.status(403).end()
  }
  if (req.method === 'POST') return res.status(200).end()
  return res.status(405).end()
}

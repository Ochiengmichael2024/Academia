// Stub. Before granting access, verify the transaction server-side.
export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end()
  const callback = req.body?.Body?.stkCallback
  if (!callback) return res.status(400).json({ error: 'Invalid payload' })
  // TODO: match CheckoutRequestID to a Payment and update its status
  return res.status(200).json({ ResultCode: 0, ResultDesc: 'Accepted' })
}

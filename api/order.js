
const CRM_BASE = 'https://crm.bevend.com.ua';

module.exports = async (req, res) => {
  if (req.method !== 'POST') {
    return res.status(405).send('Method Not Allowed');
  }

  const apiKey = process.env.CRM_API_KEY;
  const locationId = process.env.CRM_LOCATION_ID || 'b926ce3d-4920-49e9-9759-b204d8709001';

  if (!apiKey) {
    return res.status(500).json({ error: 'CRM_API_KEY is not configured in Vercel.' });
  }

  const headers = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${apiKey}`,
    'X-Location-Id': locationId,
  };

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
    const { name, phone, comment, items } = body;

    if (!name || !phone || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'Заповніть ім’я, телефон та додайте товари в кошик.' });
    }

    const orderRes = await fetch(`${CRM_BASE}/api/orders`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        location_id: locationId,
        client: {
          name,
          phone,
          allow_duplicate: true,
        },
      }),
    });

    const orderData = await orderRes.json();
    if (!orderRes.ok) {
      return res.status(orderRes.status).json({
        error: orderData?.error?.message || 'Помилка створення замовлення в CRM',
      });
    }

    const orderId = orderData.id;

    for (const item of items) {
      await fetch(`${CRM_BASE}/api/orders/${orderId}/items`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          kind: 'product',
          product_id: item.id,
          quantity: String(item.qty),
          price: String(item.price),
        }),
      });
    }

    if (comment) {
      await fetch(`${CRM_BASE}/api/orders/${orderId}/comments`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          text: `Замовлення з сайту Semservice: ${comment}`,
        }),
      });
    }

    return res.status(201).json({ ok: true, id: orderId, number: orderData.display_number });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

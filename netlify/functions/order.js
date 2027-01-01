const CRM_BASE = 'https://crm.bevend.com.ua';

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: 'Method Not Allowed' };
  }

  const apiKey = process.env.CRM_API_KEY;
  const locationId = process.env.CRM_LOCATION_ID || 'b926ce3d-4920-49e9-9759-b204d8709001';

  if (!apiKey) {
    return {
      statusCode: 500,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: 'CRM_API_KEY is not configured in Netlify.' }),
    };
  }

  const headers = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${apiKey}`,
    'X-Location-Id': locationId,
  };

  try {
    const { name, phone, comment, items } = JSON.parse(event.body || '{}');

    if (!name || !phone || !Array.isArray(items) || items.length === 0) {
      return {
        statusCode: 400,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ error: 'Заповніть ім’я, телефон та додайте товари в кошик.' }),
      };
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
      return {
        statusCode: orderRes.status,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ error: orderData?.error?.message || 'Помилка створення замовлення в CRM' }),
      };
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

    return {
      statusCode: 201,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ok: true, id: orderId, number: orderData.display_number }),
    };
  } catch (err) {
    return {
      statusCode: 500,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: err.message }),
    };
  }
};

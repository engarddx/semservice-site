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

  try {
    const { name, phone, comment, items } = JSON.parse(event.body || '{}');

    if (!name || !phone || !Array.isArray(items) || items.length === 0) {
      return {
        statusCode: 400,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ error: 'Заповніть ім’я, телефон та додайте товари в кошик.' }),
      };
    }

    const lines = items.map((item) => ({
      kind: 'product',
      ref_id: item.id,
      name: item.name,
      sku: item.sku || null,
      unit: item.unit || 'шт',
      quantity: String(item.qty),
      price: String(item.price),
    }));

    const total = items.reduce((sum, item) => sum + Number(item.price) * Number(item.qty), 0).toFixed(2);
    const fullComment = `Замовлення з сайту Semservice | Клієнт: ${name} | Тел: ${phone}${comment ? ` | Коментар: ${comment}` : ''}`;

    const res = await fetch(`${CRM_BASE}/api/sales/drafts`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
        'X-Location-Id': locationId,
      },
      body: JSON.stringify({
        lines,
        location_id: locationId,
        comment: fullComment,
        total,
      }),
    });

    const data = await res.json();
    if (!res.ok) {
      return {
        statusCode: res.status,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ error: data?.error?.message || 'Помилка створення замовлення в CRM' }),
      };
    }

    return {
      statusCode: 201,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ok: true, id: data.id }),
    };
  } catch (err) {
    return {
      statusCode: 500,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: err.message }),
    };
  }
};

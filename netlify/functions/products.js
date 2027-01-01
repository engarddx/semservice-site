const CRM_BASE = 'https://crm.bevend.com.ua';

exports.handler = async (event) => {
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
    Authorization: `Bearer ${apiKey}`,
    'X-Location-Id': locationId,
  };

  try {
    const q = event.queryStringParameters?.q ? `&q=${encodeURIComponent(event.queryStringParameters.q)}` : '';
    const [prodRes, catRes] = await Promise.all([
      fetch(`${CRM_BASE}/api/products?page_size=100${q}`, { headers }),
      fetch(`${CRM_BASE}/api/product-categories`, { headers }),
    ]);

    if (!prodRes.ok) {
      const text = await prodRes.text();
      return { statusCode: prodRes.status, body: text };
    }

    const prodData = await prodRes.json();
    const categories = catRes.ok ? await catRes.json() : [];

    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        products: prodData.items || [],
        categories,
      }),
    };
  } catch (err) {
    return {
      statusCode: 500,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: err.message }),
    };
  }
};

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
    const catRes = await fetch(`${CRM_BASE}/api/product-categories`, { headers });
    const allCategories = catRes.ok ? await catRes.json() : [];

    const shopCat = allCategories.find(
      (c) => c.name && c.name.trim().toLowerCase() === 'інтернет магазин'
    );

    const catParam = shopCat ? `&category_id=${encodeURIComponent(shopCat.id)}` : '';
    const q = event.queryStringParameters?.q ? `&q=${encodeURIComponent(event.queryStringParameters.q)}` : '';

    const prodRes = await fetch(`${CRM_BASE}/api/products?page_size=200${catParam}${q}`, { headers });
    if (!prodRes.ok) {
      const text = await prodRes.text();
      return { statusCode: prodRes.status, body: text };
    }

    const prodData = await prodRes.json();
    const subCategories = shopCat
      ? allCategories.filter((c) => c.parent_id === shopCat.id)
      : allCategories;

    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        products: prodData.items || [],
        categories: subCategories,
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

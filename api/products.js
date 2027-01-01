const CRM_BASE = 'https://crm.bevend.com.ua';

module.exports = async (req, res) => {
  const apiKey = process.env.CRM_API_KEY;
  const locationId = process.env.CRM_LOCATION_ID || 'b926ce3d-4920-49e9-9759-b204d8709001';

  if (!apiKey) {
    return res.status(500).json({ error: 'CRM_API_KEY is not configured in Vercel.' });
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
    const q = req.query?.q ? `&q=${encodeURIComponent(req.query.q)}` : '';

    const prodRes = await fetch(`${CRM_BASE}/api/products?page_size=200${catParam}${q}`, { headers });
    if (!prodRes.ok) {
      const text = await prodRes.text();
      return res.status(prodRes.status).send(text);
    }

    const prodData = await prodRes.json();
    const subCategories = shopCat
      ? allCategories.filter((c) => c.parent_id === shopCat.id)
      : allCategories;

    return res.status(200).json({
      products: prodData.items || [],
      categories: subCategories,
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

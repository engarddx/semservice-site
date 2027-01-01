const CRM_BASE = 'https://crm.bevend.com.ua';

module.exports = async (req, res) => {
  const id = req.query?.id;
  const apiKey = process.env.CRM_API_KEY;
  const locationId = process.env.CRM_LOCATION_ID || 'b926ce3d-4920-49e9-9759-b204d8709001';

  if (!id || !apiKey) {
    return res.status(400).send('Missing id or apiKey');
  }

  try {
    const response = await fetch(`${CRM_BASE}/api/products/${encodeURIComponent(id)}/photo`, {
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'X-Location-Id': locationId,
      },
    });

    if (!response.ok) {
      return res.status(response.status).send('Not found');
    }

    const contentType = response.headers.get('content-type') || 'image/jpeg';
    const buffer = Buffer.from(await response.arrayBuffer());

    res.setHeader('Content-Type', contentType);
    res.setHeader('Cache-Control', 'public, max-age=3600');
    return res.status(200).send(buffer);
  } catch (err) {
    return res.status(500).send(err.message);
  }
};

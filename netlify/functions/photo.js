const CRM_BASE = 'https://crm.bevend.com.ua';

exports.handler = async (event) => {
  const id = event.queryStringParameters?.id;
  const apiKey = process.env.CRM_API_KEY;
  const locationId = process.env.CRM_LOCATION_ID || 'b926ce3d-4920-49e9-9759-b204d8709001';

  if (!id || !apiKey) {
    return { statusCode: 400, body: 'Missing id or apiKey' };
  }

  try {
    const res = await fetch(`${CRM_BASE}/api/products/${encodeURIComponent(id)}/photo`, {
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'X-Location-Id': locationId,
      },
    });

    if (!res.ok) {
      return { statusCode: res.status, body: 'Not found' };
    }

    const contentType = res.headers.get('content-type') || 'image/jpeg';
    const buffer = Buffer.from(await res.arrayBuffer());

    return {
      statusCode: 200,
      headers: {
        'Content-Type': contentType,
        'Cache-Control': 'public, max-age=3600',
      },
      body: buffer.toString('base64'),
      isBase64Encoded: true,
    };
  } catch (err) {
    return { statusCode: 500, body: err.message };
  }
};

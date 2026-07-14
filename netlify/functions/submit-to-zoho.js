const https = require('https');

exports.handler = async (event, context) => {
  // Only allow POST requests
  if (event.httpMethod !== 'POST') {
    return {
      statusCode: 405,
      headers: {
        'Allow': 'POST',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ error: 'Method Not Allowed' })
    };
  }

  try {
    const requestBody = JSON.parse(event.body);

    // Validate inputs
    const fname = (requestBody.fname || '').trim();
    const lname = (requestBody.lname || '').trim();
    const email = (requestBody.email || '').trim();
    const phone = (requestBody.phone || '').trim();
    const program = (requestBody.program || '').trim();

    const nameRegex = /^[a-zA-Z\s'-]+$/;
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const phoneRegex = /^\+?[0-9\s\-()]+$/;
    const digitsOnly = phone.replace(/\D/g, '');

    if (!fname || !nameRegex.test(fname) ||
        !lname || !nameRegex.test(lname) ||
        !email || !email.includes('@') || !emailRegex.test(email) ||
        !phone || !phoneRegex.test(phone) || digitsOnly.length < 10 ||
        !program) {
      return {
        statusCode: 400,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*'
        },
        body: JSON.stringify({ success: false, error: 'Validation failed. Invalid input data.' })
      };
    }

    // Map client payload to Zoho Forms format
    const zohoPayload = {
      Name: {
        Name_First: fname,
        Name_Last: lname
      },
      Email: email,
      PhoneNumber: phone,
      Dropdown: program
    };

    // Forward to Zoho Forms API endpoint
    const zohoResponse = await new Promise((resolve, reject) => {
      const parsedUrl = new URL('https://forms.zohopublic.com/gahanastudyabroadgm1/form/SEUUGImmersionRegistration/formperma/ATkkT5CILdby6QyxI3-z9NuVru7ou1oIZA55-v3aVzw/records');
      const postData = JSON.stringify(zohoPayload);

      const options = {
        hostname: parsedUrl.hostname,
        path: parsedUrl.pathname + parsedUrl.search,
        method: 'POST',
        headers: {
          'Content-Type': 'application/json;charset=UTF-8',
          'Content-Length': Buffer.byteLength(postData),
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
          'Referer': 'https://forms.zohopublic.com/gahanastudyabroadgm1/form/SEUUGImmersionRegistration/formperma/ATkkT5CILdby6QyxI3-z9NuVru7ou1oIZA55-v3aVzw',
          'Accept': 'application/zoho.forms-v1+json'
        }
      };

      const req = https.request(options, (res) => {
        let body = '';
        res.on('data', (chunk) => body += chunk);
        res.on('end', () => {
          resolve({
            statusCode: res.statusCode,
            headers: res.headers,
            body: body
          });
        });
      });

      req.on('error', (e) => reject(e));
      req.write(postData);
      req.end();
    });

    // Check status code from Zoho
    if (zohoResponse.statusCode === 200) {
      return {
        statusCode: 200,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*' // Enable CORS for the Netlify function itself
        },
        body: JSON.stringify({ success: true, data: JSON.parse(zohoResponse.body) })
      };
    } else {
      return {
        statusCode: zohoResponse.statusCode || 400,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*'
        },
        body: JSON.stringify({ success: false, error: zohoResponse.body })
      };
    }

  } catch (error) {
    console.error('Error proxying request to Zoho:', error);
    return {
      statusCode: 500,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*'
      },
      body: JSON.stringify({ success: false, error: 'Internal Server Error' })
    };
  }
};

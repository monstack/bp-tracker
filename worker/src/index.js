// CORS headers — update ALLOWED_ORIGIN to your Pages URL after first deploy
const ALLOWED_ORIGIN = '*'; // tighten to 'https://bp-tracker.pages.dev' after Pages deploy

const corsHeaders = {
  'Access-Control-Allow-Origin': ALLOWED_ORIGIN,
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

export default {
  async fetch(request, env) {
    // Handle CORS preflight
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    const url = new URL(request.url);

    // Only POST /log is accepted
    if (request.method !== 'POST' || url.pathname !== '/log') {
      return json({ error: 'Not found' }, 404);
    }

    // Verify the user's Supabase session token
    const authHeader = request.headers.get('Authorization') ?? '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
    if (!token) {
      return json({ error: 'Unauthorized' }, 401);
    }

    const isValid = await verifyUser(env, token);
    if (!isValid) {
      return json({ error: 'Unauthorized' }, 401);
    }

    // Parse request body
    let body;
    try {
      body = await request.json();
    } catch {
      return json({ error: 'Invalid JSON body' }, 400);
    }

    // Validate inputs
    const { systolic, diastolic } = body;
    const validationError = validate(systolic, diastolic);
    if (validationError) {
      return json({ error: validationError }, 422);
    }

    // Insert into Supabase
    try {
      await insertLog(env, systolic, diastolic);
      return json({ success: true }, 201);
    } catch (err) {
      console.error('Supabase insert failed:', err.message);
      return json({ error: 'Database error. Please try again.' }, 502);
    }
  },
};

// Verify user token against Supabase Auth — uses service_role key as apikey
async function verifyUser(env, token) {
  try {
    const res = await fetch(`${env.SUPABASE_URL}/auth/v1/user`, {
      headers: {
        'apikey': env.SUPABASE_SERVICE_KEY,
        'Authorization': `Bearer ${token}`,
      },
    });
    return res.ok;
  } catch {
    return false;
  }
}

function validate(sys, dia) {
  if (sys === undefined || dia === undefined) {
    return 'Both systolic and diastolic values are required.';
  }
  if (!Number.isInteger(sys) || !Number.isInteger(dia)) {
    return 'Values must be whole numbers.';
  }
  if (sys < 40 || sys > 250) {
    return `Systolic must be between 40 and 250 (got ${sys}).`;
  }
  if (dia < 40 || dia > 250) {
    return `Diastolic must be between 40 and 250 (got ${dia}).`;
  }
  return null;
}

async function insertLog(env, systolic, diastolic) {
  const response = await fetch(`${env.SUPABASE_URL}/rest/v1/bp_logs`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'apikey': env.SUPABASE_SERVICE_KEY,
      'Authorization': `Bearer ${env.SUPABASE_SERVICE_KEY}`,
      'Prefer': 'return=minimal',
    },
    // recorded_at is intentionally omitted — DB DEFAULT NOW() fills it
    body: JSON.stringify({ systolic, diastolic }),
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Supabase ${response.status}: ${text}`);
  }
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

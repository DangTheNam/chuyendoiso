import { createClient } from "jsr:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const storeTable = "store_data";
const dataKeys = ["products", "customers", "employees", "invoices", "stockLogs", "purchases", "warehouseSales", "warehouseMonths", "warehouseSuppliers", "warehouseTypes"] as const;

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

Deno.serve(async (request: Request) => {
  if (request.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  if (request.method !== "POST") {
    return jsonResponse({ error: "Method not allowed." }, 405);
  }

  const authorization = request.headers.get("Authorization");
  const tokenMatch = authorization?.match(/^Bearer\s+(.+)$/i);
  if (!tokenMatch) {
    return jsonResponse({ error: "Authentication required." }, 401);
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  if (!supabaseUrl || !anonKey) {
    console.error("Missing SUPABASE_URL or SUPABASE_ANON_KEY.");
    return jsonResponse({ error: "The function is not configured." }, 500);
  }

  const supabase = createClient(supabaseUrl, anonKey, {
    auth: { autoRefreshToken: false, persistSession: false },
    global: { headers: { Authorization: `Bearer ${tokenMatch[1]}` } },
  });

  try {
    const { data: authData, error: authError } = await supabase.auth.getUser(tokenMatch[1]);
    if (authError || !authData.user) {
      return jsonResponse({ error: "Invalid or expired session." }, 401);
    }

    const body = await request.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return jsonResponse({ error: "Request body must be a JSON object." }, 400);
    }

    if (body.action === "load") {
      const { data, error } = await supabase
        .from(storeTable)
        .select("payload")
        .eq("user_id", authData.user.id)
        .maybeSingle();
      if (error) {
        console.error("Could not load store data:", error.message);
        return jsonResponse({ error: "Could not load store data." }, 500);
      }
      return jsonResponse({ payload: data?.payload ?? null });
    }

    if (body.action === "save") {
      if (!body.payload || typeof body.payload !== "object" || Array.isArray(body.payload)) {
        return jsonResponse({ error: "A store data object is required." }, 400);
      }
      const payload = body.payload as Record<string, unknown>;
      for (const key of dataKeys) {
        if (!Array.isArray(payload[key])) {
          return jsonResponse({ error: `The ${key} field must be an array.` }, 400);
        }
      }
      const serialized = JSON.stringify(payload);
      if (serialized.length > 4_000_000) {
        return jsonResponse({ error: "Store data is too large to save in one request." }, 413);
      }
      const { error } = await supabase.from(storeTable).upsert(
        {
          user_id: authData.user.id,
          payload,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "user_id" },
      );
      if (error) {
        console.error("Could not save store data:", error.message);
        return jsonResponse({ error: "Could not save store data." }, 500);
      }
      return jsonResponse({ ok: true });
    }

    return jsonResponse({ error: "Action must be 'load' or 'save'." }, 400);
  } catch (error) {
    console.error("Store API request failed:", error);
    return jsonResponse({ error: "Invalid request or store API failure." }, 400);
  }
});

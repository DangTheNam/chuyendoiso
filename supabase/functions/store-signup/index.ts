import { createClient } from "jsr:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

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
  const contentLength = Number(request.headers.get("content-length") || 0);
  if (contentLength > 16_384) {
    return jsonResponse({ error: "Request is too large." }, 413);
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !serviceRoleKey) {
    console.error("Missing Supabase URL or service-role function secret.");
    return jsonResponse({ error: "Signup is not configured on the server." }, 500);
  }

  try {
    const body = await request.json();
    const username = typeof body?.username === "string" ? body.username.trim().toLowerCase() : "";
    const password = typeof body?.password === "string" ? body.password : "";
    if (!/^[a-z0-9][a-z0-9._-]{1,30}[a-z0-9]$/.test(username)) {
      return jsonResponse({ error: "Username must be 3–32 letters, numbers, dots, underscores or hyphens." }, 400);
    }
    if (password.length < 6 || password.length > 128) {
      return jsonResponse({ error: "Password must be between 6 and 128 characters." }, 400);
    }

    const projectRef = new URL(supabaseUrl).hostname.split(".")[0];
    const email = `${username}@${projectRef}.user.invalid`;
    const adminClient = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    const ipAddress = request.headers.get("cf-connecting-ip") ||
      request.headers.get("x-real-ip") ||
      request.headers.get("x-forwarded-for")?.split(",")[0].trim() ||
      "unknown";
    const hmacKey = await crypto.subtle.importKey(
      "raw",
      new TextEncoder().encode(serviceRoleKey),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["sign"],
    );
    const digest = new Uint8Array(await crypto.subtle.sign("HMAC", hmacKey, new TextEncoder().encode(ipAddress)));
    const ipHash = [...digest].map(byte => byte.toString(16).padStart(2, "0")).join("");
    const { data: allowed, error: rateLimitError } = await adminClient.rpc("consume_signup_rate_limit", { p_ip_hash: ipHash });
    if (rateLimitError) {
      console.error("Could not check signup rate limit:", rateLimitError.message);
      return jsonResponse({ error: "Signup is temporarily unavailable." }, 500);
    }
    if (!allowed) {
      return jsonResponse({ error: "Quá nhiều yêu cầu đăng ký. Hãy thử lại sau một giờ." }, 429);
    }
    const { error } = await adminClient.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { username },
    });
    if (error) {
      console.error("Could not create username account:", error.message);
      return jsonResponse({ error: "Không tạo được tài khoản. Tên đăng nhập có thể đã được sử dụng." }, 409);
    }
    return jsonResponse({ ok: true }, 201);
  } catch (error) {
    console.error("Signup request failed:", error);
    return jsonResponse({ error: "Yêu cầu đăng ký không hợp lệ." }, 400);
  }
});

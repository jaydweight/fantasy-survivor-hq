// Supabase Edge Function: invite-player
// Deploy with the Supabase CLI or the Dashboard. Never put the service-role key in the browser.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "https://jaydweight.github.io",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const response = (body: Record<string, unknown>, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return response({ error: "Method not allowed." }, 405);

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  let publishableKey = "";
  let secretKey = "";
  try {
    const publishableKeys = JSON.parse(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS") || "{}");
    const secretKeys = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") || "{}");
    publishableKey = publishableKeys.default || "";
    secretKey = secretKeys.default || "";
  } catch {
    return response({ error: "The invitation service could not read its Supabase API keys." }, 500);
  }
  if (!supabaseUrl || !publishableKey || !secretKey) {
    return response({ error: "The invitation service is missing its Supabase URL, publishable key, or secret key." }, 500);
  }

  const authHeader = req.headers.get("Authorization");
  if (!authHeader?.startsWith("Bearer ")) return response({ error: "Please sign in first." }, 401);

  const callerClient = createClient(supabaseUrl, publishableKey, {
    global: { headers: { Authorization: authHeader } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: userData, error: userError } = await callerClient.auth.getUser();
  if (userError || !userData.user) return response({ error: "Your sign-in session is invalid. Please sign in again." }, 401);

  const admin = createClient(supabaseUrl, secretKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: profile, error: profileError } = await admin
    .from("profiles").select("role").eq("id", userData.user.id).single();
  if (profileError || profile?.role !== "commissioner") {
    // Temporary diagnostic detail to identify why the commissioner lookup failed.
    return response({
      error: "Only the league commissioner can invite players.",
      diagnostic: {
        profileLookupError: profileError ? profileError.message : null,
        profileLookupCode: profileError ? profileError.code : null,
        returnedRole: profile?.role ?? null,
      },
    }, 403);
  }

  let payload: { playerId?: string; newPlayerName?: string; email?: string };
  try {
    payload = await req.json();
  } catch {
    return response({ error: "The invitation details were not valid." }, 400);
  }

  const email = String(payload.email || "").trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return response({ error: "Enter a valid email address." }, 400);
  }

  let playerId = String(payload.playerId || "");
  let displayName = "";

  if (playerId) {
    const { data: player, error } = await admin
      .from("league_players").select("id, display_name, profile_id")
      .eq("id", playerId).single();
    if (error || !player) return response({ error: "That roster player could not be found." }, 404);
    if (player.profile_id) return response({ error: "That player already has a linked account." }, 409);
    displayName = player.display_name;
  } else {
    displayName = String(payload.newPlayerName || "").trim().replace(/\s+/g, " ");
    if (!displayName || displayName.length > 80) {
      return response({ error: "Enter a new player's name (80 characters or fewer)." }, 400);
    }
    const { data: player, error } = await admin
      .from("league_players").insert({ display_name: displayName })
      .select("id").single();
    if (error || !player) {
      const message = error?.code === "23505" ? "That name is already on the roster. Select the existing player instead." : "Unable to add that player to the roster.";
      return response({ error: message }, 400);
    }
    playerId = player.id;
  }

  const redirectTo = "https://jaydweight.github.io/fantasy-survivor-hq/";
  const { data: inviteData, error: inviteError } = await admin.auth.admin.inviteUserByEmail(email, {
    redirectTo,
    data: { display_name: displayName, league_player_id: playerId },
  });

  if (inviteError || !inviteData.user) {
    // Remove a just-created roster row if its invitation could not be sent.
    if (payload.newPlayerName && playerId) {
      await admin.from("league_players").delete().eq("id", playerId).is("profile_id", null);
    }
    const message = inviteError?.message?.toLowerCase().includes("already")
      ? "That email address already has an account or invitation. Ask the player to sign in or use password recovery."
      : (inviteError?.message || "Supabase could not send the invitation.");
    return response({ error: message }, 400);
  }

  // The auth.users trigger creates the public profile. Link that profile to the
  // commissioner-selected roster entry immediately, so the player cannot choose another identity.
  const { error: linkError } = await admin
    .from("league_players")
    .update({ profile_id: inviteData.user.id, invite_status: "invited" })
    .eq("id", playerId)
    .is("profile_id", null);

  if (linkError) {
    return response({
      error: "The invitation was sent, but the roster link needs attention. Do not resend the invitation; contact the commissioner to repair the link.",
      invitationSent: true,
    }, 500);
  }

  return response({ success: true, playerName: displayName, message: "Invitation sent to " + email + "." });
});

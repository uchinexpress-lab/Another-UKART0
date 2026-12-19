import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey);

    const body = await req.json();
    const action = body?.action || "add_funds";

    if (action === "list_users") {
      const { data, error } = await supabaseAdmin
        .from("users")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(500);

      if (error) {
        return new Response(JSON.stringify({ ok: false, error: error.message }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      return new Response(JSON.stringify({ ok: true, users: data || [] }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const userId = body?.userId || body?.user_id;
    const numericAmount = Number(body?.amount);
    const note = String(body?.note || "Early buyer package test & photo proof").trim();

    if (!userId || !Number.isFinite(numericAmount) || numericAmount <= 0) {
      return new Response(
        JSON.stringify({ ok: false, error: "Invalid userId or amount" }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const { data: target, error: fetchErr } = await supabaseAdmin
      .from("users")
      .select("*")
      .eq("id", userId)
      .single();

    if (fetchErr || !target) {
      return new Response(
        JSON.stringify({ ok: false, error: fetchErr?.message || "Customer not found" }),
        {
          status: 404,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const currentBalance = Number(target.wallet_balance || 0);
    const nextBalance = currentBalance + numericAmount;

    const { data: updatedUser, error: updateErr } = await supabaseAdmin
      .from("users")
      .update({ wallet_balance: nextBalance })
      .eq("id", userId)
      .select("*")
      .single();

    if (updateErr) {
      return new Response(JSON.stringify({ ok: false, error: updateErr.message }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    try {
      await supabaseAdmin.from("wallet_transactions").insert([
        {
          user_id: userId,
          amount: numericAmount,
          balance_after: nextBalance,
          type: "promo_tester_credit",
          note,
        },
      ]);
    } catch {
      // Optional table
    }

    return new Response(
      JSON.stringify({
        ok: true,
        user: updatedUser,
        newBalance: nextBalance,
      }),
      {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ ok: false, error: err?.message || "Server error" }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});

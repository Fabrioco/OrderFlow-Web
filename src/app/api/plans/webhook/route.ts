import { createClient } from "@supabase/supabase-js";
import { createHmac, timingSafeEqual } from "crypto";
import { NextResponse } from "next/server";
import { isPaidPlan } from "@/lib/plans";

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
);

function verifySignature(
  signature: string | null,
  requestId: string | null,
  dataId: unknown,
) {
  const secret = process.env.MP_WEBHOOK_SECRET;

  if (!secret) {
    return { ok: false, status: 500, error: "Webhook não configurado." };
  }
  if (!signature || !requestId || dataId === undefined || dataId === null) {
    return { ok: false, status: 401, error: "Unauthorized" };
  }

  const parts = Object.fromEntries(
    signature
      .split(",")
      .map((part) => part.split("="))
      .filter((part) => part.length === 2),
  );
  const ts = parts.ts;
  const v1 = parts.v1;

  if (!ts || !v1) return { ok: false, status: 401, error: "Unauthorized" };

  const manifest = `id:${String(dataId)};request-id:${requestId};ts:${ts};`;
  const hmac = createHmac("sha256", secret).update(manifest).digest("hex");
  const hmacBuffer = Buffer.from(hmac, "hex");
  const signatureBuffer = Buffer.from(v1, "hex");

  if (
    hmacBuffer.length !== signatureBuffer.length ||
    !timingSafeEqual(hmacBuffer, signatureBuffer)
  ) {
    return { ok: false, status: 401, error: "Unauthorized" };
  }

  return { ok: true, status: 200, error: null };
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const signature = req.headers.get("x-signature");
  const requestId = req.headers.get("x-request-id");

  if (!body) {
    return NextResponse.json({ error: "Payload inválido." }, { status: 400 });
  }

  const verified = verifySignature(signature, requestId, body?.data?.id);

  if (!verified.ok) {
    return NextResponse.json(
      { error: verified.error },
      { status: verified.status },
    );
  }

  try {
    const paymentId = body?.data?.id;
    const type = body?.type;

    if (type !== "payment" || !paymentId) {
      return NextResponse.json({ received: true });
    }

    const mpRes = await fetch(
      `https://api.mercadopago.com/v1/payments/${paymentId}`,
      { headers: { Authorization: `Bearer ${process.env.MP_ACCESS_TOKEN}` } },
    );

    const payment = await mpRes.json();
    if (!mpRes.ok) return NextResponse.json({ received: true });

    const ref: string = payment.external_reference ?? "";

    // Ignora se não for pagamento de plano
    if (!ref.startsWith("plan:")) {
      return NextResponse.json({ received: true });
    }

    const [, tenantId, plan] = ref.split(":");

    if (!tenantId || !plan || !isPaidPlan(plan)) {
      return NextResponse.json({ received: true });
    }

    if (payment.status === "approved") {
      const approvedAtRaw = payment.date_approved ?? payment.date_created;
      const approvedAt = approvedAtRaw ? new Date(approvedAtRaw) : new Date();
      const approvedAtMs = Number.isNaN(approvedAt.getTime())
        ? Date.now()
        : approvedAt.getTime();
      const paymentExpiresAt = approvedAtMs + 30 * 24 * 60 * 60 * 1000;

      const { data: tenant, error: tenantLookupError } = await supabaseAdmin
        .from("tenants")
        .select("id, plan_expires_at")
        .eq("id", tenantId)
        .maybeSingle();

      if (tenantLookupError) throw tenantLookupError;
      if (!tenant) return NextResponse.json({ received: true });

      const currentExpiresAt = tenant.plan_expires_at
        ? new Date(tenant.plan_expires_at).getTime()
        : 0;

      // O vencimento é calculado pela data do pagamento, não pelo momento do
      // webhook. Assim reenvios do mesmo pagamento são idempotentes e um
      // pagamento atrasado não encurta uma vigência mais nova.
      if (currentExpiresAt > paymentExpiresAt) {
        return NextResponse.json({ received: true });
      }

      const effectiveExpiresAt = new Date(
        Math.max(currentExpiresAt, paymentExpiresAt),
      ).toISOString();

      const { error: tenantError } = await supabaseAdmin
        .from("tenants")
        .update({
          plan,
          plan_expires_at: effectiveExpiresAt,
          is_blocked: false,
        })
        .eq("id", tenantId);

      if (tenantError) throw tenantError;

      console.log(`Plano ${plan} ativado para tenant ${tenantId}`);
    }
    return NextResponse.json({ received: true });
  } catch (err) {
    console.error("PLAN WEBHOOK ERROR:", err);
    return NextResponse.json({ error: "Webhook error" }, { status: 500 });
  }
}

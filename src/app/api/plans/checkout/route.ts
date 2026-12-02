import { NextResponse } from "next/server";
import { MercadoPagoConfig, Preference } from "mercadopago";
import { createAdminSupabase, createServerSupabase } from "@/utils/supabase/server";
import { getPlanLabel, getPlanPrice, isCheckoutPlan } from "@/lib/plans";

const client = new MercadoPagoConfig({
  accessToken: process.env.MP_ACCESS_TOKEN!,
});

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const plan = body?.plan;
  const tenantId = body?.tenantId;

  if (!isCheckoutPlan(plan) || typeof tenantId !== "string" || !tenantId) {
    return NextResponse.json({ error: "Plano inválido." }, { status: 400 });
  }

  const amount = getPlanPrice(plan);
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }

  const admin = createAdminSupabase();
  const { data: tenant, error: tenantError } = await admin
    .from("tenants")
    .select("id, slug, name")
    .eq("id", tenantId)
    .maybeSingle();

  if (tenantError || !tenant) {
    return NextResponse.json({ error: "Loja não encontrada." }, { status: 404 });
  }

  const { data: membership, error: membershipError } = await admin
    .from("tenant_users")
    .select("id")
    .eq("tenant_id", tenant.id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (membershipError) {
    return NextResponse.json(
      { error: "Não foi possível validar o acesso." },
      { status: 500 },
    );
  }

  if (!membership) {
    return NextResponse.json({ error: "Acesso negado." }, { status: 403 });
  }

  try {
    const preference = await new Preference(client).create({
      body: {
        items: [
          {
            id: plan,
            title: `Plano ${getPlanLabel(plan)} - The Order Flow`,
            quantity: 1,
            unit_price: amount,
            currency_id: "BRL",
          },
        ],
        metadata: { tenant_id: tenant.id, plan_type: plan },
        external_reference: `plan:${tenant.id}:${plan}`,
        back_urls: {
          success: `${process.env.NEXT_PUBLIC_URL}/${tenant.slug}/upgrade/success`,
          failure: `${process.env.NEXT_PUBLIC_URL}/${tenant.slug}/upgrade`,
        },
        auto_return: "approved",
      },
    });

    return NextResponse.json({ url: preference.init_point });
  } catch (error) {
    console.error("PLAN CHECKOUT ERROR:", error);
    return NextResponse.json(
      { error: "Erro ao gerar checkout" },
      { status: 500 },
    );
  }
}

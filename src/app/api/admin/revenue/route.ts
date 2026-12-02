import { NextResponse } from "next/server";
import { loadAdminRevenue } from "@/lib/admin/data";
import { requireAdmin } from "@/lib/admin/server";

export const dynamic = "force-dynamic";

export async function GET() {
  const context = await requireAdmin();
  if (!context) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }

  try {
    const data = await loadAdminRevenue(context.admin);
    return NextResponse.json(data);
  } catch (error) {
    console.error("ADMIN REVENUE ERROR:", error);
    return NextResponse.json(
      { error: "Erro ao carregar a receita." },
      { status: 500 },
    );
  }
}

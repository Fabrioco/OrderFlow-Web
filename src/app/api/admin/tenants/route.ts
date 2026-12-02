import { NextResponse } from "next/server";
import { loadAdminTenants } from "@/lib/admin/data";
import { requireAdmin } from "@/lib/admin/server";

export const dynamic = "force-dynamic";

export async function GET() {
  const context = await requireAdmin();
  if (!context) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }

  try {
    const data = await loadAdminTenants(context.admin);
    return NextResponse.json(data);
  } catch (error) {
    console.error("ADMIN TENANTS ERROR:", error);
    return NextResponse.json(
      { error: "Erro ao carregar as lojas." },
      { status: 500 },
    );
  }
}

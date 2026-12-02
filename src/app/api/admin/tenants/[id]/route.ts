import { NextResponse } from "next/server";
import { loadAdminTenantDetail } from "@/lib/admin/data";
import { requireAdmin } from "@/lib/admin/server";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const context = await requireAdmin();
  if (!context) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }

  const { id } = await params;

  try {
    const data = await loadAdminTenantDetail(context.admin, id);

    if (!data) {
      return NextResponse.json(
        { error: "Loja não encontrada." },
        { status: 404 },
      );
    }

    return NextResponse.json(data);
  } catch (error) {
    console.error("ADMIN TENANT DETAIL ERROR:", error);
    return NextResponse.json(
      { error: "Erro ao carregar a loja." },
      { status: 500 },
    );
  }
}

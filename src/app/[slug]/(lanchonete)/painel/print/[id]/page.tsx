"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { createClient } from "@/utils/supabase/client";
import { ArrowLeft, Printer } from "@phosphor-icons/react";
import { type Order } from "@/types/supabase";
import { PAYMENT_LABELS } from "@/constants/payment-methods";

type PrintOrder = Order & {
  tenants?: { name: string | null } | null;
};

export default function PrintPage() {
  const { slug, id } = useParams<{ slug: string; id: string }>();
  const router = useRouter();
  const supabase = createClient();

  const [order, setOrder] = useState<PrintOrder | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchOrder() {
      const { data } = await supabase
        .from("orders")
        .select("*, customers(name, phone), order_items(*), tenants(name)")
        .eq("id", id)
        .single();
      setOrder((data as PrintOrder) ?? null);
      setLoading(false);
    }
    fetchOrder();
  }, [id]);

  if (loading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-gray-400" />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <p className="text-gray-500">Pedido não encontrado.</p>
      </div>
    );
  }

  const paymentLabel = (
    PAYMENT_LABELS[order.payment_method]?.label ?? order.payment_method
  ).toUpperCase();

  return (
    <>
      {/* Barra de ações — some na impressão */}
      <div className="print:hidden flex items-center justify-between px-6 py-4 bg-gray-50 border-b border-gray-200 sticky top-0 z-10">
        <button
          onClick={() => router.back()}
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-gray-200 text-gray-700 text-sm font-bold hover:bg-gray-100 active:scale-95 transition-all"
        >
          <ArrowLeft size={16} weight="bold" />
          Voltar
        </button>

        <button
          onClick={() => {
            document.body.style.overflow = "hidden";
            window.print();
            document.body.style.overflow = "auto";
          }}
          className="flex items-center gap-2 px-5 py-2 rounded-xl bg-black text-white text-sm font-bold hover:bg-gray-800 active:scale-95 transition-all"
        >
          <Printer size={16} weight="bold" />
          Imprimir
        </button>
      </div>
      {/* Cupom — centralizado na tela, aparece direto na impressão */}
      <div className="flex justify-center">
        <div
          id="receipt"
          style={{
            width: "100%",
            maxWidth: "78mm",
            boxSizing: "border-box",
            padding: "12px",
            fontFamily: "'Courier New', monospace",
            color: "#000",
            background: "#fff",
            fontSize: "13px",
            lineHeight: "1.4",
            fontWeight: 700,
            letterSpacing: "0.5px",
            WebkitTextStroke: "0.2px black", // 🔥 aumenta densidade
          }}
        >
          {/* Header - NOME DINÂMICO */}
          <div
            style={{
              textAlign: "center",
              borderBottom: "2px solid #000", // Linha mais grossa
              paddingBottom: "8px",
              marginBottom: "12px",
            }}
          >
            <div
              style={{
                fontSize: "18px",
                fontWeight: "900",
                textTransform: "uppercase",
                lineHeight: 1.15,
                overflowWrap: "anywhere",
                wordBreak: "break-word",
              }}
            >
              {order.tenants?.name ?? "The Order Flow"}
            </div>
            <div
              style={{ fontSize: "12px", marginTop: "2px", fontWeight: "bold" }}
            >
              {new Date(order.created_at).toLocaleString("pt-BR")}
            </div>
          </div>

          {/* Número do pedido */}
          <div
            style={{
              fontSize: "18px",
              fontWeight: "900",
              marginBottom: "12px",
              textAlign: "center",
              borderBottom: "1px solid #000",
              paddingBottom: "4px",
            }}
          >
            PEDIDO #{String(order.order_number).padStart(4, "0")}
          </div>

          {/* Cliente */}
          <div style={{ marginBottom: "12px", fontWeight: "bold" }}>
            <strong>CLIENTE:</strong> {order.customers?.name || "Geral"}
            <br />
            <strong>TEL:</strong> {order.customers?.phone || "-"}
          </div>

          <div style={{ borderTop: "2px dashed #000", margin: "8px 0" }} />

          {/* Itens */}
          <div style={{ marginBottom: "12px" }}>
            <div
              style={{
                fontWeight: "900",
                textDecoration: "underline",
                marginBottom: "8px",
              }}
            >
              ITENS:
            </div>
            {order.order_items?.map((item, i) => (
              <div key={i} style={{ marginBottom: "10px" }}>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    fontWeight: "900", // Mais peso no item principal
                  }}
                >
                  <span style={{ minWidth: 0, overflowWrap: "anywhere" }}>
                    {item.quantity}x {item.product_name}
                  </span>
                  <span style={{ whiteSpace: "nowrap", marginLeft: "8px" }}>
                    {Number(item.unit_price).toLocaleString("pt-BR", {
                      style: "currency",
                      currency: "BRL",
                    })}
                  </span>
                </div>

                {/* Adicionais com negrito */}
                {item.selected_addons?.map((addon, j) => (
                  <div
                    key={j}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      fontSize: "11px",
                      marginLeft: "12px",
                      fontWeight: "bold",
                    }}
                  >
                    <span style={{ minWidth: 0, overflowWrap: "anywhere" }}>
                      + {addon.name}
                    </span>
                    <span style={{ whiteSpace: "nowrap", marginLeft: "8px" }}>
                      {Number(addon.price).toLocaleString("pt-BR", {
                        style: "currency",
                        currency: "BRL",
                      })}
                    </span>
                  </div>
                ))}

                {item.observation && (
                  <div
                    style={{
                      fontSize: "11px",
                      marginLeft: "12px",
                      fontStyle: "italic",
                      marginTop: "2px",
                    }}
                  >
                    * {item.observation}
                  </div>
                )}
              </div>
            ))}
          </div>

          <div style={{ borderTop: "2px dashed #000", margin: "8px 0" }} />

          {/* Endereço */}
          {order.delivery_address && (
            <div style={{ marginBottom: "12px", fontWeight: "bold" }}>
              <strong style={{ textDecoration: "underline" }}>
                ENTREGA EM:
              </strong>
              <br />
              {order.delivery_address.street}, {order.delivery_address.number}
              <br />
              {order.delivery_address.neighborhood} -{" "}
              {order.delivery_address.city || "SP"}
            </div>
          )}

          <div style={{ borderTop: "2px solid #000", margin: "8px 0" }} />

          {/* Pagamento Detalhado */}
          {/* Pagamento Detalhado com Traduções */}
          <div style={{ marginBottom: "8px", fontWeight: "900" }}>
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                justifyContent: "space-between",
                gap: "2px",
                marginBottom: "4px",
              }}
            >
              <span>FORMA DE PAGTO:</span>
              <span
                style={{
                  textAlign: "right",
                  whiteSpace: "nowrap",
                  fontSize: "11px",
                  marginLeft: "auto",
                  maxWidth: "100%",
                }}
              >
                {paymentLabel}
              </span>
            </div>

            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                gap: "4px",
                marginBottom: "4px",
              }}
            >
              <span>SUBTOTAL:</span>
              <span style={{ whiteSpace: "nowrap" }}>
                {Number(order.subtotal || 0).toLocaleString("pt-BR", {
                  style: "currency",
                  currency: "BRL",
                })}
              </span>
            </div>

            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                gap: "4px",
              }}
            >
              <span>TAXA ENTREGA:</span>
              <span style={{ whiteSpace: "nowrap" }}>
                {Number(order.delivery_fee || 0).toLocaleString("pt-BR", {
                  style: "currency",
                  currency: "BRL",
                })}
              </span>
            </div>
          </div>
          <div style={{ borderTop: "2px dashed #000", margin: "8px 0" }} />

          {/* Total Gigante para não ter erro */}
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              fontSize: "20px",
              fontWeight: "900",
              marginTop: "5px",
            }}
          >
            <span>TOTAL:</span>
            <span style={{ whiteSpace: "nowrap", marginLeft: "8px" }}>
              {Number(order.total).toLocaleString("pt-BR", {
                style: "currency",
                currency: "BRL",
              })}
            </span>
          </div>

          <div style={{ borderTop: "2px dashed #000", margin: "8px 0" }} />

          <div
            style={{
              textAlign: "center",
              fontSize: "11px",
              marginTop: "10px",
              fontWeight: "bold",
              overflowWrap: "anywhere",
            }}
          >
            <div style={{ fontSize: "9px", opacity: 0.75 }}>
              The Order Flow
            </div>
            {process.env.NEXT_PUBLIC_URL
              ? `${process.env.NEXT_PUBLIC_URL.replace(/\/$/, "")}/${slug}`
              : `/${slug}`}
          </div>
        </div>
      </div>
      <style jsx global>{`
        @media print {
          /* 1. Remove qualquer margem do navegador */
          @page {
            size: auto;
            margin: 0 !important;
          }

          /* 2. Força o corpo a ser apenas o cupom */
          body,
          html {
            margin: 0 !important;
            padding: 0 !important;
            overflow: hidden !important; /* Previne scroll que causa 2ª página */
          }

          /* 3. Oculta tudo que não é o nosso ID */
          body * {
            visibility: hidden;
          }

          #receipt,
          #receipt * {
            visibility: visible;
          }

          /* 4. O segredo: Cupom posicionado no topo, altura absoluta */
          #receipt {
            display: block !important;
            width: 100% !important;
            max-width: 78mm !important;
            margin: 0 !important;
            padding: 1mm 2mm 5mm 2mm !important;
            height: auto !important;
            position: absolute !important;
            top: 0 !important;
            left: 0 !important;
          }
        }
      `}</style>{" "}
    </>
  );
}

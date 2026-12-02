import { PAYMENT_LABELS } from "@/constants/payment-methods";
import {
  CheckCircleIcon,
  MapPinIcon,
  PhoneIcon,
  UserIcon,
} from "@phosphor-icons/react";
import { InfoField } from "./InfoField";
import { inputCls } from "@/constants/input-cls";
import { DeliveryZone, Tenant } from "@/types/supabase";
import { CustomerForm } from "@/types/customerForm";

export default function DrawerInfo({
  zones,
  setForm,
  form,
  tenant,
  totalFinal,
  handleCheckout,
  selectedZone,
  cartTotal,
  deliveryFee,
  processing,
}: {
  zones: { id: string; neighborhood: string; fee: number }[];
  setForm: (f: (form: CustomerForm) => CustomerForm) => void;
  form: CustomerForm;
  tenant: Tenant;
  totalFinal: number;
  handleCheckout: () => void;
  cartTotal: number;
  selectedZone: DeliveryZone | undefined;
  deliveryFee: number;
  processing: boolean;
}) {
  const primary = tenant.primary_color || "#F59A15";
  const textColor = tenant.button_text_color || "#17110D";

  return (
    <>
      <div className="flex-1 space-y-6 overflow-y-auto px-4 py-5 sm:px-6">
        <section className="space-y-3">
          <h3 className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-menu-text-secondary">
            Seus dados
          </h3>

          <InfoField label="Nome completo" icon={<UserIcon size={15} />}>
            <input
              className={inputCls}
              placeholder="Seu nome"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            />
          </InfoField>

          <InfoField label="WhatsApp" icon={<PhoneIcon size={15} />}>
            <input
              className={inputCls}
              placeholder="(11) 99999-9999"
              inputMode="tel"
              value={form.phone}
              onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
            />
          </InfoField>
        </section>

        <section className="space-y-3">
          <h3 className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-menu-text-secondary">
            Entrega
          </h3>

          <InfoField label="Bairro" icon={<MapPinIcon size={15} />}>
            <select
              className={inputCls}
              value={form.neighborhood}
              onChange={(e) =>
                setForm((f) => ({ ...f, neighborhood: e.target.value }))
              }
            >
              <option value="">Selecione o bairro</option>
              {zones.map((z) => (
                <option key={z.id} value={z.neighborhood}>
                  {z.neighborhood} — taxa R$ {z.fee.toFixed(2).replace(".", ",")}
                </option>
              ))}
            </select>
          </InfoField>

          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2">
              <InfoField label="Rua / Avenida">
                <input
                  className={inputCls}
                  placeholder="Rua das Flores"
                  value={form.street}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, street: e.target.value }))
                  }
                />
              </InfoField>
            </div>
            <InfoField label="Número">
              <input
                className={inputCls}
                placeholder="123"
                inputMode="numeric"
                value={form.number}
                onChange={(e) =>
                  setForm((f) => ({ ...f, number: e.target.value }))
                }
              />
            </InfoField>
          </div>

          <InfoField label="Complemento (opcional)">
            <input
              className={inputCls}
              placeholder="Apto, bloco..."
              value={form.complement}
              onChange={(e) =>
                setForm((f) => ({ ...f, complement: e.target.value }))
              }
            />
          </InfoField>

          <InfoField label="Observação (opcional)">
            <textarea
              className={`${inputCls} h-20 resize-none`}
              placeholder="Alguma observação?"
              value={form.observation}
              onChange={(e) =>
                setForm((f) => ({ ...f, observation: e.target.value }))
              }
            />
          </InfoField>
        </section>

        <section>
          <h3 className="mb-3 text-[10px] font-extrabold uppercase tracking-[0.18em] text-menu-text-secondary">
            Forma de pagamento
          </h3>

          <div className="space-y-2">
            {(tenant.payment_methods ?? []).map((method) => {
              const meta = PAYMENT_LABELS[method];
              if (!meta) return null;

              const selected = form.payment_method === method;

              return (
                <button
                  type="button"
                  key={method}
                  onClick={() =>
                    setForm((f) => ({ ...f, payment_method: method }))
                  }
                  style={
                    selected
                      ? {
                          borderColor: primary,
                          backgroundColor: primary,
                          color: textColor,
                        }
                      : undefined
                  }
                  className={`flex w-full items-center gap-3 rounded-2xl border-2 p-3.5 text-left transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-menu-accent/70 ${
                    selected
                      ? "border-transparent"
                      : "border-menu-border/40 bg-menu-surface-deep/60 text-menu-text-secondary hover:border-menu-border"
                  }`}
                >
                  <span
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-black/10"
                    style={{ color: selected ? textColor : undefined }}
                  >
                    {meta.icon}
                  </span>

                  <span className="text-sm font-bold">{meta.label}</span>

                  {selected && (
                    <CheckCircleIcon
                      size={19}
                      weight="fill"
                      style={{ color: textColor }}
                      className="ml-auto shrink-0"
                    />
                  )}
                </button>
              );
            })}
          </div>
        </section>
      </div>

      <div className="shrink-0 space-y-3 border-t border-menu-border/40 bg-menu-footer px-4 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-4 sm:px-6">
        <div className="flex justify-between text-sm text-menu-text-secondary">
          <span>Subtotal</span>
          <span>
            {cartTotal.toLocaleString("pt-BR", {
              style: "currency",
              currency: "BRL",
            })}
          </span>
        </div>

        {selectedZone && (
          <div className="flex justify-between text-sm text-menu-text-secondary">
            <span>Entrega</span>
            <span>R$ {deliveryFee.toFixed(2).replace(".", ",")}</span>
          </div>
        )}

        <div className="flex items-center justify-between border-t border-menu-border/40 pt-3">
          <span className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-menu-text-secondary">
            Total
          </span>
          <span className="text-2xl font-extrabold" style={{ color: primary }}>
            {totalFinal.toLocaleString("pt-BR", {
              style: "currency",
              currency: "BRL",
            })}
          </span>
        </div>

        <button
          type="button"
          onClick={handleCheckout}
          disabled={processing}
          style={{
            backgroundColor: primary,
            color: textColor,
            boxShadow: `0 10px 30px ${primary}35`,
          }}
          className="flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl text-sm font-extrabold uppercase tracking-wider transition-all hover:brightness-110 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-menu-accent/70"
        >
          {processing ? (
            <div className="h-5 w-5 animate-spin rounded-full border-2 border-current border-t-transparent" />
          ) : (
            <>
              <CheckCircleIcon size={19} weight="bold" />
              Confirmar pedido
            </>
          )}
        </button>
      </div>
    </>
  );
}

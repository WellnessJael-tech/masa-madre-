import React, { useState } from 'react';
import {
  Shield, Lock, Code2, FileCheck2, Scale, HardDrive, CheckCircle2
} from 'lucide-react';
import { EwbLayout } from '../EwbLayout.jsx';

const LEGAL_MODULES = [
  {
    id: 'consumo',
    title: '1. Métricas de Consumo (GB y Usuarios) + Órdenes de Cambio',
    law: 'Transparencia Comercial & Control de Alcance',
    icon: HardDrive,
    risk: 'Evita que un cliente sature servidores o pida funciones fuera de contrato sin ajuste económico.',
    solution: 'Cada plan fija GB de almacenamiento y techo de usuarios concurrentes. El panel avisa al 80% y 95% de uso antes de facturar escalado. Todo requerimiento nuevo pasa por una Orden de Cambio aprobada con 1 clic.',
  },
  {
    id: 'datos',
    title: '2. Protección de Datos, Aislamiento y Cero Tarjetas',
    law: 'Ley 172-13 (República Dominicana) & Estándar PCI-DSS / GDPR',
    icon: Lock,
    risk: 'Responsabilidad legal por filtración de datos de clientes finales o almacenamiento indebido de tarjetas.',
    solution: 'EWB no almacena números de tarjetas bancarias. Cada cliente opera en esquemas de base de datos aislados con respaldo cifrado AES-256-GCM y Acuerdo de Procesamiento de Datos (DPA) firmado.',
  },
  {
    id: 'ip',
    title: '3. Propiedad Intelectual y Liberación de Código Fuente',
    law: 'Ley 65-00 sobre Derecho de Autor & Cláusula Escrow',
    icon: Code2,
    risk: 'Disputas sobre quién es dueño del software durante y después del pago en cuotas.',
    solution: 'Durante el financiamiento, EWB conserva la custodia técnica del código fuente (prohibida su reventa o extracción). Al completar las cuotas acordadas, se emite Certificado de Cesión y entrega del repositorio.',
  },
  {
    id: 'firma',
    title: '4. Firma Digital Auditada y Limitación de Responsabilidad',
    law: 'Ley 126-02 de Comercio Electrónico y Firmas Digitales',
    icon: Scale,
    risk: 'Reclamos por caídas externas (AWS, WhatsApp/Meta, bancos) o desconocimiento de términos.',
    solution: 'Cada cotización y plan se acepta con registro inmutable (fecha, hora, IP y hash SHA-256). El SLA del 99.9% delimita responsabilidad al valor mensual del plan y excluye fallos de proveedores externos.',
  },
];

export function LegalSlaPage() {
  const [activeId, setActiveId] = useState('consumo');
  const current = LEGAL_MODULES.find((m) => m.id === activeId) || LEGAL_MODULES[0];
  const Icon = current.icon;

  return (
    <EwbLayout>
      <section className="py-14 px-4 sm:px-6 lg:px-8 ewb-grid-dots border-b border-slate-200">
        <div className="max-w-5xl mx-auto space-y-3">
          <span className="text-xs font-extrabold uppercase tracking-widest text-[#1D4ED8]">
            Arquitectura Legal & Cumplimiento Profesional
          </span>
          <h1 className="text-3xl sm:text-5xl font-black text-[#0B132B]">
            Prototipo Visual de Blindaje Contractual EWB
          </h1>
          <p className="text-base text-slate-600">
            Así protegemos legal y técnicamente cada relación comercial, desde el consumo en GB hasta la entrega de código fuente.
          </p>
        </div>
      </section>

      <section className="py-14 px-4 sm:px-6 lg:px-8 bg-white">
        <div className="max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-5 space-y-2.5">
            {LEGAL_MODULES.map((m) => {
              const ModIcon = m.icon;
              const selected = m.id === activeId;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setActiveId(m.id)}
                  className={`w-full p-4 rounded-2xl text-left border transition-all flex items-start gap-3 ${
                    selected
                      ? 'bg-[#0B132B] text-white border-[#0B132B] shadow-md'
                      : 'bg-slate-50 text-[#0B132B] border-slate-200 hover:border-[#1D4ED8]'
                  }`}
                >
                  <ModIcon className={`w-5 h-5 shrink-0 mt-0.5 ${selected ? 'text-[#10B981]' : 'text-[#1D4ED8]'}`} />
                  <div>
                    <div className="font-extrabold text-xs sm:text-sm">{m.title}</div>
                    <div className={`text-[11px] mt-0.5 ${selected ? 'text-slate-300' : 'text-slate-500'}`}>{m.law}</div>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="lg:col-span-7 border border-slate-200 rounded-3xl p-7 sm:p-9 bg-white shadow-sm space-y-6">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-[#1D4ED8]/10 text-[#1D4ED8] flex items-center justify-center">
                <Icon className="w-6 h-6" />
              </div>
              <div>
                <span className="text-xs font-extrabold uppercase text-[#1D4ED8]">{current.law}</span>
                <h2 className="text-xl font-black text-[#0B132B]">{current.title}</h2>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 space-y-1">
              <div className="text-xs font-extrabold uppercase text-amber-800">Riesgo Comercial Cubierto:</div>
              <p className="text-sm text-amber-950">{current.risk}</p>
            </div>

            <div className="p-5 rounded-2xl bg-[#10B981]/10 border border-[#10B981]/30 space-y-2">
              <div className="text-xs font-extrabold uppercase text-[#0B132B] flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[#10B981]" /> Mecanismo Implementado en Plataforma:
              </div>
              <p className="text-sm text-slate-800 leading-relaxed">{current.solution}</p>
            </div>

            <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
              <span>Facturación fiscal con RNC / NCF (DGII)</span>
              <span className="font-bold text-[#0B132B] flex items-center gap-1">
                <FileCheck2 className="w-4 h-4 text-[#10B981]" /> Trazabilidad SHA-256
              </span>
            </div>
          </div>
        </div>
      </section>
          <section id="privacidad-cookies-stripe" className="py-14 px-4 sm:px-6 lg:px-8 bg-slate-50 border-t border-slate-200">
        <div className="max-w-5xl mx-auto space-y-6">
          <div id="privacidad" className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-sm space-y-3">
            <h2 className="text-2xl font-black text-[#0B132B]">Política de Privacidad</h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              EWB Systems recopila únicamente los datos necesarios para gestionar tu cuenta, tus cotizaciones, la facturación y el soporte técnico (nombre, empresa, correo, teléfono y registros de servicio). No vendemos ni cedemos tus datos personales a terceros con fines publicitarios. Puedes solicitar la actualización o eliminación de tus datos de cuenta escribiendo por nuestros canales oficiales.
            </p>
          </div>

          <div id="cookies" className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-sm space-y-3">
            <h2 className="text-2xl font-black text-[#0B132B]">Política de Cookies y Almacenamiento Local</h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Utilizamos únicamente almacenamiento esencial en tu navegador (<code>localStorage</code> y <code>sessionStorage</code>) para mantener tu sesión del portal, conservar el borrador de tu cotización y recordar tu preferencia sobre este aviso. No empleamos cookies publicitarias ni rastreadores de terceros.
            </p>
          </div>

          <div id="pagos" className="bg-white border border-[#10B981]/40 rounded-3xl p-6 sm:p-8 shadow-sm space-y-3">
            <h2 className="text-2xl font-black text-[#0B132B]">Seguridad de Pagos con Tarjeta (Stripe) y Transferencias</h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Los pagos con tarjeta se realizan en la página alojada y cifrada de <strong>Stripe Checkout</strong> bajo estándar internacional <strong>PCI-DSS</strong>. EWB Systems nunca recibe, procesa ni almacena en sus servidores ni bases de datos el número completo de tu tarjeta ni tu código CVV. Guardar un método de pago para futuras compras es completamente opcional y gestionado por el procesador de pagos.
            </p>
            <p className="text-sm text-slate-600 leading-relaxed">
              En pagos por transferencia bancaria, tu reporte queda en estado <em>Por Verificar</em> hasta que confirmamos el ingreso real en cuenta; una vez validado, se emite tu comprobante con sello de integridad SHA-256 visible en tu portal.
            </p>
          </div>
        </div>
      </section>
    </EwbLayout>
  );
}

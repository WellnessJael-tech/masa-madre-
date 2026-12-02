// src/core/security/titaniumProtocols.js

export const PROTOCOL_SEVERITY = {
  VERDE: {
    level: 'Nivel 1 • Óptimo',
    badgeClass: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
    dotClass: 'bg-emerald-400',
    desc: 'Cumplimiento >= 80% o entrega dentro del Tiempo Óptimo. Libera pago automático y suma puntos.'
  },
  AMARILLO: {
    level: 'Nivel 2 • Preventivo',
    badgeClass: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
    dotClass: 'bg-amber-400',
    desc: 'Supera Tiempo Óptimo pero sigue dentro del Tiempo Máximo. Alerta al Líder de Proyecto.'
  },
  NARANJA: {
    level: 'Nivel 3 • Riesgo Operativo',
    badgeClass: 'bg-orange-500/15 text-orange-400 border-orange-500/30',
    dotClass: 'bg-orange-400',
    desc: 'Entra en Tiempo Tardío o cumplimiento < 80% cerca de fecha de corte. Bloquea pago automático y envía alertas cada 12h.'
  },
  ROJO: {
    level: 'Nivel 4 • Crítico / Sanción',
    badgeClass: 'bg-rose-500/15 text-rose-400 border-rose-500/30',
    dotClass: 'bg-rose-500',
    desc: 'Proyecto no completado, fallo en auditoría de campo o intento de inyección/acceso no autorizado. Queda en rojo en historial, resta puntos y aplica multa.'
  }
};

export const SYSTEM_PROTOCOLS = [
  {
    id: 'PROT-01',
    area: 'Ruta Crítica & Entregables',
    severity: 'ROJO',
    event: 'Proyecto o encargo individual vence Tiempo Tardío sin completar',
    userNotice: 'ALERTA ROJA [PROT-01]: Entregable vencido. Registrado en historial negativo con deducción de puntos y penalización económica según prioridad.',
    adminFlow: '1) Bloqueo de bono asociado. 2) Deducción automática de puntos (-30 pts). 3) Multa porcentual si el proyecto es Crítico. 4) Registro inmutable en expediente.'
  },
  {
    id: 'PROT-02',
    area: 'Auditoría & Doble Calificación',
    severity: 'AMARILLO',
    event: 'Tarea entregada entra en fase de Prueba en Campo con cliente real',
    userNotice: 'EN AUDITORÍA [PROT-02]: Su entregable está en prueba piloto con cliente (medición de impacto y opinión).',
    adminFlow: '1) Auditor evalúa calidad técnica y feedback del cliente. 2) Se activa reloj de revisión para el Admin. 3) Si el Admin no califica a tiempo, la nota del Auditor se vuelve ABSOLUTA.'
  },
  {
    id: 'PROT-03',
    area: 'Nómina & Umbral del 80%',
    severity: 'NARANJA',
    event: 'Empleado llega a fecha de corte con < 80% de deberes cumplidos',
    userNotice: 'PAGO RETENIDO [PROT-03]: Su cumplimiento actual es inferior al 80%. Complete las tareas críticas para liberar la transferencia.',
    adminFlow: '1) La barra de progreso se torna roja en ambos paneles. 2) Se pausa el disparo automático de pago. 3) Si supera >= 80%, se paga y el 20% restante se acumula; si >= 95%, se libera bono extra.'
  },
  {
    id: 'PROT-04',
    area: 'Altas, Roles & Seguridad OWASP',
    severity: 'ROJO',
    event: 'Intento de inyectar <script>, comandos de sistema o crear usuario sin documentación completa',
    userNotice: 'BLOQUEO DE INTEGRIDAD [OWASP-53-07]: Entrada rechazada por contener caracteres no autorizados o faltar documentos obligatorios (Cédula/Pasaporte/Certificados).',
    adminFlow: '1) Sanitización bloquea el payload antes de guardar. 2) Se exige Cédula, Pasaporte, Certificados, Rango y Área. 3) Contraseña permanece cifrada y privada solo para el usuario.'
  }
];

// Sanitizador OWASP para evitar ejecución de scripts o comandos en cualquier formulario
export function sanitizeAndValidate(value) {
  if (typeof value !== 'string') return { safe: true, clean: value };
  const attackRegex = /(<script|<\/script|javascript:|onerror=|onload=|\|\||&&|DROP\s+TABLE|UNION\s+SELECT)/i;
  if (attackRegex.test(value)) {
    return { safe: false, clean: '' };
  }
  return {
    safe: true,
    clean: value.replace(/</g, '&lt;').replace(/>/g, '&gt;').trim()
  };
}

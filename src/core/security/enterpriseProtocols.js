/**
 * MATRIZ DE PROTOCOLOS DE SEGURIDAD, CUMPLIMIENTO Y RIESGOS — TITANIUM ERP
 * Clasificación por Nivel, Color, Valor en Riesgo y Ejecución Automática
 */

export const PROTOCOL_LEVELS = {
  NIVEL_1_VERDE: {
    code: 'N1-OPTIMO',
    color: 'emerald',
    hex: '#10b981',
    label: 'Nivel 1 — Óptimo / Liberación Automática',
    threshold: 'Cumplimiento >= 80% (Bono Extra >= 95%)',
    impact: 'Liberación automática de pago en fecha programada + acumulación de puntos positivos.'
  },
  NIVEL_2_AMARILLO: {
    code: 'N2-PREVENTIVO',
    color: 'amber',
    hex: '#f59e0b',
    label: 'Nivel 2 — Alerta Preventiva de Tiempo / Holgura',
    threshold: 'Tiempo Óptimo superado, dentro del Tiempo Máximo',
    impact: 'Notificación automática al Líder y Auditor. Sin sanción monetaria si se entrega antes del Tiempo Tardío.'
  },
  NIVEL_3_NARANJA: {
    code: 'N3-RIESGO-OPERATIVO',
    color: 'orange',
    hex: '#f97316',
    label: 'Nivel 3 — Retraso Crítico / Incumplimiento Parcial (< 80%)',
    threshold: 'Cumplimiento < 80% al acercarse fecha de corte o Tiempo Tardío excedido',
    impact: 'Bloqueo de pago automático. Barra en rojo para Empleado y Admin. Envío de alertas periódicas cada 12h.'
  },
  NIVEL_4_ROJO: {
    code: 'N4-CRITICO-SANCION',
    color: 'rose',
    hex: '#f43f5e',
    label: 'Nivel 4 — Fallo Grave / Proyecto No Completado / Brecha de Seguridad',
    threshold: 'Abandono de entregable crítico, fallo en auditoría de campo o inyección/acceso no autorizado',
    impact: 'Registro permanente en rojo en historial, deducción de puntos de desempeño, sanción monetaria proporcional al valor del proyecto y suspensión preventiva de privilegios.'
  }
};

export const PROCESS_PROTOCOLS = [
  {
    id: 'PROC-01',
    category: 'ALTAS Y SEGURIDAD DE EMPLEADOS',
    level: 'NIVEL_4_ROJO',
    trigger: 'Creación de nuevo empleado o modificación de privilegios/cartera',
    rules: [
      'Validación obligatoria de identidad: Cédula/Pasaporte, teléfono, correo institucional y carga de certificados/cursos.',
      'Credenciales privadas cifradas (el administrador asigna rol/rango, pero la contraseña es de uso exclusivo del colaborador).',
      'Sanitización OWASP en todos los campos para bloquear ejecución de scripts o comandos.',
      'Asignación inicial de cartera de clientes con techo salarial vinculado al valor de la cartera.'
    ],
    userAlert: 'Protocolo de Alta Validado: Sus credenciales y documentos han sido registrados bajo auditoría ISO-27001.',
    adminAction: 'Requiere firma digital del Administrador para activar acceso a módulos operativos.'
  },
  {
    id: 'PROC-02',
    category: 'RUTA CRÍTICA (CPM) Y ENTREGABLES',
    level: 'NIVEL_2_AMARILLO',
    trigger: 'Estancamiento en tarea de Ruta Crítica o superación del Tiempo Óptimo',
    rules: [
      'Si la tarea supera el Tiempo Óptimo -> Alerta Amarilla al Líder de Proyecto para reasignar apoyo.',
      'Si supera el Tiempo Máximo y entra en Tiempo Tardío -> Alerta Naranja al Auditor y Administrador.',
      'Si vence el Tiempo Tardío sin entrega -> Estado ROJO permanente en historial, -25 puntos de desempeño y multa según prioridad del entregable.'
    ],
    userAlert: 'ADVERTENCIA DE RUTA CRÍTICA: Su tarea ha excedido el tiempo óptimo. El nodo figura estancado en el panel de supervisión.',
    adminAction: 'El Admin visualiza el nodo exacto en el panel CPM para intervenir o reasignar recursos.'
  },
  {
    id: 'PROC-03',
    category: 'DOBLE CALIFICACIÓN Y AUDITORÍA DE CAMPO',
    level: 'NIVEL_1_VERDE',
    trigger: 'Entrega de proyecto o tarea con prueba piloto en cliente real',
    rules: [
      'Fase 1 (Calidad Técnica): Auditor verifica cumplimiento de checklist y documentación adjunta.',
      'Fase 2 (Prueba en Campo): Prueba piloto gratuita con cliente real, medición de impacto en empresa del cliente y encuesta de opinión de usuarios.',
      'Regla de Silencio Administrativo: Si el Administrador no califica dentro del plazo establecido tras la auditoría, la calificación del Auditor se vuelve ABSOLUTA y libera el bono.'
    ],
    userAlert: 'Auditoría Completada: Su entregable ha sido calificado. Verifique el bono acumulado en su billetera de compensación.',
    adminAction: 'Temporizador activo para revisión final; vencido el plazo, el sistema consolida la nota del Auditor.'
  },
  {
    id: 'PROC-04',
    category: 'NÓMINA, RETENCIÓN DE DOBLE SUELDO Y REGLA DEL 80%',
    level: 'NIVEL_3_NARANJA',
    trigger: 'Cierre de periodo de pago o ejecución de automatización financiera',
    rules: [
      'Cálculo Transparente: Si el sueldo pactado visible es RD$ 30,000, el costo real presupuestado es ~RD$ 32,500 (reservando el 8.33% mensual para el Doble Sueldo de Diciembre + deducciones de ley).',
      'Umbral 80% (Verde): Si el empleado alcanza >= 80% de metas, el pago se dispara automáticamente en la fecha fijada. El 20% restante se acumula para el siguiente corte.',
      'Umbral >= 95% (Bono Extra): Desbloquea bonificación adicional pagadera en cierre de etapa, cumpleaños o regalía pascual.',
      'Incumplimiento < 80% (Rojo): Se detiene el pago automático, la barra se torna roja en ambos paneles y se envían alertas periódicas hasta completar el umbral.'
    ],
    userAlert: 'ALERTA DE CUMPLIMIENTO DE NÓMINA (< 80%): Su progreso actual impide la liberación automática del pago. Complete sus tareas pendientes.',
    adminAction: 'Bloqueo preventivo de transferencia bancaria automática; opción de liberación manual solo bajo excepción justificada.'
  },
  {
    id: 'PROC-05',
    category: 'INTEGRIDAD DEL SISTEMA Y ANTI-INYECCIÓN (OWASP)',
    level: 'NIVEL_4_ROJO',
    trigger: 'Intento de inyectar <script>, comandos de consola o alterar parámetros no autorizados',
    rules: [
      'Sanitización automática en tiempo real en formularios de proyectos, chat interno (Mini WhatsApp), correo y altas.',
      'Bloqueo inmediato de la acción, registro forense con ID de usuario y notificación crítica al Administrador.'
    ],
    userAlert: 'BLOQUEO DE SEGURIDAD [OWASP-SHIELD]: Caracteres o comandos no permitidos detectados. Incidente reportado.',
    adminAction: 'Registro en bitácora de seguridad con opción de congelar cuenta.'
  }
];
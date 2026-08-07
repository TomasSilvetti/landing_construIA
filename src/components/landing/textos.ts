// Todos los textos de la landing en un solo lugar.
// El editor (EditorTextos) los sobreescribe en vivo y guarda en localStorage;
// cuando el copy esté cerrado se pegan acá los valores finales y se borra el
// editor. Objeto mutable, no estado de React: lo leen loops de rAF.

export const T = {
  nav: {
    producto: "Producto",
    como: "Cómo funciona",
    resultados: "Resultados",
    cta: "Pedir demo",
  },
  hero: {
    kicker: "IA para la construcción",
    h1a: "La IA que ",
    h1destacado: "computa, presupuesta",
    h1b: " y gestiona tu obra",
    sub: "Subí tus planos. Constru.IA calcula el cómputo, arma el presupuesto y controla costos y avance en tiempo real — todo en un solo lugar.",
    cta1: "Pedir demo",
    cta2: "Ver cómo funciona",
    scroll: "Scrolleá",
  },
  pasos: [
    { tag: "Paso 1", h: "Tu modelo, como lo entregaste",
      p: "El 3D tal cual sale de SketchUp o Revit, con sus materiales y su terminación." },
    { tag: "Paso 2", h: "Constru.IA lo desarma",
      p: "Se queda con la geometría pura: cada superficie, cada arista, cada volumen." },
    { tag: "Paso 3", h: "Y reconoce qué es cada cosa",
      p: "Muros, losas, cubiertas, vigas, carpinterías. Lo que no es obra —los muebles— lo descarta." },
    { tag: "Paso 4", h: "Y se computan los materiales automáticamente",
      p: "De las cantidades por rubro a la lista de compra: cemento, hierro, ladrillos. Cada bolsa atada al elemento del que salió." },
  ],
  computo: {
    tituloA: "Cómputo del modelo",
    subA: "Generado a partir de 1.001 elementos",
    tituloB: "Materiales a comprar",
    subB: "Con desperdicio y presentación de mercado",
  },
  problema: {
    h2a: "Construir a ciegas ",
    h2destacado: "sale caro",
    h2b: ".",
    dolores: [
      { t: "Cómputos a mano", d: "Días midiendo planos y cargando planillas que quedan viejas al toque." },
      { t: "Datos desparramados", d: "Presupuesto, compras y caja en diez Excels que nadie cruza." },
      { t: "Sobrecostos tarde", d: "Te enterás del desvío cuando ya no podés hacer nada." },
      { t: "Decisiones a ciegas", d: "Sin números en tiempo real, todo es intuición y memoria." },
    ],
    tags: [
      { precio: "+ $ 480.000", tip: "Vidrio mal medido" },
      { precio: "+ $ 2.240.000", tip: "Superficie subestimada" },
      { precio: "+ $ 513.000", tip: "Quedó fuera del presupuesto" },
    ],
  },
  solucion: {
    kicker: "Del plano a la obra",
    h2a: "ConstruIA",
    h2destacado: "ordena el caos",
    p: "La IA lee tus modelos, computa cada material y conecta presupuesto, compras, finanzas y obra en un mismo flujo. Del plano al control total, sin planillas en el medio.",
  },
  modulos: [
    { tag: "Módulo 01", nombre: "Director de cómputo",
      texto: "El modelo entra y las cantidades salen. Cada m³ y cada m² queda atado al elemento del que salió.",
      bullets: ["Muros, cubiertas y vanos", "Trazabilidad al elemento", "Supuestos explícitos"] },
    { tag: "Módulo 02", nombre: "Presupuesto y compras",
      texto: "Cotizás por WhatsApp y la IA arma el plan de compra óptimo por marca y presentación.",
      bullets: ["Comparativa de proveedores", "Órdenes de compra", "Mejor combinación"] },
    { tag: "Módulo 03", nombre: "Plan de trabajo",
      texto: "Gantt vinculado al cómputo: cada tarea sabe sus materiales, su rendimiento y su costo.",
      bullets: ["Camino crítico", "Dotación por rubro", "Línea base inmutable"] },
    { tag: "Módulo 04", nombre: "Stock",
      texto: "Qué hay en obra, qué se consumió y qué falta pedir, sin contar a mano.",
      bullets: ["Consumo por avance", "Remitos", "Alertas de faltante"] },
    { tag: "Módulo 05", nombre: "Tesorería",
      texto: "Qué entra, qué sale y qué vence. Sin planillas paralelas.",
      bullets: ["Cuentas corrientes", "Vencimientos", "Órdenes de pago"] },
    { tag: "Módulo 06", nombre: "Finanzas",
      texto: "Todo consolidado: cuánto entra, cuánto sale y cuánto falta, en cada obra y en la empresa.",
      bullets: ["Cashflow proyectado", "Multi-obra", "Desvíos a la vista"] },
    { tag: "Módulo 07", nombre: "Contabilidad",
      texto: "La factura entra, la IA propone el asiento y queda en el libro diario.",
      bullets: ["Partida doble", "Diario y mayor", "Tu contador feliz"] },
    { tag: "Módulo 08", nombre: "Reportes e índices",
      texto: "CAC, UOCRA y dólar aplicados a tu presupuesto sin recalcular a mano.",
      bullets: ["Actualización automática", "Polinómica", "Histórico"] },
  ],
  demo: {
    titulo: "Agendá tu demo",
    bajada: "30 minutos. Traés tu modelo y computamos una obra tuya en vivo.",
    lblEmpresa: "Empresa",
    lblContacto: "Tu nombre",
    lblTelefono: "Teléfono",
    lblEmail: "Email",
    lblMensaje: "¿Algo que quieras contarnos?",
    boton: "Pedir la demo",
    enviando: "Enviando…",
    privacidad: "Usamos tus datos solo para coordinar la demo.",
    okTitulo: "Listo, lo recibimos",
    okTexto: "Te escribimos en el día para coordinar la demo.",
    okBoton: "Cerrar",
    error: "No pudimos enviar el pedido. Escribinos a hola@constru.ia y lo resolvemos.",
  },
  ctaFinal: {
    kicker: "Agendá una demo",
    h2a: "Traé tu modelo y ",
    h2destacado: "computalo con nosotros",
    p: "En 30 minutos cargamos una obra tuya y te mostramos el cómputo saliendo en vivo. Sin compromiso.",
    bullets: [
      "Traés tu SketchUp, Revit o IFC",
      "Vemos juntos el cómputo de esa obra",
      "Te dejamos el listado de materiales",
    ],
    boton: "Agendar demo",
    nota: "Respondemos en el día",
    tituloVideo: "Constru.IA · computando en vivo",
  },
};

export type Textos = typeof T;

type Nodo = Record<string, unknown>;

export const leerT = (ruta: string[]): string =>
  (ruta.reduce<unknown>((a, k) => (a as Nodo)?.[k], T) as string) ?? "";

export function escribirT(ruta: string[], valor: string) {
  const ultimo = ruta[ruta.length - 1];
  const padre = ruta.slice(0, -1).reduce<unknown>((a, k) => (a as Nodo)?.[k], T) as Nodo;
  if (padre) padre[ultimo] = valor;
  try { localStorage.setItem("textosLanding", JSON.stringify(T)); } catch { /* bloqueado */ }
  window.dispatchEvent(new Event("textos-cambiaron"));
}

/** Aplica lo guardado por el editor sobre los valores por defecto. */
export function cargarTextosGuardados() {
  try {
    const g = localStorage.getItem("textosLanding");
    if (!g) return;
    fusionar(T as unknown as Record<string, unknown>, JSON.parse(g));
  } catch { /* localStorage bloqueado o JSON viejo: se usan los del código */ }
}

/** Merge profundo in-place: hay que MUTAR T, no reemplazarlo. */
function fusionar(destino: Record<string, unknown>, origen: Record<string, unknown>) {
  for (const k in origen) {
    const v = origen[k];
    if (Array.isArray(v) && Array.isArray(destino[k])) {
      const d = destino[k] as unknown[];
      v.forEach((item, i) => {
        if (typeof item === "object" && item && typeof d[i] === "object" && d[i]) {
          fusionar(d[i] as Record<string, unknown>, item as Record<string, unknown>);
        } else if (item !== undefined) d[i] = item;
      });
    } else if (typeof v === "object" && v && typeof destino[k] === "object" && destino[k]) {
      fusionar(destino[k] as Record<string, unknown>, v as Record<string, unknown>);
    } else if (typeof v === "string") destino[k] = v;
  }
}

// Modo demonstração: O.S. fictícias geradas em memória, no mesmo formato
// que as rotas devolvem quando ligadas ao IXC Provedor (MySQL).
// Ativo quando DB_HOST não está definido ou quando DEMO_MODE=1.

export const DEMO = process.env.DEMO_MODE === "1" || !process.env.DB_HOST;

export const ASSUNTOS: Record<string, { nome: string; slaHoras: number }> = {
  "213": { nome: "ROMPIMENTO DE FIBRA - CTO", slaHoras: 5 },
  "835": { nome: "ROMPIMENTO DE FIBRA - BACKBONE", slaHoras: 4 },
  "836": { nome: "ROMPIMENTO DE FIBRA - PRIMÁRIA", slaHoras: 4 },
  "833": { nome: "ATENUAÇÃO NA REDE ÓPTICA", slaHoras: 4 },
  "746": { nome: "MANUTENÇÃO PREVENTIVA DE REDE", slaHoras: 24 },
  "212": { nome: "CTO SEM SINAL", slaHoras: 5 },
  "211": { nome: "CAIXA DE EMENDA DANIFICADA", slaHoras: 5 },
};

const TECNICOS = ["Equipe Alfa (N2)", "Equipe Bravo (N2)", "Equipe Charlie", "Equipe Delta",
  "Equipe Eco", "Equipe Fox", "Equipe Golf"];
export const OPERADORES: Record<string, string> = {
  "101": "Operadora Ana (S1)", "102": "Operador Bruno (S1)", "103": "Operadora Carla (S2)",
  "104": "Operador Diego (S2)", "105": "Operadora Elisa (NOC)", "106": "Operador Fábio (NOC)",
};
const CIDADES = ["Centro", "Jardim América", "Vila Nova", "Setor Norte", "Parque das Águas"];

export interface DemoOS {
  id: number;
  protocolo: string;
  idAssunto: string;
  assunto: string;
  tecnico: string | null;
  operadorId: string;
  cliente: string;
  cidade: string;
  abertura: Date;
  agenda: Date | null;
  fechamento: Date | null;
  status: string; // F = finalizada; A, AG, EX = em aberto
}

// Gerador determinístico (mesma semente => mesmos dados a cada reinício)
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

let cache: { dia: string; lista: DemoOS[] } | null = null;

export function demoChamados(): DemoOS[] {
  const hoje = new Date();
  const dia = hoje.toISOString().slice(0, 10);
  if (cache?.dia === dia) return cache.lista;

  const r = rng(2026);
  const pick = <T,>(xs: T[]) => xs[Math.floor(r() * xs.length)];
  const ids = Object.keys(ASSUNTOS);
  const pesos = [30, 8, 10, 14, 6, 20, 12];
  const escolheAssunto = () => {
    let x = r() * pesos.reduce((a, b) => a + b, 0);
    for (let i = 0; i < ids.length; i++) if ((x -= pesos[i]) < 0) return ids[i];
    return ids[0];
  };

  const lista: DemoOS[] = [];
  const agora = hoje.getTime();
  for (let i = 0; i < 900; i++) {
    const idAssunto = escolheAssunto();
    const { nome, slaHoras } = ASSUNTOS[idAssunto];
    const abertura = new Date(agora - r() * 90 * 864e5);
    abertura.setHours(6 + Math.floor(r() * 16), Math.floor(r() * 60), 0, 0);
    // ~78% dentro do SLA; o resto estoura entre 10 min e 1,5x o prazo
    const duracaoH = r() < 0.78 ? slaHoras * (0.25 + r() * 0.7) : slaHoras * (1.02 + r() * 1.5);
    let fechamento: Date | null = new Date(abertura.getTime() + duracaoH * 36e5);
    const aberta = fechamento.getTime() > agora || r() < 0.03;
    if (aberta) fechamento = null;
    const agenda = new Date(abertura.getTime() + (1 + r() * 20) * 36e5);
    lista.push({
      id: 480000 + i,
      protocolo: `2026${String(100000 + i * 7).padStart(6, "0")}`,
      idAssunto,
      assunto: nome,
      tecnico: r() < 0.95 ? pick(TECNICOS) : null,
      operadorId: pick(Object.keys(OPERADORES)),
      cliente: `CLIENTE FICTÍCIO ${1000 + i}`,
      cidade: pick(CIDADES),
      abertura,
      agenda,
      fechamento,
      status: fechamento ? "F" : pick(["A", "AG", "EX"]),
    });
  }
  cache = { dia, lista };
  return lista;
}

export function fmt(d: Date | null): string | null {
  if (!d) return null;
  const p = (n: number) => String(n).padStart(2, "0");
  return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}

/** Filtro de período no mesmo formato aceito pelas rotas (AAAA-MM-DD ou AAAA-MM-DD HH:MM:SS). */
export function noPeriodo(data: Date | null, inicio: string | null, fim: string | null, padraoDias = 30): boolean {
  if (!data) return false;
  const t = data.getTime();
  if (inicio && fim) {
    const ini = new Date(inicio.length <= 10 ? `${inicio}T00:00:00` : inicio.replace(" ", "T")).getTime();
    const f = new Date(fim.length <= 10 ? `${fim}T23:59:59` : fim.replace(" ", "T")).getTime();
    return t >= ini && t <= f;
  }
  return t >= Date.now() - padraoDias * 864e5;
}

export function buscarPorIdOuProtocolo(termo: string): DemoOS | undefined {
  return demoChamados().find((c) => String(c.id) === termo || c.protocolo === termo);
}

/** Fechada no IXC = status F (ou data de fechamento válida). */
export function statusOS(c: DemoOS) {
  const fechada = c.status === "F";
  return { isClosed: fechada, status: c.status, dataFechamento: fechada ? fmt(c.fechamento) : null };
}

// ---------------------------------------------------------------- respostas das rotas

const horas = (c: DemoOS) => ((c.fechamento?.getTime() ?? Date.now()) - c.abertura.getTime()) / 36e5;
const r2 = (n: number) => Math.round(n * 100) / 100;
// Igual ao IXC: só conta O.S. finalizadas abertas antes das 22h
const finalizadasSla = (ini: string | null, fim: string | null) =>
  demoChamados().filter((c) => c.status === "F" && c.fechamento && c.abertura.getHours() < 22 &&
    (!ini || !fim || noPeriodo(c.abertura, ini, fim)));

export function demoSla(ini: string | null, fim: string | null) {
  const fechadas = finalizadasSla(ini, fim);
  return Object.entries(ASSUNTOS).map(([assuntoId, { nome, slaHoras }]) => {
    const doAssunto = fechadas.filter((c) => c.idAssunto === assuntoId);
    const dentro = doAssunto.filter((c) => horas(c) <= slaHoras).length;
    const total = doAssunto.length;
    const media = total ? doAssunto.reduce((s, c) => s + horas(c), 0) / total : 0;
    return {
      assuntoId, assuntoNome: nome, slaHoras, total, dentroDoSla: dentro, foraDaSla: total - dentro,
      percentualCumprimento: r2(total ? (dentro / total) * 100 : 0), slaMediaHoras: r2(media),
      pontuacaoEficiencia: media <= 6 ? 10 : media <= 8 ? 5 : 0,
    };
  });
}

export function demoSlaDetalhes(assuntoId: string, ini: string | null, fim: string | null, filtro: string | null) {
  const slaHoras = ASSUNTOS[assuntoId]?.slaHoras ?? 4;
  let chamados = finalizadasSla(ini, fim)
    .filter((c) => c.idAssunto === assuntoId)
    .sort((a, b) => b.abertura.getTime() - a.abertura.getTime())
    .map((c) => {
      const h = horas(c);
      return {
        id: c.id, dataAbertura: fmt(c.abertura), dataFechamento: fmt(c.fechamento), assunto: c.assunto,
        tecnico: c.tecnico || "Não informado", tempoDecorridoHoras: r2(h), dentroDoSla: h <= slaHoras,
        horasEstouradas: r2(Math.max(0, h - slaHoras)), slaHoras,
      };
    });
  if (filtro === "onTime") chamados = chamados.filter((c) => c.dentroDoSla);
  if (filtro === "late") chamados = chamados.filter((c) => !c.dentroDoSla);
  return { assuntoId, slaHoras, chamados, total: chamados.length };
}

const top = (m: Map<string, number>, n = 10) => [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, n);
const contar = (xs: string[]) => xs.reduce((m, x) => m.set(x, (m.get(x) ?? 0) + 1), new Map<string, number>());

export function demoRanking(ini: string | null, fim: string | null) {
  const todos = demoChamados();
  const fechadas = todos.filter((c) => c.status === "F" && c.tecnico && noPeriodo(c.fechamento, ini, fim));
  const abertas = todos.filter((c) => noPeriodo(c.abertura, ini, fim));
  return {
    rankingTecnicos: top(contar(fechadas.map((c) => c.tecnico!))).map(([nome, total]) => ({ nome, total })),
    rankingAssuntos: top(contar(abertas.map((c) => c.assunto))).map(([assunto, total]) => ({ assunto, total })),
    rankingOperadores: top(contar(abertas.map((c) => c.operadorId)))
      .map(([id, total]) => ({ nome: OPERADORES[id] ?? `Operador ${id}`, id, total })),
  };
}

export function demoRankingDetalhes(tipo: string, valor: string, ini: string | null, fim: string | null) {
  const todos = demoChamados();
  const sel =
    tipo === "tecnico" ? todos.filter((c) => c.status === "F" && c.tecnico === valor && noPeriodo(c.fechamento, ini, fim))
    : tipo === "assunto" ? todos.filter((c) => c.assunto === valor && noPeriodo(c.abertura, ini, fim))
    : todos.filter((c) => c.operadorId === valor && noPeriodo(c.abertura, ini, fim));
  return {
    items: sel.sort((a, b) => b.id - a.id).slice(0, 100)
      .map((c) => ({ id: c.id, tecnico: c.tecnico || "Nao atribuido", assunto: c.assunto })),
  };
}

export function demoAtrasados() {
  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);
  return {
    data: demoChamados()
      .filter((c) => c.status !== "F" && c.agenda && c.agenda < hoje)
      .sort((a, b) => a.agenda!.getTime() - b.agenda!.getTime())
      .map((c) => ({
        id: c.id, protocolo: c.protocolo, assunto: c.assunto, id_assunto: Number(c.idAssunto),
        tecnico: c.tecnico, data_agenda: fmt(c.agenda), data_abertura: fmt(c.abertura), status: c.status,
      })),
  };
}

export function demoChamado(c: DemoOS) {
  return {
    chamado: {
      id: c.id, protocolo: c.protocolo, dataAbertura: fmt(c.abertura), dataAgenda: fmt(c.agenda),
      dataFechamento: fmt(c.fechamento), assunto: c.assunto, funcionario: c.tecnico, status: c.status,
      cliente: c.cliente, cidade: c.cidade,
    },
  };
}

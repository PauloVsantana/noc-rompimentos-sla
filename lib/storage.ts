import { promises as fs } from "fs";
import path from "path";
import { DEMO } from "./demo";

export interface StoredIncident {
  id: string;
  equipamento: string;
  clientes: number;
  protocolo: string;
  localizacao: string;
  linkMaps: string;
  linkSmartolt: string;
  linkInstatus: string;
  prazoMinutos: number;
  criadoEm: number;
  prazoFinal: number;
  status: "ativo" | "finalizado";
  finalizadoEm?: number;
  printZabbix?: string;
}

// Versao "leve" do incidente, sem o conteudo base64 do print.
// Usada na listagem e no polling para evitar trafegar/parsear megabytes a cada atualizacao.
export type LightIncident = Omit<StoredIncident, "printZabbix"> & {
  hasPrint: boolean;
};

const DATA_DIR = path.join(process.cwd(), "data");
const INCIDENTS_FILE = path.join(DATA_DIR, "incidents.json");

// Cache em memoria do arquivo ja parseado.
// Evita ler + fazer JSON.parse do arquivo inteiro (que contem as imagens base64)
// a cada requisicao, principal causa do estouro de memoria/GC.
let cache: StoredIncident[] | null = null;

async function ensureDataDir(): Promise<void> {
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
  } catch (err) {
    console.error("[storage] Erro ao criar diretorio data:", err);
  }
}

async function readIncidents(): Promise<StoredIncident[]> {
  if (cache !== null) {
    return cache;
  }
  try {
    await ensureDataDir();
    const content = await fs.readFile(INCIDENTS_FILE, "utf-8");
    cache = JSON.parse(content) as StoredIncident[];
    return cache;
  } catch (err) {
    // Arquivo nao existe ou erro ao ler - retorna array vazio
    // (no modo demonstração, começa com alguns rompimentos de exemplo)
    cache = DEMO ? exemplosDemo() : [];
    return cache;
  }
}

function exemplosDemo(): StoredIncident[] {
  const agora = Date.now();
  const novo = (n: number, equipamento: string, clientes: number, local: string, criadoHaMin: number, prazoMin: number,
                status: "ativo" | "finalizado" = "ativo"): StoredIncident => ({
    id: `demo-${n}`, equipamento, clientes, protocolo: `NOC-DEMO-${n}`, localizacao: local,
    linkMaps: "https://www.google.com/maps?q=-15.79,-47.88", linkSmartolt: "", linkInstatus: "",
    prazoMinutos: prazoMin, criadoEm: agora - criadoHaMin * 60000, prazoFinal: agora + (prazoMin - criadoHaMin) * 60000,
    status, ...(status === "finalizado" ? { finalizadoEm: agora - 30 * 60000 } : {}),
  });
  return [
    novo(1, "OLT-CENTRO PON 0/3", 87, "Av. Central, 1200 - Centro", 35, 240),
    novo(2, "CTO-118 Setor Norte", 14, "Rua 12, Qd 4 - Setor Norte", 290, 240),
    novo(3, "Backbone Anel Sul", 320, "Rodovia Estadual, km 18", 95, 180),
    novo(4, "CTO-042 Vila Nova", 9, "Rua das Flores, 55 - Vila Nova", 400, 300, "finalizado"),
  ];
}

async function writeIncidents(incidents: StoredIncident[]): Promise<void> {
  try {
    await ensureDataDir();
    // Escrita atomica: grava num arquivo temporario e renomeia.
    // Evita arquivo corrompido/truncado caso ocorram escritas simultaneas.
    const tmpFile = `${INCIDENTS_FILE}.${process.pid}.${Date.now()}.tmp`;
    await fs.writeFile(tmpFile, JSON.stringify(incidents));
    await fs.rename(tmpFile, INCIDENTS_FILE);
    // Mantem o cache em memoria sincronizado com o que foi gravado.
    cache = incidents;
  } catch (err) {
    console.error("[storage] Erro ao escrever incidentes:", err);
    // Invalida o cache para forcar releitura na proxima vez.
    cache = null;
    throw err;
  }
}

// Mutex simples por encadeamento de Promises.
// Serializa as operacoes de ler-modificar-escrever para evitar "lost updates"
// quando a finalizacao manual e a verificacao automatica gravam ao mesmo tempo.
let writeLock: Promise<unknown> = Promise.resolve();

function withLock<T>(fn: () => Promise<T>): Promise<T> {
  const run = writeLock.then(fn, fn);
  // Mantem a corrente viva mesmo se uma operacao falhar.
  writeLock = run.then(
    () => undefined,
    () => undefined
  );
  return run;
}

function toLight(inc: StoredIncident): LightIncident {
  const { printZabbix, ...rest } = inc;
  return { ...rest, hasPrint: Boolean(printZabbix) };
}

// Retorna a lista sem as imagens base64 (payload leve para a tela e o polling).
export async function getAllIncidentsLight(): Promise<LightIncident[]> {
  try {
    const incidents = await readIncidents();
    return incidents
      .slice()
      .sort((a, b) => b.criadoEm - a.criadoEm)
      .map(toLight);
  } catch (error) {
    console.error("[storage] Erro ao buscar incidentes:", error);
    return [];
  }
}

// Retorna apenas o print de um incidente especifico (carregado sob demanda).
export async function getIncidentPrint(id: string): Promise<string | null> {
  try {
    const incidents = await readIncidents();
    const inc = incidents.find((i) => i.id === id);
    return inc?.printZabbix ?? null;
  } catch (error) {
    console.error("[storage] Erro ao buscar print do incidente:", error);
    return null;
  }
}

export async function getAllIncidents(): Promise<StoredIncident[]> {
  try {
    const incidents = await readIncidents();
    return incidents.slice().sort((a, b) => b.criadoEm - a.criadoEm);
  } catch (error) {
    console.error("[storage] Erro ao buscar incidentes:", error);
    return [];
  }
}

export async function getIncidentById(id: string): Promise<StoredIncident | undefined> {
  try {
    const incidents = await readIncidents();
    return incidents.find((inc) => inc.id === id);
  } catch (error) {
    console.error("[storage] Erro ao buscar incidente por ID:", error);
    return undefined;
  }
}

export async function createIncident(incident: StoredIncident): Promise<void> {
  return withLock(async () => {
    try {
      const incidents = (await readIncidents()).slice();
      incidents.push(incident);
      await writeIncidents(incidents);
    } catch (error) {
      console.error("[storage] Erro ao criar incidente:", error);
      throw error;
    }
  });
}

export async function updateIncident(
  id: string,
  updates: Partial<StoredIncident>
): Promise<void> {
  return withLock(async () => {
    try {
      // Le sempre o estado mais recente DENTRO do lock para nao sobrescrever
      // atualizacoes concorrentes (ex.: finalizacao manual vs. automatica).
      const incidents = (await readIncidents()).slice();
      const index = incidents.findIndex((inc) => inc.id === id);

      if (index === -1) {
        throw new Error("Incidente nao encontrado");
      }

      incidents[index] = { ...incidents[index], ...updates };
      await writeIncidents(incidents);
    } catch (error) {
      console.error("[storage] Erro ao atualizar incidente:", error);
      throw error;
    }
  });
}

export async function deleteIncident(id: string): Promise<void> {
  return withLock(async () => {
    try {
      const incidents = (await readIncidents()).filter((inc) => inc.id !== id);
      await writeIncidents(incidents);
    } catch (error) {
      console.error("[storage] Erro ao deletar incidente:", error);
      throw error;
    }
  });
}

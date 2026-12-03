// Mapa de ID do operador (IXC) para nome exibido nos rankings.
// Preencha com os operadores da sua base; os nomes abaixo são fictícios.
import { OPERADORES } from "./demo";

export const operatorsMap: Record<string, string> = { ...OPERADORES };

export function getOperatorName(id: string | number): string {
  const idStr = String(id);
  return operatorsMap[idStr] || `Operador ${idStr}`;
}

/**
 * Cálculo da "Relação" dos equipamentos Transformador de Potencial e
 * Transformador de Corrente.
 *
 * Para Transformador de Potencial, tensao_primaria e tensao_secundaria podem
 * vir com sufixo "/r3" (ex.: "23100/r3" e "115/r3"), indicando fase-neutro.
 * Como a raiz de 3 aparece nos dois lados, ela se cancela:
 *   ((Vp/√3) / (Vs/√3)) = Vp / Vs
 * A relação é, portanto, sempre primária / secundária, com 4 casas decimais.
 */

const parseVal = (v: any): number | undefined => {
  if (v === undefined || v === null || v === '') return undefined
  let str = typeof v === 'number' ? String(v) : String(v)
  const slashIdx = str.indexOf('/')
  if (slashIdx !== -1) {
    str = str.substring(0, slashIdx)
  }
  str = str.trim()
  if (!str) return undefined
  const clean = str.includes(',')
    ? str.replace(/\./g, '').replace(',', '.')
    : str.replace(/\./g, '')
  const num = Number(clean)
  return isNaN(num) ? undefined : num
}

export const calcularRelacaoEquipamento = (
  dados: Record<string, any> | undefined | null,
): number | null => {
  if (!dados) return null

  // Transformador de Potencial
  if (dados.tensao_primaria !== undefined || dados.tensao_secundaria !== undefined) {
    const prim = parseVal(dados.tensao_primaria)
    const sec = parseVal(dados.tensao_secundaria)
    if (prim !== undefined && sec !== undefined && sec !== 0) {
      return Number((prim / sec).toFixed(4))
    }
    return null
  }

  // Transformador de Corrente
  if (dados.corrente_primaria !== undefined || dados.corrente_secundaria !== undefined) {
    const prim = parseVal(dados.corrente_primaria)
    const sec = parseVal(dados.corrente_secundaria)
    if (prim !== undefined && sec !== undefined && sec !== 0) {
      return Number((prim / sec).toFixed(4))
    }
    return null
  }

  return null
}

/**
 * Recalcula a relação de cada equipamento (Transformador de Potencial e
 * Transformador de Corrente), corrigindo valores salvos com a fórmula antiga
 * (divisão por √3 aplicada só ao numerador). Quando `marcarDirty` é true,
 * equipamentos alterados recebem `_dirty: true` para persistirem na próxima
 * gravação do relatório.
 */
export const aplicarRelacaoCorrigida = (equipments: any[], marcarDirty = false): any[] =>
  equipments.map((eq) => {
    const correta = calcularRelacaoEquipamento(eq.dados_tecnicos)
    if (correta === null) return eq
    const atual = parseVal(eq.dados_tecnicos?.relacao)
    if (atual !== undefined && Math.abs(atual - correta) < 0.00005) return eq
    return {
      ...eq,
      dados_tecnicos: { ...eq.dados_tecnicos, relacao: correta },
      ...(marcarDirty ? { _dirty: true } : {}),
    }
  })

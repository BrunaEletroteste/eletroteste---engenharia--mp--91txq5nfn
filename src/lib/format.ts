export function formatNumberPtBR(
  value: number | string | null | undefined,
  maxDecimals = 4,
  minDecimals = 0,
): string {
  if (value === null || value === undefined || value === '') return ''
  let num: number
  if (typeof value === 'string') {
    const cleanStr = value.includes(',')
      ? value.replace(/\./g, '').replace(',', '.')
      : value.replace(/\./g, '')
    num = parseFloat(cleanStr)
  } else {
    num = value
  }
  if (isNaN(num)) return ''
  return new Intl.NumberFormat('pt-BR', {
    minimumFractionDigits: minDecimals,
    maximumFractionDigits: maxDecimals,
  }).format(num)
}

/**
 * Formata um número com exatamente `decimals` casas decimais, separador de
 * milhar e vírgula decimal no padrão pt-BR (ex.: 200.8696 -> "200,8696").
 */
export function formatNumberPtBRFixed(value: number | string | null | undefined, decimals = 4) {
  const formatted = formatNumberPtBR(value, decimals, decimals)
  return formatted
}

export function parseNumberPtBR(value: string): number | '' {
  if (!value) return ''
  const cleanStr = value.includes(',')
    ? value.replace(/\./g, '').replace(',', '.')
    : value.replace(/\./g, '')
  const num = parseFloat(cleanStr)
  return isNaN(num) ? '' : num
}

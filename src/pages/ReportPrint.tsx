import { useEffect, useState, useRef, useCallback, Fragment } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { Printer, ArrowLeft, Loader2, Cpu } from 'lucide-react'
import pb from '@/lib/pocketbase/client'
import { Button } from '@/components/ui/button'
import { getEquipmentFields } from '@/lib/equipment-templates'
import { aplicarRelacaoCorrigida } from '@/lib/relacao'
import { formatNumberPtBR } from '@/lib/format'
import { sortTestsList } from '@/types/reports'
import { sortSubstations, sortEquipmentsBySubstationOrder } from '@/lib/substations'
import logoImg from '@/assets/logotransparente-c06b6.png'
import { QRCode } from '@/components/ui/qrcode'
import { ReportAnexoPages } from '@/components/reports/ReportAnexoPages'

const labelMap: Record<string, string> = {
  observacoes: 'Observações',
  inicio: 'Início',
  relacao: 'Relação',
  caracteristicas: 'Características',
  efetuado: 'Efetuado',
  proxima_manutencao: 'Próxima Manutenção',
  parecer_tecnico: 'Parecer Técnico',
  dados_tecnicos: 'Dados Técnicos',
  fase_a: 'Fase A',
  fase_b: 'Fase B',
  fase_c: 'Fase C',
  fase_a_massa: 'Fase A x Massa',
  fase_b_massa: 'Fase B x Massa',
  fase_c_massa: 'Fase C x Massa',
  fase_a_fase_b: 'Fase A x Fase B',
  fase_b_fase_c: 'Fase B x Fase C',
  fase_c_fase_a: 'Fase C x Fase A',
  h_massa: 'H x Massa',
  x_massa: 'X x Massa',
  h_x: 'H x X',
  r_s: 'R x S',
  s_t: 'S x T',
  t_r: 'T x R',
  r_massa: 'R x Massa',
  s_massa: 'S x Massa',
  t_massa: 'T x Massa',
  tensao_primaria: 'Tensão Primária (V)',
  tensao_secundaria: 'Tensão Secundária (V)',
  potencia: 'Potência (kVA)',
  isolacao: 'Isolação',
  classe_tensao: 'Classe de Tensão (kV)',
  corrente_primaria: 'Corrente Primária (A)',
  corrente_secundaria: 'Corrente Secundária (A)',
  exatidao: 'Exatidão',
  corrente_nominal: 'Corrente Nominal (A)',
  classe_isolamento: 'Classe de Isolamento (kV)',
  possui_fusivel: 'Contém Fusível?',
  fusivel_tipo: 'Tipo dos Fusíveis',
  fusivel_corrente_nominal: 'Corrente dos Fusíveis (A)',
  fusivel_fabricante: 'Fabricante do Fusível',
  tap_at: 'Tap de AT (V)',
  impedancia: 'Impedância (%)',
  condut_vs: 'Condut. de Vs (mm²)',
  meio_isolante: 'Meio Isolante',
  volume_oleo: 'Volume de Óleo (L)',
  peso_total: 'Peso Total (kg)',
  buchas: 'Buchas de AT e BT (Tampa Superior)',
  desl_angular: 'Desl. Angular',
  ligado_em: 'Ligado em (V)',
  diagrama: 'Diagrama',
  potencia_simetrica: 'Potência Simétrica (MVA)',
  capacidade_ruptura: 'Capacidade de Ruptura (kA)',
  rele_minima_tensao: 'Relé de Mínima Tensão',
  rele_abertura: 'Relé de Abertura',
  rele_fechamento: 'Relé de Fechamento',
  motorizacao: 'Motorização',
  rele_supervisor: 'Relé Supervisor Trifásico',
  condutores: 'Condutores',
  secao: 'Seção',
  material_condutor: 'Material Condutor',
  tensao_nominal: 'Tensão Nominal (kV)',
  corrente_descarga: 'Corrente de Descarga (kA)',
  tipo_modelo: 'Tipo/Modelo',
  subestacao: 'Subestação',
  identificacao: 'Identificação',
  numero: 'Número',
  fabricante: 'Fabricante',
  tipo: 'Tipo',
  circuito: 'Circuito',
  duplo_secundario: 'Duplo Secundário?',
  ajuste_i_fase: 'I> Fase',
  ajuste_curva_fase: 'Curva Fase',
  ajuste_dt_fase: 'Dt Fase',
  ajuste_i_def_fase: 'I.Def. Fase',
  ajuste_t_def_fase: 'T.Def. Fase',
  ajuste_i_3_fase: 'I>>> Fase',
  ajuste_ie_neutro: 'Ie> Neutro',
  ajuste_curva_neutro: 'Curva Neutro',
  ajuste_dt_neutro: 'Dt Neutro',
  ajuste_i_gs_neutro: 'I.GS. Neutro',
  ajuste_t_gs_neutro: 'T.GS. Neutro',
  ajuste_ie_3_neutro: 'Ie>>> Neutro',
  ajuste_v_maior: 'V>',
  ajuste_t_v_maior: 'T.V>',
  ajuste_v_menor: 'V<',
  ajuste_t_v_menor: 'T.V<',
  padrao: 'Padrão',
  corrente_ajuste_longo: 'Corrente de Ajuste Longo (A)',
  temporizacao_longo: 'Temporização Longo (s)',
  corrente_ajuste_curto: 'Corrente de Ajuste Curto (A)',
  temporizacao_curto: 'Temporização Curto (s)',
  corrente_ajuste_instantanea: 'Corrente de Ajuste Instantânea (A)',
  media_ou_baixa_tensao: 'Média Tensão ou Baixa Tensão',
}

const renderLaudoTitle = (tipo?: string) => {
  if (tipo === 'COMISSIONAMENTO_RAMAL_AEREO_25KV') {
    return (
      <>
        LAUDO TÉCNICO DE COMISSIONAMENTO
        <br />
        DE RAMAL AÉREO DE MÉDIA TENSÃO 25kV
      </>
    )
  }
  if (tipo === 'PREVENTIVA_CORRETIVA') {
    return 'LAUDO TÉCNICO DE MANUTENÇÃO PREVENTIVA E CORRETIVA EM CABINE(S) PRIMÁRIA(S)'
  }
  if (tipo === 'PREVENTIVA_TRANSFORMADORES') {
    return 'LAUDO TÉCNICO DE MANUTENÇÃO PREVENTIVA EM TRANSFORMADOR(ES)'
  }
  if (tipo === 'PREVENTIVA_DISJUNTORES') {
    return 'LAUDO TÉCNICO DE MANUTENÇÃO PREVENTIVA EM DISJUNTOR(ES)'
  }
  if (tipo === 'PREVENTIVA_QTA') {
    return 'LAUDO TÉCNICO DE MANUTENÇÃO PREVENTIVA EM QTA(S)'
  }
  return (
    <>
      LAUDO TÉCNICO DE MANUTENÇÃO
      <br />
      PREVENTIVA EM CABINE(S) PRIMÁRIA(S)
    </>
  )
}

const getLabel = (key: string, tipoEquipamento?: string) => {
  if (tipoEquipamento) {
    const fields = getEquipmentFields(tipoEquipamento)
    const field = fields.find((f) => f.name === key)
    if (field) return field.label
  }
  const lowerKey = key.toLowerCase()
  if (labelMap[lowerKey]) return labelMap[lowerKey]
  return key.replace(/_/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase())
}

export default function ReportPrint() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const printTriggered = useRef(false)

  const triggerPrint = useCallback(() => {
    if (printTriggered.current) return
    printTriggered.current = true
    setTimeout(() => window.print(), 300)
  }, [])

  useEffect(() => {
    async function loadData() {
      if (!id) return
      let report: any = null
      try {
        report = await pb.collection('relatorios').getOne(id, {
          expand: 'cliente_id,criado_por',
        })
        const equipments = await pb.collection('equipamentos_relatorio').getFullList({
          filter: `relatorio_id='${id}'`,
          sort: 'ordem',
        })
        const testes = await pb.collection('testes_equipamento').getFullList({
          filter: `equipamento_id.relatorio_id='${id}'`,
        })
        const pareceres = await pb.collection('parecer_tecnico').getFullList({
          filter: `equipamento_id.relatorio_id='${id}'`,
        })

        const eqData = aplicarRelacaoCorrigida(
          equipments.map((eq) => ({
            ...eq,
            testes: sortTestsList(testes.filter((t) => t.equipamento_id === eq.id)),
            parecer: pareceres.find((p) => p.equipamento_id === eq.id),
          })),
        )
        const orderedEquipments = sortEquipmentsBySubstationOrder(eqData)

        setData({ report, equipments: orderedEquipments })
      } catch (e) {
        console.error(e)
      } finally {
        setLoading(false)
        const anexos = report?.anexos || []
        if (!anexos || anexos.length === 0) {
          setTimeout(() => triggerPrint(), 800)
        }
      }
    }
    loadData()
  }, [id])

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-white text-black">
        <Loader2 className="animate-spin h-8 w-8 text-blue-900" />
        <span className="ml-3 font-medium text-[16px]">Preparando documento...</span>
      </div>
    )
  }

  if (!data) {
    return (
      <div className="flex h-screen items-center justify-center bg-white text-black flex-col">
        <p className="text-[16px] font-semibold mb-4">Erro ao carregar relatório.</p>
        <Button onClick={() => navigate(-1)}>
          <ArrowLeft className="mr-2 h-4 w-4" /> Voltar
        </Button>
      </div>
    )
  }

  const { report, equipments } = data
  const cliente = report.expand?.cliente_id || {}
  const autor = report.expand?.criado_por || {}

  const formatDate = (dateStr: string) => {
    if (!dateStr) return '-'
    return new Date(dateStr).toLocaleDateString('pt-BR')
  }

  const formatTestValue = (t: any, tipoEquipamento: string, subType?: string): string[] => {
    const formatNum = (val: any, isRelacao = false) => {
      if (val === undefined || val === null || val === '') return '-'
      const numericVal = typeof val === 'string' ? Number(val.replace(',', '.')) : val
      if (typeof numericVal === 'number' && !isNaN(numericVal)) {
        const numStr = isRelacao
          ? formatNumberPtBR(numericVal, 3, 3)
          : formatNumberPtBR(numericVal, 4)
        return t.unidade && t.unidade !== '-' ? `${numStr} ${t.unidade}` : numStr
      }
      return val === '-'
        ? val
        : t.unidade && t.unidade !== '-'
          ? `${val} ${t.unidade}`
          : String(val)
    }

    if (t.tipo_teste === 'Resistências dos Isolamentos') {
      if (tipoEquipamento === 'Condutor Elétrico') {
        const d = t.dados_detalhados || {}
        const calcRes = (fase: any) => {
          if (fase === undefined || fase === null) return '-'
          if (typeof fase !== 'object') return formatNum(fase)
          if (fase.resultado !== undefined) return formatNum(fase.resultado)
          const v1 = Number(fase.v1)
          const v2 = Number(fase.v2)
          if (!isNaN(v1) && !isNaN(v2)) return formatNum(v1 * v2)
          return '-'
        }
        const a = calcRes(d.fase_a)
        const b = calcRes(d.fase_b)
        const c = calcRes(d.fase_c)
        const rVal = calcRes(d.reserva)

        let rIsZero = false
        const rRaw = d.reserva
        if (rRaw === undefined || rRaw === null || rRaw === '') {
          rIsZero = true
        } else if (typeof rRaw !== 'object') {
          const num = typeof rRaw === 'string' ? Number(rRaw.replace(',', '.')) : Number(rRaw)
          rIsZero = isNaN(num) || num === 0
        } else if (
          rRaw.resultado !== undefined &&
          rRaw.resultado !== null &&
          rRaw.resultado !== ''
        ) {
          const num =
            typeof rRaw.resultado === 'string'
              ? Number(String(rRaw.resultado).replace(',', '.'))
              : Number(rRaw.resultado)
          rIsZero = isNaN(num) || num === 0
        } else if (rRaw.resultado === undefined && rRaw.v1 !== undefined && rRaw.v2 !== undefined) {
          const v1 = Number(rRaw.v1)
          const v2 = Number(rRaw.v2)
          rIsZero = isNaN(v1) || isNaN(v2) || v1 * v2 === 0
        } else {
          rIsZero = true
        }

        const items = [`A: ${a}`, `B: ${b}`, `C: ${c}`]
        if (!rIsZero && rVal !== '-') items.push(`R: ${rVal}`)
        return items
      } else if (
        tipoEquipamento === 'Transformador de Potencial' ||
        tipoEquipamento === 'Transformador de Corrente'
      ) {
        const d = t.dados_detalhados?.fases || {}
        const calcRes = (fase: any) => {
          if (fase === undefined || fase === null) return '-'
          if (typeof fase !== 'object') return formatNum(fase)
          if (fase.resultado !== undefined) return formatNum(fase.resultado)
          const v1 = Number(fase.valor1)
          const v2 = Number(fase.valor2)
          if (!isNaN(v1) && !isNaN(v2)) return formatNum(v1 * v2)
          return '-'
        }
        const a = calcRes(d.A)
        const b = calcRes(d.B)
        const c = calcRes(d.C)
        return [`A: ${a}`, `B: ${b}`, `C: ${c}`]
      } else if (tipoEquipamento === 'Disjuntor') {
        const df = t.dados_detalhados?.fechado || {}
        const da = t.dados_detalhados?.aberto || {}
        const formatRes = (row: any) => {
          if (!row) return '-'
          if (row.resultado !== undefined) return formatNum(row.resultado)
          const v1 = Number(row.v1)
          const v2 = Number(row.v2)
          if (!isNaN(v1) && !isNaN(v2)) return formatNum(v1 * v2)
          return '-'
        }
        const f_ab = formatRes(df.ab)
        const f_bc = formatRes(df.bc)
        const f_ca = formatRes(df.ac)
        const f_massa = formatRes(df.abc_massa)
        const a_aa = formatRes(da.aa)
        const a_bb = formatRes(da.bb)
        const a_cc = formatRes(da.cc)
        const fechadoItems = [
          `A x B: ${f_ab}`,
          `B x C: ${f_bc}`,
          `C x A: ${f_ca}`,
          `A, B, C x Massa: ${f_massa}`,
        ]
        const abertoItems = [`A x A: ${a_aa}`, `B x B: ${a_bb}`, `C x C: ${a_cc}`]
        if (subType === 'Fechado') return fechadoItems
        if (subType === 'Aberto') return abertoItems
        return [
          'Fechado:',
          ...fechadoItems.map((i) => `  ${i}`),
          'Aberto:',
          ...abertoItems.map((i) => `  ${i}`),
        ]
      } else if (tipoEquipamento === 'Transformador') {
        const d = t.dados_detalhados || {}
        const m = d.medicoes || d
        const calcRes = (row: any) => {
          if (!row) return '-'
          if (row.resultado !== undefined) return formatNum(row.resultado)
          const v1 = Number(row.v1)
          const v2 = Number(row.v2)
          if (!isNaN(v1) && !isNaN(v2)) return formatNum(v1 * v2)
          return '-'
        }
        return [
          `A/B: ${calcRes(m.alta_baixa)}`,
          `A/M: ${calcRes(m.alta_massa)}`,
          `B/M: ${calcRes(m.baixa_massa)}`,
        ]
      } else {
        const d = t.dados_detalhados || {}
        const ab = formatNum((Number(d.ab?.v1) || 0) * (Number(d.ab?.v2) || 0))
        const bc = formatNum((Number(d.bc?.v1) || 0) * (Number(d.bc?.v2) || 0))
        const ac = formatNum((Number(d.ac?.v1) || 0) * (Number(d.ac?.v2) || 0))
        const abcm = formatNum((Number(d.abc_massa?.v1) || 0) * (Number(d.abc_massa?.v2) || 0))
        return [`A x B: ${ab}`, `B x C: ${bc}`, `C x A: ${ac}`, `A, B, C x Massa: ${abcm}`]
      }
    }
    if (t.tipo_teste === 'Resistências dos Enrolamentos') {
      const ets = t.dados_detalhados?.ets || {}
      const eti = t.dados_detalhados?.eti || {}
      const ets_corr = t.dados_detalhados?.ets_corr
      const eti_corr = t.dados_detalhados?.eti_corr
      const calc = t.dados_detalhados?.resultados_calculados
      const tRef = t.dados_detalhados?.temperatura_referencia || 75
      const formatField = (val: any, unit: string) =>
        val !== undefined && val !== null && val !== ''
          ? `${formatNumberPtBR(val, 2, 2)} ${unit}`
          : '-'
      const f_ets = [
        `H1-H3: ${formatField(ets.h1_h3, 'Ω')}`,
        `H2-H1: ${formatField(ets.h2_h1, 'Ω')}`,
        `H3-H2: ${formatField(ets.h3_h2, 'Ω')}`,
      ]
      const f_eti = [
        `X1-X3: ${formatField(eti.x1_x3, 'mΩ')}`,
        `X2-X1: ${formatField(eti.x2_x1, 'mΩ')}`,
        `X3-X2: ${formatField(eti.x3_x2, 'mΩ')}`,
      ]
      if (calc) {
        if (calc.ets_75 !== null && calc.ets_75 !== undefined)
          f_ets.push(`Média 75ºC: ${formatField(calc.ets_75, 'Ω')}`)
        else if (calc.ets_105 !== null && calc.ets_105 !== undefined)
          f_ets.push(`Média 105ºC: ${formatField(calc.ets_105, 'Ω')}`)
        if (calc.eti_75 !== null && calc.eti_75 !== undefined)
          f_eti.push(`Média 75ºC: ${formatField(calc.eti_75, 'mΩ')}`)
        else if (calc.eti_105 !== null && calc.eti_105 !== undefined)
          f_eti.push(`Média 105ºC: ${formatField(calc.eti_105, 'mΩ')}`)
      } else if (ets_corr || eti_corr) {
        if (ets_corr) {
          f_ets.push(`Corr. ${tRef}ºC:`)
          f_ets.push(`  H1-H3: ${formatField(ets_corr.h1_h3, 'Ω')}`)
          f_ets.push(`  H2-H1: ${formatField(ets_corr.h2_h1, 'Ω')}`)
          f_ets.push(`  H3-H2: ${formatField(ets_corr.h3_h2, 'Ω')}`)
        }
        if (eti_corr) {
          f_eti.push(`Corr. ${tRef}ºC:`)
          f_eti.push(`  X1-X3: ${formatField(eti_corr.x1_x3, 'mΩ')}`)
          f_eti.push(`  X2-X1: ${formatField(eti_corr.x2_x1, 'mΩ')}`)
          f_eti.push(`  X3-X2: ${formatField(eti_corr.x3_x2, 'mΩ')}`)
        }
      }
      if (subType === 'ETS') return f_ets
      if (subType === 'ETI') return f_eti
      return ['ETS:', ...f_ets.map((i) => `  ${i}`), 'ETI:', ...f_eti.map((i) => `  ${i}`)]
    }
    if (t.tipo_teste === 'Resistências dos Contatos') {
      const d = t.dados_detalhados || {}
      return [
        `A: ${formatNum(d.fase_a) ?? '-'}`,
        `B: ${formatNum(d.fase_b) ?? '-'}`,
        `C: ${formatNum(d.fase_c) ?? '-'}`,
      ]
    }
    if (t.tipo_teste === 'Relação de Tensões' && tipoEquipamento === 'Transformador') {
      const d = t.dados_detalhados || {}
      const formatRatio = (val: any) => {
        if (val === undefined || val === null || val === '') return '-'
        const numericVal = typeof val === 'string' ? Number(val.replace(',', '.')) : val
        if (typeof numericVal === 'number' && !isNaN(numericVal)) {
          return formatNumberPtBR(numericVal, 3, 3)
        }
        return val === '-' ? val : String(val)
      }
      return [
        `Posição: ${d.posicao || '-'}`,
        `H1H3/X0X1: ${formatRatio(d.h1h3_x0x1)}`,
        `H2H1/X0X2: ${formatRatio(d.h2h1_x0x2)}`,
        `H3H2/X0X3: ${formatRatio(d.h3h2_x0x3)}`,
      ]
    }
    return [`${formatNum(t.valor_teste)}`]
  }

  return (
    <div className="bg-slate-200 print:bg-white min-h-screen text-black font-sans pb-12 print:pb-0">
      <style type="text/css">
        {`
          @media print {
            @page {
              size: A4;
              margin: 0;
            }
            body {
              -webkit-print-color-adjust: exact;
              print-color-adjust: exact;
              background-color: white !important;
            }
            .avoid-break {
              page-break-inside: avoid;
              break-inside: avoid;
            }
          }
        `}
      </style>
      {/* Action Bar - Hidden on print */}
      <div className="print:hidden bg-white p-4 flex justify-between items-center fixed top-0 w-full shadow-md z-50 border-b border-slate-200">
        <Button variant="outline" onClick={() => navigate(-1)}>
          <ArrowLeft className="mr-2 h-4 w-4" /> Voltar
        </Button>
        <Button
          onClick={() => window.print()}
          className="bg-blue-700 hover:bg-blue-800 text-white shadow-sm"
        >
          <Printer className="mr-2 h-4 w-4" /> Imprimir / PDF
        </Button>
      </div>

      {/* Watermark - Fixed to appear on all pages */}
      <div className="fixed inset-0 z-0 flex items-center justify-center pointer-events-none opacity-[0.06] overflow-hidden">
        <img
          src={logoImg}
          alt="Watermark"
          className="w-[95vw] h-[95vh] print:w-[205mm] print:h-[290mm] object-contain -rotate-45"
        />
      </div>

      <div className="w-full max-w-[210mm] mx-auto bg-white print:bg-transparent shadow-xl print:shadow-none mt-24 print:mt-0 relative z-10 print:z-auto">
        {/* Cover Page */}
        <div
          className="w-full h-[297mm] flex flex-col justify-center items-center print:max-w-none mb-8 print:mb-0 overflow-hidden box-border px-10 pt-10 pb-[120px] relative print:break-after-page"
          style={{ pageBreakAfter: 'always', breakAfter: 'page' }}
        >
          {/* Solid White Background to cover watermark on cover page */}
          <div className="absolute inset-0 bg-white z-10 print:bg-white pointer-events-none"></div>

          {/* Background Circuit Pattern (Top Fade-out) */}
          <div
            className="absolute inset-0 z-10 opacity-20 pointer-events-none"
            style={{
              backgroundImage:
                "url(\"data:image/svg+xml,%3Csvg width='100' height='100' xmlns='http://www.w3.org/2000/svg'%3E%3Cg stroke='%23cbd5e1' stroke-width='1.5' fill='none' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M10,10 l20,0 l10,10 l0,20 l10,10 l20,0' /%3E%3Cpath d='M90,10 l-20,0 l-10,10 l0,20 l-10,10 l-20,0' /%3E%3Cpath d='M10,90 l20,0 l10,-10 l0,-20 l10,-10 l20,0' /%3E%3Cpath d='M90,90 l-20,0 l-10,-10 l0,-20 l-10,-10 l-20,0' /%3E%3Cpath d='M50,10 l0,15 l15,15' /%3E%3Cpath d='M50,90 l0,-15 l-15,-15' /%3E%3Cpath d='M10,50 l15,0 l15,15' /%3E%3Cpath d='M90,50 l-15,0 l-15,-15' /%3E%3C/g%3E%3Cg fill='%2394a3b8'%3E%3Ccircle cx='10' cy='10' r='2.5' /%3E%3Ccircle cx='90' cy='10' r='2.5' /%3E%3Ccircle cx='10' cy='90' r='2.5' /%3E%3Ccircle cx='90' cy='90' r='2.5' /%3E%3Ccircle cx='70' cy='50' r='3' fill='white' stroke='%23cbd5e1' stroke-width='1.5'/%3E%3Ccircle cx='30' cy='50' r='3' fill='white' stroke='%23cbd5e1' stroke-width='1.5'/%3E%3Ccircle cx='50' cy='30' r='3' fill='white' stroke='%23cbd5e1' stroke-width='1.5'/%3E%3Ccircle cx='50' cy='70' r='3' fill='white' stroke='%23cbd5e1' stroke-width='1.5'/%3E%3Ccircle cx='10' cy='50' r='2' /%3E%3Ccircle cx='90' cy='50' r='2' /%3E%3Ccircle cx='50' cy='10' r='2' /%3E%3Ccircle cx='50' cy='90' r='2' /%3E%3C/g%3E%3C/svg%3E\")",
              WebkitMaskImage: 'linear-gradient(to bottom, black 0%, transparent 35%)',
              maskImage: 'linear-gradient(to bottom, black 0%, transparent 35%)',
            }}
          ></div>

          {/* Background Circuit Pattern (Bottom Fade-in) */}
          <div
            className="absolute inset-0 z-10 opacity-20 pointer-events-none"
            style={{
              backgroundImage:
                "url(\"data:image/svg+xml,%3Csvg width='100' height='100' xmlns='http://www.w3.org/2000/svg'%3E%3Cg stroke='%23cbd5e1' stroke-width='1.5' fill='none' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M10,10 l20,0 l10,10 l0,20 l10,10 l20,0' /%3E%3Cpath d='M90,10 l-20,0 l-10,10 l0,20 l-10,10 l-20,0' /%3E%3Cpath d='M10,90 l20,0 l10,-10 l0,-20 l10,-10 l20,0' /%3E%3Cpath d='M90,90 l-20,0 l-10,-10 l0,-20 l-10,-10 l-20,0' /%3E%3Cpath d='M50,10 l0,15 l15,15' /%3E%3Cpath d='M50,90 l0,-15 l-15,-15' /%3E%3Cpath d='M10,50 l15,0 l15,15' /%3E%3Cpath d='M90,50 l-15,0 l-15,-15' /%3E%3C/g%3E%3Cg fill='%2394a3b8'%3E%3Ccircle cx='10' cy='10' r='2.5' /%3E%3Ccircle cx='90' cy='10' r='2.5' /%3E%3Ccircle cx='10' cy='90' r='2.5' /%3E%3Ccircle cx='90' cy='90' r='2.5' /%3E%3Ccircle cx='70' cy='50' r='3' fill='white' stroke='%23cbd5e1' stroke-width='1.5'/%3E%3Ccircle cx='30' cy='50' r='3' fill='white' stroke='%23cbd5e1' stroke-width='1.5'/%3E%3Ccircle cx='50' cy='30' r='3' fill='white' stroke='%23cbd5e1' stroke-width='1.5'/%3E%3Ccircle cx='50' cy='70' r='3' fill='white' stroke='%23cbd5e1' stroke-width='1.5'/%3E%3Ccircle cx='10' cy='50' r='2' /%3E%3Ccircle cx='90' cy='50' r='2' /%3E%3Ccircle cx='50' cy='10' r='2' /%3E%3Ccircle cx='50' cy='90' r='2' /%3E%3C/g%3E%3C/svg%3E\")",
              WebkitMaskImage: 'linear-gradient(to top, black 0%, transparent 35%)',
              maskImage: 'linear-gradient(to top, black 0%, transparent 35%)',
            }}
          ></div>

          {/* Lateral Frame / Brand Colors */}
          <div className="absolute left-0 top-0 bottom-0 w-4 bg-blue-900 z-40 print:z-[60]"></div>
          <div className="absolute left-4 top-0 bottom-0 w-1 bg-amber-500 z-40 print:z-[60]"></div>

          <div className="flex flex-col items-center justify-center w-full max-w-2xl text-center space-y-12 z-20 relative text-[16px]">
            <div className="flex flex-col items-center justify-center w-full mb-6">
              <img
                src={logoImg}
                alt="Eletroteste Logo"
                className="max-h-24 w-auto object-contain block mb-1.5"
              />
              <span className="text-[14px] font-bold text-black leading-none">- Desde 1990 -</span>
            </div>

            <div className="flex flex-col items-center justify-center space-y-4 px-4">
              <Cpu className="w-10 h-10 text-blue-900 stroke-[1.5]" />
              <h1 className="text-[18px] font-bold text-slate-900 uppercase leading-snug tracking-tight text-center">
                {renderLaudoTitle(report.tipo_laudo)}
              </h1>
            </div>

            <div className="w-32 h-1.5 bg-blue-900 my-8 rounded-full"></div>

            <div className="w-full text-center space-y-6 mt-10">
              <div>
                <p className="text-[12px] font-medium text-slate-400 uppercase tracking-widest mb-2 leading-none">
                  Cliente
                </p>
                <p className="text-[14px] font-semibold text-slate-800 leading-none">
                  {cliente.nome_empresa || 'N/A'}
                </p>
              </div>
              {report.obra && (
                <div>
                  <p className="text-[12px] font-medium text-slate-400 uppercase tracking-widest mb-2 leading-none">
                    Obra
                  </p>
                  <p className="text-[14px] font-semibold text-slate-800 leading-none">
                    {report.obra}
                  </p>
                </div>
              )}
              <div>
                <p className="text-[12px] font-medium text-slate-400 uppercase tracking-widest mb-2 leading-none">
                  Relatório Nº
                </p>
                <p className="text-[14px] font-normal text-black leading-none">
                  {report.numero_relatorio}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Document Container */}
        <div className="px-8 pb-8 text-[12px] print:max-w-none print:pt-0 print:px-12 print:pb-[100px] font-sans bg-white print:bg-transparent relative z-10">
          <table className="w-full">
            <thead className="table-header-group">
              <tr>
                <td>
                  {/* Technical Header (Carimbo) */}
                  <div className="print:mt-8 border-t-[6px] border-blue-900 pb-2 mb-6">
                    <table className="w-full border-collapse border border-slate-800 mt-2 bg-white print:bg-white/80">
                      <tbody>
                        <tr>
                          <td className="border border-slate-800 w-[25%] p-3 align-middle text-center">
                            <div className="flex flex-col items-center justify-center h-full min-h-[4rem]">
                              <img
                                src={logoImg}
                                alt="Eletroteste Logo"
                                className="max-h-12 w-auto object-contain block mb-0.5"
                              />
                              <span className="text-[10px] font-bold text-black leading-none">
                                - Desde 1990 -
                              </span>
                            </div>
                          </td>
                          <td className="border border-slate-800 w-[50%] p-3 text-center align-middle">
                            <div className="font-semibold text-[12px] text-slate-900 uppercase tracking-tight leading-snug">
                              {renderLaudoTitle(report.tipo_laudo)}
                            </div>
                            <div className="text-[10px] text-slate-600 mt-1.5 font-medium">
                              Normas de Referência: NBR 14039 / NBR 5410
                            </div>
                          </td>
                          <td className="border border-slate-800 w-[25%] p-3 align-middle text-slate-800 text-center bg-slate-50">
                            <strong className="text-slate-500 block text-[12px] uppercase tracking-widest mb-1 font-medium">
                              Relatório Nº
                            </strong>
                            <span className="text-[14px] text-black font-normal leading-none">
                              {report.numero_relatorio}
                            </span>
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </td>
              </tr>
            </thead>
            <tbody className="table-row-group">
              <tr>
                <td>
                  {/* Client and Report Info */}
                  <div className="mb-4 avoid-break text-[12px]">
                    <div className="bg-slate-800 text-white p-1.5 font-medium mb-1.5 uppercase text-[13px] tracking-wider">
                      Dados do Cliente e Relatório
                    </div>
                    <table className="w-full border-collapse border border-slate-300">
                      <tbody>
                        <tr>
                          <td className="border border-slate-300 p-2 font-medium w-1/4 bg-slate-100 text-slate-700">
                            Empresa
                          </td>
                          <td className="border border-slate-300 p-2 w-3/4 font-semibold text-slate-900">
                            {cliente.nome_empresa || '-'}
                          </td>
                        </tr>
                        <tr>
                          <td className="border border-slate-300 p-2 font-medium bg-slate-100 text-slate-700">
                            CNPJ
                          </td>
                          <td className="border border-slate-300 p-2 text-slate-900">
                            {cliente.cnpj || '-'}
                          </td>
                        </tr>
                        <tr>
                          <td className="border border-slate-300 p-2 font-medium bg-slate-100 text-slate-700">
                            Endereço
                          </td>
                          <td className="border border-slate-300 p-2 text-slate-900">
                            {cliente.endereco || '-'}
                          </td>
                        </tr>
                        <tr>
                          <td className="border border-slate-300 p-2 font-medium bg-slate-100 text-slate-700">
                            Obra
                          </td>
                          <td className="border border-slate-300 p-2 text-slate-900">
                            {report.obra || '-'}
                          </td>
                        </tr>
                        <tr>
                          <td className="border border-slate-300 p-2 font-medium bg-slate-100 text-slate-700">
                            Nº Relatório
                          </td>
                          <td className="border border-slate-300 p-2 font-normal text-black">
                            {report.numero_relatorio || '-'}
                          </td>
                        </tr>
                        <tr>
                          <td className="border border-slate-300 p-2 font-medium bg-slate-100 text-slate-700">
                            Nº Proposta
                          </td>
                          <td className="border border-slate-300 p-2 text-slate-900">
                            {report.numero_proposta || '-'}
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>

                  {/* Execution Info */}
                  <div
                    className={`mb-4 text-[12px] ${!report.observacoes ? 'print:break-after-page' : ''}`}
                    style={
                      !report.observacoes ? { pageBreakAfter: 'always', breakAfter: 'page' } : {}
                    }
                  >
                    <div className="bg-slate-800 text-white p-1.5 font-medium mb-1.5 uppercase text-[13px] tracking-wider avoid-break">
                      Dados da Execução
                    </div>
                    <table className="w-full border-collapse border border-slate-300">
                      <tbody>
                        <tr>
                          <td className="border border-slate-300 p-2 font-medium w-1/4 bg-slate-100 text-slate-700">
                            Data Início
                          </td>
                          <td className="border border-slate-300 p-2 w-1/4 text-slate-900">
                            {formatDate(report.data_execucao)}
                          </td>
                          <td className="border border-slate-300 p-2 font-medium w-1/4 bg-slate-100 text-slate-700">
                            Data Fim
                          </td>
                          <td className="border border-slate-300 p-2 w-1/4 text-slate-900">
                            {formatDate(report.data_fim)}
                          </td>
                        </tr>
                        <tr>
                          <td className="border border-slate-300 p-2 font-medium bg-slate-100 text-slate-700">
                            Próxima Manutenção
                          </td>
                          <td className="border border-slate-300 p-2 text-slate-900">
                            {formatDate(report.proxima_manutencao)}
                          </td>
                          <td className="border border-slate-300 p-2 font-medium bg-slate-100 text-slate-700">
                            Executor Responsável
                          </td>
                          <td className="border border-slate-300 p-2 font-semibold text-slate-900">
                            {report.responsavel_tecnico || '-'}
                          </td>
                        </tr>
                        <tr>
                          <td className="border border-slate-300 p-2 font-medium bg-slate-100 text-slate-700">
                            Acompanhante
                          </td>
                          <td className="border border-slate-300 p-2 text-slate-900">
                            {report.acompanhante || '-'}
                          </td>
                          <td className="border border-slate-300 p-2 font-medium bg-slate-100 text-slate-700">
                            Aprovador do Relatório
                          </td>
                          <td className="border border-slate-300 p-2 text-slate-900">
                            {report.aprovador_relatorio || '-'}
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>

                  {/* Conclusion / Observations */}
                  {report.observacoes && (
                    <div
                      className="mb-4 text-[12px] print:break-after-page"
                      style={{ pageBreakAfter: 'always', breakAfter: 'page' }}
                    >
                      <div className="bg-slate-800 text-white p-1.5 font-medium mb-1.5 uppercase text-[13px] tracking-wider text-left avoid-break">
                        Observações
                      </div>
                      <table className="w-full border-collapse border border-slate-300">
                        <tbody>
                          <tr>
                            <td className="border border-slate-300 p-2 text-slate-900 align-top">
                              <p className="whitespace-pre-wrap leading-relaxed font-normal">
                                {report.observacoes}
                              </p>
                            </td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  )}

                  {/* Equipment Index */}
                  {equipments.length > 0 && (
                    <div className="mb-4 text-[12px]">
                      <div className="bg-slate-800 text-white p-1.5 font-medium mb-1.5 uppercase text-[13px] tracking-wider avoid-break">
                        Índice de Equipamentos Inspecionados
                      </div>
                      <p className="text-[11px] text-slate-500 italic mb-4">
                        Nota: Este índice é interativo. Clique no equipamento ou status para ser
                        direcionado automaticamente aos detalhes técnicos.
                      </p>

                      {sortSubstations(
                        Array.from(
                          new Set(
                            equipments.map((eq: any) => eq.dados_tecnicos?.subestacao || 'Geral'),
                          ),
                        ),
                        equipments,
                      ).map((sub) => {
                        const subEqs = equipments.filter(
                          (eq: any) => (eq.dados_tecnicos?.subestacao || 'Geral') === sub,
                        )
                        return (
                          <div key={String(sub)} className="mb-4 avoid-break">
                            <h3 className="font-semibold text-slate-800 text-[13px] uppercase mb-1.5 border-b-2 border-blue-900 inline-block pb-0.5">
                              Subestação: {String(sub)}
                            </h3>
                            <table className="w-full table-fixed border-collapse border border-slate-300 text-[11px]">
                              <colgroup>
                                <col className="w-[6%]" />
                                <col className="w-[28%]" />
                                <col className="w-[22%]" />
                                <col className="w-[26%]" />
                                <col className="w-[18%]" />
                              </colgroup>
                              <thead className="bg-slate-100">
                                <tr>
                                  <th className="border border-slate-300 p-0 text-center font-semibold text-slate-700 w-[6%]">
                                    <div className="p-1">#</div>
                                  </th>
                                  <th className="border border-slate-300 p-0 text-left font-semibold text-slate-700 w-[28%]">
                                    <div className="p-1">Equipamento</div>
                                  </th>
                                  <th className="border border-slate-300 p-0 text-left font-semibold text-slate-700 w-[22%]">
                                    <div className="p-1">Circuito</div>
                                  </th>
                                  <th className="border border-slate-300 p-0 text-left font-semibold text-slate-700 w-[26%]">
                                    <div className="p-1">Identificação / Série</div>
                                  </th>
                                  <th className="border border-slate-300 p-0 text-center font-semibold text-slate-700 w-[18%]">
                                    <div className="p-1">Status</div>
                                  </th>
                                </tr>
                              </thead>
                              <tbody>
                                {subEqs.map((eq: any) => {
                                  const globalIndex =
                                    equipments.findIndex((e: any) => e.id === eq.id) + 1
                                  const numStr =
                                    eq.dados_tecnicos?.numero ||
                                    eq.dados_tecnicos?.identificacao ||
                                    eq.dados_tecnicos?.numero_serie ||
                                    eq.dados_tecnicos?.serie ||
                                    eq.dados_tecnicos?.numero_tag ||
                                    '-'
                                  const circuitoStr = eq.dados_tecnicos?.circuito || '-'
                                  const status = eq.parecer?.parecer || '-'

                                  const statusColor =
                                    status === 'Conforme'
                                      ? 'text-green-700 bg-green-50'
                                      : status === 'Não Conforme'
                                        ? 'text-red-700 bg-red-50'
                                        : status === 'Possui Ressalvas'
                                          ? 'text-amber-700 bg-amber-50'
                                          : ''

                                  return (
                                    <tr key={eq.id} className="hover:bg-slate-50 transition-colors">
                                      <td className="border border-slate-300 p-0 text-center font-medium truncate">
                                        <a
                                          href={`#equipamento-${eq.id}`}
                                          className="block p-1.5 text-inherit no-underline truncate"
                                        >
                                          {eq.ordem || globalIndex}
                                        </a>
                                      </td>
                                      <td className="border border-slate-300 p-0 font-semibold text-slate-800 break-words">
                                        <a
                                          href={`#equipamento-${eq.id}`}
                                          className="block p-1.5 text-inherit no-underline break-words"
                                        >
                                          {eq.tipo_equipamento}
                                        </a>
                                      </td>
                                      <td className="border border-slate-300 p-0 break-words">
                                        <a
                                          href={`#equipamento-${eq.id}`}
                                          className="block p-1.5 text-inherit no-underline break-words"
                                        >
                                          {circuitoStr}
                                        </a>
                                      </td>
                                      <td className="border border-slate-300 p-0 break-words">
                                        <a
                                          href={`#equipamento-${eq.id}`}
                                          className="block p-1.5 text-inherit no-underline break-words"
                                        >
                                          {numStr}
                                        </a>
                                      </td>
                                      <td
                                        className={`border border-slate-300 p-0 text-center font-semibold uppercase text-[10px] tracking-wider break-words ${statusColor}`}
                                      >
                                        <a
                                          href={`#equipamento-${eq.id}`}
                                          className="block p-1.5 text-inherit no-underline break-words"
                                        >
                                          {status}
                                        </a>
                                      </td>
                                    </tr>
                                  )
                                })}
                              </tbody>
                            </table>
                          </div>
                        )
                      })}
                    </div>
                  )}
                </td>
              </tr>

              {/* Equipments Body */}
              {equipments.map((eq: any, i: number) => {
                const containerSpace = 'space-y-1.5'
                const sectionMargin = 'mt-2'
                const textSize = 'text-[11px]'
                const tablePadding = 'p-1'
                const displayIndex = eq.ordem || i + 1

                return (
                  <tr
                    key={eq.id}
                    id={`equipamento-${eq.id}`}
                    className="print:break-before-page"
                    style={{ breakBefore: 'page', pageBreakBefore: 'always' }}
                  >
                    <td>
                      <div className="mb-2 border border-slate-400 bg-white print:bg-transparent text-[11px]">
                        <div className="bg-slate-200 print:bg-slate-200/90 text-slate-900 p-1.5 font-semibold text-[13px] border-b border-slate-400 uppercase tracking-wide">
                          {displayIndex}. EQUIPAMENTO: {eq.tipo_equipamento}
                        </div>

                        <div className={`p-3 ${containerSpace}`}>
                          {/* Technical Data */}
                          {eq.dados_tecnicos && Object.keys(eq.dados_tecnicos).length > 0 && (
                            <div>
                              <div className="font-semibold text-slate-800 mb-1.5 border-b border-slate-200 pb-0.5 text-[13px] uppercase tracking-wider">
                                Características Técnicas
                              </div>
                              <div className={`grid grid-cols-3 gap-x-4 gap-y-1`}>
                                {(() => {
                                  const fields = getEquipmentFields(eq.tipo_equipamento)
                                  const mappedKeys = new Set<string>()

                                  const orderedData = fields
                                    .filter((f) => {
                                      if (f.hideInPrint) return false
                                      if (f.dependsOn) {
                                        const depVal = eq.dados_tecnicos[f.dependsOn.field]
                                        if (depVal !== f.dependsOn.value) return false
                                      }
                                      const val = eq.dados_tecnicos[f.name]
                                      return val !== undefined && val !== null && val !== ''
                                    })
                                    .map((f) => {
                                      mappedKeys.add(f.name)
                                      return {
                                        key: f.name,
                                        label: f.label,
                                        value: eq.dados_tecnicos[f.name],
                                      }
                                    })

                                  // Mark all fields in the template as known so unmappedData doesn't pick up hidden fields
                                  fields.forEach((f) => mappedKeys.add(f.name))

                                  const unmappedData = Object.entries(eq.dados_tecnicos)
                                    .filter(
                                      ([k, val]) =>
                                        !mappedKeys.has(k) &&
                                        val !== undefined &&
                                        val !== null &&
                                        val !== '',
                                    )
                                    .map(([k, val]) => ({
                                      key: k,
                                      label: getLabel(k, eq.tipo_equipamento),
                                      value: val,
                                    }))

                                  const allData = [...orderedData, ...unmappedData]

                                  if (allData.length === 0) {
                                    return (
                                      <div className="text-[12px] text-slate-500 italic col-span-3">
                                        Nenhuma característica preenchida.
                                      </div>
                                    )
                                  }

                                  return allData.map(({ key, label, value }) => (
                                    <div
                                      key={key}
                                      className={`flex items-baseline ${textSize} border-b border-slate-100 pb-1`}
                                    >
                                      <span className="font-medium text-slate-600 whitespace-nowrap pr-2 leading-tight">
                                        {label}:
                                      </span>
                                      <span className="text-slate-900 break-words leading-tight">
                                        {typeof value === 'boolean'
                                          ? value
                                            ? 'Sim'
                                            : 'Não'
                                          : eq.tipo_equipamento === 'Transformador' &&
                                              key === 'impedancia'
                                            ? formatNumberPtBR(value, 2, 2) || String(value)
                                            : key.startsWith('temporizacao_')
                                              ? formatNumberPtBR(value, 1, 1) || String(value)
                                              : key.startsWith('corrente_ajuste_')
                                                ? formatNumberPtBR(value, 0, 0) || String(value)
                                                : typeof value === 'number'
                                                  ? formatNumberPtBR(value)
                                                  : String(value)}
                                      </span>
                                    </div>
                                  ))
                                })()}
                              </div>
                            </div>
                          )}

                          {/* Tests */}
                          {eq.testes && eq.testes.length > 0 && (
                            <div className={sectionMargin}>
                              <div className="font-semibold text-slate-800 mb-1.5 border-b border-slate-200 pb-0.5 text-[13px] uppercase tracking-wider">
                                Resultados dos Testes
                              </div>
                              <div className="border border-slate-200 rounded overflow-hidden">
                                <table className={`w-full ${textSize} border-collapse`}>
                                  <thead className="bg-slate-50 border-b border-slate-200">
                                    <tr>
                                      <th
                                        className={`${tablePadding} text-left text-slate-700 font-medium w-[15%] border-r border-slate-200 whitespace-nowrap`}
                                      >
                                        Data
                                      </th>
                                      <th
                                        className={`${tablePadding} text-left text-slate-700 font-medium w-[30%] border-r border-slate-200 whitespace-nowrap`}
                                      >
                                        Teste Realizado
                                      </th>
                                      <th
                                        className={`${tablePadding} text-left text-slate-700 font-medium w-[55%]`}
                                      >
                                        Resultados
                                      </th>
                                    </tr>
                                  </thead>
                                  <tbody>
                                    {eq.testes.map((t: any, index: number) => {
                                      const resultsArray = formatTestValue(t, eq.tipo_equipamento)
                                      const hasObservacao = !!t.observacoes

                                      return (
                                        <Fragment key={t.id}>
                                          <tr
                                            className={`avoid-break ${index > 0 ? 'border-t border-slate-200' : ''}`}
                                          >
                                            <td
                                              className={`${tablePadding} align-top border-r border-slate-200 font-medium whitespace-nowrap text-slate-900`}
                                            >
                                              {formatDate(t.data_teste)}
                                            </td>
                                            <td
                                              className={`${tablePadding} align-top border-r border-slate-200 whitespace-nowrap text-slate-900`}
                                            >
                                              {t.tipo_teste}
                                            </td>
                                            <td
                                              className={`${tablePadding} align-top text-blue-900 font-semibold whitespace-pre-wrap`}
                                            >
                                              {resultsArray.map((line, lineIdx) => (
                                                <span key={lineIdx} className="block leading-tight">
                                                  {line}
                                                </span>
                                              ))}
                                            </td>
                                          </tr>
                                          <tr className="avoid-break bg-slate-50/50 border-t border-slate-200">
                                            <td
                                              colSpan={3}
                                              className={`px-1.5 py-1 text-slate-600`}
                                            >
                                              <span className="font-medium">
                                                Equipamento Utilizado:
                                              </span>{' '}
                                              {t.equipamento_utilizado}
                                            </td>
                                          </tr>
                                          {hasObservacao && (
                                            <tr className="avoid-break bg-yellow-50/50 border-t border-slate-200">
                                              <td
                                                colSpan={3}
                                                className={`px-1.5 py-1 text-slate-700 italic`}
                                              >
                                                <span className="font-medium not-italic">
                                                  Observações:
                                                </span>{' '}
                                                <span className="whitespace-pre-wrap">
                                                  {t.observacoes}
                                                </span>
                                              </td>
                                            </tr>
                                          )}
                                        </Fragment>
                                      )
                                    })}
                                  </tbody>
                                </table>
                              </div>
                            </div>
                          )}

                          {/* Technical Opinion */}
                          {eq.parecer && (
                            <div className={sectionMargin}>
                              <div className="font-semibold text-slate-800 mb-1.5 border-b border-slate-200 pb-0.5 text-[13px] uppercase tracking-wider">
                                Parecer Técnico Específico
                              </div>
                              <div
                                className={`border-l-4 border-slate-400 pl-3 py-1 bg-slate-50 space-y-1`}
                              >
                                <div className={`flex items-center gap-2 mb-0.5 ${textSize}`}>
                                  <span className="font-medium text-slate-700">Status:</span>
                                  <span
                                    className={`font-semibold uppercase px-2 py-0.5 rounded ${textSize} ${
                                      eq.parecer.parecer === 'Conforme'
                                        ? 'bg-green-100 text-green-800'
                                        : eq.parecer.parecer === 'Não Conforme'
                                          ? 'bg-red-100 text-red-800'
                                          : 'bg-amber-100 text-amber-800'
                                    }`}
                                  >
                                    {eq.parecer.parecer}
                                  </span>
                                </div>
                                {eq.parecer.justificativa_mudanca && (
                                  <div className={textSize}>
                                    <span className="font-medium text-slate-700 block mb-0.5">
                                      Justificativa da Mudança:
                                    </span>
                                    <span
                                      className={`text-slate-900 block bg-white print:bg-transparent p-1.5 border border-slate-200 rounded`}
                                    >
                                      {eq.parecer.justificativa_mudanca}
                                    </span>
                                  </div>
                                )}
                                {eq.parecer.observacoes && (
                                  <div className={textSize}>
                                    <span className="font-medium text-slate-700 block mb-0.5">
                                      Observações:
                                    </span>
                                    <span
                                      className={`text-slate-900 block whitespace-pre-wrap bg-white print:bg-transparent p-1.5 border border-slate-200 rounded`}
                                    >
                                      {eq.parecer.observacoes}
                                    </span>
                                  </div>
                                )}
                              </div>
                            </div>
                          )}

                          {/* Photos */}
                          {eq.fotos && eq.fotos.length > 0 && (
                            <div className={`avoid-break ${sectionMargin}`}>
                              <div className="font-semibold text-slate-800 mb-1.5 border-b border-slate-200 pb-0.5 text-[13px] uppercase tracking-wider">
                                REGISTRO FOTOGRÁFICO
                              </div>
                              <div className="grid grid-cols-2 gap-2">
                                {eq.fotos.map((foto: string) => (
                                  <img
                                    key={foto}
                                    src={pb.files.getURL(eq, foto, { thumb: '800x0' })}
                                    alt="Equipamento"
                                    className="w-full h-48 object-contain border border-slate-300 rounded shadow-sm avoid-break bg-slate-50 p-1"
                                  />
                                ))}
                              </div>
                              <p className="mt-2 text-[10px] text-slate-600 italic text-center w-full block">
                                Detalhe do(s) equipamento(s) durante a execução da(s) atividade(s)
                                técnica(s).
                              </p>
                            </div>
                          )}

                          {eq.tipo_equipamento === 'Transformador' &&
                            eq.dados_tecnicos?.analise_de_oleo === 'Sim' && (
                              <div className={`avoid-break ${sectionMargin}`}>
                                <div className="font-semibold text-slate-800 mb-1.5 border-b border-slate-200 pb-0.5 text-[13px] uppercase tracking-wider">
                                  ANÁLISE DE ÓLEO
                                </div>
                                <div className="border-l-4 border-slate-400 pl-3 py-1.5 bg-slate-50">
                                  <span
                                    className={`text-slate-800 ${textSize} font-medium leading-relaxed`}
                                  >
                                    As análises de óleo correspondentes a este transformador foram
                                    realizadas e os respectivos laudos encontram-se anexados ao
                                    final deste documento técnico.
                                  </span>
                                </div>
                              </div>
                            )}
                        </div>
                      </div>
                    </td>
                  </tr>
                )
              })}

              <tr>
                <td
                  className="print:break-before-page"
                  style={{ breakBefore: 'page', pageBreakBefore: 'always' }}
                >
                  {/* Signature Section */}
                  <div
                    className="mb-4 text-[12px] print:break-before-page"
                    style={{ breakBefore: 'page', pageBreakBefore: 'always' }}
                  >
                    <div className="bg-slate-800 text-white p-1.5 font-bold mb-1.5 uppercase text-[13px] tracking-wider avoid-break">
                      ASSINATURA
                    </div>
                    <div className="mt-20 pt-4 pb-4 flex items-center justify-around avoid-break px-8 print:px-0 gap-8">
                      <div className="w-1/2 text-center text-[12px] flex flex-col items-center">
                        <div className="w-full border-t border-black pt-3 font-semibold text-slate-900">
                          {report.responsavel_tecnico || '-'}
                        </div>
                        <div className="text-slate-600 mt-1 font-medium text-[10px]">
                          Executor Responsável
                        </div>
                        <div className="text-slate-500 mt-0.5 font-medium text-[9px]">
                          ELETROTESTE MANUTENÇÕES ELÉTRICAS LTDA
                        </div>
                      </div>
                      <div className="w-1/2 text-center text-[12px] flex flex-col items-center">
                        <div className="w-full border-t border-black pt-3 font-semibold text-slate-900">
                          {report.aprovador_relatorio || '-'}
                        </div>
                        <div className="text-slate-600 mt-1 font-medium text-[10px]">
                          Aprovador do Relatório
                        </div>
                        <div className="text-slate-500 mt-0.5 font-medium text-[9px]">
                          ELETROTESTE MANUTENÇÕES ELÉTRICAS LTDA
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Attachments Section */}
                  <div className="mb-4 text-[12px] mt-8">
                    <div className="bg-slate-800 text-white p-1.5 font-bold mb-4 uppercase text-[13px] tracking-wider avoid-break">
                      ANEXOS
                    </div>
                    <div className="avoid-break border border-slate-300 rounded p-6 bg-slate-50 flex items-center justify-center text-center">
                      <span className="text-slate-700 font-medium">
                        Os documentos complementares e certificados correspondentes a este relatório
                        técnico encontram-se anexados nas páginas subsequentes para consulta e
                        conferência.
                      </span>
                    </div>
                  </div>
                </td>
              </tr>
            </tbody>
            <tfoot className="table-footer-group">
              <tr>
                <td>
                  {/* Corporate Standardized Footer - Screen only */}
                  <div className="print:hidden mt-8 border-t-2 border-slate-800 pt-4 pb-4 text-[11px] text-slate-600 bg-white leading-relaxed relative">
                    <div className="flex justify-between items-center w-full">
                      <div className="flex items-center gap-4">
                        <div className="flex flex-col items-center shrink-0">
                          <QRCode
                            text={`https://mp-eletroteste.goskip.app/validar/${report.id}`}
                            size={48}
                            className="w-12 h-12"
                          />
                          <span className="text-[6px] text-slate-600 mt-0.5 font-bold uppercase tracking-wider text-center leading-none">
                            Autenticidade
                          </span>
                        </div>
                        <div className="flex flex-col gap-1 text-left">
                          <span>
                            <strong className="font-semibold">CNPJ:</strong> 64.941.818/0001-91
                            &nbsp;|&nbsp; <strong className="font-semibold">IE:</strong>{' '}
                            748.001.165.111 &nbsp;|&nbsp;{' '}
                            <strong className="font-semibold">IM:</strong> 688
                          </span>
                          <span>Rua Andradina, 262 - Remanso Campineiro - Hortolândia - SP</span>
                        </div>
                      </div>
                      <div className="flex flex-col gap-1 text-right">
                        <span>
                          <strong className="font-semibold">Tels:</strong> (19) 3865-2942 /
                          3865-1261 &nbsp;|&nbsp;{' '}
                          <strong className="font-semibold">WhatsApp:</strong> (19) 9 7143-3853
                        </span>
                        <span>
                          <strong className="font-semibold">Site:</strong> www.eletroteste.com
                          &nbsp;|&nbsp; <strong className="font-semibold">E-mail:</strong>{' '}
                          eletroteste@eletroteste.com
                        </span>
                      </div>
                    </div>
                  </div>
                  {/* Spacer for print to prevent overlap with fixed footer on every table page */}
                  <div className="hidden print:block h-[90px] w-full"></div>
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
        {report.anexos && report.anexos.length > 0 && (
          <ReportAnexoPages anexos={report.anexos} record={report} onReady={triggerPrint} />
        )}
      </div>

      {/* Fixed Footer - Print Only */}
      <div className="hidden print:flex fixed bottom-0 left-0 w-full justify-center bg-transparent z-50 print:pb-0">
        <div className="w-full max-w-[210mm] px-12 bg-white print:bg-white/90">
          <div className="border-t-2 border-slate-800 pt-3 pb-4 text-[10px] text-slate-600 leading-relaxed bg-transparent relative">
            <div className="flex justify-between items-center w-full">
              <div className="flex items-center gap-4">
                <div className="flex flex-col items-center shrink-0">
                  <QRCode
                    text={`https://mp-eletroteste.goskip.app/validar/${report.id}`}
                    size={48}
                    className="w-12 h-12"
                  />
                  <span className="text-[6px] text-slate-600 mt-0.5 font-bold uppercase tracking-wider text-center leading-none">
                    Autenticidade
                  </span>
                </div>
                <div className="flex flex-col gap-0.5 text-left">
                  <span>
                    <strong className="font-semibold">CNPJ:</strong> 64.941.818/0001-91
                    &nbsp;|&nbsp; <strong className="font-semibold">IE:</strong> 748.001.165.111
                    &nbsp;|&nbsp; <strong className="font-semibold">IM:</strong> 688
                  </span>
                  <span>Rua Andradina, 262 - Remanso Campineiro - Hortolândia - SP</span>
                </div>
              </div>

              <div className="flex flex-col gap-0.5 text-right">
                <span>
                  <strong className="font-semibold">Tels:</strong> (19) 3865-2942 / 3865-1261
                  &nbsp;|&nbsp; <strong className="font-semibold">WhatsApp:</strong> (19) 9
                  7143-3853
                </span>
                <span>
                  <strong className="font-semibold">Site:</strong> www.eletroteste.com &nbsp;|&nbsp;{' '}
                  <strong className="font-semibold">E-mail:</strong> eletroteste@eletroteste.com
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

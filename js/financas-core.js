/*
 * Contas da seção Objetivos (Finanças), sem dependências.
 * Funciona no navegador (window.FinCore) e no Node (require) para os testes.
 * Meses no formato 'YYYY-MM'.
 */
(function (root) {
  'use strict';

  function addMes(m, n) {
    const [y, mo] = m.split('-').map(Number);
    const d = new Date(Date.UTC(y, mo - 1 + n, 1));
    return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
  }
  function diffMes(a, b) {
    const [ya, ma] = a.split('-').map(Number), [yb, mb] = b.split('-').map(Number);
    return (yb - ya) * 12 + (mb - ma);
  }

  // taxa mensal equivalente a uma taxa anual em %
  function taxaMensal(taxaAA) {
    return taxaAA ? Math.pow(1 + taxaAA / 100, 1 / 12) - 1 : 0;
  }

  // quanto guardar por mês, durante `meses`, para juntar `falta` (aportes no fim de cada mês)
  function aporteMensal(falta, meses, taxaAA = 0) {
    if (falta <= 0) return 0;
    if (meses <= 0) return falta;
    const r = taxaMensal(taxaAA);
    if (!r) return falta / meses;
    return falta * r / (Math.pow(1 + r, meses) - 1);
  }

  // quantos meses levam para juntar `falta` guardando `aporte` por mês (null = nunca)
  function mesesParaAtingir(falta, aporte, taxaAA = 0) {
    if (falta <= 0) return 0;
    if (!(aporte > 0)) return null;
    const r = taxaMensal(taxaAA);
    if (!r) return Math.ceil(falta / aporte - 1e-9);
    return Math.ceil(Math.log(1 + falta * r / aporte) / Math.log(1 + r) - 1e-9);
  }

  const RE_CARTAO = /cart[aã]o/i;
  const RE_GUARDAR = /guardar|poupan|investi|reserva/i;

  function tipoCategoria(cat) {
    if (cat.tipo === 'entrada') return 'renda';
    if (RE_GUARDAR.test(cat.nome)) return 'guardar';
    if (RE_CARTAO.test(cat.nome)) return 'cartao';
    return 'fixo';
  }

  // categorias: [{id, tipo, nome, ativo}] · gastos: [{categoria_id, mes_ano, valor_1, valor_2}]
  // Considera só categorias ativas (as que aparecem na aba Mês).
  function totaisPorMes(categorias, gastos, meses) {
    const porId = Object.fromEntries((categorias || []).filter(c => c.ativo !== false).map(c => [c.id, c]));
    const out = Object.fromEntries(meses.map(m => [m, { renda: 0, fixo: 0, cartao: 0, guardar: 0 }]));
    (gastos || []).forEach(g => {
      const cat = porId[g.categoria_id];
      if (!cat || !out[g.mes_ano]) return;
      out[g.mes_ano][tipoCategoria(cat)] += (Number(g.valor_1) || 0) + (Number(g.valor_2) || 0);
    });
    return out;
  }

  // médias dos meses que têm alguma entrada lançada
  function mediasMensais(porMes) {
    const meses = Object.keys(porMes).filter(m => porMes[m].renda > 0);
    const media = k => meses.length ? meses.reduce((a, m) => a + porMes[m][k], 0) / meses.length : 0;
    return { meses, renda: media('renda'), fixo: media('fixo'), cartao: media('cartao'), guardar: media('guardar') };
  }

  // objetivo: { valor_alvo, data_alvo 'YYYY-MM-DD', guardado (total), rendimento_aa }
  function planoObjetivo(obj, mesAtual) {
    const falta = Math.max(0, Number(obj.valor_alvo) - (Number(obj.guardado) || 0));
    const meses = Math.max(1, diffMes(mesAtual, obj.data_alvo.slice(0, 7)));
    return {
      falta, meses,
      mensal: aporteMensal(falta, meses, Number(obj.rendimento_aa) || 0),
      progresso: Math.min(1, (Number(obj.guardado) || 0) / Number(obj.valor_alvo)),
    };
  }

  // gasto máximo nos cartões = renda − gastos fixos (sem cartão) − economia dos objetivos
  function limiteCartoes(medias, economiaMensal) {
    return medias.renda - medias.fixo - economiaMensal;
  }

  // nível do alerta de uma fatura frente ao limite
  function alertaFatura(gasto, limite) {
    if (!(limite > 0)) return { nivel: 'sem_limite', pct: null };
    const pct = gasto / limite;
    return { nivel: pct > 1 ? 'acima' : pct >= 0.8 ? 'atencao' : 'ok', pct };
  }

  const api = {
    addMes, diffMes, taxaMensal, aporteMensal, mesesParaAtingir,
    tipoCategoria, totaisPorMes, mediasMensais, planoObjetivo, limiteCartoes, alertaFatura,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.FinCore = api;
})(typeof window !== 'undefined' ? window : this);

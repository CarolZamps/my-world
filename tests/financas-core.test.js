// Rodar com: node --test tests/*.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const F = require('../js/financas-core.js');

const perto = (a, b, tol = 0.01) => assert.ok(Math.abs(a - b) <= tol, `${a} ≈ ${b}`);

test('meses: soma e diferença', () => {
  assert.equal(F.addMes('2026-11', 2), '2027-01');
  assert.equal(F.diffMes('2026-12', '2031-12'), 60);
});

test('aporte mensal sem e com rendimento', () => {
  perto(F.aporteMensal(100000, 60), 1666.67);
  // 10% a.a. por 5 anos: FV 100 mil → ~R$ 1.305/mês
  perto(F.aporteMensal(100000, 60, 10), 1305.55, 1);
  assert.equal(F.aporteMensal(0, 60), 0);
  assert.equal(F.aporteMensal(500, 0), 500);
});

test('meses para atingir', () => {
  assert.equal(F.mesesParaAtingir(100000, 1666.67), 60);
  assert.equal(F.mesesParaAtingir(100000, 2000), 50);
  assert.equal(F.mesesParaAtingir(100000, 0), null);
  assert.equal(F.mesesParaAtingir(0, 100), 0);
  // com rendimento chega antes
  assert.ok(F.mesesParaAtingir(100000, 1666.67, 10) < 60);
});

test('classificação das categorias da aba Mês', () => {
  assert.equal(F.tipoCategoria({ tipo: 'entrada', nome: 'Salário' }), 'renda');
  assert.equal(F.tipoCategoria({ tipo: 'saida', nome: 'Cartão fixo' }), 'cartao');
  assert.equal(F.tipoCategoria({ tipo: 'saida', nome: 'Guardar' }), 'guardar');
  assert.equal(F.tipoCategoria({ tipo: 'saida', nome: 'Aluguel' }), 'fixo');
});

test('totais e médias por mês (só categorias ativas)', () => {
  const cats = [
    { id: 's', tipo: 'entrada', nome: 'Salário', ativo: true },
    { id: 'x', tipo: 'entrada', nome: 'Outros 2', ativo: false },
    { id: 'a', tipo: 'saida', nome: 'Aluguel', ativo: true },
    { id: 'c', tipo: 'saida', nome: 'Cartão fixo', ativo: true },
    { id: 'g', tipo: 'saida', nome: 'Guardar', ativo: true },
  ];
  const gastos = [
    { categoria_id: 's', mes_ano: '2026-10', valor_1: 5000, valor_2: 6000 },
    { categoria_id: 'x', mes_ano: '2026-10', valor_1: 15000, valor_2: 0 },
    { categoria_id: 'a', mes_ano: '2026-10', valor_1: 1300, valor_2: 0 },
    { categoria_id: 'c', mes_ano: '2026-10', valor_1: 2600, valor_2: 4400 },
    { categoria_id: 'g', mes_ano: '2026-10', valor_1: 500, valor_2: 0 },
    { categoria_id: 's', mes_ano: '2026-11', valor_1: 5000, valor_2: 7000 },
    { categoria_id: 'a', mes_ano: '2026-11', valor_1: 1300, valor_2: 0 },
    { categoria_id: 'c', mes_ano: '2026-11', valor_1: 3000, valor_2: 3000 },
  ];
  const pm = F.totaisPorMes(cats, gastos, ['2026-09', '2026-10', '2026-11']);
  assert.deepEqual(pm['2026-10'], { renda: 11000, fixo: 1300, cartao: 7000, guardar: 500 });
  const m = F.mediasMensais(pm);
  assert.deepEqual(m.meses, ['2026-10', '2026-11']); // setembro sem entradas fica fora
  assert.equal(m.renda, 11500);
  assert.equal(m.cartao, 6500);
  assert.equal(m.guardar, 250);
});

test('plano do objetivo e limite dos cartões', () => {
  const p = F.planoObjetivo({ valor_alvo: 100000, data_alvo: '2031-12-01', guardado: 10000 }, '2026-12');
  assert.equal(p.meses, 60);
  assert.equal(p.falta, 90000);
  perto(p.mensal, 1500);
  perto(p.progresso, 0.1);
  assert.equal(F.limiteCartoes({ renda: 14000, fixo: 6000 }, 1500), 6500);
});

test('alerta da fatura frente ao limite', () => {
  assert.equal(F.alertaFatura(3000, 6000).nivel, 'ok');
  assert.equal(F.alertaFatura(5000, 6000).nivel, 'atencao');
  assert.equal(F.alertaFatura(6500, 6000).nivel, 'acima');
  assert.equal(F.alertaFatura(100, 0).nivel, 'sem_limite');
});

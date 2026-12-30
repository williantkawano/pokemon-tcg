/* Imagens dos produtos selados. Vêm do Scrydex, o mesmo segundo catálogo das cartas, que permite usar o endereço das imagens direto.
   Lá, cada produto é "coleção-s" e um número, sem dizer aqui qual número é qual produto. Por isso esta lista foi conferida a olho, em 29/12/2026.
   Quando a coleção tem mais de um ETB ou blister, vale o primeiro da lista, e a ficha deixa trocar. Lata, box e baralho mudam muito: só escolhendo na ficha.
   Coleção nova: acrescente uma linha. BO booster avulso, CX caixa de boosters, ETB, BT blister triplo, B1 blister unitário.
   O blister quádruplo (B4) é da Copag, para o Brasil, e não foi achado no Scrydex. Mostra o logo da coleção até você pôr a sua foto. */
window.Selados = (() => {
'use strict';
const PRODUTOS = {
  swsh1: { BO: 1, CX: 2, ETB: 3, BT: 20, B1: 19 }, swsh2: { BO: 1, CX: 2, ETB: 3, BT: 11, B1: 14 }, swsh3: { BO: 1, CX: 2, ETB: 3, BT: 11, B1: 7 }, swsh35: { BO: 1, ETB: 2 },
  swsh4: { BO: 1, CX: 2, ETB: 3, BT: 12, B1: 18 }, swsh45: { BO: 1, ETB: 2 }, swsh5: { BO: 1, CX: 2, ETB: 3, BT: 13, B1: 10 }, swsh6: { BO: 1, CX: 2, ETB: 3, BT: 10, B1: 13 },
  swsh7: { BO: 1, CX: 2, ETB: 3, BT: 10, B1: 15 }, cel25: { BO: 8, ETB: 1 }, swsh8: { BO: 1, CX: 2, ETB: 4, BT: 9, B1: 15 }, swsh9: { BO: 1, CX: 2, ETB: 3, BT: 11, B1: 15 },
  swsh10: { BO: 1, CX: 2, ETB: 3, BT: 6, B1: 11 }, pgo: { BO: 1, ETB: 2 }, swsh11: { BO: 1, CX: 2, ETB: 4, BT: 16, B1: 15 }, swsh12: { BO: 1, CX: 2, ETB: 3, BT: 13, B1: 8 }, swsh12pt5: { BO: 1, ETB: 3 },
  sv1: { BO: 1, CX: 2, ETB: 3, BT: 8, B1: 11 }, sv2: { BO: 1, CX: 2, ETB: 3, BT: 8, B1: 20 }, sv3: { BO: 1, CX: 2, ETB: 3, BT: 7, B1: 17 }, sv3pt5: { BO: 1, ETB: 2 },
  sv4: { BO: 1, CX: 2, ETB: 3, BT: 13, B1: 8 }, sv4pt5: { BO: 1, ETB: 3 }, sv5: { BO: 1, CX: 2, ETB: 3, BT: 23, B1: 21 }, sv6: { BO: 1, CX: 2, ETB: 3, BT: 10, B1: 8 }, sv6pt5: { BO: 1, ETB: 2, BT: 8 },
  sv7: { BO: 1, CX: 2, ETB: 3, BT: 6, B1: 9 }, sv8: { BO: 1, CX: 2, ETB: 3, BT: 8, B1: 20 }, sv8pt5: { BO: 1, ETB: 4 }, sv9: { BO: 1, CX: 2, ETB: 4, BT: 7, B1: 11 }, sv10: { BO: 1, CX: 2, ETB: 3, BT: 6, B1: 12 },
  zsv10pt5: { BO: 1, ETB: 3 }, rsv10pt5: { BO: 1, ETB: 2 },
  me1: { BO: 1, CX: 3, ETB: 6, BT: 9, B1: 19 }, me2: { BO: 1, CX: 3, ETB: 5, BT: 6, B1: 8 }, me2pt5: { BO: 1, ETB: 3 }, me3: { BO: 1, CX: 5, ETB: 7, BT: 11, B1: 17 },
  me4: { BO: 1, CX: 5, ETB: 7, BT: 12, B1: 13 }, me5: { BO: 1, CX: 3, ETB: 8, BT: 11, B1: 10 }, me55: { ETB: 2 }, me6: { BO: 6, CX: 2, ETB: 9, BT: 1, B1: 14 },
};
const endereco = (colecao, n) => `https://images.scrydex.com/pokemon/${colecao}-s${n}`;
/* O código do item já diz a coleção, o formato e o idioma: sel-30th_ETB_EN_P_4. A avaria e as unidades por caixa não mudam a imagem. */
function partes(sku) {
  const m = /^sel-(.+?)_([A-Z0-9]+)_([A-Z]+)_/.exec(sku); if (!m) return null;
  return { tcgdex: m[1], colecao: window.Comum.colecaoNoScrydex(m[1]), formato: m[2], produto: `${m[1]}_${m[2]}_${m[3]}` };
}
function padrao(sku) {
  const p = partes(sku), n = p && Object.hasOwn(PRODUTOS, p.colecao ?? '') && PRODUTOS[p.colecao][p.formato];
  return n ? endereco(p.colecao, n) : null;
}
return { partes, padrao, endereco };
})();

# Marca — direções visuais (Fase 2)

Cópia dos ficheiros do canvas privado "Lacrado — 3 direções visuais" (artefacto Design no
claude.ai), para ficarem versionados com o código. Cada `*.dc.html` é um board de 1440×1760:

| Ficheiro            | Direção       | Tipografia                 | Cores principais                                                             |
| ------------------- | ------------- | -------------------------- | ---------------------------------------------------------------------------- |
| `Main.dc.html`      | A · Lacre     | Cormorant Garamond + Inter | papel #F6F0E4, lacre #8E1F2F, carvão #23201D, dourado #C9A76B (só ornamento) |
| `Editorial.dc.html` | B · Editorial | Fraunces + Inter Tight     | papel #F7F4EF, tinta #141414, terracota #A84A28                              |
| `Jardim.dc.html`    | C · Jardim    | Gilda Display + Karla      | linho #F3EFE7, sálvia #3F5747, rosa-escuro #9A5B59                           |

Os contrastes indicados em cada paleta são sobre o fundo da própria direção (WCAG AA ≥ 4,5:1 para
texto). Os convites de exemplo são fictícios. A direção escolhida passa a definir os tokens dos
temas e o selo do convite.

## Decisão (28/11/2026)

**Escolhida a direção A · Lacre.** Aplicada a:

- login, Studio, admin do cliente e página inicial provisória (cores em `src/app/globals.css`,
  fontes em `src/lib/brand-fonts.ts`);
- logótipo e selo em `src/components/brand/seal.tsx` e favicon em `src/app/icon.svg`;
- tema `lacrado-classico` dos convites e abertura "quebrar o selo".

O site de marketing completo (Fase 5) parte desta direção.

> **Nota (2026-12-04):** a marca passou a chamar-se **RSVP Studio**. As 3 direções foram
> exploradas com o nome antigo ("Lacrado"). Na app mantém-se a direção A (papel, vinho, selo de
> cera), com o monograma "R".

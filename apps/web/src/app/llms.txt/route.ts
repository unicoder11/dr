import { bsak, bsakFinalsPrizePool, formatBRL, isSeasonOpen } from "@/lib/bsak";
import { absoluteUrl } from "@/lib/seo";

export const revalidate = 3600;

export function GET() {
  const open = isSeasonOpen();
  const stages = bsak.classificatorias
    .map(
      (stage) =>
        `- ${stage.stage} (${stage.uf}): ${stage.dates} · ${stage.slots} vagas à final · ${absoluteUrl(`/torneios/bsak/${stage.uf}`)}`,
    )
    .join("\n");

  const body = `# DESAFIOS REAIS
> Campeonato BSAK de kart amador. Classificatória no seu estado e final nacional.

## O que é
DESAFIOS REAIS organiza o BSAK (${bsak.fullNamePt}), com inscrição de ${formatBRL(bsak.entryFeeReais)} por etapa e final em ${bsak.finals.stage}.

## Páginas principais
- Home: ${absoluteUrl("/")}
- BSAK: ${absoluteUrl("/torneios/bsak")}
- Como funciona: ${absoluteUrl("/como-funciona")}
- Sobre: ${absoluteUrl("/sobre")}

## Etapas BSAK ${bsak.season}${open ? "" : " (inscrições encerradas; lista de espera aberta para a próxima temporada)"}
${stages}

## Fatos oficiais
- Formato da classificatória: ${bsak.formatLabel}
- Inscrição: ${formatBRL(bsak.entryFeeReais)}
- Cadastro: nome, CPF e telefone
- Elegibilidade: somente piloto amador; piloto federado não pode se inscrever
- Finais: ${bsak.finals.datesLabel} · ${bsak.finals.stage} · ${bsak.finals.slots} pilotos
- Premiação divulgada em ${bsak.season}: R$ 700 mil no total, sendo ${formatBRL(bsakFinalsPrizePool)} na final e ${formatBRL(bsak.qualifierPrizePool)} nas etapas

## Contato
- ${absoluteUrl("/contato")}
- Instagram: https://www.instagram.com/desafiosreais
`;

  return new Response(body, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}

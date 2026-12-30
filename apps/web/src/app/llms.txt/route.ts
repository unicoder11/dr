import { bsak, bsakFinalsPrizePool, formatBRL, isSeasonOpen } from "@/lib/bsak";
import { modalityPages } from "@/lib/modalities";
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

  const modalities = modalityPages
    .map((item) => `- ${item.name}: ${absoluteUrl(`/modalidades/${item.slug}`)}`)
    .join("\n");

  const body = `# DESAFIOS REAIS
> Plataforma brasileira de entretenimento competitivo. Kart amador, desafios presenciais e o campeonato BSAK.

## O que é
DESAFIOS REAIS conecta desafios digitais a provas presenciais. O campeonato em destaque é o BSAK (${bsak.fullNamePt}), com inscrição de ${formatBRL(bsak.entryFeeReais)} por etapa e final em ${bsak.finals.stage}.

## Páginas principais
- Home: ${absoluteUrl("/")}
- BSAK: ${absoluteUrl("/torneios/bsak")}
- Desafios: ${absoluteUrl("/desafios")}
- Arenas: ${absoluteUrl("/arenas")}
- Modalidades: ${absoluteUrl("/modalidades")}
- Rankings: ${absoluteUrl("/rankings")}
- Como funciona: ${absoluteUrl("/como-funciona")}

## Modalidades
${modalities}

## Etapas BSAK ${bsak.season}${open ? "" : " (inscrições encerradas; lista de espera aberta para a próxima temporada)"}
${stages}

## Fatos oficiais
- Formato da classificatória: ${bsak.formatLabel}
- Inscrição: ${formatBRL(bsak.entryFeeReais)}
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

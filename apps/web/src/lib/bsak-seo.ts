import {
  bsak,
  formatBRL,
  qualifierPrizeForUf,
  type BsakStage,
} from "@/lib/bsak";

export function bsakStageIndex(uf: string) {
  return bsak.classificatorias.findIndex((row) => row.uf === uf);
}

export function neighboringStages(uf: string) {
  const index = bsakStageIndex(uf);
  return {
    prev: index > 0 ? bsak.classificatorias[index - 1] : undefined,
    next:
      index >= 0 && index < bsak.classificatorias.length - 1
        ? bsak.classificatorias[index + 1]
        : undefined,
  };
}

export function bsakStageAnswer(stage: BsakStage) {
  const prize = qualifierPrizeForUf(stage.uf);
  const prizeText = prize
    ? ` A premiação da etapa soma ${formatBRL(prize.total)}.`
    : "";
  return `A classificatória BSAK em ${stage.stage} (${stage.uf}) acontece em ${stage.dates}. A inscrição custa ${formatBRL(bsak.entryFeeReais)} e a etapa libera ${stage.slots} vagas para a final em ${bsak.finals.stage}.${prizeText}`;
}

export function bsakStageFaqs(stage: BsakStage) {
  const prize = qualifierPrizeForUf(stage.uf);
  return [
    {
      q: `Quando é a etapa BSAK em ${stage.stage}?`,
      a: `A janela da classificatória de ${stage.stage} é ${stage.dates} (${stage.datesShort}).`,
    },
    {
      q: `Quanto custa a inscrição em ${stage.uf}?`,
      a: `A taxa da etapa é ${formatBRL(bsak.entryFeeReais)}, paga por Pix ou cartão.`,
    },
    {
      q: `Quantos pilotos de ${stage.stage} vão para a final?`,
      a: `${stage.slots} classificados de ${stage.stage} avançam para a final em ${bsak.finals.stage}, nos dias ${bsak.finals.datesLabel}.`,
    },
    {
      q: `Qual é a premiação da etapa ${stage.uf}?`,
      a: prize
        ? `O poço estadual de ${stage.stage} é ${formatBRL(prize.total)}. O 1º lugar leva ${formatBRL(prize.places[0] ?? 0)}.`
        : `A etapa de ${stage.stage} disputa vaga na final. A premiação nacional garantida é de R$ 700 mil.`,
    },
    {
      q: "Qual é o formato da prova?",
      a: `${bsak.formatLabel}. Depois do pagamento, o piloto escolhe o horário da prova entre 09h e 20h.`,
    },
  ];
}

export function bsakStageJsonLd(stage: BsakStage) {
  const prize = qualifierPrizeForUf(stage.uf);
  return {
    "@context": "https://schema.org",
    "@type": "SportsEvent",
    name: `BSAK ${stage.stage} ${bsak.season}`,
    description: bsakStageAnswer(stage),
    sport: "Karting",
    eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    eventStatus: "https://schema.org/EventScheduled",
    startDate: stage.sessionDates[0],
    endDate: stage.sessionDates[stage.sessionDates.length - 1],
    location: {
      "@type": "AdministrativeArea",
      name: stage.stage,
      address: {
        "@type": "PostalAddress",
        addressRegion: stage.uf,
        addressCountry: "BR",
      },
    },
    organizer: {
      "@type": "Organization",
      name: "DESAFIOS REAIS",
    },
    offers: {
      "@type": "Offer",
      price: bsak.entryFeeReais,
      priceCurrency: "BRL",
      availability: "https://schema.org/InStock",
      url: `https://www.desafiosreais.com/torneios/bsak/${stage.uf}`,
    },
    ...(prize
      ? {
          award: `${formatBRL(prize.total)} na etapa estadual`,
        }
      : {}),
  };
}

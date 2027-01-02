import {
  bsak,
  bsakFinalsPrizePool,
  formatBRL,
  isStageOpen,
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
  if (!isStageOpen(stage)) {
    return `As inscrições da classificatória BSAK ${bsak.season} em ${stage.stage} (${stage.uf}), marcada para ${stage.dates}, estão encerradas. Entre na lista de espera, sem custo, para receber as datas da próxima temporada.`;
  }
  return `A classificatória BSAK em ${stage.stage} (${stage.uf}) acontece em ${stage.dates} de ${bsak.season}. A inscrição custa ${formatBRL(bsak.entryFeeReais)} e a etapa libera ${stage.slots} vagas para a final em ${bsak.finals.stage}.${prizeText}`;
}

const CLOSED_FAQ = [
  {
    q: "Quando é a próxima temporada?",
    a: "As datas e os locais ainda não foram definidos. Quem está na lista de espera recebe o aviso pelo telefone.",
  },
  {
    q: "A lista de espera tem custo?",
    a: "Não. Ela também não garante vaga: é um aviso para você se inscrever quando as vendas abrirem.",
  },
  {
    q: "Quem pode correr?",
    a: `Na temporada ${bsak.season}, somente pilotos amadores. Piloto federado não pode correr. Peso corporal mínimo de 60 kg, com capacete e equipamento de segurança.`,
  },
  {
    q: "Como funciona o campeonato?",
    a: `Na temporada ${bsak.season}, o formato era uma classificatória por estado em time attack de 2 voltas, com vagas para a final em ${bsak.finals.stage}.`,
  },
];

/** FAQ da home e da página do BSAK. */
export function bsakFaqs(open: boolean) {
  if (!open) return CLOSED_FAQ;
  return [
    {
      q: "O que está incluso na inscrição?",
      a: `Os ${formatBRL(bsak.entryFeeReais)} cobrem a taxa da etapa, o time attack de 2 voltas e a vaga no grid digital com acompanhamento.`,
    },
    {
      q: "Quem pode correr?",
      a: "Somente pilotos amadores. Piloto federado não pode correr. Peso corporal mínimo de 60 kg. Capacete e equipamento de segurança são obrigatórios no dia.",
    },
    {
      q: "Quando escolho o horário?",
      a: "Logo depois do pagamento. As provas vão das 09h às 20h.",
    },
    {
      q: "E se eu não classificar?",
      a: "Você corre sua etapa e disputa a premiação do estado. A final é para os classificados.",
    },
    {
      q: "Como é dividida a premiação?",
      a: `São R$ 700 mil no total: ${formatBRL(bsakFinalsPrizePool)} na final em ${bsak.finals.stage} e ${formatBRL(bsak.qualifierPrizePool)} somando todas as etapas estaduais.`,
    },
  ];
}

export function bsakStageFaqs(stage: BsakStage) {
  const prize = qualifierPrizeForUf(stage.uf);
  if (!isStageOpen(stage)) return CLOSED_FAQ;
  return [
    {
      q: `Quando é a etapa BSAK em ${stage.stage}?`,
      a: `A janela da classificatória de ${stage.stage} é ${stage.dates} de ${bsak.season}.`,
    },
    {
      q: `Quanto custa a inscrição em ${stage.uf}?`,
      a: `A taxa da etapa é ${formatBRL(bsak.entryFeeReais)}, paga por Pix ou cartão.`,
    },
    {
      q: "Quem pode correr?",
      a: "Somente pilotos amadores. Piloto federado não pode correr. Peso corporal mínimo de 60 kg. Capacete e equipamento de segurança são obrigatórios no dia.",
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
    ...(isStageOpen(stage)
      ? {
          offers: {
            "@type": "Offer",
            price: bsak.entryFeeReais,
            priceCurrency: "BRL",
            availability: "https://schema.org/InStock",
            url: `https://www.desafiosreais.com/torneios/bsak/${stage.uf}`,
          },
        }
      : {}),
    ...(prize
      ? {
          award: `${formatBRL(prize.total)} na etapa estadual`,
        }
      : {}),
  };
}

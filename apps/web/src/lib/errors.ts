const MESSAGES: Record<string, string> = {
  already_registered: "Você já está inscrito nesta etapa. Veja em Minhas inscrições.",
  event_closed: "As inscrições desta etapa estão encerradas.",
  event_full: "As vagas desta etapa acabaram.",
  payments_unavailable: "O pagamento está fora do ar agora. Nada foi cobrado. Tente de novo em alguns minutos.",
  payment_pending: "Ainda não recebemos a confirmação do pagamento.",
  invalid_credentials: "CPF ou telefone não conferem.",
  invalid_input: "Confira os dados e tente de novo.",
  cpf_taken: "Este CPF já está inscrito com outro telefone.",
  email_unavailable: "Não conseguimos enviar e-mails agora. Tente mais tarde.",
  link_expired: "Este link expirou ou já foi usado. Peça um novo.",
  slot_taken: "Horário ocupado. Escolha outro.",
  weight_too_low: "Peso mínimo: 60 kg.",
  unauthorized: "Sua sessão expirou. Entre de novo.",
  not_found: "Não encontramos o que você procurava.",
};

export function friendlyError(e: unknown, fallback = "Algo deu errado. Tente de novo.") {
  return (e instanceof Error && MESSAGES[e.message]) || fallback;
}

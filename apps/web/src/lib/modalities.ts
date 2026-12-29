import { brand } from "@/lib/brand";

export type ModalityPage = {
  slug: string;
  name: string;
  eyebrow: string;
  title: string;
  description: string;
  summary: string;
  body: string[];
  image: string;
  faqs: { q: string; a: string }[];
};

export const modalityPages: ModalityPage[] = [
  {
    slug: "super-mountain-kart",
    name: "Super Mountain Kart",
    eyebrow: "DR KART",
    title: "Super Mountain Kart — kart amador em circuito",
    description:
      "Super Mountain Kart na DESAFIOS REAIS: karts elétricos, ultrapassagem e desafios publicados. Veja arenas, ranking e como competir.",
    summary:
      "Karts elétricos em circuito de montanha. Aceleração, ultrapassagem e gestão de curva.",
    body: [
      "Super Mountain Kart é a modalidade principal da primeira temporada DESAFIOS REAIS. A prova combina aceleração, leitura de curva e disputa de posição em kart elétrico.",
      "Você pode entrar por um desafio publicado no marketplace ou pela agenda da arena. O resultado oficial entra no ranking depois da validação da operação.",
      "No BSAK, a classificatória estadual usa time attack de 2 voltas. A modalidade Super Mountain Kart é a base dessa experiência de kart amador.",
    ],
    image: brand.images.kart,
    faqs: [
      {
        q: "O que é Super Mountain Kart?",
        a: "É a modalidade de kart elétrico da DESAFIOS REAIS, com foco em aceleração, ultrapassagem e gestão de curva.",
      },
      {
        q: "Como eu compito?",
        a: "Entre em um desafio publicado, reserve uma bateria na arena ou inscreva-se na etapa BSAK do seu estado.",
      },
      {
        q: "O resultado vale ranking?",
        a: "Sim. Depois que a operação valida o resultado, pontos e conquistas atualizam o ranking da modalidade.",
      },
    ],
  },
  {
    slug: "gravity-kart",
    name: "Gravity Kart",
    eyebrow: "DR GRAVITY",
    title: "Gravity Kart — descida técnica sem motor",
    description:
      "Gravity Kart na DESAFIOS REAIS: descidas técnicas, leitura de terreno e disputas publicadas. Veja como funciona e onde competir.",
    summary:
      "Descidas técnicas com leitura de terreno. Menos motor, mais coragem e controle.",
    body: [
      "Gravity Kart é a segunda modalidade ativa da temporada. O veículo não tem propulsão própria: o tempo vem da linha escolhida, da frenagem e do controle na descida.",
      "Os desafios de Gravity ficam no mesmo marketplace, com arena, horário, vagas e regulamento visíveis antes da inscrição.",
      "Assim como no kart elétrico, o resultado só entra no ranking depois da validação oficial.",
    ],
    image: brand.images.gravity,
    faqs: [
      {
        q: "O que muda no Gravity Kart?",
        a: "O veículo desce sem motor. A prova mede leitura de terreno, frenagem e controle, não aceleração de reta.",
      },
      {
        q: "Onde vejo desafios de Gravity?",
        a: "No marketplace de desafios, filtrando a modalidade Gravity Kart, ou na página da arena que publica a bateria.",
      },
      {
        q: "Gravity entra no ranking?",
        a: "Sim. Há ranking por modalidade depois que os resultados oficiais são validados.",
      },
    ],
  },
];

export function getModalityPage(slug: string) {
  return modalityPages.find((item) => item.slug === slug);
}

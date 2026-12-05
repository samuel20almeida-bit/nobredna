export type ObraConsulta = {
  slug:string; titulo:string; subtitulo?:string; autoria:string; categoria:string;
  descricao:string; imagem:string; precoCentavos:number; isbn?:string; edicao?:string;
  larguraCm:number; comprimentoCm:number; acabamento?:string; pesoG:number;
  pesoEmbaladoG:number; pesoEstimado?:boolean; href?:string;
  capaLargura:number; capaAltura:number;
};

// Dados e capas enviados pela editora. Disponibilidade e frete são confirmados
// pela Casa durante a fase de solicitação de compra.
export const catalogoConsulta:readonly ObraConsulta[] = [
  {
    slug:"ave-mulher",titulo:"Ave, Mulher!",subtitulo:"Devocional — Liderança feminina à luz da Bíblia",
    autoria:"Nanda Almeida, Auxiliadora Nobre e Sil Tibes",categoria:"Devocional cristão",
    descricao:"Inspirado nas histórias de Maria, Débora, Ester e Rute, Ave, Mulher! convida você a refletir sobre a liderança feminina à luz da Palavra de Deus. O devocional encoraja mulheres a exercer sua influência com fé, sabedoria e coragem, em casa, no trabalho, na igreja e nos demais espaços da vida.",
    imagem:"/capas/ave-mulher.webp",precoCentavos:6290,isbn:"978-65-01-55685-7",edicao:"1ª edição, 2025",larguraCm:16,comprimentoCm:21,acabamento:"Capa brochura fosca",pesoG:227,pesoEmbaladoG:300,capaLargura:1069,capaAltura:1536,href:"https://instagram.com/p/DRULXj2jnX6"
  },
  {
    slug:"noiva-apaixonada",titulo:"Noiva Apaixonada",subtitulo:"Um devocional sobre amor, identidade e restauração",
    autoria:"Nanda Almeida",categoria:"Devocional cristão de 21 dias",
    descricao:"Em Noiva Apaixonada, Nanda Almeida convida você a reservar 21 dias para cultivar sua intimidade com Jesus. Com uma escrita delicada e poética, o devocional se inspira na imagem de Cristo como Noivo para falar sobre a alegria de pertencer a Ele, a restauração do coração e a possibilidade de recomeçar.",
    imagem:"/capas/noiva-apaixonada.webp",precoCentavos:7590,isbn:"978-65-01-81790-3",larguraCm:16,comprimentoCm:23,acabamento:"Capa dura",pesoG:363,pesoEmbaladoG:480,capaLargura:1058,capaAltura:1536,href:"https://instagram.com/p/Dd4MhDqtZJV"
  },
  {
    slug:"tantas-bencaos-1",titulo:"Tantas Bênçãos 1 — Mulheres",autoria:"Obra coletiva de dez autoras",categoria:"Testemunhos cristãos",
    descricao:"Dez mulheres compartilham momentos marcantes de suas vidas e contam como reconheceram o cuidado de Deus em suas histórias. Reunidos nesta coletânea, seus testemunhos mostram como a experiência de uma mulher pode fortalecer a fé e renovar a esperança de outra.",
    imagem:"/capas/tantas-bencaos-1.webp",precoCentavos:6590,isbn:"978-85-518-7144-7",larguraCm:14,comprimentoCm:21,pesoG:299,pesoEmbaladoG:370,capaLargura:1024,capaAltura:1536
  },
  {
    slug:"tantas-bencaos-2",titulo:"Tantas Bênçãos 2 — Homens de fé",autoria:"Obra coletiva de dez autores",categoria:"Testemunhos cristãos",
    descricao:"Dez homens compartilham testemunhos de momentos que marcaram suas vidas. Em meio a diagnósticos sem resposta e situações que pareciam sem saída, eles contam como experimentaram o cuidado de Deus e foram surpreendidos pela graça. Seus relatos mostram como a fé lhes devolveu a esperança em tempos difíceis.",
    imagem:"/capas/tantas-bencaos-2.webp",precoCentavos:4990,isbn:"978-65-01-67409-4",larguraCm:14,comprimentoCm:21,acabamento:"Capa brochura com laminação fosca",pesoG:194,pesoEmbaladoG:260,capaLargura:964,capaAltura:1536
  },
  {
    slug:"tantas-bencaos-3",titulo:"Tantas Bênçãos 3 — #todasastribos",autoria:"Obra coletiva de 12 jovens",categoria:"Testemunhos cristãos",
    descricao:"Doze jovens de diferentes tribos contam como encontraram Deus em momentos que marcaram suas vidas. Com uma linguagem jovem e direta, Tantas Bênçãos 3 traz histórias que aproximam a fé das perguntas, escolhas e desafios de quem está descobrindo seu lugar no mundo.",
    imagem:"/capas/tantas-bencaos-3.webp",precoCentavos:5290,larguraCm:14,comprimentoCm:21,acabamento:"Capa brochura fosca",pesoG:194,pesoEmbaladoG:260,pesoEstimado:true,capaLargura:1025,capaAltura:1536
  },
  {
    slug:"ministerio-dos-excluidos",titulo:"Ministério dos Excluídos",autoria:"Obra coletiva de 13 autoras",categoria:"Testemunhos cristãos",
    descricao:"Treze mulheres compartilham suas experiências com a rejeição e a exclusão. Em relatos pessoais, elas contam quais decisões as ajudaram a romper barreiras, conquistar seu espaço e reconhecer o cuidado de Deus ao longo do caminho. Uma leitura para quem já se sentiu deixado de fora e precisa reencontrar a esperança.",
    imagem:"/capas/ministerio-dos-excluidos.webp",precoCentavos:5290,isbn:"978-65-02-05907-4",larguraCm:14,comprimentoCm:21,acabamento:"Capa brochura fosca",pesoG:193,pesoEmbaladoG:260,capaLargura:1022,capaAltura:1536
  },
  {
    slug:"codigo-deos",titulo:"Código DEOS",subtitulo:"Neurociência e nutrição para uma vida saudável",autoria:"Nanda Almeida",categoria:"Neurociência e nutrição",
    descricao:"Como a alimentação e os hábitos do dia a dia influenciam a forma como você pensa, sente e faz escolhas? Em Código DEOS, Nanda Almeida reúne neurociência e nutrição para explicar a relação entre cérebro e corpo. O livro apresenta práticas simples para cultivar hábitos mais saudáveis e cuidar do bem-estar no dia a dia.",
    imagem:"/capas/codigo-deos.webp",precoCentavos:4990,isbn:"9786501243719",larguraCm:14,comprimentoCm:21,acabamento:"Capa comum (brochura)",pesoG:234,pesoEmbaladoG:300,capaLargura:960,capaAltura:1536
  },
];
export function getObra(slug:string){return catalogoConsulta.find(obra=>obra.slug===slug)}

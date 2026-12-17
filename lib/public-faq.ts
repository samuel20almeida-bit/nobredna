export type FaqEntry = [string,string];
export const defaultFaq:FaqEntry[] = [
  ["Preciso ter um manuscrito pronto?","Não. A Casa acolhe ideias, projetos em andamento e manuscritos. A primeira conversa ajuda a entender em que etapa você está."],
  ["Como funciona uma coautoria?","Uma obra coletiva reúne diferentes vozes em torno de um propósito. A equipe apresenta os temas, condições e oportunidades de cada projeto."],
  ["Quais etapas a NobreDNA acompanha?","O percurso pode incluir escuta, organização, preparação, revisão, identidade visual e planejamento da publicação, conforme as necessidades do projeto."],
  ["Quanto custa publicar um livro?","O investimento depende do formato e das necessidades da obra. Converse com a Casa para conhecer as possibilidades e receber orientação."],
  ["Como começo a minha jornada?","Responda ao questionário editorial e registre seu contato diretamente no site. A equipe da Casa receberá sua solicitação para dar continuidade ao atendimento."],
];
export function validFaq(items:unknown):items is FaqEntry[]{
 return Array.isArray(items)&&items.length>=1&&items.length<=15&&items.every(pair=>
  Array.isArray(pair)&&pair.length===2&&pair.every((text,i)=>typeof text==="string"&&text.trim()&&text.length<=(i===0?180:1200))
 )&&new Set(items.map(p=>p[0].trim().toLowerCase())).size===items.length;
}

export const adminOperations = ["signIn", "requestEmailAccess", "verifyEmailAccess", "signOut", "updateEditorialLead", "updatePostSale", "updateSupportNumber", "retryEditorialEmails", "updateAdminPassword", "saveProduct", "updateFulfillment", "retryNotifications", "reviewExpiredReservations", "saveProject", "updateStock", "updateModicoRates", "createDemoOrder", "updateDemoOrder"] as const;
export type AdminOperation = typeof adminOperations[number];

export function isAdminOperation(value: unknown): value is AdminOperation {
  return typeof value === "string" && (adminOperations as readonly string[]).includes(value);
}

export function validAdminDestination(value: unknown): value is string {
  return typeof value === "string" && /^\/admin(?:\?[^\r\n#]*|)$/.test(value);
}

// Validation errors leave the entered fields intact. Stale records and auth
// failures still navigate to authoritative server state, never auto-retry.
export const adminValidationMessages:Record<string,string>={
 "invalid-product":"Confira os campos do livro e os formatos informados.",
 "incomplete-product":"Para ativar o livro, preencha preço, sinopse, capa e peso com embalagem. As dimensões são opcionais no Registro Módico. Também é possível salvar como rascunho.",
 "incomplete-product-dimensions":"Para ativar o livro com esta modalidade de frete, preencha preço, sinopse, capa, peso e todas as dimensões. Também é possível salvar como rascunho.",
 "duplicate-product":"Já existe um livro com esse endereço. Abra Endereço do livro e ajuste o identificador.",
 "cover-invalid":"Escolha uma capa JPG, PNG ou WebP de até 2 MB.",
 "cover-error":"Não foi possível enviar a capa. Confira a conexão e tente novamente.",
 "stock-invalid":"Informe uma quantidade inteira entre 0 e 1.000.000.",
 "project-invalid":"Confira o título, autor, e-mail, etapa e prazo do projeto.",
 "lead-error":"Não foi possível atualizar o atendimento. Confira os dados e tente novamente.",
 "post-sale-response-required":"Registre a primeira resposta ao cliente antes de concluir o atendimento.",
 "post-sale-error":"Não foi possível salvar o pós-venda. Confira os dados e tente novamente.",
 "invalid-shipping":"Confira o checklist de expedição e o código de rastreamento.",
 "support-invalid":"Informe um número brasileiro válido com DDD.",
 "modico-invalid":"Confira as faixas em ordem crescente até 2000 g, tarifas e prazo informado.",
 "demo-invalid":"Confira os itens, o peso e o total. Se os dados do catálogo mudaram, atualize a página antes de repetir a simulação.",
 "demo-checklist":"Confirme os três itens do checklist antes de registrar a expedição.",
 "password-invalid":"Use pelo menos 12 caracteres e repita a senha corretamente."
};
export function validationMessage(location:string){const code=new URL(location,"https://local.invalid").searchParams.get("mensagem");return code&&Object.hasOwn(adminValidationMessages,code)?adminValidationMessages[code]:null;}

export function sameOriginAdminRequest(origin: string | null, requestUrl: string, host?: string | null, forwardedProto?: string | null): boolean {
  if (!origin) return false;
  try {
    const url = new URL(requestUrl);
    // Next may normalize the request URL to localhost behind a proxy. Host
    // is the browser-facing authority; never accept an arbitrary Origin.
    if (host) {
      if (!/^[a-z0-9.:[\]-]+$/i.test(host)) return false;
      const protocol = forwardedProto === "https" || forwardedProto === "http" ? forwardedProto : url.protocol.slice(0, -1);
      return origin === new URL(`${protocol}://${host}`).origin;
    }
    return origin === url.origin;
  } catch { return false; }
}




# NobreDNA — preparação comercial, novembro de 2026

## Checkout de teste na vitrine

- Enquanto `ENABLE_LIVE_CHECKOUT=false` e `PUBLIC_DEMO_CHECKOUT_SECRET` estiver configurado apenas em produção, a jornada pública de `/livros` e `/checkout` permite simular um pedido realista sem transação. Ao habilitar compras reais, a simulação pública é automaticamente desativada.
- Usa os sete títulos oficialmente públicos, uma sacola de teste separada, preços reais de catálogo, frete cadastrado ou explicitamente ilustrativo, endereços fictícios e Pix/cartão simulados. Não solicita ou armazena dados pessoais ou bancários.
- `store_demo_orders` registra somente simulações, com origem pública e identificador `TESTE-`; em Pedidos > Pedidos de teste, o painel permite acompanhar pagamento, envio e pós-venda fictícios. Estoque, captação, faturamento e notificações reais permanecem isolados.
- Aplique `supabase/store-demo-public-source.sql`. O endpoint é restrito ao modo demo, valida origem e itens/total pelo servidor e limita requisições usando a tabela de limitação existente, com chave exclusiva.

## Treinamento privado

- Aplique `supabase/store-demo-orders.sql`. A área administrativa inclui **Modo de teste** (`/admin?aba=teste`), com checkout próprio em três passos, a partir dos livros cadastrados, endereços fictícios e pagamento simulado. A tabela de frete cadastrada é usada quando completa; caso contrário, os valores e prazos são explicitamente ilustrativos.
- Os registros de treinamento existem exclusivamente em `store_demo_orders`, com acesso restrito à administração. Teste aprovação, recusa, pendência, checklist, rastreio, entrega e pós-venda. Notificações são apenas registros demonstrativos no histórico. O pedido pode ser arquivado.
- Este treinamento não ativa a loja: nenhuma credencial externa é usada, nem dado de pagamento coletado. Não há integração com o Mercado Pago para pedidos de teste, não envia e-mails e não altera estoque, pedidos, faturamento ou pós-venda reais. O checkout comercial permanece protegido pelo gate existente.

## Frete econômico (Registro Módico)

- O adaptador de cotação pode usar `STORE_SHIPPING_PROVIDER=registro-modico`, sem token de Melhor Envio. Aplica a tabela de Impresso mais a taxa de registro por pacote, a partir do peso embalado do catálogo no banco, com máximo de 2000 g por pedido (uma expedição, um rastreamento).
- Aplique `supabase/registro-modico.sql` no projeto dedicado. Em Configurações, cadastre a tabela oficial de tarifas-base, a taxa de registro e um prazo máximo confirmado para os destinos atendidos. O prazo inclui dois dias úteis adicionais de preparação. A tabela começa vazia: sem tarifas completas não existe cotação válida.
- Confirme peso e embalagem de cada livro, inclusive o pacote consolidado, e regras de aceitação na agência. Acima de 2 kg, o cliente deve dividir a compra. O CEP completo permanece necessário para entrega.
- A taxa à vista de Registro Módico é R$ 4,05 desde 12/04/2026; a tarifa-base de Impresso e o prazo devem ser confirmados com os Correios. Fonte: https://www.correios.com.br/enviar/servicos-adicionais e https://www.correios.com.br/enviar/marketing-direto/marketing-direto.
- Mantenha `ENABLE_LIVE_CHECKOUT=false` até validar a tabela, a expedição, o pagamento e os demais requisitos de produção. Nenhum valor de teste deve ser cadastrado na tabela comercial.

O modo público de consulta permanece ativo. As vendas reais ficam bloqueadas;
nenhuma credencial de pagamento, endereço oficial ou dado comercial foi inventado.

## Resultado da revisão técnica — 25/11/2026

- Build Next.js e TypeScript: exitosos (20 páginas geradas).
- Seis testes unitários/mocks: aprovados, incluindo payload e resposta do Mercado Pago simulado, bloqueios de configuração e conferência de totais.
- Quatro scripts de teste SQL (checkout, commerce, fulfillment, maintenance): aprovados em transações revertidas no projeto dedicado. Reserva, idempotência, valor/moeda, reembolso, permissões, expedição e fila foram exercitados.
- Oito verificações HTTP: cinco páginas responderam 200 e os três endpoints comerciais responderam 503 em preview.
- O teste automatizado de navegador está em `tests/browser-smoke.mjs` (1440×900 e 390×844). Não foi concluído neste ambiente porque o executável do Chromium não estava disponível.
- Nenhuma migração adicional foi persistida no banco existente; ele continuou sem livros, pedidos e administradores após o rollback. A versão publicada permanece em consulta e sem cobranças reais.

## Entrega técnica

| Área | Implementação |
| --- | --- |
| Catálogo | Livros publicados explicitamente no banco, busca por título/autoria, disponibilidade, sacola persistente, controle de quantidade. |
| Checkout | CEP, endereço, cotação, total revalidado no servidor, tentativa idempotente, reserva atômica de estoque. |
| Pagamento | Criação de preferência, URL de retorno confiável, assinatura de webhook, consulta à API oficial, reconciliação de eventos e revisão de divergências. |
| Frete | Adapter Melhor Envio, recotação antes de cobrar, timeout, validação de respostas; estimativas não são aceitas para cobrança. |
| Administração | Cadastro, publicação, edição com controle de concorrência, pedidos, rastreio e expedição após pagamento confirmado. |
| Central comercial | Indicadores por data de pagamento confirmado, ranking de livros, estoque publicado e fila de pedidos com ficha de expedição, histórico e pós-venda. Intenções de compra ficam em área separada. |
| Notificações | Confirmação de compra e despacho, fila transacional, tentativas e idempotência; não enviar para pedidos não pagos ou sob revisão. |
| Manutenção | Limpeza manual de reservas expiradas que nunca chegaram ao provedor; preserva reservas com pagamento iniciado. |
| Proteção | RLS, rotas restritas ao backend, limitação de requisições, segredos não expostos, bloqueio de cobrança em previews e recusa a conexão com outro projeto Supabase. |

## Checklist antes da ativação

- [ ] Aprovar a implantação das migrações `fulfillment.sql` e `maintenance.sql` no projeto dedicado. Não aplicar em projetos Aura ou outros clientes.
- [ ] Conectar o banco à Vercel e confirmar login da administradora autorizada; proibir cadastro público. Validar acesso negado a não administradores.
- [ ] Confirmar livros vendáveis, autoria, ISBN, capa, descrição, preço, estoque e peso com embalagem. As dimensões são opcionais no cadastro para Registro Módico, mas o pacote deve atender aos limites dos Correios; para outro provedor, cadastre todas as medidas.
- [x] Receber CNPJ, endereço comercial, e-mail, telefone e política de trocas/devoluções (25/11/2026). Razão social completa ainda precisa ser confirmada.
- [ ] Confirmar se o endereço comercial também é o de expedição e confirmar o prazo de postagem; configurar origem de envio e remetente.
- [ ] Configurar contas comerciais e credenciais em segredos do ambiente correto; webhook Mercado Pago do tópico payment, preferências e Melhor Envio.
- [ ] Usar conta de teste do Mercado Pago, sandbox de frete e banco de testes segregado; validar sucesso, recusa, Pix/boleto, notificações duplicadas, interrupção, estoque concorrente e reembolso.
- [ ] Confirmar regra de expiração de pagamentos assíncronos, conciliar reservas iniciadas antes de liberar estoque e programar manutenção periódica.
- [ ] Configurar domínio verificado e caixa de resposta do Resend. Testar aceitação/entrega e tratamento de falhas, sem enviar a clientes fictícios.
- [ ] Revisar política de privacidade, retenção de pedidos e validar emissão fiscal e processo de postagem conforme o negócio.
- [x] Implementar a central inicial de pós-venda no próprio site, com protocolo imediato e painel privado de acompanhamento, separado da fila editorial e de intenções de compra.
- [ ] Antes de habilitar pagamentos, validar o fluxo real de resposta da equipe em até cinco dias, a entrega de e-mails após verificar o domínio e a execução de cancelamento/estorno e logística reversa no provedor; o painel não executa estornos.
- [ ] Definir compra de etiquetas e rastreamento com a equipe; a integração atual cota frete e registra código manualmente.
- [ ] Validar logs de produção, alertas de pagamentos em revisão e filas pendentes. Acompanhar a primeira compra real.
- [ ] Somente com aprovação, habilitar `ENABLE_LIVE_CHECKOUT=true` e os modos de produção, após os testes.

## Riscos que não podem ser ignorados

- Aprovação de pagamento não pode ser inferida pela URL do navegador.
- Liberação de reserva após tentativa de pagamento exige conciliação, não simplesmente o vencimento local.
- Não compartilhar a chave secreta do banco ou tokens de pagamento/entrega. Usar o projeto exclusivo e credenciais restritas quando suportadas.
- O aceite do e-mail pelo Resend não comprova entrega ao destinatário; configurar monitoramento antes de comercializar.
- As rotas de compra permanecem bloqueadas na prévia e por padrão, mesmo que algumas credenciais estejam presentes.





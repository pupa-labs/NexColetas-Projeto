# NEXCOLETAS 2.0 — MARKUP VISUAL E FUNCIONAL COMPLETO
**Documento de referência para Google AI Studio / Gemini**

## 1. Produto e posicionamento
Plataforma SaaS regional de coletas, entregas e logística, iniciando em Manhuaçu/MG e municípios em um raio operacional configurável de até 100 km. A habilitação de atendimento deve ser explícita por município; estar dentro do raio não significa atendimento automaticamente disponível.

**Assinatura:** NexColetas 2.0 — Sua coleta. Nossa conexão.

## 2. Identidade visual
- Verde principal: `#174B32`
- Verde secundário: `#21834B`
- Verde claro: `#62B878`
- Fundo: `#F4F7F4`
- Branco: `#FFFFFF`
- Grafite: `#292929`
- Estilo: premium, ecológico, tecnológico e inspirado na clareza de aplicativos de mobilidade.
- Interface responsiva, com tipografia legível, hierarquia clara, cards discretos, ícones consistentes e estados de carregamento/erro/vazio.
- Desktop: navegação lateral nos painéis.
- Mobile: navegação compacta e adaptada ao toque; não comprimir tabelas desktop.

## 3. Site público
### Navegação principal
- Início
- Sobre a NexColetas
- Como funciona
- Para empresas (B2B)
- Seja um operador
- Programa de afiliados
- Cobertura regional
- Ajuda / FAQ
- Contato
- Entrar
- Criar conta

### Página inicial
- Hero com proposta de valor, CTA “Solicitar coleta” e “Seja um operador”.
- Explicação dos benefícios: coleta sob demanda, operadores verificados, pagamento Pix/cartão, rastreamento e suporte.
- Como funciona em etapas.
- Benefícios para clientes, empresas e operadores.
- Cobertura inicial de Manhuaçu/MG e região.
- CTA final e rodapé com termos, privacidade, cookies e contato.

### Páginas institucionais
- `/sobre`
- `/como-funciona`
- `/empresas`
- `/seja-operador`
- `/afiliados`
- `/cobertura`
- `/ajuda`
- `/contato`
- `/termos-de-uso`
- `/privacidade`
- `/cookies`
- `/entrar`
- `/cadastro`

Os textos legais devem ser versionados e revisados antes da publicação comercial.

## 4. Área do cliente
- Dashboard / início.
- Solicitar coleta com origem, destino, categoria, descrição, dimensões/peso quando aplicável, observações e anexos.
- Cotação apresentada antes da confirmação, baseada em regras de preço configuráveis.
- Escolha de Pix ou cartão via Mercado Pago.
- Minhas coletas e histórico.
- Detalhe da coleta com status, operador atribuído e rastreamento quando disponível.
- Endereços salvos.
- Pagamentos e comprovantes.
- Avaliações.
- Notificações.
- Perfil, privacidade e suporte.

## 5. Área do operador — NexDriver
- Dashboard com disponibilidade, ofertas, coletas em andamento, concluídas e ganhos.
- Perfil e dados cadastrais.
- Envio e acompanhamento de documentos.
- Veículos e dados do veículo.
- Disponibilidade e preferências.
- Ofertas de coleta: aceitar/recusar dentro das regras.
- Minhas coletas e atualização de status.
- Navegação/rota e prova de coleta/entrega.
- Carteira NexPay: saldo disponível, pendente, reservado e débitos.
- Extrato detalhado.
- Avaliações.
- Suporte.
- Selo NexColetas Verificado somente após aprovação documental.

### Regras financeiras do operador
- Se o cliente pagar em dinheiro ao operador, registrar a obrigação correspondente na carteira do operador e descontar/compensar conforme regras do NexPay.
- Se o cliente pagar por Pix/cartão na plataforma, o backend processa a liquidação e calcula automaticamente a parte da plataforma e o repasse do operador.
- O saldo e o ledger devem ser consistentes, auditáveis e registrados em centavos inteiros.
- Nenhuma confirmação financeira pode depender apenas do frontend.
- Webhooks Mercado Pago devem ser autenticados, idempotentes e conciliáveis.
- Não simular repasses ou liquidações sem integração efetiva.

## 6. Área empresarial — B2B
- Dashboard empresarial.
- Cadastro e gestão da empresa e membros.
- Verificação de CNPJ e documentos.
- Solicitações de coleta para empresa.
- Múltiplos endereços e locais.
- Tabela/preços empresariais quando habilitados.
- Histórico, relatórios e faturamento.
- Gestão de equipe e permissões.
- Suporte empresarial.

## 7. Programa de afiliados — NexPartners
- Cadastro e aprovação do afiliado.
- Link/código de indicação.
- Campanhas e materiais.
- Cliques, atribuições, indicações e conversões.
- Modelos de comissão configuráveis: CTA, REV e híbrido.
- Painel de desempenho e extrato de comissões.
- Carteira de afiliado.
- Solicitação manual de saque via Pix.
- Limite: no máximo uma solicitação por semana.
- Saque mínimo: R$ 50,00.
- Pagamento do saque sujeito a análise/aprovação administrativa.
- Taxas, percentuais, regras de atribuição e comissões configuráveis pelo administrador.
- Antifraude, trilha de auditoria e regras claras de estorno.

## 8. Atendimento — NexSupport
- Chat automatizado e atendimento humano.
- Departamentos: Geral, Financeiro, Operador e Afiliado; suporte geral para clientes e empresas.
- Classificação por assunto e perfil.
- Histórico de conversas e anexos privados.
- Transferência da IA para atendente humano.
- Fila, prioridade, responsável e status.
- Base de conhecimento/FAQ.
- Avaliação de atendimento.
- IA limitada aos dados necessários e autorizados; nunca expor documentos, dados financeiros ou informações de terceiros.

## 9. Distribuição — NexDispatch
- Fila de coletas disponíveis.
- Regras configuráveis de distribuição.
- Direcionamento geral ou direcionamento de coleta/atendimento para operador específico.
- Elegibilidade por município habilitado, distância, categoria, veículo, disponibilidade e status do operador.
- Histórico de ofertas, recusas, expiração e atribuição.
- Impedir atribuição a operador não aprovado/ativo ou com documentação irregular.
- Possibilidade de intervenção operacional autorizada e auditada.

## 10. Verificação — NexVerify
- Fluxo de envio de documentos de operadores e empresas.
- Status: enviado, em análise, aprovado, reprovado, correção solicitada, expirado ou suspenso.
- Revisão administrativa com motivo e histórico.
- Selo visual “NexColetas Verificado” no perfil apenas após aprovação de todos os documentos obrigatórios.
- Validade, renovação e revogação do selo.
- Documentos sempre em buckets privados, com autorização e URLs assinadas temporárias.

## 11. Carteira e pagamentos — NexPay
- Carteiras separadas por titular: operador, afiliado e plataforma.
- Valores em centavos inteiros (BIGINT), nunca float.
- Saldos: disponível, pendente, reservado e devedor.
- Ledger imutável, lançamentos rastreáveis e conciliação.
- Pix e cartão via Mercado Pago no backend.
- Webhooks com validação de assinatura, idempotência e registro do evento externo.
- Reembolsos, estornos, saques e repasses sujeitos a regras administrativas.
- Todas as taxas, percentuais, comissões, tarifas, regras de repasse e limites configuráveis pelo painel administrativo, com histórico de alterações.
- Saques de afiliados: solicitação manual Pix, mínimo de R$ 50,00 e uma solicitação semanal.
- Não armazenar dados de cartão; utilizar os fluxos/tokenização do provedor.

## 12. Painel administrativo — NexColetas Control
### Navegação
- Dashboard
- Usuários
- Clientes
- Operadores
- Empresas
- Afiliados
- Coletas
- Distribuição
- Financeiro / NexPay
- Pagamentos e conciliação
- Saques e repasses
- Verificações / NexVerify
- Suporte / NexSupport
- Campanhas e comissões
- Cobertura e municípios
- Categorias e preços
- Taxas e regras
- Termos e documentos legais
- Notificações
- Relatórios
- Configurações
- Equipe, roles e permissões
- Logs e auditoria

### Controles administrativos
- Editar tarifas, comissões, percentuais e taxas.
- Aprovar/reprovar documentos e emitir/revogar selo.
- Aprovar operadores, empresas e afiliados.
- Atribuir coleta ou atendimento a operador específico.
- Gerenciar cobertura e municípios habilitados.
- Gerenciar departamentos e agentes de suporte.
- Aprovar saques e acompanhar conciliação.
- Todas as ações sensíveis devem exigir autorização e gerar audit log.

## 13. Estados da coleta
Fluxo a ser implementado com transições validadas no backend: solicitada, aguardando pagamento, pagamento confirmado, aguardando operador, ofertada, aceita, a caminho da origem, chegou à origem, coletada, em trânsito, chegou ao destino, entregue, concluída; também recusada, expirada, cancelada, falha na entrega e em disputa, conforme regras do negócio.

## 14. PWA e compatibilidade
- Aplicação instalável em Android, iOS e desktop.
- `manifest.webmanifest`, service worker, ícones e estratégia de atualização.
- Orientações visuais de instalação: Android/Chrome, iOS/Safari e desktop.
- Layout responsivo em celulares, tablets e computadores.
- Offline limitado a shell e conteúdo não sensível; nunca confirmar pagamentos ou operações financeiras offline.
- Testar instalação real, atualização, deep links e comportamento em rede instável.

## 15. Arquitetura técnica definida
- Google AI Studio: ambiente de desenvolvimento assistido.
- Frontend: React 19 + TypeScript + Vite.
- Backend: Node.js + Express + TypeScript.
- Banco: Supabase PostgreSQL.
- Identidade: Supabase Auth.
- Arquivos: Supabase Storage.
- Tempo real: Supabase Realtime.
- Pagamentos: Mercado Pago Pix/cartão, integração exclusivamente no backend.
- Hospedagem: Hostinger com Node.js.
- Região inicial: Manhuaçu/MG, raio configurável de até 100 km, com ativação explícita dos municípios.
- Projeto Supabase único para desenvolvimento e produção, com cuidado reforçado para não misturar dados de teste e reais.

## 16. Segurança e LGPD
- RLS em todas as tabelas expostas.
- RBAC no backend e políticas no banco.
- Service role somente no servidor.
- Validação de entrada e autorização por recurso.
- Buckets privados para documentos e anexos.
- URLs assinadas temporárias.
- Auditoria de ações administrativas e financeiras.
- Consentimentos, política de privacidade, retenção e solicitações de titulares.
- Não expor dados de usuários entre clientes, operadores, empresas ou afiliados.

## 17. Storage — buckets previstos
- `user-avatars` — privado, imagens de perfil.
- `driver-documents` — privado, documentos de operadores.
- `business-documents` — privado, documentos empresariais.
- `service-attachments` — privado, anexos de coletas.
- `delivery-proofs` — privado, comprovantes.
- `support-attachments` — privado, anexos do suporte.

## 18. Observação de implementação
Este documento e as imagens são a especificação visual/funcional pretendida, não uma declaração de que todas as funcionalidades já estão implementadas. O relatório técnico atual indicou seis buckets criados e testes de fundação aprovados, mas também mostrou 0/76 tabelas remotas no painel; portanto, a aplicação e validação das migrations no banco continua sendo uma etapa pendente antes de declarar a fundação concluída.

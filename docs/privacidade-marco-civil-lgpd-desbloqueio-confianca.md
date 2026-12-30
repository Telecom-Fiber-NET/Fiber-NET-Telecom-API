# Regras de Privacidade, Proteção de Dados e Liberação de Confiança — FiberNET

**Status:** especificação interna proposta  
**Escopo:** consulta pública de faturas, verificação de titularidade, elegibilidade e solicitação de desbloqueio de confiança.  
**Base normativa:** Lei nº 13.709/2018 (LGPD), Lei nº 12.965/2014 (Marco Civil da Internet) e regulamentação da ANPD.  
**Nota:** documento técnico para validação pelo jurídico/encarregado; não substitui parecer jurídico nem aviso de privacidade institucional.

## 1. Papéis, finalidade e base legal

1. A FiberNET deve identificar formalmente o controlador e os operadores envolvidos (IXC, hospedagem, gateway e demais fornecedores), documentando instruções, responsabilidades, suboperadores, segurança e eliminação.
2. CPF/CNPJ será usado somente para localizar o cadastro, verificar a relação com o contrato e entregar o serviço solicitado.
3. A análise e execução do desbloqueio de confiança terão finalidade restrita à solicitação expressa do cliente. É vedado reaproveitar os dados para publicidade, perfilamento ou finalidade incompatível.
4. A base legal de cada operação deve constar do inventário de tratamento. A execução de contrato e procedimentos preliminares solicitados pelo titular pode ser aplicável (LGPD, art. 7º, V); outras operações podem exigir base legal distinta. Não usar consentimento genérico como justificativa automática.
5. O aviso de privacidade deve informar controlador, contato do encarregado, finalidades, categorias de dados, bases legais, compartilhamentos, retenção e direitos dos titulares.

## 2. Minimização do CPF/CNPJ

1. Validar tamanho e dígitos verificadores antes de consultar o IXC.
2. Normalizar o documento apenas em memória. Não persistir CPF/CNPJ em logs, analytics, URLs, mensagens de erro ou ferramentas de monitoramento.
3. Nunca retornar documento completo, endereço, telefone, e-mail, login, senha, IP, MAC, serial de ONU ou detalhes financeiros desnecessários.
4. Enviar o documento somente no corpo de requisições HTTPS; nunca em query string.
5. Não armazenar CPF/CNPJ em localStorage, sessionStorage, cookies não essenciais ou ferramentas de replay de sessão.
6. Mascarar o documento na interface.
7. CPF é identificador, não segredo. Não o utilizar como fator único de autenticação para uma ação que altera o estado do contrato. Exigir verificação adicional proporcional ao risco, preferencialmente por canal previamente cadastrado ou sessão autenticada.

## 3. Titularidade e prevenção de enumeração

1. O backend deve resolver CPF/CNPJ → cliente IXC → contrato e confirmar que contrato.id_cliente corresponde exatamente ao cliente localizado.
2. Nunca confiar somente no id_contrato recebido do navegador.
3. Respostas públicas devem ser genéricas e não revelar existência de cadastro, quantidade de contratos, nome, endereço ou motivo detalhado de bloqueio.
4. Aplicar rate limit por IP, sessão e sinais de risco; proteção contra automação, tentativas distribuídas e abuso. Limitar tamanho do corpo e validar tipos e formatos.
5. Usar Cache-Control: no-store nas rotas que tratam dados cadastrais ou financeiros.
6. Restringir CORS às origens oficiais necessárias.
7. Não expor endpoints administrativos, listagem de bloqueados ou consulta livre ao IXC.

## 4. Elegibilidade e desbloqueio de confiança

1. O botão só aparece quando o backend confirma a elegibilidade com dados atuais do IXC.
2. Não inferir inadimplência por status genérico (B, BL, CA, CM) nem por status isolado de fatura.
3. O código de bloqueio financeiro deve ser confirmado na documentação e no ambiente real da FiberNET. Não assumir que FA representa bloqueio financeiro sem essa validação.
4. Quando fizer parte da regra de negócio aprovada, exigir fatura aberta e vencida vinculada ao contrato específico.
5. Revalidar titularidade, status e elegibilidade imediatamente antes da ação. Nunca confiar em flag calculada anteriormente no frontend.
6. O limite de uma liberação por mês deve ser aplicado pelo IXC, com resposta inequívoca. Se não houver garantia atômica e confiável, bloquear a operação até existir mecanismo idempotente aprovado. Não simular limite mensal no navegador.
7. HTTP 2xx não comprova sucesso. Só confirmar ao cliente após interpretar resposta inequívoca do IXC e, quando possível, consultar novamente o estado do contrato.
8. Não executar desbloqueio automaticamente após consulta de faturas. Exigir clique explícito e confirmação clara do cliente.
9. Em caso de ambiguidade, indisponibilidade, timeout ou resposta desconhecida do IXC, falhar de forma segura e orientar atendimento.

## 5. Segurança técnica

1. HTTPS/TLS em todas as comunicações externas.
2. Credenciais IXC, JWT e segredos exclusivamente no servidor/secret manager; nunca no frontend, repositório, logs ou resposta HTTP.
3. Separar token administrativo IXC da autenticação dos usuários. O token administrativo nunca será recebido do navegador.
4. Aplicar menor privilégio possível no IXC. Se suportado, usar credencial de leitura para consultas e permissão restrita para desbloqueio.
5. Implementar timeout, controle de concorrência, validação de resposta, idempotência e tratamento seguro de erros.
6. Proteger contra CSRF quando houver autenticação baseada em cookies. Em endpoints públicos, combinar rate limit, controles antiabuso e validação de origem quando aplicável.
7. Usar cabeçalhos de segurança, CSP adequada, dependências atualizadas e revisão periódica de vulnerabilidades.
8. Restringir acesso operacional aos logs por função e exigir MFA para contas administrativas.
9. Não enviar CPF/CNPJ, tokens, dados de contrato ou payload integral do IXC a serviços de observabilidade.
10. Testar IDOR, enumeração, rate limit, replay, injeção e falhas do IXC.

## 6. Logs, auditoria e retenção

1. Registrar apenas o necessário: identificador interno quando indispensável, instante, resultado, código da operação, identificador de correlação e origem técnica minimizada.
2. Não registrar CPF/CNPJ, nome, telefone, e-mail, endereço, senha, token, linha digitável, QR Code PIX ou resposta integral do IXC.
3. Preferir identificador interno ou HMAC com chave secreta rotacionável para correlação. Hash simples de CPF não é anonimização segura.
4. Definir prazo de retenção por categoria e finalidade. Não conservar dados indefinidamente.
5. Diferenciar registros de conexão do provedor e registros de acesso à aplicação.
6. Registros de conexão do provedor observam o art. 13 do Marco Civil: guarda legal de um ano, sob sigilo e em ambiente controlado e seguro. Registros de acesso a aplicações observam o art. 15 quando a FiberNET atuar como provedor de aplicação e estiverem presentes os requisitos legais: seis meses, sob sigilo e em ambiente controlado e seguro. A classificação de cada sistema deve ser validada pelo jurídico.
7. Ao fim do prazo aplicável, eliminar ou anonimizar os dados, salvo obrigação legal, regulatória ou exercício regular de direitos.

## 7. Direitos dos titulares

Disponibilizar canal para confirmação de tratamento, acesso, correção, informação sobre compartilhamento, anonimização/bloqueio/eliminação quando cabível, portabilidade quando aplicável e revisão de decisões automatizadas nos termos legais. Verificar a identidade do solicitante de forma proporcional, sem exigir documentos excessivos.

## 8. Incidentes de segurança

1. Manter procedimento de resposta com responsáveis, classificação, contenção, preservação de evidências, avaliação de risco, comunicação e mitigação.
2. Avaliar incidentes conforme LGPD e Resolução CD/ANPD nº 15/2024.
3. Quando puder haver risco ou dano relevante, observar o prazo regulamentar de três dias úteis para comunicação à ANPD e aos titulares, ressalvadas regras específicas e exceções regulamentares aplicáveis.
4. Manter registro de incidentes por pelo menos cinco anos, inclusive os não comunicados, conforme Resolução CD/ANPD nº 15/2024.
5. Preservar evidências durante a investigação e restringir seu acesso.

## 9. Transparência no modal de 2ª via

Disponibilizar link visível para o Aviso de Privacidade antes da consulta. Texto-base sugerido:

> Ao informar seu CPF/CNPJ, a FiberNET utilizará os dados necessários para localizar seu cadastro e apresentar as faturas e serviços vinculados, conforme as bases legais aplicáveis da LGPD. Consulte o Aviso de Privacidade para conhecer as finalidades, compartilhamentos, prazos de retenção e como exercer seus direitos.

Não dizer “você autoriza” se a base legal adotada não for consentimento. O aviso não substitui a definição formal da base legal.

## 10. Critérios de aceite para produção

- [ ] Controlador, operadores, finalidades e bases legais documentados.
- [ ] Aviso de Privacidade atualizado e acessível no modal.
- [ ] Encarregado/canal de privacidade publicado.
- [ ] Contratos e instruções com IXC, Vercel e demais operadores revisados.
- [ ] CPF/CNPJ ausente de logs, URLs, analytics e erros.
- [ ] Titularidade validada no servidor em toda consulta e ação.
- [ ] Endpoints administrativos protegidos; nenhuma listagem de clientes exposta.
- [ ] Rate limit, anti-enumeração, no-store, CORS restrito e HTTPS ativos.
- [ ] Significado do status de bloqueio financeiro confirmado no IXC.
- [ ] Limite mensal confirmado e aplicado pelo IXC; ação idempotente.
- [ ] Sucesso informado somente após confirmação inequívoca do IXC.
- [ ] Retenção, atendimento a direitos e resposta a incidentes aprovados.
- [ ] Testes de segurança e revisão jurídica concluídos antes do deploy.

## Referências normativas

- LGPD — Lei nº 13.709/2018: arts. 6º, 7º, 9º, 18, 20, 37, 39 e 46 a 50.
- Marco Civil da Internet — Lei nº 12.965/2014: arts. 7º, 10, 11, 13, 15 e 16.
- Resolução CD/ANPD nº 15/2024 — Regulamento de Comunicação de Incidente de Segurança.
- Guia Orientativo de Segurança da Informação para Agentes de Tratamento de Pequeno Porte — ANPD.

Fontes oficiais:
- https://planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709compilado.htm
- https://www2.camara.leg.br/legin/fed/lei/2014/lei-12965-23-abril-2014-778630-normaatualizada-pl.html
- https://www.gov.br/anpd/pt-br/canais_atendimento/agente-de-tratamento/comunicado-de-incidente-de-seguranca-cis

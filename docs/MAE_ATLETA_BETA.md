# Mãe Atleta — versão comercial beta

## Arquitetura e escopo

O repositório existente foi mantido: Django REST Framework + PostgreSQL (produção), React/Vite/TypeScript, autenticação JWT em cookies HTTP-only. O produto é um Web App responsivo; é possível abrir pelo navegador e criar um atalho na tela inicial. Não é um compilado nativo iOS/Android nem foi submetido a lojas.

A versão comercial é uma mudança intencional na regra de acesso: uma assinatura mensal válida dá direito ao **catálogo publicado**, sem atribuição manual de treinos. O modo anterior permanece disponível com `COMMERCIAL_MODE=False`. Não alterar essa flag no ambiente com alunas atuais antes de revisar a migração comercial; contas sem pagamento ficarão sem acesso premium, mas não terão seus históricos apagados.

## Preparação da Hubla

A cliente deverá ser titular da conta financeira, produto, oferta, domínio, SMTP, hospedagem e banco. Crie produto Mãe Atleta, oferta recorrente mensal (um ciclo de 1 mês, quantidade 1) e desative free trial/order bump nesta oferta beta. Cupons, preço promocional, limitação de vagas, cancelamento, chargebacks e reembolsos são geridos pela Hubla. O app não coleta dados de cartão, CPF ou dados bancários; recebe apenas eventos e guarda IDs, versões, valores, moedas, status e datas necessários ao acesso.

1. Abra Integrações → Webhooks, crie integração e copie o token para o ambiente seguro do backend.
2. Configure URL HTTPS pública: `https://SEU-DOMINIO/api/commercial/hubla/webhook/`.
3. Escolha somente o(s) ID(s) de produto(s) Mãe Atleta e envio de faturas por produto, não agregado.
4. Use versão 2.0.0, eventos `invoice.payment_succeeded`, `invoice.refunded`, `invoice.payment_failed`, `invoice.expired`, `invoice.status_updated`, `subscription.created`, `subscription.activated`, `subscription.deactivated`, `subscription.expiring`, `subscription.renewal_disabled`, `subscription.renewal_enabled`. Eventos de membro também são aceitos, quando disponíveis.
5. Em banco de homologação isolado, configure `HUBLA_SANDBOX=True`, envie eventos de teste da Hubla e compare o histórico de envio com a tela Comercial. Em **produção**, `HUBLA_SANDBOX=False` rejeita eventos de exemplo.
6. Execute uma compra real controlada (oferta beta), renovação, cancelamento e reembolso antes da primeira turma paga. Valide o horário de expiração comparando a vigência com a Hubla. A implementação usa o fim do mês seguinte em termos de calendário a partir de `max(dueDate, saleDate)` (+1 mês com ajuste do dia de fim de mês); créditos ou trocas de oferta excepcionais precisam de reconciliação manual. Não ativar trials, planos anuais ou compras em quantidade na beta.

Só `invoice.payment_succeeded` confirmado concede período pago. Um cancelamento de renovação mantém acesso até a expiração. Reembolso integral e chargeback/disputa/cancelamento da fatura retiram a vigência daquela fatura; pagamento de outra fatura válida mantém acesso. Eventos antigos/duplicados são desconsiderados via versão da entidade e chave de idempotência. A desativação de assinatura invalida pagamentos anteriores à desativação. Sem pagamento válido, APIs premium e mídia local protegida respondem 403. A verificação acontece a cada chamada, portanto não depende de cron para expiração.

**Referências oficiais:**
- [Introdução](https://hubla.gitbook.io/docs/webhooks/introducao)
- [Fatura](https://hubla.gitbook.io/docs/webhooks/eventos/fatura)
- [Assinatura](https://hubla.gitbook.io/docs/webhooks/eventos/assinatura)
- [Boas práticas e autenticação](https://hubla.gitbook.io/docs/webhooks/boas-praticas)
- [Cupons](https://help.hub.la/hc/pt-br/como-criar-um-cupom-de-desconto)

## Configuração e deploy

Use um ambiente dedicado, jamais o banco de homologação misturado a pagamentos reais. Em `biagym-backend/.env` (desenvolvimento) ou `.env.production` (compose prod), configure, sem commitar segredos:

```dotenv
COMMERCIAL_MODE=True
HUBLA_WEBHOOK_TOKEN=<token-da-conta>
HUBLA_PRODUCT_IDS=<id-do-produto>
HUBLA_SANDBOX=False
HUBLA_CHECKOUT_URL=https://pay.hubla.com.br/...
PUBLIC_APP_URL=https://seu-dominio
EMAIL_BACKEND=django.core.mail.backends.smtp.EmailBackend
EMAIL_HOST=<host-smtp>
EMAIL_PORT=587
EMAIL_USE_TLS=True
EMAIL_HOST_USER=<usuario-smtp>
EMAIL_HOST_PASSWORD=<segredo-smtp>
DEFAULT_FROM_EMAIL=<email-da-cliente>
JWT_ACCESS_TOKEN_LIFETIME=15
DEBUG=False
SERVE_MEDIA=True
```

Revise SECRET_KEY, JWT_SECRET_KEY, DATABASE_URL, ALLOWED_HOSTS, CORS/CSRF e HTTPS do ambiente conforme README; não desabilite validação TLS nem exponha o PostgreSQL à internet. Nunca use o backend de email console para clientes reais, pois ele grava links de redefinição no log.

```bash
# Em ambiente de homologação com banco separado, depois do backup:
docker compose -f docker-compose.prod.yml --env-file .env.production up -d --build
docker compose -f docker-compose.prod.yml --env-file .env.production exec api python manage.py migrate
docker compose -f docker-compose.prod.yml --env-file .env.production exec api python manage.py check --deploy
```

Em caso de rollback, volte a imagem/código anterior sem reverter migrations destrutivamente antes de salvar os dados. A flag comercial volta ao fluxo anterior, **não é** um substituto para conciliação.

## Operação da cliente

- **Painel administrativo:** /login → Comercial → Conteúdos, Assinantes e Notificações. Criar/editar/excluir exercícios, receitas, textos de nutrição, material educativo, desafios e hábitos. É possível publicar/despublicar e enviar vídeos locais (até 512 MB por arquivo). Os módulos Treinos e Programas existentes montam o catálogo de treinamento; publique apenas material aprovado.
- **Portal:** /aluno → cadastro, verificação por e-mail, senha individual e checkout externo. Quem compra antes de cadastrar recebe link de definição de senha; quem não recebe pode pedir recuperação pelo mesmo e-mail. A administradora consegue ver os registros e o status de acesso sem entrar no banco.
- **Minha jornada:** checklist dos hábitos publicados no dia, nutrição, receitas, desafios e educação, registro e edição de medidas opcionais no histórico, meta semanal configurada pela usuária, sessões concluídas e percentual limitado a 100%. Em Progresso, conquistas individuais refletem a maior sequência registrada, sem ranking público. Não há recomendação alimentar automática.
- **Treinos:** biblioteca/programas publicados, favoritos, conclusão e histórico; player permite pausar e retomar a execução e cronômetro da sessão aberta. A posição é salva no servidor ao pausar e periodicamente durante a sessão.
- **Notificações:** avisos internos às assinantes com acesso. Push nativo, disparo externo de e-mail e agendamento de campanhas não estão incluídos.
- **Vídeos:** upload do app no modo comercial usa backend protegido. URLs externas/publicadas previamente no Supabase não se tornam privadas pelo paywall. Migre vídeos premium para mídia local protegida ou storage privado com URLs assinadas antes de lançar; validar seek/range no celular e capacidade. Conteúdos educativos em vídeo devem usar URL de arquivo reproduzível, não página de player externo.

## Backup, recuperação e privacidade

- Banco PostgreSQL em conta da cliente, com usuário de serviço de privilégio limitado e conta de administração individual com MFA quando disponível. A cliente pode acessar o banco via console seguro do provedor/SSH, não por porta pública; painel é a interface normal.
- Rotina diária de backup criptografado externo (banco, mídia e configurações sem expor segredos). Mantenha cópias em conta separada da cliente, retenção acordada, alertas de falha e teste de restauração periódico.
- Exemplo de backup do PostgreSQL: `pg_dump --format=custom --dbname="$DATABASE_URL" --file=mae_atleta.dump` em host com acesso ao banco. Usar variáveis em ambiente protegido, não colocar credenciais no comando salvo. Restaurar em banco isolado: `pg_restore --exit-on-error --no-owner --dbname="$RESTORE_DATABASE_URL" mae_atleta.dump`. Verificar quantidade de alunas, dados de assinaturas, conteúdos e mídia; nunca restaurar diretamente em produção sem plano aprovado.
- Backup da mídia local: veja `scripts/backup-mae-atleta.sh`, que precisa ser executado no host de produção com `pg_dump`, acesso ao banco e aos containers. O script não agenda nem configura armazenamento remoto; é necessário contratar/definir o destino criptografado, cron e alertas.
- LGPD: dados de medidas e evolução são tratados com cuidado e isolados por usuária. Antes de lançar, a cliente deve aprovar aviso de privacidade, termos, base legal apropriada inclusive para eventual dado sensível, retenção, canal de atendimento a titulares, processo de exclusão/exportação de dados e contrato de operador. Não interpretar este checklist como certificação de conformidade.
- Titularidade: formalizar licença/cessão por escrito, contas e repositório sob controle da cliente, documentação, credenciais por convite seguro e procedimento de saída. Código já versionado no GitHub; não foram transferidas contas nem concedidas senhas.

## Homologação e cronograma

- Testes automatizados: `cd biagym-backend && DEBUG=True python manage.py test apps --settings=config.settings_test`; `cd admin-web && npm ci && npm run build && npm test`.
- Teste de jornada em HTTPS com PostgreSQL: compra pendente, aprovada/duplicada, verificação de email, acesso em navegador e celular, cancelamento no fim do ciclo, falha de renovação, reembolso, expiração mesmo com sessão aberta, restrição às APIs e mídia, reset de senha, CRUD e upload, checkout com cupom, notificações, isolamento de hábitos e medidas, backup e restauração.
- Recomendação de entrega (estimativa, a partir de disponibilidade das credenciais e dos conteúdos): 1–2 dias de configuração de infraestrutura/pagamentos/SMTP; 2–3 dias de homologação e ajustes; 3–5 dias de piloto com turma pequena. Reserve de uma a duas semanas para início da beta comercial, sujeito aos testes reais e aceite.
- Proposta de suporte: 30 dias para correções de defeitos da versão aceita, com escopo, SLA e horas acordados em contrato. Evoluções cobradas/planejadas à parte.
- Custos recorrentes: VPS ou plataforma gerenciada, PostgreSQL/backups, domínio anual, SMTP, armazenamento de vídeos e banda/CDN, taxas Hubla e horas de manutenção. Dimensionar pelos minutos assistidos, bitrate, tamanho do acervo e número de assinantes; solicitar cotação antes de fixar preço. Por exemplo, 100 alunas × 3 vídeos semanais × 50 MB ≈ 60 GB em quatro semanas, sem considerar replays e overhead.
- Lojas: considerar empacotamento nativo/Capacitor posteriormente. Assinatura de conteúdo digital e links a pagamento externo estão sujeitos às regras de cada loja/mercado, análise de publicação e eventual integração de compras internas. Não prometer publicação automática nem assumir que o checkout web da Hubla é aceito dentro dos aplicativos distribuídos nas lojas. A primeira beta pode ocorrer pelo navegador.

## Critérios de liberação

Não iniciar cobranças em escala antes de validar eventos da conta da cliente, SMTP real, rotinas de backup/restauração, privacidade, segurança dos vídeos, fluxo em aparelhos iOS/Android e aceite do painel. A primeira versão adaptada no GitHub não equivale a deploy comercial ou homologação da integração real.

## Revisão de qualidade da versão beta comercial

- Portal da aluna: navegação de cinco áreas, menu lateral em telas largas, atalhos para hábitos/receitas/conteúdos/desafios, meta semanal baseada no banco e biblioteca responsiva. Preservamos a identidade Mãe Atleta e os logos existentes.
- Treino: progresso intermediário por usuária e treino, retomada da posição do vídeo, conclusão idempotente por UUID de sessão. Salvamento periódico e ao pausar; fechamento abrupto pode perder até cerca de 15 segundos. Vídeos externos não recebem a proteção do armazenamento interno.
- Administração: indicadores reais, pesquisa e filtros no servidor, 25 assinantes por página, auditoria de criação/edição/exclusão de conteúdos comerciais e avisos. Exportação individual de dados da jornada (não é auditoria completa de LGPD).
- Segurança: cache privado para API e mídia, CSRF de renovação de sessão, revogação após troca de senha, validação de formatos de upload e suporte a HTTP Range para mídia autorizada. Validação de cabeçalho não substitui antivírus. Configure HTTPS, HSTS (após homologação), SMTP e reverse proxy na implantação.
- Testes: cenários de isolamento, expiração e renovação Hubla simuladas, upload, recuperação de senha, CSRF, mídia publicada/ranges, progresso e relatórios. Playwright tem cenários beta condicionados a credenciais **de teste** fornecidas via ambiente. Não utilize contas reais em testes automatizados.
- Implantação: faça backup, rode migrations e teste restore, configure o domínio público em PUBLIC_APP_URL e valide mídia em celular real. Confira a entrega do SMTP e os eventos reais Hubla no sandbox antes de ativar COMMERCIAL_MODE. Valide segurança com PostgreSQL e revisão externa antes do lançamento aberto.

### Testes de navegador

Inicie backend e frontend em ambiente isolado de homologação e use:
```sh
cd admin-web
npx playwright install chromium
PLAYWRIGHT_BASE_URL=http://127.0.0.1:3000 \
  BETA_STUDENT_EMAIL="$TEST_STUDENT_EMAIL" BETA_STUDENT_PASSWORD="$TEST_STUDENT_PASSWORD" \
  BETA_ADMIN_EMAIL="$TEST_ADMIN_EMAIL" BETA_ADMIN_PASSWORD="$TEST_ADMIN_PASSWORD" \
  npm run test:e2e
```

### Acesso local e encerramento da sessão

Reinicie Django e Vite juntos após atualizar. No desenvolvimento, prefira VITE_API_URL=/api e VITE_API_PROXY_TARGET=http://127.0.0.1:8000. O proxy do Vite encaminha /api e /media. Para acesso direto em portas distintas, mantenha o mesmo nome de host entre navegador e API. A configuração padrão de desenvolvimento permite localhost:3000 e 127.0.0.1:3000.

O cliente compartilha uma consulta de sessão entre as áreas administrativa e da aluna. Uma visita anônima não exige renovação. O logout exige CSRF mesmo com o token de acesso expirado. Falhas de rede são sinalizadas sem confirmar uma saída que o servidor não processou.

Este projeto não registra /sw.js. Se um registro antigo controlar o localhost, confira a origem antes de usar a opção de removê-lo na tela. Se a página não abrir, verifique Application → Service Workers no DevTools, remova o registro antigo daquela origem e reabra as abas.

## Instalação web

Em produção com HTTPS, abra /aluno e use Instalar aplicativo no navegador compatível ou Compartilhar → Adicionar à Tela de Início no Safari. O worker mae-worker.js atende navegações da aluna com aviso de desconexão e opção de nova tentativa. Não armazena treinos, credenciais ou dados pessoais para uso offline. O worker não é registrado no Vite de desenvolvimento.

O CI utiliza bash ./run_tests.sh e bash scripts/test-browser.sh. Este último requer Python com as dependências do projeto, npm ci em admin-web, Chromium do Playwright e portas 3000 e 8000 livres. Cria banco SQLite temporário com contas fictícias, removido no fim.

## Ativação das novas áreas

1. Faça backup, instale as dependências de requirements.txt e execute `python manage.py migrate` antes de trocar o frontend. Inclua as migrações commercial 0003 e 0004. Recompile o painel e ajuste o limite do proxy para 520 MB. O limite por vídeo é 512 MB. Verifique espaço temporário, tempo de upload e reprodução com arquivos reais. A capa automática depende de o navegador decodificar o vídeo local. A administradora pode substituir a imagem.
2. Em Comercial, use Equipe para conceder edição a contas individuais já cadastradas. A equipe usa /aluno/conta. A nutricionista edita receitas e nutrição. A treinadora edita exercícios, desafios, educação e hábitos. Teste cada papel antes de distribuir acessos. O agendamento usa o fuso do navegador. Para substituir a foto inicial publique um banner com imagem autorizada.
3. Financeiro soma faturas atualmente pagas por moeda e mês da venda. Faturas sem valor ficam identificadas. Falhas não comprovam dívida. Consulte a Hubla para taxas, repasses e conciliação. Excel exporta o filtro, enquanto Imprimir gera o PDF da página visível. Verifique eventos e incidentes no painel. Configure alertas externos de disponibilidade e falhas de backup no provedor.
4. Defina PRIVACY_CONTACT. Revise com a responsável os termos, o aviso de privacidade e a retenção de dados financeiros e backups. Exclusão exige senha e EXCLUIR, remove os registros pessoais de acompanhamento e anonimiza a conta. Assinaturas com renovação marcada precisam ser desativadas antes. Em caso de divergência, confira a assinatura com a Hubla. Fotos de evolução são privadas, até 24 por conta e 8 MB por envio.
5. Para exigir 2FA, provisione um segredo independente por administrador em autenticador TOTP e no cofre da aplicação. Gere cada chave com pyotp.random_base32(). ADMIN_TOTP_KEYS recebe um objeto JSON de e-mails minúsculos para chaves Base32 de 32 caracteres. O padrão {} desliga o recurso. Com o recurso ativo, administradores ausentes no mapa ficam bloqueados e o Django Admin é desabilitado. Sincronize o relógio, teste uma segunda conta e mantenha acesso de recuperação ao cofre para troca de chaves. Reinicie o backend após alterações.
6. Para Web Push configure VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY e VAPID_CONTACT (mailto da responsável) em HTTPS. Agende a execução de `python manage.py send_push` a cada minuto no ambiente da API. Cada execução processa até 500 aparelhos e agrupa avisos pendentes em uma chamada genérica por dispositivo. Falhas transitórias são registradas sem reenvio automático. Os avisos completos ficam no aplicativo.
7. Para backup diário, instale restic, clientes PostgreSQL e Docker Compose no servidor. Inicialize um repositório remoto com restic init uma única vez. Configure /etc/mae-atleta/backup.env com permissão 600, DATABASE_URL acessível pelo host, RESTIC_REPOSITORY, RESTIC_PASSWORD_FILE e credenciais do destino. Guarde cópia da senha em cofre separado. Ajuste o caminho em deploy/systemd/mae-backup.service, instale serviço e timer em /etc/systemd/system, execute systemctl daemon-reload e systemctl enable --now mae-backup.timer. Rode o serviço manualmente e confira os logs. Use restic restore latest --tag mae-atleta --target em diretório isolado, confira SHA256SUMS e restaure banco e mídia de teste. Defina retenção no destino antes do lançamento. A verificação de integridade não substitui o ensaio de recuperação.

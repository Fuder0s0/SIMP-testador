# SIMP Testador

Aplicação local inicial para apoiar testes manuais do SIMP. Abre o ambiente de treinamento (TRN) ou homologação (HML) em uma janela de navegador controlada pelo Playwright, acompanha alguns sinais técnicos e organiza anotações para revisão.

## Requisitos e início no Windows

No Windows, execute `Iniciar.bat` para abrir o painel. O Node.js 20 ou superior é necessário; o iniciador procura primeiro uma cópia local em `runtime/node.exe`, depois o Node.js instalado. A pasta `runtime` é específica da máquina e não é publicada no Git. Sem Playwright instalado, o SIMP abre no navegador padrão em **modo manual**: anotações funcionam, mas os erros automáticos e capturas de tela não são coletados.

Para ativar o monitoramento com Playwright, instale Node.js 20 ou superior com npm e execute nesta pasta:

```powershell
npm install
npx playwright install chromium
npm start
```

Abra `http://127.0.0.1:4317` se o painel não aparecer. Para encerrar o servidor, use Ctrl+C no terminal. A instalação das dependências requer acesso à internet e pode depender das configurações de rede da instituição.

1. Escolha **Treinamento (TRN)** ou **Homologação (HML)** e dê um nome à sessão.
2. Clique em **Abrir ambiente**; faça login pessoalmente na janela que se abrir. A ferramenta não solicita nem armazena senhas deliberadamente.
3. Faça o fluxo de teste. O painel atualiza a atividade periodicamente e permite registrar passos, esperado, observado e prioridade. Use **Capturar tela** quando necessário.
4. Em **Sessões e revisão por IA**, selecione a sessão, prepare o texto e revise-o antes de colá-lo em uma IA autorizada.

As sessões e capturas ficam na pasta local `dados/`, excluída do Git. Faça cópias protegidas quando necessário. As capturas não são incluídas no texto para IA: devem ser verificadas e compartilhadas separadamente apenas quando permitido. As sessões ficam disponíveis após reiniciar; para registrar novas ocorrências, inicie uma nova sessão.

## O que é registrado

Mudanças de página (sem parâmetros da URL), exceções JavaScript, indicador genérico de erro de console, falhas de rede, respostas HTTP 4xx/5xx, anotações e capturas feitas pelo usuário. Não grava campos de formulários nem cliques; não captura corpo de requisições ou texto do console. Alguns erros JavaScript, caminhos das URLs, anotações e capturas podem conter informações sensíveis: examine tudo antes de compartilhar. Um erro HTTP ou de console isolado não comprova uma falha funcional.

## Limites desta versão

- Não há IA integrada nem análise automática em tempo real: o botão prepara um texto para revisão manual. Não envia dados a serviços externos.
- Não executa fluxos processuais automaticamente nem conhece os seletores ou regras internas do SIMP. Os fluxos precisam ser mapeados e validados com usuários autorizados.
- A captura automática se refere à primeira aba aberta pela ferramenta; abas adicionais, pop-ups e conteúdo de outras janelas não são monitorados.
- O navegador é visível e a autenticação é feita pelo usuário. Não contorna CAPTCHA, autenticação multifator, certificado ou restrições de acesso.
- A disponibilidade e o comportamento do SIMP dependem da rede e das credenciais de quem executar. A versão inicial não foi validada em uma sessão autenticada.
- Use dados de teste e siga as regras institucionais de acesso, sigilo e proteção de dados. As capturas e os registros ficam em texto/arquivos locais, sem criptografia própria.

## Verificação

Execute `npm test` para rodar os testes locais. Isso não acessa o SIMP nem substitui a validação no ambiente autorizado.

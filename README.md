# ✈️ Partiu! — Viagens da Vivi

Organizador mobile first de viagens, roteiros, finanças e memórias.
**Criado por Vivi Gomes com GPT.**

## 1. Arquivos

```
viagem-com-vivi/
├── index.html
├── css/
│   └── styles.css
├── js/
│   └── app.js
├── assets/
│   ├── icon-192.png
│   ├── icon-512.png
│   └── icon-maskable.png
├── manifest.webmanifest
├── sw.js
├── .nojekyll
├── .gitignore
└── README.md
```

O site usa HTML, CSS e JavaScript puro. Não precisa de npm, banco de dados, chave de API ou dependências externas.

## 2. Testar no computador

1. Extraia o ZIP para uma pasta.
2. No Visual Studio Code, use **Arquivo > Abrir Pasta** e escolha a pasta que contém o index.html.
3. Se tiver a extensão Live Server, clique com o botão direito em index.html e escolha **Open with Live Server**.
4. Alternativamente, tendo Python instalado, abra o terminal na pasta e execute:

```bash
python -m http.server 8080
```

Abra http://localhost:8080 no navegador. Se necessário, experimente `python3 -m http.server 8080`.

Abrir index.html diretamente pode permitir visualizar a interface, mas não é recomendado para testar armazenamento, instalação e modo offline. Use um servidor HTTP local ou HTTPS.

## 3. Criar e publicar no GitHub (sem terminal)

1. Entre em https://github.com e clique no botão **New repository**.
2. Dê o nome `viagem-com-vivi`. Para o GitHub Pages gratuito, escolha **Public**. Não inicialize o repositório com README, licença ou gitignore.
3. Clique em **Create repository**.
4. Na página do repositório vazio, escolha **uploading an existing file** (ou Add file > Upload files).
5. Faça o upload dos arquivos e subpastas que estão DENTRO da pasta viagem-com-vivi, de modo que index.html esteja direto na raiz do repositório, e não numa pasta adicional. Inclua os arquivos ocultos .nojekyll e .gitignore se a interface permitir.
6. Confirme em **Commit changes**.
7. Abra **Settings > Pages**.
8. Em Build and deployment, escolha **Deploy from a branch**.
9. Selecione o branch **main** e a pasta **/(root)** e clique em **Save**.
10. Aguarde a publicação. Volte à página Pages e clique no endereço exibido em **Visit site**.

O link terá o formato: https://SEU-USUARIO.github.io/viagem-com-vivi/

## 4. Alternativa: publicar pelo terminal do VS Code

Crie o repositório vazio no GitHub conforme os passos 1–3 acima. Abra no VS Code a pasta extraída que contém o index.html. Execute os comandos abaixo, substituindo SEU-USUARIO pelo seu usuário do GitHub:

```bash
git init
git add .
git commit -m "Cria organizador de viagens Partiu"
git branch -M main
git remote add origin https://github.com/SEU-USUARIO/viagem-com-vivi.git
git push -u origin main
```

Caso o Git peça sua identidade, configure nome e e-mail. Se o VS Code/Git pedir autenticação, autentique-se na sua conta GitHub. Se a pasta já tiver repositório ou remote, não execute git init ou remote add novamente sem conferir a configuração. Depois, configure Settings > Pages conforme os passos 7–10.

## 5. Usar o aplicativo

- **Início:** crie uma viagem, defina as datas de ida e volta, orçamento e informações. Adicione cada destino com suas datas. A quantidade de dias inclui a ida e a volta.
- **Roteiro:** os dias são criados automaticamente. Selecione Dia 1, Dia 2 etc. Adicione cartões próprios ou selecione cartões do catálogo, incluindo atividades já cadastradas na viagem. Horário, descrição, endereço e link são opcionais. Marque as atividades realizadas.
- **Finanças:** registre gastos avulsos em Despesas. Cadastre contas já pagas e compromissos futuros em Pagamentos. Registre uma parcela como um pagamento separado, com seu próprio vencimento. Ao dar baixa, revise a data em que pagou. O lançamento entra automaticamente no total pago, sem duplicar valores.
- **Diário:** selecione um dia para conferir os gastos e pagamentos efetivamente feitos na data, a divisão por categorias, as compras registradas, a programação realizada e as memórias pessoais.
- **Configurações:** gerencie várias viagens, exporte e importe backup JSON, veja dicas de instalação e privacidade.

O orçamento previsto soma valores pagos e pagamentos em aberto; não é uma previsão automática de despesas que ainda não foram registradas. Valores pagos antes/depois da viagem aparecem no resumo financeiro geral, mas não em um dia fora da viagem.

Os cartões não buscam automaticamente informações de links; inclua as descrições desejadas. A situação "vencido" é calculada quando o aplicativo é aberto/atualizado; não são enviadas notificações externas. Para registrar gastos em moeda estrangeira, converta manualmente para reais.

## 6. Adicionar como aplicativo na tela inicial

Abra o endereço HTTPS do GitHub Pages no celular.
- Android/Chrome: menu ⋮ > Instalar app ou Adicionar à tela inicial.
- iPhone/Safari: Compartilhar > Adicionar à Tela de Início.

Após a primeira abertura online e a instalação do cache, o site pode funcionar offline. Links externos exigem internet. O GitHub Pages hospeda o código, não os dados da viagem.

## 7. Privacidade e backup

Os registros ficam no localStorage do navegador, isolados por origem (protocolo e domínio). Vários caminhos no mesmo domínio podem compartilhar a mesma origem. Não há login, sincronização entre dispositivos, servidor de dados ou criptografia especial. O site publicado é público, mas os dados digitados no navegador não são enviados ao GitHub. Não coloque backups ou documentos pessoais dentro do repositório público.

Exporte backups regularmente em Configurações. Limpar os dados do navegador, usar outro browser/dispositivo ou mudar de domínio pode tornar os registros indisponíveis. A importação substitui todas as viagens após confirmação.

## 8. Atualizar o site

Depois de alterar arquivos no VS Code:
```bash
git status
git add .
git commit -m "Atualiza organizador de viagens"
git push origin main
```

Ao alterar os arquivos da aplicação, incremente a versão da constante CACHE em sw.js, por exemplo de v1 para v2, para renovar o cache offline. O script já tenta buscar os arquivos atualizados pela rede. As alterações do GitHub Pages podem demorar alguns minutos.

Documentação oficial:
https://docs.github.com/pt/pages/getting-started-with-github-pages/creating-a-github-pages-site
https://docs.github.com/pt/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site

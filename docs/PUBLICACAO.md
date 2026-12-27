# Publicação no GitHub

Repositório de destino: `https://github.com/cllaradsl/estudos-da-marinha`

Este projeto foi gerado localmente em `C:\Users\Karen\Documents\Projeto Padrão`, com Git e Node.js instalados e validado (`npm run lint`, `npm run typecheck`, `npm test` — 22 testes). A publicação é feita com sua conta:

## Opção A — GitHub Web + Git local (sem `gh`)

1. Acesse `https://github.com/new`.
2. Nome do repositório: **`estudos-da-marinha`**.
3. Marque **Public** e **não** inicialize com README, `.gitignore` ou licença (o projeto já possui esses arquivos).
4. Clique em **Create repository**.
5. Instale o Git for Windows (`https://git-scm.com/download/win`) e, na pasta do projeto, execute:

```powershell
cd "C:\Users\Karen\Documents\Projeto Padrão"
git init
git add .
git commit -m "feat: scaffold Estudos da Marinha SMV RM2"
git branch -M main
git remote add origin https://github.com/cllaradsl/estudos-da-marinha.git
git push -u origin main
```

Se o Git solicitar autenticação, use um **Personal Access Token (PAT)** com permissão `Contents: Read and write` como senha (ou configure o GitHub Credential Manager).

## Opção B — GitHub CLI

```powershell
cd "C:\Users\Karen\Documents\Projeto Padrão"
gh auth login
gh repo create cllaradsl/estudos-da-marinha --public --source=. --remote=origin --push
```

## Antes de subir

- Nenhuma prova, questão, gabarito ou estatística inventada está incluída: o banco inicia vazio com importador validado.
- `.gitignore` exclui `node_modules/`, `.expo/`, `android/`, `ios/`, builds, credenciais e `data/packages/*` (pacotes oficiais locais).
- Após clonar em outro ambiente, instale Node.js 20 LTS e rode `npm install`, `npm run typecheck`, `npm test` e `npm run android` (ou `npm run build:preview` com EAS).

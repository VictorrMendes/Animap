<div align="center">

  <h1>AniMap</h1>

  <p><strong>Conectando pessoas. Protegendo animais. Transformando comunidades.</strong></p>

  <p>
    Uma rede social geolocalizada que conecta pessoas para facilitar o reencontro
    de animais perdidos, resgates e adoções.
  </p>

  ![Status](https://img.shields.io/badge/status-em%20desenvolvimento-2E7D32?style=flat-square)
  ![React Native](https://img.shields.io/badge/React_Native-0.81-61DAFB?style=flat-square&logo=react&logoColor=black)
  ![Expo](https://img.shields.io/badge/Expo-SDK_54-000020?style=flat-square&logo=expo)
  ![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)
  ![Firebase](https://img.shields.io/badge/Firebase-FFCA28?style=flat-square&logo=firebase&logoColor=black)

  [Sobre](#sobre-o-projeto) ·
  [Experiência](#experiência-do-produto) ·
  [Arquitetura](#arquitetura) ·
  [Como executar](#como-executar) ·

</div>

---

## Sobre o projeto

Encontrar um animal perdido, compartilhar um pedido de ajuda ou procurar um novo lar ainda depende, muitas vezes, de publicações espalhadas por diferentes redes sociais e grupos de mensagens.

O **AniMap** nasce para aproximar essas pessoas e organizar informações sobre animais em uma comunidade colaborativa. A experiência começa no feed social: cada publicação pode ser descoberta, compartilhada e visualizada em um mapa, respeitando sua privacidade de localização.

> Mais do que encontrar um animal no mapa, o AniMap busca conectar as pessoas que podem ajudá-lo.

## Experiência do produto

Conheça as principais telas do AniMap em funcionamento.

<div align="center">

| Feed social | Nova publicação | Explorar |
| :---: | :---: | :---: |
| <img width="230" alt="Feed social do AniMap com publicações de animais" src="https://github.com/user-attachments/assets/a6f47562-1034-4007-9164-ed03e9863878" /> | <img width="230" alt="Formulário de nova publicação com foto, status e localização" src="https://github.com/user-attachments/assets/1a226393-4689-4d48-8855-8d28a9652869" /> | <img width="230" alt="Tela de exploração com busca e filtros de animais, incluindo adoção" src="https://github.com/user-attachments/assets/3c91fce1-d32f-4098-9163-87463c18b075" />|
| Descubra e acompanhe publicações da comunidade. | Registre animais de rua, perdidos, encontrados ou disponíveis para adoção. | Encontre publicações usando filtros e busca. |

</div>

### Funcionalidades do escopo

- **Comunidade:** perfis, publicações, seguidores, curtidas, comentários e compartilhamento.
- **Mapa:** visualização de publicações por localização, filtros por categoria e agrupamento de marcadores.
- **Animais perdidos e encontrados:** registro e associação de possíveis avistamentos, com confirmação do responsável pelo caso.
- **Adoção:** publicações dedicadas e informações relevantes para possíveis adotantes.
- **Histórico do animal:** timeline consolidada após a confirmação do vínculo entre publicações relacionadas.
- **Privacidade:** controle da exposição de localização e regras de acesso aos dados.

O projeto está em desenvolvimento. A lista representa o escopo de produto documentado, não uma garantia de que todas as jornadas estejam disponíveis em uma versão publicada.

## Arquitetura

A arquitetura adota uma organização **Feature First** e separação em camadas para manter a interface, as regras de negócio e as integrações desacopladas.



A interface utiliza hooks para coordenar os dados, enquanto os services encapsulam operações de domínio e integrações externas. As regras de negócio não ficam acopladas às telas.

### O principal desafio de engenharia

Diferentes pessoas podem fotografar o mesmo animal em locais próximos e publicar informações com apelidos distintos. Consolidar automaticamente esses registros poderia produzir associações incorretas e comprometer a integridade do histórico.

Por isso, o **Post** é a entidade central do AniMap. Um **Animal** é uma entidade derivada, criada ou vinculada somente após confirmação explícita do responsável pelo caso.

Essa decisão preserva a independência das publicações, evita modificações indevidas em registros de terceiros e mantém a rastreabilidade do histórico.

## Stack tecnológica

| Área | Tecnologias |
| --- | --- |
| Mobile | React Native, Expo SDK 54, TypeScript |
| Interface | NativeWind, Tailwind CSS, Expo Router |
| Estado e cache | Zustand, TanStack Query |
| Backend e dados | Firebase Authentication, Cloud Firestore |
| Imagens | Cloudinary |
| Geolocalização | Expo Location, geofire-common |
| Mapa | react-native-maps e tiles CARTO na implementação atual |
| Formulários e validação | React Hook Form, Zod |
| Qualidade | Jest, ESLint, TypeScript, testes de Firestore Security Rules |


## Estrutura do projeto

```text
animap/
├── assets/               # Fontes e recursos visuais
├── docs/                 # Documentação de engenharia
├── mockups/              # Protótipos HTML das principais jornadas
├── scripts/              # Scripts auxiliares e de validação
├── src/
│   ├── app/              # Rotas e layouts do Expo Router
│   ├── constants/        # Constantes e enums
│   ├── features/         # Módulos organizados por funcionalidade
│   │   ├── auth/
│   │   ├── feed/
│   │   ├── posts/
│   │   ├── map/
│   │   ├── lost/
│   │   ├── adoption/
│   │   └── animals/
│   ├── shared/           # Componentes, hooks, services e utilitários
│   ├── theme/            # Tokens do Design System
│   └── types/            # Tipos compartilhados
├── firestore.rules       # Políticas de acesso aos dados
├── firestore.indexes.json
└── package.json
```

## Segurança e qualidade

A abordagem de engenharia prevê:

- Controle de acesso no Firestore com Security Rules.
- Localização aproximada para registros públicos de animais perdidos e encontrados.
- Confirmação explícita no processo de matching.
- Transações para preservar a consistência de operações envolvendo vários documentos.
- Tipagem estrita e separação de responsabilidades.
- Testes de lógica de aplicação e de regras de acesso.

Os scripts disponíveis no repositório são:

```bash
npm run lint
npm run typecheck
npm test
npm run test:rules
```

## Como executar

### Pré-requisitos

- Node.js LTS compatível com Expo SDK 54 e npm.
- Um projeto Firebase com Authentication e Firestore configurados.
- Uma conta Cloudinary com um preset de upload unsigned restrito.
- Ambiente de desenvolvimento mobile compatível com Expo SDK 54.

```bash
git clone https://github.com/VictorrMendes/Animap.git
cd Animap
npm ci

cp .env.example .env
```

Preencha o arquivo `.env` com as configurações públicas do projeto Firebase e do Cloudinary, seguindo [`.env.example`](./.env.example). Nunca inclua o API Secret do Cloudinary no aplicativo.

Inicie o servidor de desenvolvimento:

```bash
npm run start
```

<div align="center">

  <strong>Desenvolvido por Victor Mendes</strong>

  [GitHub](https://github.com/VictorrMendes) · [Portfólio](https://www.vmstorm.com.br) · [LinkedIn](https://www.linkedin.com/in/victor-mendes-de-souza-728270234/)

  <sub>Tecnologia a serviço de quem precisa de ajuda.</sub>

</div>

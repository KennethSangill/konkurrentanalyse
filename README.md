# Konkurrentanalyse

En pragmatisk, lokal-kørbar Next.js-applikation til konkurrentanalyse af websites. Appen crawler relevante sider, udtrækker tekst- og struktursignaler, estimerer keyword overlap/content gaps, brand archetype og ICP, og samler det i et UI samt gemmer resultatet i SQLite via Prisma.

## Stack

- Next.js App Router + React + TypeScript
- Prisma + SQLite
- OpenAI API til sammenlignende analyse
- Cheerio til parsing af HTML
- Zod til validering og schema-baserede outputs

## Features i første version

- Inputmodel med `ownSite`, konkurrenter, crawl mode, market context og seed keywords
- Crawl-strategi med homepage, first-level og udvalgte second-level sider
- Content extraction af title, meta, headings, body summary, CTA'er, trust signals og links
- Website summaries per domæne
- Keyword overlap, messaging gaps og topic coverage gaps
- Heuristisk brand archetype- og ICP-detektion
- SERP-interface med stub/fallback, så live integration kan tilføjes senere
- OpenAI-baseret sammenlignende analyse med fallback til deterministisk heuristik
- Persistens af runs, domænesnapshots, pagesnapshots og resultater
- UI til ny analyse, historik og resultatside

## Projektstruktur

```text
app/
  api/
  analyses/
  new/
components/
lib/
  analysis/
  crawler/
  db/
  extractor/
  openai/
  serp/
  utils/
prisma/
types/
```

## Lokal opsætning

1. Sørg for at have Node.js installeret lokalt. Miljøet her havde ikke `node` eller `git` tilgængeligt, så installation og init skal køres på din maskine.
2. Kopiér `.env.example` til `.env`.
3. Udfyld mindst `DATABASE_URL` og eventuelt `OPENAI_API_KEY`.
4. Installer dependencies:

```bash
npm install
```

5. Generér Prisma-klienten og opret SQLite-databasen:

```bash
npm run prisma:generate
npm run db:push
```

6. Start udviklingsserveren:

```bash
npm run dev
```

7. Åbn [http://localhost:3000](http://localhost:3000)

## Miljøvariabler

```env
DATABASE_URL="file:./dev.db"
OPENAI_API_KEY=""
OPENAI_MODEL="gpt-4.1-mini"
OPENAI_TIMEOUT_MS="60000"
SERP_PROVIDER="stub"
SERP_API_KEY=""
HTTP_TIMEOUT_MS="15000"
DOMAIN_TIMEOUT_MS="45000"
CRAWL_CAP_LIGHT="15"
CRAWL_CAP_STANDARD="30"
MAX_COMPETITORS="10"
```

## API

- `POST /api/analyze`
- `GET /api/health`
- `GET /api/analyses`
- `GET /api/analyses/:id`

### Eksempel på analyze payload

```json
{
  "ownSite": "https://example.com",
  "competitorSites": ["https://competitor-one.com", "https://competitor-two.com"],
  "analysisName": "Q2 benchmark",
  "marketContext": "B2B SaaS for pipeline analytics",
  "targetCountry": "Denmark",
  "targetLanguage": "English",
  "seedKeywords": ["pipeline analytics", "revenue intelligence"],
  "crawlMode": "standard"
}
```

## Hvordan analysen virker

1. Input valideres og URL'er normaliseres.
2. Et `AnalysisRun` oprettes i databasen.
3. Hvert website crawles ud fra MVP-strategien med caps og timeouts.
4. HTML parses og reduceres til page-level summaries og aggregate site summaries.
5. Systemet bygger keywordanalyse, SERP-estimat, brandprofil og ICP-estimat.
6. OpenAI bruges til den endelige sammenlignende analyse, hvis API-key er sat.
7. Hvis OpenAI ikke er sat op eller returnerer ugyldigt output, bruges en deterministisk fallback.
8. Resultat og snapshots gemmes i SQLite og vises i UI.

## Bemærkninger og begrænsninger

- SERP-laget er i første version et estimeret fallback-lag, ikke en live rank tracker.
- Visuel styrke estimeres kun ud fra struktur- og indholdssignaler, ikke screenshots.
- Crawl er bevidst pragmatisk og fokuserer på commercial signal pages frem for fuld-site scraping.
- Enkelte sidefejl stopper ikke hele analysen; der returneres stadig et resultat, hvis datagrundlaget er tilstrækkeligt.

## Git og repo

Jeg har oprettet repo-hygiejne-filer som `.gitignore`, `.gitattributes` og `.editorconfig`.

Når du har `git` installeret lokalt, kan du køre:

```bash
git init
git branch -M main
git remote add origin https://github.com/KennethSangill/konkurrentanalyse.git
git add .
git commit -m "Initial MVP for competitor analysis app"
git push -u origin main
```


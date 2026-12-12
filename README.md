# SISREDS — Sistema Inteligente de Segurança em Redes Sociais

Extensão de navegador que detecta **URLs maliciosas** e **notícias falsas** em tempo real, combinando análise de reputação (VirusTotal) com um classificador de texto baseado em **BERTimbau**.

> Trabalho de Conclusão de Curso — Licenciatura em Computação e Informática, UFERSA (Campus Angicos). Defendido em dezembro de 2026 com **nota máxima**.
> Orientador: Prof. Dr. Sairo Raoni dos Santos.

## O problema

Redes sociais são o principal vetor de desinformação e golpes: mais de 40% do tráfego para sites de fake news chega por links sociais, e a maioria dos brasileiros tem dificuldade em distinguir notícia falsa de verdadeira (DataSenado, 2024). O SISREDS coloca a verificação **dentro do navegador**, no momento em que o usuário encontra o conteúdo.

## Como funciona

```
┌─────────────────┐      ┌──────────────────┐      ┌─────────────────────┐
│   Extensão      │ ───► │  Backend Flask   │ ───► │  Motor de URLs      │
│   (Chrome/      │      │  (API REST)      │      │  (VirusTotal)       │
│    Firefox)     │ ◄─── │                  │      ├─────────────────────┤
│                 │      │                  │ ───► │  Motor de Fake News │
│  • URL atual    │      │                  │      │  (BERTimbau+spaCy)  │
│  • Texto        │      │                  │      ├─────────────────────┤
│    selecionado  │      │                  │ ───► │  OCR (Tesseract)    │
│  • Imagem       │      │                  │      │  p/ prints de       │
│    com texto    │      │                  │      │  WhatsApp etc.      │
└─────────────────┘      └──────────────────┘      └─────────────────────┘
```

Três formas de análise, com alerta em três níveis (seguro / suspeito / ameaça):

1. **URL atual** — consultada na API do VirusTotal; a classificação segue a regra: ≥2 mecanismos apontando malícia = **maliciosa**, 1 = **suspeita**, 0 = **legítima**.
2. **Texto selecionado** — classificado pelo modelo BERTimbau fine-tuned, com busca de notícias relacionadas (Google News) para o usuário conferir a fonte.
3. **Imagem com texto** — OCR com Tesseract extrai o texto (ex.: print de WhatsApp) e envia ao motor de fake news.

## Resultados

| Módulo | Base de teste | Acurácia | Precision | Recall | F1 |
|---|---|---|---|---|---|
| URLs maliciosas | 50 URLs (25 legítimas + 25 maliciosas, URLhaus) | **98,00%** | — | 96,00% | 97,96% |
| Fake news | 1.440 notícias (Fake.br Corpus) | **98,75%** | 98,48% | 99,03% | 98,75% |

O classificador de notícias foi treinado com 7.200 notícias (3.600 verdadeiras + 3.600 falsas), divisão 80/20, 3 épocas, lotes de 8.

## Tecnologias

- **Extensão:** JavaScript, HTML, CSS (Manifest V3 — Chrome e Firefox)
- **Backend:** Python, Flask, Flask-CORS
- **IA/NLP:** BERTimbau (Hugging Face Transformers), spaCy (`pt_core_news_sm`), Pandas, scikit-learn
- **Segurança:** API do VirusTotal
- **OCR:** Tesseract

## Como rodar

### Backend

```bash
git clone https://github.com/Joaolucas777666/SISREDS.git
cd SISREDS
python -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env            # e preencha sua chave do VirusTotal
python backend/app.py
```

> A chave gratuita da API do VirusTotal pode ser obtida em https://www.virustotal.com (limite da API pública: 500 requisições/dia, 4/minuto).
> O OCR requer o [Tesseract](https://github.com/tesseract-ocr/tesseract) instalado no sistema.

### Extensão

1. Abra `chrome://extensions` (ou `about:debugging` no Firefox).
2. Ative o **modo desenvolvedor**.
3. Clique em **Carregar sem compactação** e selecione a pasta `extension/`.
4. Com o backend rodando, o popup mostra "Backend Online!".

## Estrutura do repositório

```
SISREDS/
├── backend/
│   ├── app.py                  # API Flask (rotas /api/*)
│   └── modules/
│       ├── url_detector/       # Motor de URLs (VirusTotal + regra de decisão)
│       └── fakeNews_detector/  # Motor de fake news (BERTimbau, spaCy, treino)
└── extension/                  # Extensão do navegador (popup, content, background)
```

## Limitações e trabalhos futuros

- A análise de URLs depende dos dados do VirusTotal e dos limites da API pública.
- Módulos de detecção de **bots** e **deepfakes** estão projetados, mas não implementados (complexidade e escopo do TCC).
- A confiança do classificador reflete os dados de treino; notícias fora do domínio podem degradar o desempenho.

## Autor

**João Lucas Fernandes** — Licenciatura em Computação e Informática (UFERSA)
GitHub: [@Joaolucas777666](https://github.com/Joaolucas777666)

## Licença

MIT — veja [LICENSE](LICENSE).

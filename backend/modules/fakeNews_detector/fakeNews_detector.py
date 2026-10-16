from pathlib import Path # chamando a classe Path da biblioteca pathlib para manipulação de caminhos de arquivos e diretórios
from transformers import AutoTokenizer, AutoModelForSequenceClassification # chamando as classes AutoTokenizer e AutoModelForSequenceClassification da biblioteca transformers
from .extrator_palavras import extrair_termos_busca # chamando a função extrair_termos_busca do arquivo extrator_palavras.py
from .buscador import buscar_noticias # chamando a função buscar_noticias do arquivo buscador.py
import torch # chamando a biblioteca torch para manipulação de tensores e operações de aprendizado profundo

# CAMINHO DO MODELO TREINADO 

# Obtém o caminho da pasta onde este arquivo está localizado.
pasta_atual = Path(__file__).resolve().parent

# Define o caminho da pasta que contém o modelo BERT treinado.
caminho_modelo = pasta_atual / "modelo_treinado"

# CARREGANDO TOKENIZER

tokenizer = AutoTokenizer.from_pretrained(caminho_modelo)

# CARREGANDO MODELO TREINADO

modelo = AutoModelForSequenceClassification.from_pretrained(caminho_modelo)

# COLOCANDO O MODELO EM MODO DE AVALIAÇÃO

modelo.eval()

def classificar_noticia(texto):
    entradas = tokenizer(
        texto,
        padding="max_length",
        truncation=True,
        max_length=256,
        return_tensors="pt"
    )

    with torch.no_grad():
        saida = modelo(
            input_ids=entradas["input_ids"],
            attention_mask=entradas["attention_mask"]
        )

    # Transforma os logits em probabilidades
    probabilidades = torch.softmax(saida.logits, dim=1)

    # Pega a classe com maior probabilidade
    classe = torch.argmax(probabilidades, dim=1).item()

    # Pega a porcentagem da classe escolhida
    confianca = probabilidades[0][classe].item() * 100

    return classe, confianca



def analisar_noticia(texto):
    # Verifica se o texto é válido
    texto = texto.strip()

    if not texto:
        raise ValueError("O texto da notícia não pode estar vazio.")

    # Classifica a notícia usando a função do BERT
    resultado, confianca = classificar_noticia(texto)

    # Converte o resultado numérico em texto
    if resultado == 0:
        classificacao = "Falsa"
    else:
        classificacao = "Verdadeira"

    # Extrai os termos da notícia
    termos = extrair_termos_busca(texto)

    # Busca notícias relacionadas aos termos extraídos
    noticias_relacionadas = buscar_noticias(
        termos,
        limite=5
    )

    # Retorna os resultados para o Flask
    return {
        "classificacao": classificacao,
        "confianca": round(confianca, 2),
        "termos_busca": termos,
        "noticias_relacionadas": noticias_relacionadas
    }

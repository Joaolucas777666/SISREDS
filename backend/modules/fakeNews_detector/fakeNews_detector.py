from transformers import AutoTokenizer, AutoModelForSequenceClassification # chamando as classes AutoTokenizer e AutoModelForSequenceClassification da biblioteca transformers
from extrator_palavras import extrair_termos_busca # chamando a função extrair_termos_busca do arquivo extrator_palavras.py
from buscador import buscar_noticias # chamando a função buscar_noticias do arquivo buscador.py
import torch # chamando a biblioteca torch para manipulação de tensores e operações de aprendizado profundo

# CAMINHO DO MODELO TREINADO 

caminho_modelo = "modelo_treinado"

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

# TESTE DO CLASSIFICADOR

# usuario coloca uma notícia para ser classificada como verdadeira ou falsa, 
# e o programa retorna a classificação e a confiança do modelo.
#  Em seguida, extrai termos de busca da notícia e busca notícias
#  relacionadas usando esses termos.
print("Digite uma notícia para ser classificada como verdadeira ou falsa:")
print("Quando terminar, digite 'FIM' em uma nova linha para encerrar a entrada.")

texto_teste = ""
while True:
    linha = input()
    if linha == "FIM":
        break
    texto_teste += linha + " "  

resultado, confianca = classificar_noticia(texto_teste)

if resultado == 0:
    print("\nResultado: NOTÍCIA FALSA")
else:
    print("\nResultado: NOTÍCIA VERDADEIRA")

print(f"Confiança do modelo: {confianca:.2f}%")

# Extrai os termos da notícia
extrair_termos = extrair_termos_busca(texto_teste)
print("\nTermos de busca extraídos da notícia:")
for termo in extrair_termos:
    print(f"- {termo}")

# Busca notícias relacionadas
noticias_relacionadas = buscar_noticias(extrair_termos, limite=5)
print(f"\nNotícias relacionadas: {len(noticias_relacionadas)}")
for noticia in noticias_relacionadas:
    print("\nTítulo:", noticia["titulo"])
    print("Fonte:", noticia["fonte"])
    print("Data:", noticia["data_publicacao"])
    print("Link:", noticia["link"])  
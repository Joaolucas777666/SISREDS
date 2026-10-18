#importando o flask e o render_template para renderizar o html
#  e jsonify para retornar json e cors para permitir requisições de outros domínios
from flask import Flask, render_template, jsonify, request  # Importa os recursos do Flask usados pelas rotas.
from flask_cors import CORS # Permite que a extensão do navegador envie requisições para o backend mesmo em domínios diferentes.
from io import BytesIO  # Permite abrir em memória os bytes da imagem enviada.
import shutil  # Localiza o executável do Tesseract no PATH do sistema.
from PIL import Image, UnidentifiedImageError  # Abre, valida, converte e recorta imagens.
import pytesseract  # Conecta o Python ao programa Tesseract instalado.

from modules.url_detector.url_detector import adicionar_fila
from modules.fakeNews_detector.fakeNews_detector import analisar_noticia

# criando a aplicação flask
app = Flask(__name__)  # Cria a aplicação Flask do backend.
app.config["MAX_CONTENT_LENGTH"] = 12 * 1024 * 1024  # Limita cada envio a 12 MB.

# Usa o Tesseract do PATH; no Windows, tenta também o caminho padrão do instalador.
pytesseract.pytesseract.tesseract_cmd = (  # Define qual executável o pytesseract deve chamar.
    shutil.which("tesseract")  # Prefere encontrar o Tesseract configurado no PATH.
    or r"C:\Program Files\Tesseract-OCR\tesseract.exe"  # Usa o caminho padrão no Windows como alternativa.
)

# permitindo requisições de outros domínios
CORS(app)

# criando a rota para a página inicial
@app.route("/")

# criando a função para renderizar o html
def inicio():
    return render_template("index.html")

# criando rota de teste da API
@app.route("/api/status")
# criando a função para retornar o status da API
def api_status():
    # retornando um json com o status da API
    return jsonify({"status": "Online!",
                    "Sistema": "SISREDS"
                    })

# criando rota para analisar a url
@app.route("/api/analisar-url", methods=["POST"])
# criando a função para analisar a url
def analisar_url_api():
        # obtendo a url do corpo da requisição
        dados = request.get_json()
        url = dados["url"]

        # imprimindo a url recebida no console do terminal
        print(f"\nURL recebida: {url}")

        resultado = adicionar_fila(url)

        print(f"\nUrl analisada com Sucesso!: {resultado}")

        return jsonify(resultado)


# criando rota para analisar noticias
@app.route("/api/analisar-noticia", methods=["POST"])
def analisar_noticia_api():
        # obtendo a noticia do corpo da requisição
        dados = request.get_json()
        noticia = dados["noticia"]

        # imprimindo a noticia recebida no console do terminal
        print(f"\nNotícia recebida: {noticia}")

        resultado = analisar_noticia(noticia)

        print(f"\nNotícia analisada com Sucesso!: {resultado}")

        return jsonify(resultado)


# A próxima rota recebe a captura da aba para realizar OCR e analisar o texto resultante.
@app.route("/api/analisar-imagem", methods=["POST"])  # Registra o endereço e aceita somente requisições POST.

def analisar_imagem_api():  # Implementa o recebimento, recorte, OCR e análise da imagem.
        # Obtém do multipart o arquivo enviado pela extensão.
        arquivo = request.files.get("imagem")  
        # O restante da rota só pode seguir se o arquivo foi enviado.
        if not arquivo:  
            return jsonify({"erro": "A captura da imagem não foi recebida."}), 400  # Informa erro se não veio arquivo.

        try:  # Este bloco valida a imagem antes de executar o OCR.
            imagem = Image.open(BytesIO(arquivo.read()))  # Lê os bytes recebidos e tenta abrir uma imagem.
            if imagem.width * imagem.height > 25_000_000:  # Recusa capturas com mais de 25 milhões de pixels.
                return jsonify({"erro": "A captura tem resolução acima do limite permitido."}), 413  # Evita processar imagens enormes.
            
            imagem.load()  # Carrega os pixels enquanto o arquivo em memória ainda está disponível.
            imagem = imagem.convert("RGB")  # Padroniza o formato de cor para o recorte e o OCR.
        except (UnidentifiedImageError, OSError, Image.DecompressionBombError):  # Captura formatos inválidos, falhas de leitura e imagens perigosas.
            return jsonify({"erro": "O arquivo recebido não é uma imagem válida."}), 400  # Responde sem deixar falha de leitura interromper a rota.

        try:  # Este bloco converte e valida os dados de posição enviados pela extensão.
            x = float(request.form["x"])  # Lê a posição horizontal da imagem na janela do navegador.
            y = float(request.form["y"])  # Lê a posição vertical da imagem na janela do navegador.
            largura = float(request.form["largura"])  # Lê a largura visível da imagem em pixels CSS.
            altura = float(request.form["altura"])  # Lê a altura visível da imagem em pixels CSS.
            
            viewport_largura = float(request.form["viewport_largura"])  # Lê a largura visível da janela para calcular escala.
            viewport_altura = float(request.form["viewport_altura"])  # Lê a altura visível da janela para calcular escala.
            
            if min(x, y) < 0 or min(largura, altura, viewport_largura, viewport_altura) <= 0:  # Rejeita posição negativa ou dimensões sem área.
                raise ValueError  # Considera inválidas posições negativas ou dimensões nulas.
        except (KeyError, TypeError, ValueError):  # Trata campo ausente, valor não numérico ou coordenada inválida.
            return jsonify({"erro": "As coordenadas da imagem são inválidas."}), 400  # Informa quando faltam ou estão erradas as coordenadas.

        escala_x = imagem.width / viewport_largura  # Converte pixels CSS em pixels reais da captura no eixo horizontal.
        escala_y = imagem.height / viewport_altura  # Faz a conversão equivalente no eixo vertical.
        esquerda = max(0, int(x * escala_x))  # Calcula o limite esquerdo do recorte, sem sair da captura.
        topo = max(0, int(y * escala_y))  # Calcula o limite superior do recorte, sem sair da captura.
        direita = min(imagem.width, int((x + largura) * escala_x))  # Calcula o limite direito dentro da captura.
        base = min(imagem.height, int((y + altura) * escala_y))  # Calcula o limite inferior dentro da captura.

        if direita <= esquerda or base <= topo:  # Confirma que as coordenadas formam um retângulo visível.
            return jsonify({"erro": "A imagem selecionada está fora da área capturada."}), 400  # Impede um recorte vazio ou invertido.

        recorte = imagem.crop((esquerda, topo, direita, base))  # Isola somente a região da imagem que o usuário clicou.

        try:  # Este bloco chama o motor OCR e converte falhas do programa em respostas HTTP.
            
             # Executa OCR em português e remove espaços externos. 
             # Chama o Tesseract para extrair texto da imagem recortada.
            texto = pytesseract.image_to_string(recorte, lang="por").strip() 
        
        except pytesseract.TesseractNotFoundError:  # Trata o caso em que o executável do Tesseract não está instalado ou acessível.
            return jsonify({"erro": "O executável do Tesseract não foi encontrado."}), 503  # Explica quando o programa do OCR não está acessível.
        except pytesseract.TesseractError as erro:  # Trata erros retornados pelo próprio Tesseract.
            return jsonify({"erro": f"Falha ao executar o OCR: {erro}"}), 500  # Devolve ao cliente detalhes de uma falha do Tesseract.

        if not texto:  # O detector não deve receber uma string vazia.
            return jsonify({"erro": "Nenhum texto foi identificado na imagem."}), 422  # Para o fluxo se o OCR não encontrou palavras.

#==============================================================================================================================================================
        # chama a função de análise de notícias com o texto extraído da imagem
        resultado = analisar_noticia(texto)  
        
        # Retorna o texto OCR junto com a classificação do detector.
        # O operador ** desempacota o dicionário resultado para incluir suas chaves e valores no JSON final.
        return jsonify({"texto_extraido": texto, **resultado})  


@app.errorhandler(413)  # Registra um tratamento específico para envios acima do limite de tamanho.
def imagem_muito_grande(_erro):  # Converte a rejeição de tamanho em uma mensagem JSON legível.
        return jsonify({"erro": "A captura excede o limite de 12 MB."}), 413  # Explica o limite quando o Flask rejeita o envio.

# condicional para rodar a aplicação
if __name__ == "__main__":
    app.run(debug=True)
    

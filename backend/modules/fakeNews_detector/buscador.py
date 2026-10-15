import urllib.request  # Realiza requisições pela internet.
import urllib.parse  # Trabalha com URLs e parâmetros de consulta.
import xml.etree.ElementTree as ET  # Analisa e manipula XML.


def buscar_noticias(termos_busca, limite=10):
    """
    Pesquisa notícias relacionadas no Google News RSS.

    Args:
        termos_busca (list[str] | str):
            Palavras-chave extraídas da notícia.

        limite (int):
            Quantidade máxima de resultados desejados.

    Returns:
        list[dict]: Lista com os dados das notícias encontradas.
    """

    # Garante que termos_busca seja uma lista.
    if isinstance(termos_busca, str):
        termos_busca = [termos_busca]

    # Remove termos vazios e duplicados, preservando a ordem.
    termos = []

    for termo in termos_busca:
        # Ignora itens que não sejam strings.
        if not isinstance(termo, str):
            continue

        termo = termo.strip()

        # Adiciona apenas termos válidos e não duplicados.
        if termo and termo.casefold() not in {
            item.casefold() for item in termos
        }:
            termos.append(termo)

    # Encerra a busca se não houver termos válidos.
    if not termos:
        return []

    # Garante um limite válido de resultados.
    # O limite deve ser um número inteiro positivo.
    if not isinstance(limite, int) or isinstance(limite, bool):
        raise ValueError("O limite deve ser um número inteiro.")

    if limite <= 0:
        return []

    # Limita a consulta a cinco termos.
    termos = termos[:5]

    # Coloca expressões com várias palavras entre aspas.
    # Monta a string de consulta para o Google News RSS.
    # o join() cria uma string única com os termos separados por espaço.
    consulta = " ".join(
        f'"{termo}"' if " " in termo else termo
        for termo in termos
    )

    # Configura a pesquisa para português do Brasil.
    parametros = {
        "q": consulta,
        "hl": "pt-BR",
        "gl": "BR",
        "ceid": "BR:pt-419"
    }

    # Monta a URL correta do Google News RSS.
    url = (
        "https://news.google.com/rss/search?"
        + urllib.parse.urlencode(parametros)
    )

    # Prepara a requisição HTTP.
    requisicao = urllib.request.Request(
        url,
        headers={
            "User-Agent": "Mozilla/5.0 (compatible; SISREDS/1.0)"
        }
    )

    try:
        # Faz a requisição ao RSS com limite de tempo.
        # O timeout é definido para 15 segundos para evitar que a função fique travada indefinidamente.
        with urllib.request.urlopen(
            requisicao, timeout=15
        ) as resposta:
            conteudo_xml = resposta.read()

        # Converte o XML recebido em uma estrutura pesquisável.
        raiz = ET.fromstring(conteudo_xml)

        noticias = []

        # Cada item representa uma notícia no RSS.
        for item in raiz.findall("./channel/item"):
            noticia = {
                # extrai o título, link e data de publicação da notícia.
                "titulo": item.findtext(
                    "title", default=""
                ).strip(),
                "link": item.findtext(
                    "link", default=""
                ).strip(),
                "data_publicacao": item.findtext(
                    "pubDate", default=""
                ).strip(),
                "fonte": ""
            }

            # Obtém o nome da fonte da notícia.
            # usando o elemento <source> do RSS, se disponível.
            elemento_fonte = item.find("source")

            # se o elemento <source> existir, extrai o texto e remove espaços em branco.
            if elemento_fonte is not None:
                noticia["fonte"] = (
                    elemento_fonte.text or ""
                ).strip()

            # Ignora resultados sem título ou link.
            if noticia["titulo"] and noticia["link"]:
                noticias.append(noticia)

            # Interrompe quando atingir o limite solicitado.
            if len(noticias) >= limite:
                break

        return noticias

    except Exception as erro:
        print(f"Erro ao buscar notícias: {erro}")
        return []


# Executa um teste quando este arquivo for iniciado diretamente.
if __name__ == "__main__":
    termos_teste = [
        "Raffa Moreira",
        "morreu"
    ]

    resultados = buscar_noticias(termos_teste, limite=5)

    if resultados:
        for noticia in resultados:
            print("\nTítulo:", noticia["titulo"])
            print("\nFonte:", noticia["fonte"])
            print("\nData:", noticia["data_publicacao"])
            print("\nLink:", noticia["link"])
            print("\n-" * 50)
    else:
        print("Nenhuma notícia encontrada ou ocorreu um erro na busca.")

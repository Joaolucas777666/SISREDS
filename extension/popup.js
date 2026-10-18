// Consulta o Flask para verificar se o backend está funcionando.
async function verificarBackend() {
    try {
        const resposta = await fetch("http://127.0.0.1:5000/api/status");
        const dados = await resposta.json();

        document.getElementById("status").textContent =
            "Backend " + dados.status + " Estamos de olho...👀";
    } catch (erro) {
        document.getElementById("status").textContent =
            "🔴 Backend não está disponível";

        console.error("Erro ao verificar o backend:", erro);
    }
}


// Mostra o resultado da análise da URL, se houver um salvo.
async function mostrarResultado() {
    const dados = await chrome.storage.local.get([
        "resultadoAnalise",
        "urlAnalisada"
    ]);

    console.log(">>> RESULTADO ARMAZENADO:", dados);

    if (!dados.resultadoAnalise) {
        console.log("Nenhum resultado de análise de URL encontrado.");
        return;
    }

    const resultado = dados.resultadoAnalise;
    const btnDetalhes = document.getElementById("btnDetalhes");

    btnDetalhes.hidden = true;

    // Remove os temas anteriores antes de aplicar o tema desta URL.
    document.body.classList.remove(
        "tema-legitima",
        "tema-suspeita",
        "tema-maliciosa"
    );

    if (resultado.classificacao === "Maliciosa") {
        document.body.classList.add("tema-maliciosa");

        document.getElementById("resultado").textContent =
            "🔴 Atenção! Foi identificada uma possível ameaça nesta página.";
    } else if (resultado.classificacao === "Suspeita") {
        document.body.classList.add("tema-suspeita");

        document.getElementById("resultado").textContent =
            "🟡 Atenção! Esta página apresenta características suspeitas.";
    } else {
        document.body.classList.add("tema-legitima");
    }

    // Mostra o botão de detalhes apenas para URLs suspeitas ou maliciosas.
    if (
        resultado.classificacao === "Maliciosa" ||
        resultado.classificacao === "Suspeita"
    ) {
        btnDetalhes.hidden = false;

        btnDetalhes.addEventListener("click", () => {
            document.getElementById("urlAnalisada").innerHTML = `
                <strong>URL analisada:</strong>
                <p>${dados.urlAnalisada}</p>

                <strong>Classificação:</strong>
                ${resultado.classificacao}
                <br><br>

                <strong>Resultado da análise:</strong>
                <p>Maliciosas: ${resultado.malicious}</p>
                <p>Suspeitas: ${resultado.suspicious}</p>
                <p>Não detectadas: ${resultado.undetected}</p>
                <p>Inofensivas: ${resultado.harmless}</p>
            `;

            document.getElementById("detalhes").hidden = false;
            btnDetalhes.hidden = true;
        });
    }
}


// Ativa a seleção de texto quando o usuário clica no botão.
document
    .getElementById("btnSelecionarNoticia")
    .addEventListener("click", async () => {
        try {
            const [aba] = await chrome.tabs.query({
                active: true,
                lastFocusedWindow: true
            });

            if (!aba?.id) {
                console.error("Não encontrei a aba ativa.");
                return;
            }

            // Limpa as informações da análise anterior antes de iniciar uma nova seleção.
            await chrome.storage.local.remove([
                "resultadoAnaliseNoticia", // Remove a classificação anterior para não reaparecer com uma nova seleção.
                "noticiaAnalisada", // Remove o texto anterior associado à classificação.
                "erroAnaliseImagem" // Remove um erro de OCR antigo antes de começar novamente.
            ]);

            // Envia uma mensagem ao content.js para ativar a seleção.
            await chrome.tabs.sendMessage(aba.id, {
                tipo: "ativar-modo-selecao"
            });

            // Fecha o popup para que o usuário possa selecionar texto na página.
            window.close();
        } catch (erro) {
            console.error(
                "Não consegui ativar a seleção. Atualize a página e tente novamente:",
                erro
            );
        }
    });


// Mostra o resultado da análise da notícia, se houver um resultado novo.
async function mostrarResultadoNoticia() {
    const armazenamento = await chrome.storage.local.get([
        "resultadoAnaliseNoticia"
    ]);

    const resultado = armazenamento.resultadoAnaliseNoticia;

    // Verifica primeiro se há resultado.
    // Isso evita tentar acessar classificacao quando resultado não existe.
    if (!resultado) {
        console.log("Nenhum resultado de análise de notícia encontrado.");
        return;
    }

    // Remove os temas anteriores antes de aplicar o tema da notícia.
    document.body.classList.remove(
        "tema-legitima",
        "tema-suspeita",
        "tema-maliciosa"
    );

    // Notícia falsa: aplica o tema vermelho.
    if (resultado.classificacao === "Falsa") {
        document.body.classList.add("tema-maliciosa");

    // Notícia verdadeira: aplica o tema roxo.
    } else if (resultado.classificacao === "Verdadeira") {
        document.body.classList.add("tema-legitima");
    }

    // Exibe a seção de resultado no popup.
    document.getElementById("resultadoNoticia").hidden = false;

    document.getElementById("classificacaoNoticia").textContent =
        `Classificação: ${resultado.classificacao ?? "Não informada"}`;

    document.getElementById("confiancaNoticia").textContent =
        `Confiança: ${resultado.confianca ?? "Não informada"}%`;

    const detalhesTexto = document.getElementById("detalhesTextoExtraido"); // Obtém a área que pode exibir o texto retornado pelo OCR.
    
    // A resposta contém texto OCR quando a análise começou por uma imagem.
    if (resultado.texto_extraido) { 
        
        // Exibe o texto de forma segura como texto simples.
        document.getElementById("textoExtraido").textContent = resultado.texto_extraido; 
        detalhesTexto.hidden = false; // Mostra a seção somente se houve texto OCR na resposta.
    } 
    // Sem OCR, oculta o campo para conservar a apresentação do fluxo de texto selecionado.
    // Esconde a seção quando o resultado veio
    else { 
        //  de uma seleção de texto normal.
        detalhesTexto.hidden = true; 
    }

    // Prepara a lista de notícias relacionadas, se houver.
    const lista = document.getElementById("listaNoticias");
    lista.replaceChildren();

    const noticias = Array.isArray(resultado.noticias_relacionadas)
        ? resultado.noticias_relacionadas
        : [];

    if (noticias.length === 0) {
        const item = document.createElement("li");
        item.textContent = "Nenhuma notícia relacionada encontrada.";
        lista.appendChild(item);

        // Apaga o resultado depois de exibi-lo.
        await chrome.storage.local.remove([
            "resultadoAnaliseNoticia",
            "noticiaAnalisada"
        ]);

        return;
    }

    // Cria um item da lista para cada notícia relacionada.
    noticias.forEach((noticia) => {
        const item = document.createElement("li");

        const titulo = document.createElement("p");
        titulo.textContent = noticia.titulo ?? "Notícia sem título";
        item.appendChild(titulo);

        if (noticia.fonte) {
            const fonte = document.createElement("p");
            fonte.textContent = `Fonte: ${noticia.fonte}`;
            item.appendChild(fonte);
        }

        if (noticia.data_publicacao) {
            const data = document.createElement("p");
            data.textContent = `Data: ${noticia.data_publicacao}`;
            item.appendChild(data);
        }

        if (noticia.link) {
            const link = document.createElement("a");
            link.href = noticia.link;
            link.textContent = "Abrir notícia";
            link.target = "_blank";
            link.rel = "noopener noreferrer";
            item.appendChild(link);
        }

        lista.appendChild(item);
    });

    // Apaga o resultado depois de exibi-lo para não reaparecer
    // quando o popup for fechado e aberto novamente.
    await chrome.storage.local.remove([
        "resultadoAnaliseNoticia",
        "noticiaAnalisada"
    ]);
}


// Executa as funções em sequência quando o popup é aberto.
// Se houver resultado de notícia, o tema dele será aplicado por último.
async function iniciarPopup() {
    await verificarBackend();
    const { erroAnaliseImagem } = await chrome.storage.local.get("erroAnaliseImagem"); // Busca um erro salvo durante a análise da imagem.
    if (erroAnaliseImagem) { // Só mostra o aviso se o background salvou uma falha recente de OCR.
        const aviso = document.getElementById("erroImagem"); // Localiza o parágrafo reservado a mensagens de erro.
        aviso.textContent = erroAnaliseImagem; // Mostra a mensagem sem interpretá-la como HTML.
        aviso.hidden = false; // Torna o aviso visível no popup.
        await chrome.storage.local.remove("erroAnaliseImagem"); // Apaga o erro para não repeti-lo na próxima abertura.
    }
    await mostrarResultado();
    await mostrarResultadoNoticia();
}

iniciarPopup();

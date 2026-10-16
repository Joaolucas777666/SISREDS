// Teste do background.js
// Mostra uma mensagem no console quando o arquivo é carregado.
console.log("SISREDS: background.js carregado com sucesso!");


// Escuta mensagens enviadas por outras partes da extensão,
// como o content.js.
chrome.runtime.onMessage.addListener(async (mensagem,sender) => {

    // Mostra no console a mensagem que foi recebida.
    // Isso permite verificar se o content.js conseguiu
    // enviar a mensagem para o background.js.
    console.log(">>> BACKGROUND RECEBEU UMA MENSAGEM <<<");
    console.log("Mensagem recebida:", mensagem);


    // Verifica se o tipo da mensagem recebida é "url".
    // O content.js envia a mensagem com tipo: "url".
    if (mensagem.tipo === "url") {

        // Informa no console que uma URL foi recebida
        // e que será enviada para o servidor Flask.
        console.log(">>> É uma URL! Enviando para o Flask...");


        // Faz uma requisição HTTP para o Flask. Por isso usa o metodo fetch.
        // Usa o aiwait para esperar a resposta do Flask antes de continuar a execução do código.
        // O método POST será utilizado para enviar a URL
        // para o endpoint /api/analisar-url.
        const resposta = await fetch(
            "http://127.0.0.1:5000/api/analisar-url",
            {

                // Define o método da requisição.
                method: "POST",

                // Define os cabeçalhos da requisição.
                headers: {

                    // Informa ao Flask que os dados enviados
                    // estão no formato JSON.
                    "Content-Type": "application/json"
                },

 
                // Define os dados que serão enviados para o Flask.
                // nesse caso, a URL que foi recebida do content.js.
                // O JSON.stringify converte o objeto JavaScript em uma string JSON.
                body: JSON.stringify({

                    // Cria o campo "url" no JSON.
                    // mensagem.url contém a URL recebida
                    // anteriormente pelo content.js.
                    url: mensagem.url
                })
            }
        );


        // Mostra no console que o Flask respondeu
        // à requisição enviada pelo background.js.
        console.log(">>> Flask respondeu!");


        // Converte a resposta recebida do Flask
        // para um objeto JavaScript no formato JSON.
        const dados = await resposta.json();


        // Mostra no console os dados retornados pelo Flask.
        console.log("Dados recebidos do Flask:", dados);

        // Salva o resultado recebido do Flask
        // no armazenamento local da extensão.
        await chrome.storage.local.set({

            // "resultadoAnalise" será o nome utilizado
            // para encontrar esse resultado posteriormente.
            //
            // dados contém o resultado enviado pelo Flask.
            resultadoAnalise: dados,
            urlAnalisada: mensagem.url
        });

        // Se a pagina for suspeita ou maliciosa,
        // avisa o content.js para exibir o alerta
        if (

            dados.classificacao === "Suspeita" ||
            dados.classificacao === "Maliciosa"
        ){
            chrome.tabs.sendMessage(
                sender.tab.id,
                {
                    tipo: "mostrar-alerta",
                    classificacao: dados.classificacao
                }
            )
        }

        console.log(">>> Resultado da análise salvo no storage!");
    }    
    

    // Verifica se o tipo da mensagem recebida é "noticia-selecionada".
    if (mensagem.tipo === "noticia-selecionada") {

        console.log(">>> É uma notícia selecionada! Enviando para o Flask...");

        try {
            // Envia a notícia selecionada para o Flask.
            const resposta = await fetch(
                "http://127.0.0.1:5000/api/analisar-noticia",
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        noticia: mensagem.noticia
                    })
                }
            );

            // Mostra o status HTTP retornado pelo Flask.
            console.log("Status HTTP:", resposta.status);

            // Verifica se a requisição foi bem-sucedida.
            if (!resposta.ok) {
                const erro = await resposta.text();

                console.error(
                    "Erro ao analisar a notícia:",
                    resposta.status,
                    erro
                );

                return;
            }

            // Converte a resposta do Flask para JSON.
            const dados = await resposta.json();

            // Mostra os resultados da análise no console.
            console.log(">>> NOTÍCIA ANALISADA <<<");
            console.log("Classificação:", dados.classificacao);
            console.log("Confiança:", dados.confianca + "%");
            console.log("Termos de busca:", dados.termos_busca);
            console.log(
                "Notícias relacionadas:",
                dados.noticias_relacionadas
            );

            // Exibe individualmente as notícias encontradas.
            if (Array.isArray(dados.noticias_relacionadas)) {
                dados.noticias_relacionadas.forEach((noticia, indice) => {
                    console.log(`Notícia relacionada ${indice + 1}:`);
                    console.log("Título:", noticia.titulo);
                    console.log("Fonte:", noticia.fonte);
                    console.log("Data:", noticia.data_publicacao);
                    console.log("Link:", noticia.link);
                });
            }

            // Salva o resultado da análise no armazenamento local.
            await chrome.storage.local.set({
                resultadoAnaliseNoticia: dados,
                noticiaAnalisada: mensagem.noticia
            });

            console.log(
                ">>> Resultado da análise da notícia salvo no storage!"
            );

        } catch (erro) {
            // Captura erros de conexão ou processamento da resposta.
            console.error(
                "Erro ao comunicar com o Flask:",
                erro
                );
        
            }
        }
    });

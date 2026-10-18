

// Mostra uma mensagem no console para indicar que o script foi carregado com sucesso
console.log("SISREDS: content.js carregado nesta página!");

// ==============================
// MÓDULO DE URL
// ==============================

// Obtém a URL atual da página
const urlAtual = window.location.href;

// Mostra a URL atual no console
console.log("URL atual:", urlAtual);

// envia a URL para o background.js para que ele possa enviar para o Flask
chrome.runtime.sendMessage({ 
tipo: "url",
url: urlAtual
})

// ==============================
// MÓDULO DE FAKE NEWS
// ==============================

// SELEÇÃO DE TEXTO
// Variável para controlar se o modo de seleção de texto está ativo ou não
let modoSelecaoAtivo = false;

// Recebe mensagens do popup.js para ativar ou 
// desativar o modo de seleção de texto
chrome.runtime.onMessage.addListener((mensagem) => {
    
    // Ativa ou desativa o modo de seleção de texto
    //  com base na mensagem recebida
    if (mensagem.tipo === "ativar-modo-selecao") {
        modoSelecaoAtivo = true;
        mostrarInstrucaoSelecao();
    } else if (mensagem.tipo === "desativar-modo-selecao") {
        modoSelecaoAtivo = false;
    }
});

function mostrarInstrucaoSelecao() { // Exibe orientação temporária quando o usuário inicia a seleção.
    const aviso = document.createElement("div"); // Cria um elemento HTML que servirá como aviso temporário.
    aviso.textContent = "SISREDS: selecione um texto ou clique em uma imagem para analisar."; // Instrui o usuário sobre as duas formas de seleção.
    aviso.style.cssText = "position:fixed;top:16px;left:50%;transform:translateX(-50%);z-index:2147483647;padding:12px 18px;background:#5420b8;color:#fff;border-radius:10px;font:14px Arial,sans-serif;box-shadow:0 4px 16px #0006"; // Posiciona e estiliza o aviso acima do conteúdo da página.
    document.body.appendChild(aviso); // Exibe o aviso na página atual.
    setTimeout(() => aviso.remove(), 5000); // Remove o aviso automaticamente após cinco segundos.
}

// captura o evento de seleção de texto na página
document.addEventListener("mouseup", () => {

    // Verifica se o modo de seleção de texto está ativo
    if (!modoSelecaoAtivo) {
        return; // Se estiver ativo, não faz nada
    }

    // Obtém o texto selecionado pelo usuário
    const textoSelecionado = window.getSelection().toString().trim();

    // ignora se o texto selecionado for vazio
    if (textoSelecionado.length === 0) {
        return;
    }
 
    console.log("Texto selecionado:");
    console.log(textoSelecionado);

    // desativa o modo de seleção de texto para evitar múltiplas requisições
    modoSelecaoAtivo = false;

    // envia o texto selecionado para o background.js
    chrome.runtime.sendMessage({
    tipo: "noticia-selecionada",
    noticia: textoSelecionado
});
});

// O listener seguinte permite selecionar uma imagem enquanto o modo de seleção está ativo.
document.addEventListener("click", (evento) => { // Escuta cliques na página antes que outros elementos os processem.
    if (!modoSelecaoAtivo) return; // Ignora cliques normais quando o usuário não ativou a seleção do SISREDS.

    const imagem = evento.target.closest("img"); // Procura o elemento <img> clicado ou o <img> que contém o alvo.
    if (!imagem) return; // Mantém o comportamento normal se o clique não foi em uma imagem.

    const retangulo = imagem.getBoundingClientRect(); // Obtém posição e tamanho da imagem na janela visível.
    const esquerda = Math.max(0, retangulo.left); // Limita a borda esquerda ao início da janela.
    const topo = Math.max(0, retangulo.top); // Limita a borda superior ao início da janela.
    const direita = Math.min(window.innerWidth, retangulo.right); // Limita a borda direita à largura visível.
    const base = Math.min(window.innerHeight, retangulo.bottom); // Limita a borda inferior à altura visível.

    if (direita <= esquerda || base <= topo) return; // Ignora imagens totalmente fora da janela ou com área vazia.

    evento.preventDefault(); // Evita abrir o link da imagem ou executar sua ação padrão durante a seleção.
    evento.stopPropagation(); // Evita que outros listeners da página reajam ao clique de seleção.
    modoSelecaoAtivo = false; // Desativa o modo para não analisar outra imagem acidentalmente.

    chrome.runtime.sendMessage({ // Encaminha os dados ao service worker da extensão.
        tipo: "imagem-selecionada", // Identifica ao background que esta mensagem contém uma seleção de imagem.
        x: esquerda, // Envia a coordenada horizontal inicial do recorte.
        y: topo, // Envia a coordenada vertical inicial do recorte.
        largura: direita - esquerda, // Envia a largura visível do recorte.
        altura: base - topo, // Envia a altura visível do recorte.
        viewportLargura: window.innerWidth, // Envia a largura da janela para converter as coordenadas depois.
        viewportAltura: window.innerHeight // Envia a altura da janela para converter as coordenadas depois.
    }); // Finaliza o envio da seleção.
}, true); // Usa captura do evento para detectar a imagem antes dos handlers normais da página.

// ==============================
// MOSTRA ALERTA
// ==============================

// cria um alerta visual 
function mostrarAlerta(){
        // criando elemento html <div>
    const alerta = document.createElement("div");
    // colocando id na div: vai ficar assim
    //  <div id="alerta-sisreds"></div>
    alerta.id = "alerta-sisreds";

    // colocando texto dentro do alerta
    alerta.innerHTML = `
        <strong>⚠️ SISREDS identificou uma possível ameaça.</strong>
        <br><br>
        <p>Clique no ícone da extensão para mais informações.</p>

        <button id="fechar-alerta">Entendi</button>
    `;
    
    // Estilo do alerta
    alerta.style.position = "fixed";
    alerta.style.top = "17%";
    alerta.style.left = "50%";
    alerta.style.transform = "translate(-50%, -50%)";

    alerta.style.width = "400px";
    alerta.style.padding = "20px";

    alerta.style.background = "rgba(0, 0, 0, 5)";
    alerta.style.color = "white";

    alerta.style.borderRadius = "15px";

    alerta.style.textAlign = "center";

    alerta.style.zIndex = "2147483647";

    alerta.style.fontFamily = "Arial, sans-serif";

    // Adiciona o alerta à página
    document.body.appendChild(alerta);

    // Seleciona o botão Fechar
    const btnFechar = document.getElementById("fechar-alerta");

    // Estilo do botão
    btnFechar.style.position = "relative";
    btnFechar.style.zIndex = "2147483647";
    btnFechar.style.pointerEvents = "auto";
    btnFechar.style.marginTop = "10px";
    btnFechar.style.padding = "8px 18px";
    btnFechar.style.border = "none";
    btnFechar.style.borderRadius = "10px";
    btnFechar.style.background = "white";
    btnFechar.style.color = "#000000";
    btnFechar.style.fontWeight = "bold";
    btnFechar.style.cursor = "pointer";
    btnFechar.style.fontSize = "14px";
    btnFechar.style.transition = "0.2s";

    // Efeito ao passar o mouse
    btnFechar.addEventListener("mouseenter", () => {
    btnFechar.style.transform = "scale(1.05)";
        });

    btnFechar.addEventListener("mouseleave", () => {
    btnFechar.style.transform = "scale(1)";
    });

    // Quando o botão for clicado
    btnFechar.addEventListener("click", () => {

    // Remove o alerta
    alerta.remove();

    });
}


// Escuta mensagens enviadas pelo background.js
chrome.runtime.onMessage.addListener((mensagem) => {

    // Verifica se a mensagem é do tipo "mostrar-alerta"
    if (mensagem.tipo === "mostrar-alerta") {

        // Mostra o alerta na página
        mostrarAlerta();
    }
})

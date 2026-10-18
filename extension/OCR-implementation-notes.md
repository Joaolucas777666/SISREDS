# Permissão `activeTab` da extensão SISREDS

No arquivo `manifest.json`, a permissão `activeTab` aparece ao lado de `storage`.
O formato JSON não permite comentários dentro do próprio arquivo, por isso esta nota documenta a linha adicionada.

`activeTab` permite que o service worker use `chrome.tabs.captureVisibleTab` na aba que o usuário está usando depois de clicar no botão da extensão. O SISREDS usa essa permissão para capturar a área visível da imagem escolhida e enviá-la ao backend local. A extensão não baixa o endereço externo da imagem.

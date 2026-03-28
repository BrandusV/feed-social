// ============================================================
// CATFEED — Feed de Rede Social com API de Gatinhos
// ============================================================
// Estrutura da aplicação:
//
//   1. AUTOR       → objeto com os dados do usuário logado
//   2. POSTS       → array de objetos Post (o "banco de dados" local)
//   3. criarPost() → função async: valida → busca imagem na API
//                    → monta o objeto → insere no array → renderiza
//   4. renderFeed()→ redesenha a lista do DOM com base no array
//   5. curtir()    → incrementa likes e atualiza o botão
//
// Cada objeto Post contém:
//   id        → identificador único (timestamp)
//   data      → Date de criação
//   nome      → nome de exibição do autor
//   usuario   → @handle do autor
//   avatar    → URL do avatar do autor
//   texto     → conteúdo da postagem
//   imagem    → URL da foto do gatinho (vinda da API)
//   likes     → número de curtidas (começa em 0)
//   curtido   → boolean: se o usuário atual já curtiu (começa false)
//
// API utilizada: https://api.thecatapi.com/v1/images/search
//   Retorna um array com 1 objeto → [{ id, url, width, height }]
//   Não requer chave para uso básico.
// ============================================================


// ============================================================
// CONFIGURAÇÃO DO AUTOR (usuário "logado")
// ============================================================
// Em uma aplicação real esses dados viriam de um sistema de
// autenticação. Aqui são fixos para simplificar o exercício.
// O avatar usa ui-avatars.com — gera imagens com iniciais.

const AUTOR = {
    nome: 'Dev JavaScript',
    usuario: '@devjs',
    avatar: 'https://ui-avatars.com/api/?name=Dev+JavaScript&background=1f6feb&color=fff&size=128'
};


// ============================================================
// ARRAY DE POSTS — "banco de dados" em memória
// ============================================================
// Cada elemento é um objeto Post conforme a estrutura acima.
// Novos posts são inseridos no INÍCIO (unshift) para manter
// a ordem do mais recente para o mais antigo.

const posts = [];


// ============================================================
// SELEÇÃO DE ELEMENTOS DO DOM
// ============================================================
const formPost       = document.getElementById('form-post');
const textareaPost   = document.getElementById('textarea-post');
const btnPostar      = document.getElementById('btn-postar');
const charCount      = document.getElementById('char-count');
const loadingPost    = document.getElementById('loading-post');
const listaPostsEl   = document.getElementById('lista-posts');
const msgVazioEl     = document.getElementById('msg-vazio');
const formAvatarEl   = document.getElementById('form-avatar');

// Preenche o avatar do formulário com a foto do autor logado
formAvatarEl.src = AUTOR.avatar;


// ============================================================
// FUNÇÃO: buscarFotoGatinho
// ============================================================
// Faz um GET na API pública The Cat API e retorna a URL da
// imagem do gatinho para inserir no post.
//
// Endpoint: https://api.thecatapi.com/v1/images/search
// Resposta: [ { id, url, width, height } ]
//
// Dois awaits são necessários:
//   1. await fetch(url)       → aguarda os headers chegarem
//   2. await response.json()  → aguarda o corpo ser lido e parseado
//
// Se a requisição falhar (rede offline, erro HTTP), relança o
// erro para o chamador tratar com try/catch.

async function buscarFotoGatinho() {
    // 1º await: inicia a requisição e aguarda os headers da resposta
    const response = await fetch('https://api.thecatapi.com/v1/images/search');

    // fetch() só rejeita em falhas de rede — erros HTTP (500 etc.)
    // chegam como "fulfilled". Verificamos response.ok manualmente.
    if (!response.ok) {
        throw new Error(`Falha na API de gatinhos: ${response.status}`);
    }

    // 2º await: lê e parseia o corpo JSON da resposta
    const dados = await response.json();

    // A API retorna um array com 1 objeto — acessamos [0].url
    return dados[0].url;
}


// ============================================================
// FUNÇÃO: formatarData
// ============================================================
// Recebe um objeto Date e retorna uma string legível.
// toLocaleString formata conforme as convenções do Brasil:
//   dd/mm/aaaa hh:mm

function formatarData(date) {
    return date.toLocaleString('pt-BR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });
}


// ============================================================
// FUNÇÃO: criarPost
// ============================================================
// Função assíncrona que orquestra todo o fluxo de uma postagem:
//   1. Valida o texto (não pode ser vazio)
//   2. Desabilita o botão e exibe o spinner
//   3. Busca uma foto de gatinho na API (await)
//   4. Monta o objeto Post com todos os campos
//   5. Insere no início do array (unshift → mais recente primeiro)
//   6. Re-renderiza o feed
//   7. Limpa o formulário e reabilita o botão

async function criarPost(e) {
    // Previne o comportamento padrão do formulário (recarregar a página)
    e.preventDefault();

    const texto = textareaPost.value.trim();

    // Validação: textarea não pode estar vazia
    if (!texto) {
        textareaPost.focus();
        return;
    }

    // --- Feedback visual de carregamento ---
    // Desabilita o botão para evitar duplo envio durante o fetch
    btnPostar.disabled = true;
    loadingPost.style.display = 'block';
    msgVazioEl.style.display = 'none';

    try {
        // Busca a foto do gatinho na API — await pausa aqui até resolver
        const urlImagem = await buscarFotoGatinho();

        // Monta o objeto Post com todos os dados necessários
        const novoPost = {
            id: Date.now(),                  // timestamp como ID único
            data: new Date(),                // data e hora exatos da postagem
            nome: AUTOR.nome,               // nome de exibição
            usuario: AUTOR.usuario,         // @handle
            avatar: AUTOR.avatar,           // URL do avatar
            texto: texto,                   // conteúdo digitado pelo usuário
            imagem: urlImagem,              // URL retornada pela API
            likes: 0,                       // começa sem curtidas
            curtido: false,                 // o usuário ainda não curtiu
        };

        // unshift insere no INÍCIO do array — garante ordem mais recente → mais antigo
        posts.unshift(novoPost);

        // Redesenha a lista com o novo post no topo
        renderFeed();

        // Limpa o campo de texto e reseta o contador
        textareaPost.value = '';
        charCount.textContent = '280';
        charCount.className = '';

        console.log('Post criado:', novoPost);
        console.log('Total de posts:', posts.length);

    } catch (erro) {
        // Captura falhas de rede ou erros HTTP da API de gatinhos
        console.error('Erro ao criar post:', erro.message);
        alert(`Não foi possível buscar a foto do gatinho.\n${erro.message}`);
    } finally {
        // finally sempre executa — reabilita o botão e esconde o spinner
        btnPostar.disabled = false;
        loadingPost.style.display = 'none';
    }
}


// ============================================================
// FUNÇÃO: renderFeed
// ============================================================
// Redesenha a lista de posts no DOM com base no array `posts`.
// Usa DocumentFragment para inserir todos os itens de uma vez,
// evitando múltiplos repaints e melhorando a performance.
//
// Cada post renderizado contém:
//   - Avatar circular do autor
//   - Nome + @usuario + data/hora
//   - Texto da postagem
//   - Imagem do gatinho (da API)
//   - Botão de curtir com contador de likes

function renderFeed() {
    // Controla a visibilidade da mensagem "nenhuma postagem"
    msgVazioEl.style.display = posts.length === 0 ? 'block' : 'none';

    // Limpa a lista atual antes de redesenhar do zero
    listaPostsEl.innerHTML = '';

    // Cria todos os elementos em memória antes de inserir no DOM
    const fragmento = document.createDocumentFragment();

    // Percorre o array (já está na ordem mais recente → mais antigo por causa do unshift)
    posts.forEach((post) => {
        const li = document.createElement('li');
        li.className = 'post';
        li.dataset.id = post.id; // armazena o ID para identificar o post nos eventos

        // --- Avatar do autor ---
        const avatar = document.createElement('img');
        avatar.className = 'post-avatar';
        avatar.src = post.avatar;
        avatar.alt = `Avatar de ${post.nome}`;

        // --- Corpo do post ---
        const corpo = document.createElement('div');
        corpo.className = 'post-corpo';

        // --- Cabeçalho: nome + @usuario + data ---
        const cabecalho = document.createElement('div');
        cabecalho.className = 'post-cabecalho';

        const nome = document.createElement('span');
        nome.className = 'post-nome';
        nome.textContent = post.nome;

        const usuario = document.createElement('span');
        usuario.className = 'post-usuario';
        usuario.textContent = post.usuario;

        const data = document.createElement('span');
        data.className = 'post-data';
        data.textContent = formatarData(post.data); // formata Date para string

        cabecalho.appendChild(nome);
        cabecalho.appendChild(usuario);
        cabecalho.appendChild(data);

        // --- Texto da postagem ---
        const texto = document.createElement('p');
        texto.className = 'post-texto';
        texto.textContent = post.texto; // textContent (não innerHTML) evita XSS

        // --- Imagem do gatinho ---
        const imagem = document.createElement('img');
        imagem.className = 'post-imagem';
        imagem.src = post.imagem;
        imagem.alt = 'Foto de um gatinho fofo';
        imagem.loading = 'lazy'; // carrega apenas quando a imagem entra na viewport

        // --- Rodapé: botão curtir ---
        const acoes = document.createElement('div');
        acoes.className = 'post-acoes';

        const btnCurtir = document.createElement('button');
        btnCurtir.className = 'btn-curtir' + (post.curtido ? ' curtido' : '');
        btnCurtir.dataset.id = post.id; // ID do post para encontrá-lo no array

        // Ícone de coração + contador de likes
        btnCurtir.innerHTML =
            `<span class="icone-coracao">${post.curtido ? '❤️' : '🤍'}</span>` +
            `<span class="likes-count">${post.likes}</span>`;

        // Evento de curtir — delegado ao botão de cada post individualmente
        btnCurtir.addEventListener('click', () => curtir(post.id, btnCurtir));

        acoes.appendChild(btnCurtir);

        // --- Monta a hierarquia do corpo ---
        corpo.appendChild(cabecalho);
        corpo.appendChild(texto);
        corpo.appendChild(imagem);
        corpo.appendChild(acoes);

        // --- Monta o <li> completo ---
        li.appendChild(avatar);
        li.appendChild(corpo);

        fragmento.appendChild(li);
    });

    // Insere todos os posts no DOM de uma única vez (1 repaint)
    listaPostsEl.appendChild(fragmento);
}


// ============================================================
// FUNÇÃO: curtir
// ============================================================
// Incrementa o contador de likes do post identificado por `id`
// e atualiza o botão visualmente — sem re-renderizar o feed inteiro.
//
// Lógica de toggle: curtir de novo descurte (remove o like).
// Esta é a UX esperada em redes sociais modernas.

function curtir(id, btnEl) {
    // Encontra o post no array pelo ID
    // Array.find() retorna o primeiro elemento que satisfaz a condição
    const post = posts.find(p => p.id === id);
    if (!post) return; // segurança: não faz nada se não encontrar

    // Toggle: se já curtiu → remove; se não curtiu → adiciona
    if (post.curtido) {
        post.likes -= 1;
        post.curtido = false;
    } else {
        post.likes += 1;
        post.curtido = true;
    }

    // Atualiza SOMENTE o botão do post (não re-renderiza a lista inteira)
    // Isso evita recarregar as imagens e perder o scroll position
    btnEl.className = 'btn-curtir' + (post.curtido ? ' curtido' : '');
    btnEl.innerHTML =
        `<span class="icone-coracao">${post.curtido ? '❤️' : '🤍'}</span>` +
        `<span class="likes-count">${post.likes}</span>`;

    console.log(`Post #${id} — likes: ${post.likes}`);
}


// ============================================================
// CONTADOR DE CARACTERES NO TEXTAREA
// ============================================================
// Atualiza em tempo real quantos caracteres restam.
// Muda de cor conforme o limite se aproxima:
//   > 50 restantes  → cor padrão
//   ≤ 50 restantes  → laranja (aviso)
//   ≤ 20 restantes  → vermelho (crítico)

textareaPost.addEventListener('input', () => {
    const usados = textareaPost.value.length;
    const restantes = 280 - usados;

    charCount.textContent = restantes;

    // Remove classes anteriores antes de aplicar a nova
    charCount.className = '';
    if (restantes <= 20) {
        charCount.className = 'limite'; // vermelho
    } else if (restantes <= 50) {
        charCount.className = 'aviso';  // laranja
    }
});


// ============================================================
// EVENTO DE SUBMIT DO FORMULÁRIO
// ============================================================
// O submit do <form> é tratado aqui (não o click do botão),
// o que permite que o Enter no textarea também poste.
// A função criarPost é async — retorna uma Promise automaticamente.

formPost.addEventListener('submit', criarPost);


// ============================================================
// INICIALIZAÇÃO
// ============================================================
document.addEventListener('DOMContentLoaded', () => {
    // Renderiza o feed (vazio na primeira carga)
    renderFeed();
    console.log('CatFeed carregado. Autor:', AUTOR);
});

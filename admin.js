
const SUPABASE_URL = "https://itruyxspmazgdyrelfgj.supabase.co";
const SUPABASE_KEY = "sb_publishable_ExFd7aYrjxoUj_WEgsNpbA_ilPYCnGL";

const email = document.getElementById("email");
const senha = document.getElementById("senha");
const botaoEntrar = document.getElementById("entrar");
const botaoSair = document.getElementById("sair");
const mensagem = document.getElementById("mensagem");

const login = document.getElementById("login");
const painel = document.getElementById("painel");

async function carregarEventos() {
  const seletor = document.getElementById("eventoSelecionado");
  const token = localStorage.getItem("lbx_token");

  seletor.innerHTML = '<option value="">Carregando eventos...</option>';

  try {
    const resposta = await fetch(
      `${SUPABASE_URL}/rest/v1/events?select=id,name&order=name`,
      {
        headers: {
          apikey: SUPABASE_KEY,
          Authorization: `Bearer ${token}`
        }
      }
    );

    if (!resposta.ok) {
      const erro = await resposta.text();
      throw new Error(erro);
    }

    const eventos = await resposta.json();

    seletor.innerHTML = '<option value="">Selecione um evento</option>';

    eventos.forEach(evento => {
      const opcao = document.createElement("option");
      opcao.value = evento.id;
      opcao.textContent = evento.name;
      seletor.appendChild(opcao);
    });

    if (eventos.length === 0) {
      seletor.innerHTML = '<option value="">Nenhum evento cadastrado</option>';
    }

  } catch (erro) {
    seletor.innerHTML = '<option value="">Erro ao carregar eventos</option>';
    console.error("Erro ao carregar eventos:", erro);
  }
}

async function verificarSessao() {
  const token = localStorage.getItem("lbx_token");

  if (!token) {
    login.hidden = false;
    painel.hidden = true;
    return;
  }

  try {
    const resposta = await fetch(
      `${SUPABASE_URL}/auth/v1/user`,
      {
        headers: {
          apikey: SUPABASE_KEY,
          Authorization: `Bearer ${token}`
        }
      }
    );

    if (resposta.ok) {
      const usuario = await resposta.json();

      if (usuario.app_metadata?.role === "admin") {
        login.hidden = true;
        painel.hidden = false;
        await carregarEventos();
        return;
      }
    }
  } catch (erro) {
    console.error("Erro ao verificar sessão:", erro);
  }

  localStorage.removeItem("lbx_token");
  login.hidden = false;
  painel.hidden = true;
}

botaoEntrar.addEventListener("click", async () => {
  mensagem.textContent = "Verificando acesso...";
  botaoEntrar.disabled = true;

  try {
    const resposta = await fetch(
      `${SUPABASE_URL}/auth/v1/token?grant_type=password`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          apikey: SUPABASE_KEY
        },
        body: JSON.stringify({
          email: email.value.trim(),
          password: senha.value
        })
      }
    );

    const dados = await resposta.json();

    if (!resposta.ok) {
      throw new Error(
        dados.msg || dados.message || "E-mail ou senha incorretos."
      );
    }

    localStorage.setItem("lbx_token", dados.access_token);

    mensagem.textContent = "";
    senha.value = "";

    await verificarSessao();

  } catch (erro) {
    mensagem.textContent = erro.message;
  } finally {
    botaoEntrar.disabled = false;
  }
});

botaoSair.addEventListener("click", async () => {
  const token = localStorage.getItem("lbx_token");

  try {
    await fetch(`${SUPABASE_URL}/auth/v1/logout`, {
      method: "POST",
      headers: {
        apikey: SUPABASE_KEY,
        Authorization: `Bearer ${token}`
      }
    });
  } catch (erro) {
    console.error(erro);
  }

  localStorage.removeItem("lbx_token");

  login.hidden = false;
  painel.hidden = true;
});

document.getElementById("cadastrarEvento").addEventListener("click", async () => {
  const nome = document.getElementById("nomeEvento").value.trim();
  const data = document.getElementById("dataEvento").value;
  const local = document.getElementById("localEvento").value.trim();
  const mensagemEvento = document.getElementById("mensagemEvento");

  if (!nome) {
    mensagemEvento.textContent = "Informe o nome do evento.";
    return;
  }

  const token = localStorage.getItem("lbx_token");

  try {
    const resposta = await fetch(`${SUPABASE_URL}/rest/v1/events`, {
      method: "POST",
      headers: {
        apikey: SUPABASE_KEY,
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        Prefer: "return=representation"
      },
      body: JSON.stringify({
        name: nome,
        event_date: data || null,
        location: local || null
      })
    });

    if (!resposta.ok) {
      const erro = await resposta.json();
      throw new Error(erro.message || "Erro ao cadastrar evento.");
    }

    mensagemEvento.textContent = "Evento cadastrado com sucesso!";

    document.getElementById("nomeEvento").value = "";
    document.getElementById("dataEvento").value = "";
    document.getElementById("localEvento").value = "";

    await carregarEventos();

  } catch (erro) {
    mensagemEvento.textContent = erro.message;
  }
});

// IMPORTAÇÃO DE VÁRIOS TORNEIOS
document.getElementById("importarTorneio").addEventListener("click", async () => {
  const linksTexto = document.getElementById("linkTorneio").value.trim();
  const rodadas = Number(document.getElementById("rodadasTorneio").value);
  const eventoId = document.getElementById("eventoSelecionado").value;
  const mensagemImportacao = document.getElementById("mensagemImportacao");
  const botao = document.getElementById("importarTorneio");
  const token = localStorage.getItem("lbx_token");

  // Separa os links por linha e remove duplicados
  const links = [...new Set(
    linksTexto.split(/\r?\n/).map(link => link.trim()).filter(Boolean)
  )];

  if (!eventoId) {
    mensagemImportacao.textContent = "Selecione o evento.";
    return;
  }

  if (links.length === 0) {
    mensagemImportacao.textContent = "Cole pelo menos um link.";
    return;
  }

  if (!Number.isInteger(rodadas) || rodadas < 1 || rodadas > 30) {
    mensagemImportacao.textContent = "Informe um número válido de rodadas.";
    return;
  }

  botao.disabled = true;

  let sucessos = 0;
  const falhas = [];

  try {
    for (let i = 0; i < links.length; i++) {
      mensagemImportacao.textContent =
        `Importando torneio ${i + 1} de ${links.length}...`;

      try {
        const resposta = await fetch(
          `${SUPABASE_URL}/functions/v1/dynamic-processor`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              apikey: SUPABASE_KEY,
              Authorization: `Bearer ${token}`
            },
            body: JSON.stringify({
              url: links[i],
              rodadas: rodadas,
              event_id: eventoId
            })
          }
        );

        const dados = await resposta.json();

        if (!resposta.ok || !dados.sucesso) {
          throw new Error(
            dados.erro || dados.message || "Erro na importação."
          );
        }

        sucessos++;

        mensagemImportacao.textContent =
          `Importando ${i + 1} de ${links.length}... ` +
          `Concluídos: ${sucessos}.`;

      } catch (erro) {
        falhas.push({
          link: links[i],
          erro: erro.message
        });
      }
    }

    let resumo =
      `Processo concluído! ${sucessos} de ${links.length} torneios importados.`;

    if (falhas.length > 0) {
      resumo += ` ${falhas.length} falharam.`;
      resumo += "\n\nLinks com erro:\n";

      falhas.forEach(f => {
        resumo += `\n${f.link}\nErro: ${f.erro}\n`;
      });
    }

    mensagemImportacao.textContent = resumo;

    if (falhas.length > 0) {
      console.error("Falhas na importação:", falhas);
    }

  } catch (erro) {
    mensagemImportacao.textContent =
      "Erro durante o processo: " + erro.message;
  } finally {
    botao.disabled = false;
  }
});

verificarSessao();

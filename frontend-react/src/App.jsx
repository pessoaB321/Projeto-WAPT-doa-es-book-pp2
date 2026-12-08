import { useEffect, useState } from 'react';

const nomesDosCampos = {
  id: 'Código',
  titulo: 'Título',
  autor: 'Autor',
  estadoConservacao: 'Estado de conservação',
  dataDoacao: 'Data da doação',
  contaId: 'Código da conta doadora',
  categoriaId: 'Código da categoria',
  status: 'Status',
  createdAt: 'Criado em',
  updatedAt: 'Atualizado em',
};

function formatarValor(campo, valor) {
  if (valor === null || valor === undefined || valor === '') {
    return 'Não informado';
  }

  if (campo.toLowerCase().includes('data')) {
    const data = new Date(valor);
    if (!Number.isNaN(data.getTime())) {
      return new Intl.DateTimeFormat('pt-BR', {
        dateStyle: 'medium',
        timeStyle: 'short',
      }).format(data);
    }
  }

  return String(valor);
}

function App() {
  const [livros, setLivros] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [atualizacao, setAtualizacao] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function buscarLivros() {
      setCarregando(true);
      setErro('');

      try {
        const resposta = await fetch('/api/livros', {
          signal: controller.signal,
        });

        if (!resposta.ok) {
          throw new Error(`O servidor respondeu com o status ${resposta.status}.`);
        }

        const dados = await resposta.json();
        if (!Array.isArray(dados)) {
          throw new Error('A resposta da API não contém uma lista de livros.');
        }

        setLivros(dados);
      } catch (erroDaBusca) {
        if (erroDaBusca.name !== 'AbortError') {
          setErro(
            'Não foi possível carregar os livros. Verifique se o servidor principal está rodando e tente novamente.',
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setCarregando(false);
        }
      }
    }

    buscarLivros();
    return () => controller.abort();
  }, [atualizacao]);

  return (
    <div className="app">
      <header className="cabecalho">
        <div className="cabecalho-conteudo">
          <div>
            <p className="marca">DOAÇÕES BOOK</p>
            <h1>Biblioteca solidária</h1>
            <p className="subtitulo">
              Livros cadastrados para doação, direto do banco de dados.
            </p>
          </div>
          <button
            className="botao-atualizar"
            type="button"
            onClick={() => setAtualizacao((valor) => valor + 1)}
            disabled={carregando}
          >
            {carregando ? 'Carregando...' : 'Atualizar lista'}
          </button>
        </div>
      </header>

      <main className="conteudo">
        <section className="resumo" aria-live="polite">
          <div>
            <p className="sobretitulo">CATÁLOGO DE DOAÇÕES</p>
            <h2>Livros cadastrados</h2>
          </div>
          {!carregando && !erro && (
            <p className="contador">
              {livros.length} {livros.length === 1 ? 'livro' : 'livros'}
            </p>
          )}
        </section>

        {carregando && <p className="mensagem">Carregando os livros...</p>}

        {erro && (
          <div className="mensagem mensagem-erro" role="alert">
            <p>{erro}</p>
            <button
              className="botao-tentar"
              type="button"
              onClick={() => setAtualizacao((valor) => valor + 1)}
            >
              Tentar novamente
            </button>
          </div>
        )}

        {!carregando && !erro && livros.length === 0 && (
          <p className="mensagem">Ainda não há livros cadastrados.</p>
        )}

        {!carregando && !erro && livros.length > 0 && (
          <div className="grade-livros">
            {livros.map((livro) => (
              <article className="cartao-livro" key={livro.id}>
                <div className="cartao-cabecalho">
                  <span className="icone-livro" aria-hidden="true">
                    Livro
                  </span>
                  <h3>{livro.titulo || 'Livro sem título'}</h3>
                </div>
                <dl className="detalhes-livro">
                  {Object.entries(livro).map(([campo, valor]) => (
                    <div className="detalhe" key={campo}>
                      <dt>{nomesDosCampos[campo] || campo}</dt>
                      <dd>{formatarValor(campo, valor)}</dd>
                    </div>
                  ))}
                </dl>
              </article>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

export default App;

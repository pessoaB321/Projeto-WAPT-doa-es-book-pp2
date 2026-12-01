import { useEffect, useState } from 'react';

function App() {
  const [livros, setLivros] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');

  async function atualizarManualmente() {
    setCarregando(true);
    try {
      const resposta = await fetch('http://localhost:3000/api/livros');
      if (!resposta.ok) {
        throw new Error('Falha ao buscar os livros da API');
      }
      const dados = await resposta.json();
      setLivros(dados);
      setErro('');
    } catch {
      setErro('Não foi possível conectar ao servidor Express (porta 3000).');
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    let ativo = true;

    async function buscarInicial() {
      try {
        const resposta = await fetch('http://localhost:3000/api/livros');
        if (!resposta.ok) {
          throw new Error('Falha ao buscar os livros da API');
        }
        const dados = await resposta.json();
        if (ativo) {
          setLivros(dados);
          setErro('');
        }
      } catch {
        if (ativo) {
          setErro('Não foi possível conectar ao servidor Express (porta 3000).');
        }
      } finally {
        if (ativo) {
          setCarregando(false);
        }
      }
    }

    buscarInicial();
    return () => {
      ativo = false;
    };
  }, []);

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#d8bb8f', fontFamily: 'Arial, sans-serif', color: '#3f2a19' }}>
      <header style={{ backgroundColor: '#743513', color: '#fffaf2', padding: '20px 40px', borderBottom: '5px solid #e1bd7d', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h1 style={{ margin: 0, fontSize: '24px' }}>Doações Book — Catálogo React</h1>
        <button
          onClick={atualizarManualmente}
          style={{ backgroundColor: '#e1bd7d', color: '#3f2a19', border: 'none', padding: '10px 16px', borderRadius: '6px', fontWeight: 'bold', cursor: 'pointer' }}
        >
          Atualizar Lista
        </button>
      </header>

      <main style={{ maxWidth: '900px', margin: '40px auto', padding: '0 20px' }}>
        <h2 style={{ color: '#743513' }}>Livros Cadastrados no Banco de Dados</h2>

        {carregando && <p>Carregando livros...</p>}
        {erro && <p style={{ color: '#b00020', fontWeight: 'bold' }}>{erro}</p>}

        {!carregando && !erro && livros.length === 0 && (
          <div style={{ backgroundColor: '#fffaf2', padding: '24px', borderRadius: '8px', border: '1px solid #d7c3a5' }}>
            Nenhum livro cadastrado ainda. Cadastre um livro no sistema principal (porta 3000) e clique em "Atualizar Lista".
          </div>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '16px', marginTop: '20px' }}>
          {livros.map((livro) => (
            <div
              key={livro.id}
              style={{ backgroundColor: '#fffaf2', padding: '20px', borderRadius: '8px', border: '1px solid #d7c3a5', boxShadow: '0 8px 20px rgba(96, 69, 36, 0.14)' }}
            >
              <h3 style={{ margin: '0 0 8px', color: '#743513' }}>{livro.titulo}</h3>
              <p style={{ margin: '4px 0', color: '#76583b' }}><strong>Autor:</strong> {livro.autor}</p>
              <span style={{ display: 'inline-block', marginTop: '10px', backgroundColor: '#f1e3cc', color: '#743513', padding: '4px 10px', borderRadius: '12px', fontSize: '13px', fontWeight: 'bold' }}>
                {livro.estadoConservacao}
              </span>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}

export default App;
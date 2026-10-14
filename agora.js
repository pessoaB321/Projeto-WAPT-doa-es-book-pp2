
function salvarNome() {
  const nomeInput = document.getElementById('nome');
  const nome = nomeInput ? nomeInput.value.trim() : '';

  if (!nome) {
    alert('Digite seu nome antes de continuar.');
    return;
  }

  localStorage.setItem('usuarioNome', nome);
  alert(`Nome salvo: ${nome}`);
}

function salvarSenha() {
  const senhaInput = document.getElementById('senha');
  const senha = senhaInput ? senhaInput.value.trim() : '';

  if (!/^[0-9]{6,}$/.test(senha)) {
    alert('A senha deve conter apenas números e no mínimo 6 dígitos.');
    return;
  }

  localStorage.setItem('usuarioSenha', senha);
  alert('Senha salva com sucesso!');
}



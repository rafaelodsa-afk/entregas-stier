"use client";

import { useState, FormEvent } from "react";
import CampoSenha from "@/components/CampoSenha";

type Usuario = {
  id: string;
  username: string;
  nome: string;
  papel: "MASTER" | "ADMIN" | "ANALISTA" | "ANALISTA_ROTAS" | "TRANSPORTADOR";
  tipoConta: "TRANSPORTADOR" | "MOTORISTA" | null;
  transportadorNome: string | null;
  podeCriarUsuarios: boolean;
  precisaTrocarSenha: boolean;
  ativo: boolean;
  criadoPor: string | null;
  criadoEm: Date;
};

const LABEL_PAPEL: Record<string, string> = {
  MASTER: "Master",
  ADMIN: "Admin",
  ANALISTA: "Analista",
  ANALISTA_ROTAS: "Analista de rotas",
  TRANSPORTADOR: "Transportador",
};

const DICA_SENHA = "Mínimo 4 letras e 4 números";

// Motorista da frota própria é vinculado pelo NOME DA PESSOA, não do
// veículo (o motorista pode trocar de caminhão) — o prefixo é travado
// pra sempre bater exatamente com o texto que o isolamento de dados espera.
const PREFIXO_FROTA_PROPRIA = "Frota Própria – ";

const VAZIO = {
  username: "",
  senha: "",
  confirmarSenha: "",
  nome: "",
  papel: "TRANSPORTADOR",
  tipoConta: "TRANSPORTADOR",
  transportadorNome: "",
  podeCriarUsuarios: false,
};

export default function UsuariosAdmin({ usuariosIniciais }: { usuariosIniciais: Usuario[] }) {
  const [usuarios, setUsuarios] = useState(usuariosIniciais);
  const [form, setForm] = useState(VAZIO);
  const [criando, setCriando] = useState(false);
  const [erro, setErro] = useState("");
  const [idEmAcao, setIdEmAcao] = useState<string | null>(null);

  const [redefinindoId, setRedefinindoId] = useState<string | null>(null);
  const [novaSenha, setNovaSenha] = useState("");
  const [confirmarNovaSenha, setConfirmarNovaSenha] = useState("");
  const [erroRedefinicao, setErroRedefinicao] = useState("");
  const [salvandoSenha, setSalvandoSenha] = useState(false);

  const [excluindoId, setExcluindoId] = useState<string | null>(null);
  const [editandoId, setEditandoId] = useState<string | null>(null);
  const [formEdicao, setFormEdicao] = useState({ nome: "", papel: "ANALISTA", podeCriarUsuarios: false, tipoConta: "TRANSPORTADOR", transportadorNome: "" });
  const [erroEdicao, setErroEdicao] = useState("");
  const [salvandoEdicao, setSalvandoEdicao] = useState(false);

  async function criarUsuario(e: FormEvent) {
    e.preventDefault();
    setErro("");
    if (form.senha !== form.confirmarSenha) {
      setErro("As senhas não coincidem.");
      return;
    }
    setCriando(true);
    try {
      const res = await fetch("/api/usuarios", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErro(data.erro || "Não foi possível criar o usuário.");
        return;
      }
      setUsuarios((atual) => [data, ...atual]);
      setForm(VAZIO);
    } catch (err) {
      console.error(err);
      setErro("Erro de conexão.");
    } finally {
      setCriando(false);
    }
  }

  async function alternarAtivo(usuario: Usuario) {
    setErro("");
    setIdEmAcao(usuario.id);
    try {
      const res = await fetch(`/api/usuarios/${usuario.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ acao: usuario.ativo ? "desativar" : "reativar" }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErro(data.erro || "Não foi possível atualizar o usuário.");
        return;
      }
      setUsuarios((atual) => atual.map((u) => (u.id === data.id ? data : u)));
    } catch (err) {
      console.error(err);
      setErro("Erro de conexão.");
    } finally {
      setIdEmAcao(null);
    }
  }

  function abrirRedefinicao(id: string) {
    setRedefinindoId(id);
    setNovaSenha("");
    setConfirmarNovaSenha("");
    setErroRedefinicao("");
  }

  function cancelarRedefinicao() {
    setRedefinindoId(null);
    setNovaSenha("");
    setConfirmarNovaSenha("");
    setErroRedefinicao("");
  }

  async function salvarRedefinicao(id: string) {
    setErroRedefinicao("");
    if (novaSenha !== confirmarNovaSenha) {
      setErroRedefinicao("As senhas não coincidem.");
      return;
    }
    setSalvandoSenha(true);
    try {
      const res = await fetch(`/api/usuarios/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ acao: "redefinirSenha", novaSenha, confirmarSenha: confirmarNovaSenha }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErroRedefinicao(data.erro || "Não foi possível redefinir a senha.");
        return;
      }
      setUsuarios((atual) => atual.map((u) => (u.id === data.id ? data : u)));
      cancelarRedefinicao();
    } catch (err) {
      console.error(err);
      setErroRedefinicao("Erro de conexão.");
    } finally {
      setSalvandoSenha(false);
    }
  }

  async function excluirUsuario(usuario: Usuario) {
    if (!window.confirm(`Excluir definitivamente o acesso de "${usuario.nome}" (${usuario.username})? Essa ação não pode ser desfeita.`)) {
      return;
    }
    setErro("");
    setExcluindoId(usuario.id);
    try {
      const res = await fetch(`/api/usuarios/${usuario.id}`, { method: "DELETE" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErro(data.erro || "Não foi possível excluir o usuário.");
        return;
      }
      setUsuarios((atual) => atual.filter((u) => u.id !== usuario.id));
    } catch (err) {
      console.error(err);
      setErro("Erro de conexão.");
    } finally {
      setExcluindoId(null);
    }
  }

  function abrirEdicao(usuario: Usuario) {
    setEditandoId(usuario.id);
    const transportadorNome = usuario.transportadorNome ?? "";
    setFormEdicao({
      nome: usuario.nome,
      papel: usuario.papel,
      podeCriarUsuarios: usuario.podeCriarUsuarios,
      tipoConta: usuario.tipoConta ?? "TRANSPORTADOR",
      transportadorNome: transportadorNome.startsWith(PREFIXO_FROTA_PROPRIA)
        ? transportadorNome.slice(PREFIXO_FROTA_PROPRIA.length)
        : transportadorNome,
    });
    setErroEdicao("");
  }

  function cancelarEdicao() {
    setEditandoId(null);
    setErroEdicao("");
  }

  async function salvarEdicao(usuario: Usuario) {
    setErroEdicao("");
    setSalvandoEdicao(true);
    try {
      const payload: Record<string, any> = {
        acao: "editar",
        nome: formEdicao.nome,
        papel: formEdicao.papel,
        podeCriarUsuarios: formEdicao.papel === "ADMIN" ? formEdicao.podeCriarUsuarios : false,
      };
      // Os campos de transportador só vão quando o papel ESCOLHIDO é
      // transportador (não o antigo) — é isso que permite converter alguém
      // de transportador pra analista de rotas e vice-versa.
      if (formEdicao.papel === "TRANSPORTADOR") {
        payload.tipoConta = formEdicao.tipoConta;
        payload.transportadorNome =
          formEdicao.tipoConta === "MOTORISTA"
            ? PREFIXO_FROTA_PROPRIA + formEdicao.transportadorNome.replace(/^\s+/, "")
            : formEdicao.transportadorNome;
      }
      const res = await fetch(`/api/usuarios/${usuario.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErroEdicao(data.erro || "Não foi possível salvar as alterações.");
        return;
      }
      setUsuarios((atual) => atual.map((u) => (u.id === data.id ? data : u)));
      cancelarEdicao();
    } catch (err) {
      console.error(err);
      setErroEdicao("Erro de conexão.");
    } finally {
      setSalvandoEdicao(false);
    }
  }

  return (
    <div>
      <form className="form-card" onSubmit={criarUsuario}>
        <h2>Novo acesso</h2>
        <div className="form-grid">
          <label>
            Usuário (login)
            <input
              value={form.username}
              onChange={(e) => setForm({ ...form, username: e.target.value })}
              autoCapitalize="none"
              required
            />
          </label>
          <label>
            Senha provisória
            <CampoSenha
              value={form.senha}
              onChange={(e) => setForm({ ...form, senha: e.target.value })}
              required
            />
            <span className="dica-campo">{DICA_SENHA}</span>
          </label>
          <label>
            Confirmar senha
            <CampoSenha
              value={form.confirmarSenha}
              onChange={(e) => setForm({ ...form, confirmarSenha: e.target.value })}
              required
            />
          </label>
          <label>
            Nome completo
            <input value={form.nome} onChange={(e) => setForm({ ...form, nome: e.target.value })} required />
          </label>
          <label>
            Papel
            <select value={form.papel} onChange={(e) => setForm({ ...form, papel: e.target.value })}>
              <option value="TRANSPORTADOR">Transportador / Motorista</option>
              <option value="ANALISTA">Analista Stier</option>
              <option value="ANALISTA_ROTAS">Analista de rotas (dá baixa em lote)</option>
              <option value="ADMIN">Admin</option>
            </select>
          </label>
          {form.papel === "TRANSPORTADOR" && (
            <>
              <label>
                Tipo de conta
                <select
                  value={form.tipoConta}
                  onChange={(e) => {
                    const tipoConta = e.target.value;
                    setForm({
                      ...form,
                      tipoConta,
                      transportadorNome: tipoConta === "MOTORISTA" ? PREFIXO_FROTA_PROPRIA : "",
                    });
                  }}
                >
                  <option value="TRANSPORTADOR">Transportador terceirizado</option>
                  <option value="MOTORISTA">Motorista da frota própria</option>
                </select>
              </label>
              {form.tipoConta === "MOTORISTA" ? (
                <label>
                  Transportador/frota vinculado
                  <div className="prefixo-travado">
                    <span>{PREFIXO_FROTA_PROPRIA}</span>
                    <input
                      value={form.transportadorNome.startsWith(PREFIXO_FROTA_PROPRIA) ? form.transportadorNome.slice(PREFIXO_FROTA_PROPRIA.length) : form.transportadorNome}
                      // tira espaço no começo do que foi digitado: o prefixo já
                      // termina com um espaço, e juntar os dois gera um nome com
                      // espaço duplo que não bate com nenhum pedido.
                      onChange={(e) => setForm({ ...form, transportadorNome: PREFIXO_FROTA_PROPRIA + e.target.value.replace(/^\s+/, "") })}
                      placeholder="Nome do motorista, ex.: Jonathan"
                      required
                    />
                  </div>
                  <span className="dica-campo">O prefixo é fixo — evita erro de digitação que quebraria o isolamento de pedidos entre motoristas.</span>
                </label>
              ) : (
                <label>
                  Nome do transportador
                  <input
                    value={form.transportadorNome}
                    onChange={(e) => setForm({ ...form, transportadorNome: e.target.value })}
                    placeholder="Ex.: Rudimar"
                    required
                  />
                </label>
              )}
            </>
          )}
          {form.papel === "ADMIN" && (
            <label className="checkbox-linha">
              <input
                type="checkbox"
                checked={form.podeCriarUsuarios}
                onChange={(e) => setForm({ ...form, podeCriarUsuarios: e.target.checked })}
              />
              Pode gerenciar usuários (criar/desativar acessos)
            </label>
          )}
        </div>
        <p className="page-sub" style={{ marginTop: 8 }}>
          A pessoa vai precisar trocar essa senha provisória assim que fizer o primeiro login.
        </p>
        {erro && <p className="erro">{erro}</p>}
        <button type="submit" disabled={criando}>
          {criando ? "Criando..." : "Criar acesso"}
        </button>
      </form>

      <table className="pedidos-table usuarios-table">
        <thead>
          <tr>
            <th>Nome</th>
            <th>Usuário</th>
            <th>Papel</th>
            <th>Transportador</th>
            <th>Status</th>
            <th>Ações</th>
          </tr>
        </thead>
        <tbody>
          {usuarios.map((u) => (
            <tr key={u.id}>
              <td>{u.nome}</td>
              <td>{u.username}</td>
              <td>{LABEL_PAPEL[u.papel] ?? u.papel}</td>
              <td>{u.transportadorNome || "—"}</td>
              <td>
                <span className={`badge ${u.ativo ? "badge-ativo" : "badge-inativo"}`}>
                  {u.ativo ? "Ativo" : "Desativado"}
                </span>
                {u.precisaTrocarSenha && (
                  <span className="badge" style={{ marginLeft: 6 }}>
                    Precisa trocar senha
                  </span>
                )}
              </td>
              <td>
                {u.papel !== "MASTER" && (
                  <div className="acoes-linha">
                    <button className="btn-ghost" disabled={idEmAcao === u.id} onClick={() => alternarAtivo(u)}>
                      {idEmAcao === u.id ? "..." : u.ativo ? "Desativar" : "Reativar"}
                    </button>
                    <button className="btn-ghost" onClick={() => abrirRedefinicao(u.id)}>
                      Redefinir senha
                    </button>
                    <button className="btn-ghost" onClick={() => abrirEdicao(u)}>
                      Editar
                    </button>
                    <button className="btn-excluir" disabled={excluindoId === u.id} onClick={() => excluirUsuario(u)}>
                      {excluindoId === u.id ? "..." : "Excluir"}
                    </button>
                  </div>
                )}
                {editandoId === u.id && (
                  <div className="form-card" style={{ marginTop: 10, padding: 14 }}>
                    <div className="form-grid">
                      <label>
                        Nome completo
                        <input
                          value={formEdicao.nome}
                          onChange={(e) => setFormEdicao({ ...formEdicao, nome: e.target.value })}
                          autoFocus
                        />
                      </label>
                      <label>
                        Papel
                        <select
                          value={formEdicao.papel}
                          onChange={(e) => setFormEdicao({ ...formEdicao, papel: e.target.value })}
                        >
                          <option value="TRANSPORTADOR">Transportador / Motorista</option>
                          <option value="ANALISTA">Analista Stier</option>
                          <option value="ANALISTA_ROTAS">Analista de rotas (dá baixa em lote)</option>
                          <option value="ADMIN">Admin</option>
                        </select>
                      </label>
                      {/* Sem isto, virar admin não dava acesso à aba de
                          Usuários — a permissão é separada do papel. */}
                      {formEdicao.papel === "ADMIN" && (
                        <label className="checkbox-linha">
                          <input
                            type="checkbox"
                            checked={formEdicao.podeCriarUsuarios}
                            onChange={(e) => setFormEdicao({ ...formEdicao, podeCriarUsuarios: e.target.checked })}
                          />
                          Pode gerenciar usuários (criar/desativar acessos)
                        </label>
                      )}
                      {formEdicao.papel === "TRANSPORTADOR" && (
                        <>
                          <label>
                            Tipo de conta
                            <select
                              value={formEdicao.tipoConta}
                              onChange={(e) => setFormEdicao({ ...formEdicao, tipoConta: e.target.value })}
                            >
                              <option value="TRANSPORTADOR">Transportador terceirizado</option>
                              <option value="MOTORISTA">Motorista da frota própria</option>
                            </select>
                          </label>
                          {formEdicao.tipoConta === "MOTORISTA" ? (
                            <label>
                              Transportador/frota vinculado
                              <div className="prefixo-travado">
                                <span>{PREFIXO_FROTA_PROPRIA}</span>
                                <input
                                  value={formEdicao.transportadorNome}
                                  onChange={(e) => setFormEdicao({ ...formEdicao, transportadorNome: e.target.value })}
                                  placeholder="Nome do motorista, ex.: Jonathan"
                                />
                              </div>
                            </label>
                          ) : (
                            <label>
                              Nome do transportador
                              <input
                                value={formEdicao.transportadorNome}
                                onChange={(e) => setFormEdicao({ ...formEdicao, transportadorNome: e.target.value })}
                                placeholder="Ex.: Rudimar"
                              />
                            </label>
                          )}
                        </>
                      )}
                    </div>
                    {erroEdicao && <p className="erro" style={{ marginTop: 8 }}>{erroEdicao}</p>}
                    <div className="acoes-linha" style={{ marginTop: 10 }}>
                      <button disabled={salvandoEdicao} onClick={() => salvarEdicao(u)}>
                        {salvandoEdicao ? "Salvando..." : "Salvar alterações"}
                      </button>
                      <button className="btn-ghost" disabled={salvandoEdicao} onClick={cancelarEdicao}>
                        Cancelar
                      </button>
                    </div>
                  </div>
                )}
                {redefinindoId === u.id && (
                  <div className="form-card" style={{ marginTop: 10, padding: 14 }}>
                    <div className="form-grid">
                      <label>
                        Nova senha provisória
                        <CampoSenha
                          value={novaSenha}
                          onChange={(e) => setNovaSenha(e.target.value)}
                          autoFocus
                        />
                        <span className="dica-campo">{DICA_SENHA}</span>
                      </label>
                      <label>
                        Confirmar nova senha
                        <CampoSenha
                          value={confirmarNovaSenha}
                          onChange={(e) => setConfirmarNovaSenha(e.target.value)}
                        />
                      </label>
                    </div>
                    {erroRedefinicao && <p className="erro" style={{ marginTop: 8 }}>{erroRedefinicao}</p>}
                    <div className="acoes-linha" style={{ marginTop: 10 }}>
                      <button disabled={salvandoSenha} onClick={() => salvarRedefinicao(u.id)}>
                        {salvandoSenha ? "Salvando..." : "Salvar nova senha"}
                      </button>
                      <button className="btn-ghost" disabled={salvandoSenha} onClick={cancelarRedefinicao}>
                        Cancelar
                      </button>
                    </div>
                  </div>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

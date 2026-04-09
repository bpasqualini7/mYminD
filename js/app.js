// ============================================================
// app.js — Lógica principal do sistema ECDA
// ============================================================

// ---- Estado em memória (espelho do Sheets) ----
const state = {
  conteudo: [],
  ideias:   [],
  produtos: [],
  loading:  false,
};

// ---- Helpers ----
const CAT_CLASS = {
  'Ciência':         'ciencia',
  'Espiritualidade': 'espiritualidade',
  'Filosofia':       'filosofia',
  'Mitologia':       'mitologia',
  'História':        'historia',
};

function badge(cat) {
  const c = CAT_CLASS[cat] || 'ciencia';
  return `<span class="badge badge-${c}">${cat}</span>`;
}

function statusEl(s) {
  const map = { 'Publicado': 'pub', 'Em produção': 'prod', 'Planejado': 'plan' };
  return `<span class="status"><span class="dot dot-${map[s] || 'plan'}"></span>${s}</span>`;
}

function fmtDate(d) {
  if (!d) return '—';
  try { return new Date(d + 'T12:00:00').toLocaleDateString('pt-BR'); } catch { return d; }
}

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

// ---- Toast ----
const toast = {
  timer: null,
  show(msg, duration = 3000) {
    const el = document.getElementById('toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(this.timer);
    this.timer = setTimeout(() => el.classList.remove('show'), duration);
  }
};

// ---- App principal ----
const app = {

  async init() {
    this.renderGreeting();
    await this.loadAll();
    this.renderDashboard();
    this.showPage('dashboard');
  },

  async loadAll() {
    const useSheets = SHEETS_CONFIG.SPREADSHEET_ID !== 'SEU_SPREADSHEET_ID_AQUI';

    if (useSheets) {
      try {
        const [c, i, p] = await Promise.all([
          sheets.conteudo.read(),
          sheets.ideias.read(),
          sheets.produtos.read(),
        ]);
        state.conteudo = c.filter(r => r.ID);
        state.ideias   = i.filter(r => r.ID);
        state.produtos  = p.filter(r => r.ID);
      } catch {
        toast.show('Erro ao carregar dados do Sheets. Usando dados locais.');
        this._loadDefaults();
      }
    } else {
      this._loadDefaults();
    }
  },

  _loadDefaults() {
    state.conteudo = [
      { ID: uid(), Tema: 'Albert Einstein — Vida e Legado', Categoria: 'Ciência', Formato: 'YouTube', Status: 'Em produção', Data: '2025-07-15', Descricao: 'Primeiro vídeo do canal', Tags: 'einstein,ciencia,fisica' },
      { ID: uid(), Tema: 'Einstein — Short #1', Categoria: 'Ciência', Formato: 'Short', Status: 'Planejado', Data: '2025-07-17', Tags: 'einstein,short' },
      { ID: uid(), Tema: 'Einstein — Reels', Categoria: 'Ciência', Formato: 'Reels', Status: 'Planejado', Data: '2025-07-18', Tags: 'einstein,reels' },
    ];
    state.ideias = [
      { ID: uid(), Tema: 'Oxossi — O Caçador Divino', Categoria: 'Espiritualidade', Nota: 'Conexões com a natureza e arquétipo do caçador', Prioridade: 'Alta', DataCriacao: '2025-07-01' },
      { ID: uid(), Tema: 'Buddha — O Caminho do Meio', Categoria: 'Espiritualidade', Nota: 'Vida, iluminação e os 4 pilares do budismo', Prioridade: 'Alta', DataCriacao: '2025-07-01' },
      { ID: uid(), Tema: 'Nefertiti — A Rainha Esquecida', Categoria: 'História', Nota: 'Poder feminino no Egito Antigo', Prioridade: 'Média', DataCriacao: '2025-07-01' },
      { ID: uid(), Tema: 'Freud — O Inconsciente e os Sonhos', Categoria: 'Filosofia', Nota: 'Conectar com psicologia prática', Prioridade: 'Média', DataCriacao: '2025-07-01' },
      { ID: uid(), Tema: 'Ogum — O Guerreiro de Ferro', Categoria: 'Mitologia', Nota: 'Usar artes já criadas', Prioridade: 'Alta', DataCriacao: '2025-07-01' },
    ];
    state.produtos = [
      { ID: uid(), Nome: 'Estatueta São Miguel Arcanjo', Tipo: 'Impressão 3D', Status: 'Disponível', Preco: '—', LinkDrive: '', Notas: 'Azul, filamento PLA' },
      { ID: uid(), Nome: 'Buda Porta-Livros', Tipo: 'Impressão 3D', Status: 'Disponível', Preco: '—', LinkDrive: '', Notas: 'Dourado, PLA' },
      { ID: uid(), Nome: 'Ogum — Chibi (Arte Digital)', Tipo: 'Arte Digital', Status: 'Disponível', Preco: '—', LinkDrive: '', Notas: 'Chaveiro / imã' },
    ];
  },

  renderGreeting() {
    const h  = new Date().getHours();
    const s  = h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite';
    const el = document.getElementById('greeting');
    if (el) el.textContent = `${s}! Aqui está o resumo do seu projeto.`;
  },

  renderDashboard() {
    // Stats
    const pub  = state.conteudo.filter(c => c.Status === 'Publicado').length;
    const prod = state.conteudo.filter(c => c.Status === 'Em produção').length;
    const plan = state.conteudo.filter(c => c.Status === 'Planejado').length;
    document.getElementById('stats-grid').innerHTML = `
      <div class="stat-card"><div class="stat-num">${state.conteudo.length}</div><div class="stat-label">Conteúdos cadastrados</div></div>
      <div class="stat-card"><div class="stat-num" style="color:var(--green)">${pub}</div><div class="stat-label">Publicados</div></div>
      <div class="stat-card"><div class="stat-num" style="color:var(--amber)">${prod}</div><div class="stat-label">Em produção</div></div>
      <div class="stat-card"><div class="stat-num">${state.ideias.length}</div><div class="stat-label">Ideias no banco</div></div>
    `;

    // Upcoming
    const upcoming = state.conteudo
      .filter(c => c.Status !== 'Publicado' && c.Data)
      .sort((a, b) => a.Data.localeCompare(b.Data))
      .slice(0, 5);

    const upEl = document.getElementById('upcoming-list');
    upEl.innerHTML = upcoming.length ? upcoming.map(c => {
      const d = new Date(c.Data + 'T12:00:00');
      return `<div class="upcoming-item">
        <div class="upcoming-date">
          <div class="day">${d.getDate()}</div>
          <div class="month">${d.toLocaleDateString('pt-BR',{month:'short'})}</div>
        </div>
        <div class="upcoming-info">
          <div class="title">${c.Tema}</div>
          <div class="meta">${c.Formato} · ${c.Categoria}</div>
        </div>
        ${statusEl(c.Status)}
      </div>`;
    }).join('') : '<div class="empty-state">Nenhum conteúdo agendado.</div>';

    // Ideas preview
    const idEl = document.getElementById('ideas-preview');
    idEl.innerHTML = state.ideias.slice(0, 5).map(i => `
      <div class="upcoming-item">
        <div class="upcoming-info">
          <div class="title">${i.Tema}</div>
          <div class="meta">${i.Nota || ''}</div>
        </div>
        ${badge(i.Categoria)}
      </div>
    `).join('') || '<div class="empty-state">Nenhuma ideia cadastrada.</div>';
  },

  renderConteudo() {
    const cat    = document.getElementById('filter-cat')?.value || '';
    const status = document.getElementById('filter-status')?.value || '';
    const fmt    = document.getElementById('filter-fmt')?.value || '';
    const search = (document.getElementById('filter-search')?.value || '').toLowerCase();

    const filtered = state.conteudo.filter(c =>
      (!cat    || c.Categoria === cat) &&
      (!status || c.Status === status) &&
      (!fmt    || c.Formato === fmt) &&
      (!search || c.Tema.toLowerCase().includes(search) || (c.Tags||'').toLowerCase().includes(search))
    );

    const tbody = document.getElementById('conteudo-tbody');
    tbody.innerHTML = filtered.length ? filtered.map((c, i) => `
      <tr>
        <td><strong>${c.Tema}</strong>${c.Descricao ? `<br><span style="font-size:11px;color:var(--text3)">${c.Descricao}</span>` : ''}</td>
        <td>${badge(c.Categoria)}</td>
        <td><span style="font-size:12px;color:var(--text2)">${c.Formato}</span></td>
        <td>${statusEl(c.Status)}</td>
        <td style="font-size:12px;color:var(--text2)">${fmtDate(c.Data)}</td>
        <td>
          <div style="display:flex;gap:6px">
            <button class="btn-ghost" onclick="modals.openConteudo(${i})">Editar</button>
            ${c.Status !== 'Publicado' ? `<button class="btn-ghost" onclick="app.publish(${i})" style="color:var(--green)">✓</button>` : ''}
          </div>
        </td>
      </tr>
    `).join('') : `<tr><td colspan="6" class="empty-state">Nenhum conteúdo encontrado.</td></tr>`;
  },

  renderIdeias() {
    const grid = document.getElementById('ideias-grid');
    grid.innerHTML = state.ideias.length ? state.ideias.map((idea, i) => `
      <div class="card">
        <div class="card-title">${idea.Tema}</div>
        ${badge(idea.Categoria)}
        <div class="card-note" style="margin-top:8px">${idea.Nota || ''}</div>
        <div class="card-actions">
          <button class="btn-ghost" onclick="app.promoteIdeia(${i})">→ Produzir</button>
          <button class="btn-ghost" onclick="app.deleteIdeia(${i})" style="color:var(--text3)">Excluir</button>
        </div>
      </div>
    `).join('') : '<div class="empty-state" style="grid-column:1/-1">Nenhuma ideia ainda.</div>';
  },

  renderProdutos() {
    const grid = document.getElementById('produtos-grid');
    grid.innerHTML = state.produtos.length ? state.produtos.map((p, i) => `
      <div class="card">
        <div class="card-title">${p.Nome}</div>
        <div style="display:flex;gap:8px;margin:6px 0"><span class="badge" style="background:var(--gold-dim);color:var(--gold)">${p.Tipo}</span></div>
        <div class="card-note">${p.Notas || ''}</div>
        ${p.LinkDrive ? `<a href="${p.LinkDrive}" target="_blank" class="file-link">Abrir no Drive ↗</a>` : ''}
        <div class="card-actions" style="margin-top:10px">
          <button class="btn-ghost" onclick="app.deleteProduto(${i})" style="color:var(--text3)">Excluir</button>
        </div>
      </div>
    `).join('') : '<div class="empty-state" style="grid-column:1/-1">Nenhum produto cadastrado.</div>';
  },

  renderCalendario() {
    const items = state.conteudo
      .filter(c => c.Data)
      .sort((a, b) => a.Data.localeCompare(b.Data));

    // Agrupa por mês
    const byMonth = {};
    items.forEach(c => {
      const d   = new Date(c.Data + 'T12:00:00');
      const key = d.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
      if (!byMonth[key]) byMonth[key] = [];
      byMonth[key].push(c);
    });

    const grid = document.getElementById('cal-grid');
    grid.innerHTML = Object.entries(byMonth).map(([month, list]) => `
      <div class="cal-month">
        <div class="cal-month-title">${month}</div>
        ${list.map(c => {
          const d = new Date(c.Data + 'T12:00:00');
          return `<div class="cal-item">
            <div class="cal-day">${d.getDate()}</div>
            <div style="flex:1">
              <div style="font-size:13px;font-weight:500">${c.Tema}</div>
              <div style="font-size:12px;color:var(--text2)">${c.Formato} · ${c.Categoria}</div>
            </div>
            ${statusEl(c.Status)}
          </div>`;
        }).join('')}
      </div>
    `).join('') || '<div class="empty-state">Nenhum conteúdo com data definida.</div>';
  },

  showPage(name) {
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    document.querySelectorAll('.nav-item').forEach(b => b.classList.remove('active'));
    document.getElementById(`page-${name}`)?.classList.add('active');
    document.querySelector(`[data-page="${name}"]`)?.classList.add('active');

    // Render on demand
    if (name === 'conteudo')   this.renderConteudo();
    if (name === 'ideias')     this.renderIdeias();
    if (name === 'produtos')   this.renderProdutos();
    if (name === 'calendario') this.renderCalendario();
    if (name === 'arquivos')   drive.listFiles();
  },

  async publish(idx) {
    state.conteudo[idx].Status = 'Publicado';
    this.renderConteudo();
    this.renderDashboard();
    toast.show('✓ Conteúdo marcado como publicado!');
    // Sync Sheets
    if (SHEETS_CONFIG.SPREADSHEET_ID !== 'SEU_SPREADSHEET_ID_AQUI') {
      try { await sheets.update(SHEETS_CONFIG.TABS.CONTEUDO, idx, state.conteudo[idx], SHEETS_CONFIG.COLS.CONTEUDO); } catch {}
    }
  },

  async promoteIdeia(idx) {
    const idea = state.ideias[idx];
    const item = { ID: uid(), Tema: idea.Tema, Categoria: idea.Categoria, Formato: 'YouTube', Status: 'Planejado', Data: '', Descricao: idea.Nota || '', Tags: '' };
    state.conteudo.push(item);
    state.ideias.splice(idx, 1);
    this.renderIdeias();
    this.renderDashboard();
    toast.show(`✓ "${idea.Tema}" movida para Conteúdo!`);
    if (SHEETS_CONFIG.SPREADSHEET_ID !== 'SEU_SPREADSHEET_ID_AQUI') {
      try { await sheets.conteudo.append(item); } catch {}
    }
  },

  deleteIdeia(idx) {
    state.ideias.splice(idx, 1);
    this.renderIdeias();
    this.renderDashboard();
    toast.show('Ideia excluída.');
  },

  deleteProduto(idx) {
    state.produtos.splice(idx, 1);
    this.renderProdutos();
    toast.show('Produto excluído.');
  },
};

// ---- Modals ----
const modals = {

  close(e) {
    if (e.target === document.getElementById('modal-bg')) {
      document.getElementById('modal-bg').classList.remove('open');
    }
  },

  _open(html) {
    document.getElementById('modal-content').innerHTML = html;
    document.getElementById('modal-bg').classList.add('open');
  },

  openConteudo(idx) {
    const c = idx !== undefined ? state.conteudo[idx] : {};
    this._open(`
      <h3>${idx !== undefined ? 'Editar' : 'Novo'} Conteúdo</h3>
      <div class="form-row"><label>Personagem / Tema</label><input id="f-tema" value="${c.Tema || ''}" placeholder="Ex: Albert Einstein — Vida e Legado"></div>
      <div class="form-row"><label>Categoria</label><select id="f-cat">${['Ciência','Espiritualidade','Filosofia','Mitologia','História'].map(o=>`<option ${c.Categoria===o?'selected':''}>${o}</option>`).join('')}</select></div>
      <div class="form-row"><label>Formato</label><select id="f-fmt">${['YouTube','Short','Reels','Carrossel'].map(o=>`<option ${c.Formato===o?'selected':''}>${o}</option>`).join('')}</select></div>
      <div class="form-row"><label>Status</label><select id="f-status">${['Planejado','Em produção','Publicado'].map(o=>`<option ${c.Status===o?'selected':''}>${o}</option>`).join('')}</select></div>
      <div class="form-row"><label>Data</label><input type="date" id="f-data" value="${c.Data || ''}"></div>
      <div class="form-row"><label>Descrição</label><textarea id="f-desc">${c.Descricao || ''}</textarea></div>
      <div class="form-row"><label>Tags (separadas por vírgula)</label><input id="f-tags" value="${c.Tags || ''}" placeholder="einstein, ciencia, fisica"></div>
      <div class="modal-btns">
        <button class="btn-cancel" onclick="document.getElementById('modal-bg').classList.remove('open')">Cancelar</button>
        <button class="btn-primary" onclick="modals.saveConteudo(${idx !== undefined ? idx : 'undefined'})">Salvar</button>
      </div>
    `);
  },

  async saveConteudo(idx) {
    const tema = document.getElementById('f-tema').value.trim();
    if (!tema) { toast.show('Preencha o tema.'); return; }
    const item = {
      ID:        idx !== undefined ? state.conteudo[idx].ID : uid(),
      Tema:      tema,
      Categoria: document.getElementById('f-cat').value,
      Formato:   document.getElementById('f-fmt').value,
      Status:    document.getElementById('f-status').value,
      Data:      document.getElementById('f-data').value,
      Descricao: document.getElementById('f-desc').value,
      Tags:      document.getElementById('f-tags').value,
    };
    if (idx !== undefined) {
      state.conteudo[idx] = item;
    } else {
      state.conteudo.push(item);
    }
    document.getElementById('modal-bg').classList.remove('open');
    app.renderConteudo();
    app.renderDashboard();
    toast.show('✓ Conteúdo salvo!');
    if (SHEETS_CONFIG.SPREADSHEET_ID !== 'SEU_SPREADSHEET_ID_AQUI') {
      try {
        if (idx !== undefined) await sheets.update(SHEETS_CONFIG.TABS.CONTEUDO, idx, item, SHEETS_CONFIG.COLS.CONTEUDO);
        else await sheets.conteudo.append(item);
      } catch { toast.show('Aviso: erro ao sincronizar com Sheets.'); }
    }
  },

  openIdeia() {
    this._open(`
      <h3>Nova Ideia</h3>
      <div class="form-row"><label>Personagem / Tema</label><input id="fi-tema" placeholder="Ex: Oxossi — O Caçador Divino"></div>
      <div class="form-row"><label>Categoria</label><select id="fi-cat">${['Ciência','Espiritualidade','Filosofia','Mitologia','História'].map(o=>`<option>${o}</option>`).join('')}</select></div>
      <div class="form-row"><label>Nota rápida</label><textarea id="fi-nota" placeholder="Ideias, referências, abordagem..."></textarea></div>
      <div class="form-row"><label>Prioridade</label><select id="fi-prio"><option>Alta</option><option>Média</option><option>Baixa</option></select></div>
      <div class="modal-btns">
        <button class="btn-cancel" onclick="document.getElementById('modal-bg').classList.remove('open')">Cancelar</button>
        <button class="btn-primary" onclick="modals.saveIdeia()">Salvar</button>
      </div>
    `);
  },

  async saveIdeia() {
    const tema = document.getElementById('fi-tema').value.trim();
    if (!tema) { toast.show('Preencha o tema.'); return; }
    const item = {
      ID: uid(), Tema: tema,
      Categoria:   document.getElementById('fi-cat').value,
      Nota:        document.getElementById('fi-nota').value,
      Prioridade:  document.getElementById('fi-prio').value,
      DataCriacao: new Date().toISOString().split('T')[0],
    };
    state.ideias.push(item);
    document.getElementById('modal-bg').classList.remove('open');
    app.renderIdeias();
    app.renderDashboard();
    toast.show('✓ Ideia salva!');
    if (SHEETS_CONFIG.SPREADSHEET_ID !== 'SEU_SPREADSHEET_ID_AQUI') {
      try { await sheets.ideias.append(item); } catch {}
    }
  },

  openProduto() {
    this._open(`
      <h3>Novo Produto</h3>
      <div class="form-row"><label>Nome</label><input id="fp-nome" placeholder="Ex: Estatueta São Miguel"></div>
      <div class="form-row"><label>Tipo</label><select id="fp-tipo"><option>Impressão 3D</option><option>Arte Digital</option><option>E-book</option><option>Curso</option><option>Outro</option></select></div>
      <div class="form-row"><label>Status</label><select id="fp-status"><option>Disponível</option><option>Em desenvolvimento</option><option>Descontinuado</option></select></div>
      <div class="form-row"><label>Preço (R$)</label><input id="fp-preco" placeholder="Ex: 45.00"></div>
      <div class="form-row"><label>Link no Drive (opcional)</label><input id="fp-link" placeholder="https://drive.google.com/..."></div>
      <div class="form-row"><label>Notas</label><textarea id="fp-notas" placeholder="Material, cor, tamanho..."></textarea></div>
      <div class="modal-btns">
        <button class="btn-cancel" onclick="document.getElementById('modal-bg').classList.remove('open')">Cancelar</button>
        <button class="btn-primary" onclick="modals.saveProduto()">Salvar</button>
      </div>
    `);
  },

  async saveProduto() {
    const nome = document.getElementById('fp-nome').value.trim();
    if (!nome) { toast.show('Preencha o nome.'); return; }
    const item = {
      ID: uid(), Nome: nome,
      Tipo:      document.getElementById('fp-tipo').value,
      Status:    document.getElementById('fp-status').value,
      Preco:     document.getElementById('fp-preco').value,
      LinkDrive: document.getElementById('fp-link').value,
      Notas:     document.getElementById('fp-notas').value,
    };
    state.produtos.push(item);
    document.getElementById('modal-bg').classList.remove('open');
    app.renderProdutos();
    toast.show('✓ Produto salvo!');
    if (SHEETS_CONFIG.SPREADSHEET_ID !== 'SEU_SPREADSHEET_ID_AQUI') {
      try { await sheets.produtos.append(item); } catch {}
    }
  },
};

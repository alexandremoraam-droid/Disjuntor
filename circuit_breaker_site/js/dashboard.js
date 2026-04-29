/**
 * Dashboard - Circuit Breaker ID
 * Gerenciamento completo de disjuntores com fotos, edicao e exclusao
 */

class DashboardApp {
    constructor() {
        this.currentPage = 'home';
        this.breakers = [];
        this.panels = [];
        this.editingId = null;
        this.deletingId = null;
        this.tempPhotos = { breaker: null, panel: null };
        this.init();
    }

    init() {
        this.loadData();
        this.bindEvents();
        this.updateStats();
        this.renderBreakers();
    }

    bindEvents() {
        // Navegacao
        document.querySelectorAll('.nav-item').forEach(item => {
            item.addEventListener('click', (e) => {
                e.preventDefault();
                this.navigateTo(item.dataset.page);
            });
        });

        // Logout
        document.getElementById('btn-logout')?.addEventListener('click', () => {
            window.authSystem.logout();
        });

        // Modal breaker (novo/editar)
        document.getElementById('btn-add-breaker')?.addEventListener('click', () => {
            this.openModal();
        });

        document.querySelectorAll('#modal-breaker .btn-close-modal').forEach(btn => {
            btn.addEventListener('click', () => this.closeModal());
        });

        document.querySelector('#modal-breaker .modal-overlay')?.addEventListener('click', () => {
            this.closeModal();
        });

        // Formulario breaker
        document.getElementById('form-breaker')?.addEventListener('submit', (e) => {
            e.preventDefault();
            this.saveBreaker();
        });

        // Toggle campos apartamento
        document.querySelectorAll('input[name="property"]').forEach(radio => {
            radio.addEventListener('change', (e) => {
                const aptFields = document.querySelector('.apartment-fields');
                aptFields?.classList.toggle('hidden', e.target.value !== 'apartment');
            });
        });

        // Busca
        document.getElementById('search-breakers')?.addEventListener('input', (e) => {
            this.filterBreakers(e.target.value);
        });

        // Links ver todos
        document.querySelectorAll('.link-view-all').forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                this.navigateTo(link.dataset.page);
            });
        });

        // Upload de fotos
        this.bindPhotoUpload('breaker');
        this.bindPhotoUpload('panel');

        // Modal view
        document.querySelectorAll('#modal-view-breaker .btn-close-modal').forEach(btn => {
            btn.addEventListener('click', () => this.closeViewModal());
        });
        document.querySelector('#modal-view-breaker .modal-overlay')?.addEventListener('click', () => {
            this.closeViewModal();
        });
        document.getElementById('btn-edit-from-view')?.addEventListener('click', () => {
            const id = document.getElementById('btn-edit-from-view').dataset.id;
            this.closeViewModal();
            this.editBreaker(id);
        });

        // Modal delete
        document.querySelectorAll('#modal-confirm-delete .btn-close-modal').forEach(btn => {
            btn.addEventListener('click', () => this.closeDeleteModal());
        });
        document.querySelector('#modal-confirm-delete .modal-overlay')?.addEventListener('click', () => {
            this.closeDeleteModal();
        });
        document.getElementById('btn-confirm-delete')?.addEventListener('click', () => {
            this.confirmDelete();
        });
    }

    bindPhotoUpload(type) {
        const box = document.getElementById(`photo-${type}-box`);
        const input = document.getElementById(`photo-${type}-input`);
        const preview = document.getElementById(`photo-${type}-preview`);
        const placeholder = document.getElementById(`photo-${type}-placeholder`);
        const btnRemove = document.getElementById(`btn-remove-${type}-photo`);

        if (!box || !input) return;

        box.addEventListener('click', (e) => {
            if (e.target.closest('.btn-remove-photo')) return;
            input.click();
        });

        input.addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (!file) return;

            if (!file.type.startsWith('image/')) {
                window.authSystem.showToast('Selecione uma imagem valida', 'error');
                return;
            }

            if (file.size > 5 * 1024 * 1024) {
                window.authSystem.showToast('Imagem muito grande. Maximo 5MB', 'error');
                return;
            }

            const reader = new FileReader();
            reader.onload = (event) => {
                this.tempPhotos[type] = event.target.result;
                preview.src = event.target.result;
                preview.classList.remove('hidden');
                placeholder.classList.add('hidden');
                btnRemove?.classList.remove('hidden');
                box.classList.add('has-photo');
            };
            reader.readAsDataURL(file);
        });

        btnRemove?.addEventListener('click', (e) => {
            e.stopPropagation();
            this.tempPhotos[type] = null;
            preview.src = '';
            preview.classList.add('hidden');
            placeholder.classList.remove('hidden');
            btnRemove.classList.add('hidden');
            box.classList.remove('has-photo');
            input.value = '';
        });
    }

    navigateTo(page) {
        document.querySelectorAll('.nav-item').forEach(item => {
            item.classList.toggle('active', item.dataset.page === page);
        });

        document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
        document.getElementById(`page-${page}`)?.classList.add('active');

        const titles = {
            home: 'Dashboard',
            breakers: 'Disjuntores',
            panels: 'Quadros de Forca',
            locations: 'Localizacoes',
            reports: 'Relatorios'
        };
        document.getElementById('page-title').textContent = titles[page] || 'Dashboard';

        this.currentPage = page;

        if (page === 'panels') this.renderPanels();
        if (page === 'locations') this.renderLocations();
    }

    loadData() {
        try {
            this.breakers = JSON.parse(localStorage.getItem('cb_breakers')) || [];
            this.panels = JSON.parse(localStorage.getItem('cb_panels')) || [];
        } catch {
            this.breakers = [];
            this.panels = [];
        }
    }

    saveData() {
        localStorage.setItem('cb_breakers', JSON.stringify(this.breakers));
        localStorage.setItem('cb_panels', JSON.stringify(this.panels));
    }

    updateStats() {
        const panelNames = [...new Set(this.breakers.map(b => b.panelName).filter(Boolean))];
        const locations = [...new Set(this.breakers.map(b => `${b.address?.street}-${b.address?.number}`).filter(Boolean))];

        document.getElementById('stat-breakers').textContent = this.breakers.length;
        document.getElementById('stat-panels').textContent = panelNames.length;
        document.getElementById('stat-locations').textContent = locations.length;
        document.getElementById('stat-alerts').textContent = '0';
    }

    openModal(breaker = null) {
        this.editingId = breaker ? breaker.id : null;
        this.tempPhotos = { breaker: null, panel: null };

        const modal = document.getElementById('modal-breaker');
        const title = document.getElementById('modal-breaker-title');
        const btnSave = document.getElementById('btn-save-breaker');

        title.innerHTML = breaker 
            ? '<i class="fas fa-edit"></i> Editar Disjuntor' 
            : '<i class="fas fa-plus"></i> Novo Disjuntor';
        btnSave.innerHTML = breaker 
            ? '<i class="fas fa-check"></i> Atualizar Disjuntor' 
            : '<i class="fas fa-check"></i> Salvar Disjuntor';

        if (breaker) {
            document.getElementById('breaker-id').value = breaker.id;
            document.getElementById('breaker-model').value = breaker.model || '';
            document.getElementById('breaker-amps').value = breaker.amps || '';
            document.getElementById('breaker-panel').value = breaker.panelName || '';
            document.getElementById('breaker-street').value = breaker.address?.street || '';
            document.getElementById('breaker-number').value = breaker.address?.number || '';
            document.getElementById('breaker-complement').value = breaker.address?.complement || '';
            document.getElementById('breaker-notes').value = breaker.notes || '';

            const voltageRadio = document.querySelector(`input[name="voltage"][value="${breaker.voltage}"]`);
            if (voltageRadio) voltageRadio.checked = true;

            const propertyRadio = document.querySelector(`input[name="property"][value="${breaker.propertyType}"]`);
            if (propertyRadio) propertyRadio.checked = true;

            const aptFields = document.querySelector('.apartment-fields');
            if (breaker.propertyType === 'apartment') {
                aptFields?.classList.remove('hidden');
                document.getElementById('breaker-block').value = breaker.block || '';
                document.getElementById('breaker-apartment').value = breaker.apartment || '';
            } else {
                aptFields?.classList.add('hidden');
                document.getElementById('breaker-block').value = '';
                document.getElementById('breaker-apartment').value = '';
            }

            this.setPhotoPreview('breaker', breaker.photoBreaker);
            this.setPhotoPreview('panel', breaker.photoPanel);
        } else {
            document.getElementById('form-breaker').reset();
            document.getElementById('breaker-id').value = '';
            document.querySelector('.apartment-fields')?.classList.add('hidden');
            this.clearPhotoPreview('breaker');
            this.clearPhotoPreview('panel');
        }

        modal.classList.remove('hidden');
        document.getElementById('breaker-model').focus();
    }

    closeModal() {
        document.getElementById('modal-breaker').classList.add('hidden');
        this.editingId = null;
        this.tempPhotos = { breaker: null, panel: null };
    }

    setPhotoPreview(type, photoData) {
        const preview = document.getElementById(`photo-${type}-preview`);
        const placeholder = document.getElementById(`photo-${type}-placeholder`);
        const btnRemove = document.getElementById(`btn-remove-${type}-photo`);
        const box = document.getElementById(`photo-${type}-box`);

        if (photoData) {
            preview.src = photoData;
            preview.classList.remove('hidden');
            placeholder.classList.add('hidden');
            btnRemove?.classList.remove('hidden');
            box?.classList.add('has-photo');
            this.tempPhotos[type] = photoData;
        } else {
            this.clearPhotoPreview(type);
        }
    }

    clearPhotoPreview(type) {
        const preview = document.getElementById(`photo-${type}-preview`);
        const placeholder = document.getElementById(`photo-${type}-placeholder`);
        const btnRemove = document.getElementById(`btn-remove-${type}-photo`);
        const box = document.getElementById(`photo-${type}-box`);
        const input = document.getElementById(`photo-${type}-input`);

        preview.src = '';
        preview.classList.add('hidden');
        placeholder.classList.remove('hidden');
        btnRemove?.classList.add('hidden');
        box?.classList.remove('has-photo');
        if (input) input.value = '';
    }

    saveBreaker() {
        const model = document.getElementById('breaker-model').value.trim();
        const amps = parseInt(document.getElementById('breaker-amps').value);
        const voltage = parseInt(document.querySelector('input[name="voltage"]:checked')?.value || '220');
        const panelName = document.getElementById('breaker-panel').value.trim();
        const street = document.getElementById('breaker-street').value.trim();
        const number = document.getElementById('breaker-number').value.trim();
        const complement = document.getElementById('breaker-complement').value.trim();
        const propertyType = document.querySelector('input[name="property"]:checked')?.value || 'house';
        const block = document.getElementById('breaker-block').value.trim();
        const apartment = document.getElementById('breaker-apartment').value.trim();
        const notes = document.getElementById('breaker-notes').value.trim();

        if (!model || !amps || !panelName || !street || !number) {
            window.authSystem.showToast('Preencha todos os campos obrigatorios (*)', 'error');
            return;
        }

        const breakerData = {
            id: this.editingId || (Date.now().toString(36) + Math.random().toString(36).substr(2)),
            model,
            amps,
            voltage,
            panelName,
            propertyType,
            address: { street, number, complement: complement || null },
            block: propertyType === 'apartment' ? block || null : null,
            apartment: propertyType === 'apartment' ? apartment || null : null,
            notes: notes || null,
            photoBreaker: this.tempPhotos.breaker,
            photoPanel: this.tempPhotos.panel,
            dateAdded: this.editingId 
                ? (this.breakers.find(b => b.id === this.editingId)?.dateAdded || new Date().toISOString())
                : new Date().toISOString(),
            dateUpdated: new Date().toISOString()
        };

        if (this.editingId) {
            const index = this.breakers.findIndex(b => b.id === this.editingId);
            if (index !== -1) {
                if (!this.tempPhotos.breaker) breakerData.photoBreaker = this.breakers[index].photoBreaker;
                if (!this.tempPhotos.panel) breakerData.photoPanel = this.breakers[index].photoPanel;
                this.breakers[index] = breakerData;
            }
            window.authSystem.showToast('Disjuntor atualizado com sucesso!', 'success');
        } else {
            this.breakers.push(breakerData);
            window.authSystem.showToast('Disjuntor cadastrado com sucesso!', 'success');
        }

        this.saveData();
        this.updateStats();
        this.renderBreakers();
        this.closeModal();
    }

    editBreaker(id) {
        const breaker = this.breakers.find(b => b.id === id);
        if (breaker) {
            this.openModal(breaker);
        }
    }

    deleteBreaker(id) {
        const breaker = this.breakers.find(b => b.id === id);
        if (!breaker) return;

        this.deletingId = id;
        document.getElementById('delete-breaker-name').textContent = breaker.model;
        document.getElementById('modal-confirm-delete').classList.remove('hidden');
    }

    confirmDelete() {
        if (!this.deletingId) return;

        this.breakers = this.breakers.filter(b => b.id !== this.deletingId);
        this.saveData();
        this.updateStats();
        this.renderBreakers();
        this.closeDeleteModal();
        window.authSystem.showToast('Disjuntor excluido com sucesso!', 'success');
    }

    closeDeleteModal() {
        document.getElementById('modal-confirm-delete').classList.add('hidden');
        this.deletingId = null;
    }

    viewBreaker(id) {
        const breaker = this.breakers.find(b => b.id === id);
        if (!breaker) return;

        const content = document.getElementById('view-breaker-content');
        const isApt = breaker.propertyType === 'apartment';
        const locationText = isApt && breaker.block
            ? `${breaker.address?.street}, ${breaker.address?.number} - Bloco ${breaker.block}, Apt ${breaker.apartment}`
            : `${breaker.address?.street}, ${breaker.address?.number}`;

        content.innerHTML = `
            <div class="view-details-grid">
                <div class="view-photo-section">
                    <h4 class="section-subtitle"><i class="fas fa-camera"></i> Fotos</h4>
                    <div class="view-photos">
                        <div class="view-photo-box">
                            ${breaker.photoBreaker 
                                ? `<img src="${breaker.photoBreaker}" alt="Foto do disjuntor">`
                                : `<div class="no-photo"><i class="fas fa-microchip"></i><span>Sem foto do disjuntor</span></div>`
                            }
                        </div>
                        <div class="view-photo-box">
                            ${breaker.photoPanel 
                                ? `<img src="${breaker.photoPanel}" alt="Foto do quadro">`
                                : `<div class="no-photo"><i class="fas fa-sitemap"></i><span>Sem foto do quadro</span></div>`
                            }
                        </div>
                    </div>
                </div>

                <div class="view-info-section">
                    <h4>Dados Tecnicos</h4>
                    <div class="view-info-row">
                        <span class="label">Modelo</span>
                        <span class="value">${breaker.model}</span>
                    </div>
                    <div class="view-info-row">
                        <span class="label">Amperagem</span>
                        <span class="value">${breaker.amps}A</span>
                    </div>
                    <div class="view-info-row">
                        <span class="label">Tensao</span>
                        <span class="value">${breaker.voltage}V</span>
                    </div>
                    <div class="view-info-row">
                        <span class="label">Tipo</span>
                        <span class="value">${isApt ? 'Apartamento' : 'Casa'}</span>
                    </div>
                </div>

                <div class="view-info-section">
                    <h4>Localizacao</h4>
                    <div class="view-info-row">
                        <span class="label">Quadro</span>
                        <span class="value">${breaker.panelName}</span>
                    </div>
                    <div class="view-info-row">
                        <span class="label">Endereco</span>
                        <span class="value">${locationText}</span>
                    </div>
                    ${breaker.address?.complement ? `
                    <div class="view-info-row">
                        <span class="label">Complemento</span>
                        <span class="value">${breaker.address.complement}</span>
                    </div>` : ''}
                </div>

                <div class="view-info-section">
                    <h4>Registro</h4>
                    <div class="view-info-row">
                        <span class="label">Cadastrado em</span>
                        <span class="value">${this.formatDate(breaker.dateAdded)}</span>
                    </div>
                    ${breaker.dateUpdated ? `
                    <div class="view-info-row">
                        <span class="label">Atualizado em</span>
                        <span class="value">${this.formatDate(breaker.dateUpdated)}</span>
                    </div>` : ''}
                </div>

                ${breaker.notes ? `
                <div class="view-notes">
                    <h4><i class="fas fa-sticky-note"></i> Observacoes</h4>
                    <p>${this.escapeHtml(breaker.notes)}</p>
                </div>` : ''}
            </div>
        `;

        document.getElementById('btn-edit-from-view').dataset.id = id;
        document.getElementById('modal-view-breaker').classList.remove('hidden');
    }

    closeViewModal() {
        document.getElementById('modal-view-breaker').classList.add('hidden');
    }

    renderBreakers(filter = '') {
        const grid = document.getElementById('breakers-grid');
        const recentList = document.getElementById('recent-breakers');

        let displayBreakers = [...this.breakers].sort((a, b) => 
            new Date(b.dateUpdated || b.dateAdded) - new Date(a.dateUpdated || a.dateAdded)
        );

        if (filter) {
            const term = filter.toLowerCase();
            displayBreakers = displayBreakers.filter(b =>
                b.model?.toLowerCase().includes(term) ||
                b.panelName?.toLowerCase().includes(term) ||
                b.address?.street?.toLowerCase().includes(term) ||
                b.address?.number?.includes(term)
            );
        }

        if (grid) {
            if (displayBreakers.length === 0) {
                grid.innerHTML = `
                    <div class="empty-state" style="grid-column: 1/-1;">
                        <i class="fas fa-microchip"></i>
                        <p>${filter ? 'Nenhum resultado encontrado' : 'Nenhum disjuntor cadastrado'}</p>
                    </div>
                `;
            } else {
                grid.innerHTML = displayBreakers.map(b => this.createBreakerCard(b)).join('');
            }
        }

        if (recentList) {
            const recent = displayBreakers.slice(0, 5);
            if (recent.length === 0) {
                recentList.innerHTML = `
                    <div class="empty-state"><i class="fas fa-microchip"></i><p>Nenhum disjuntor cadastrado</p></div>
                `;
            } else {
                recentList.innerHTML = recent.map(b => `
                    <div class="activity-item" style="padding: 12px 20px; border-bottom: 1px solid var(--border); display: flex; align-items: center; gap: 12px;">
                        <div style="width: 40px; height: 40px; border-radius: 8px; overflow: hidden; flex-shrink: 0; background: var(--bg);">
                            ${b.photoBreaker 
                                ? `<img src="${b.photoBreaker}" style="width: 100%; height: 100%; object-fit: cover;">`
                                : `<div style="width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; color: var(--text-secondary);"><i class="fas fa-microchip"></i></div>`
                            }
                        </div>
                        <div style="flex: 1; min-width: 0;">
                            <div style="font-weight: 600; font-size: 14px;">${b.model}</div>
                            <div style="font-size: 12px; color: var(--text-secondary);">${b.panelName} - ${b.amps}A - ${b.voltage}V</div>
                        </div>
                        <span style="font-size: 11px; color: var(--text-secondary); white-space: nowrap;">${this.formatDate(b.dateAdded)}</span>
                    </div>
                `).join('');
            }
        }
    }

    createBreakerCard(breaker) {
        const isApt = breaker.propertyType === 'apartment';
        const locationText = isApt && breaker.block
            ? `${breaker.address?.street}, ${breaker.address?.number} - Bloco ${breaker.block}, Apt ${breaker.apartment}`
            : `${breaker.address?.street}, ${breaker.address?.number}`;

        return `
            <div class="breaker-card">
                <div class="breaker-card-actions">
                    <button class="btn-card-action view" title="Visualizar" onclick="window.dashboardApp.viewBreaker('${breaker.id}')"><i class="fas fa-eye"></i></button>
                    <button class="btn-card-action edit" title="Editar" onclick="window.dashboardApp.editBreaker('${breaker.id}')"><i class="fas fa-edit"></i></button>
                    <button class="btn-card-action delete" title="Excluir" onclick="window.dashboardApp.deleteBreaker('${breaker.id}')"><i class="fas fa-trash"></i></button>
                </div>
                ${breaker.photoBreaker
                    ? `<img src="${breaker.photoBreaker}" class="breaker-card-photo" alt="${breaker.model}">`
                    : `<div class="breaker-card-photo-placeholder"><i class="fas fa-microchip"></i></div>`
                }
                <div class="breaker-header">
                    <span class="breaker-model">${breaker.model}</span>
                    <span class="breaker-badge ${isApt ? 'apartment' : 'house'}">${isApt ? 'Apartamento' : 'Casa'}</span>
                </div>
                <div class="breaker-specs">
                    <span class="breaker-spec"><i class="fas fa-bolt"></i> ${breaker.amps}A</span>
                    <span class="breaker-spec"><i class="fas fa-plug"></i> ${breaker.voltage}V</span>
                </div>
                <div class="breaker-location"><i class="fas fa-sitemap"></i> ${breaker.panelName}</div>
                <div class="breaker-location" style="margin-top: 4px;"><i class="fas fa-map-marker-alt"></i> ${locationText}</div>
            </div>
        `;
    }

    filterBreakers(term) {
        this.renderBreakers(term);
    }

    renderPanels() {
        const container = document.getElementById('panels-list');
        const panels = {};

        this.breakers.forEach(b => {
            if (!panels[b.panelName]) {
                panels[b.panelName] = { count: 0, breakers: [], photo: null };
            }
            panels[b.panelName].count++;
            panels[b.panelName].breakers.push(b);
            if (b.photoPanel && !panels[b.panelName].photo) {
                panels[b.panelName].photo = b.photoPanel;
            }
        });

        const panelNames = Object.keys(panels);
        if (panelNames.length === 0) {
            container.innerHTML = `<div class="empty-state" style="grid-column: 1/-1;"><i class="fas fa-sitemap"></i><p>Nenhum quadro cadastrado</p></div>`;
            return;
        }

        container.innerHTML = panelNames.map(name => {
            const panel = panels[name];
            const firstBreaker = panel.breakers[0];
            const location = firstBreaker?.address?.street
                ? `${firstBreaker.address.street}, ${firstBreaker.address.number}`
                : 'Endereco nao informado';

            return `
                <div class="panel-card">
                    ${panel.photo
                        ? `<img src="${panel.photo}" style="width: 100%; height: 140px; object-fit: cover; border-radius: 8px 8px 0 0; margin: -20px -20px 12px -20px; width: calc(100% + 40px);">`
                        : `<div style="width: 100%; height: 100px; background: linear-gradient(135deg, var(--primary), var(--primary-light)); border-radius: 8px 8px 0 0; margin: -20px -20px 12px -20px; width: calc(100% + 40px); display: flex; align-items: center; justify-content: center; color: rgba(255,255,255,0.3); font-size: 40px;"><i class="fas fa-sitemap"></i></div>`
                    }
                    <h4><i class="fas fa-sitemap" style="color: var(--secondary); margin-right: 8px;"></i>${name}</h4>
                    <p style="margin-bottom: 12px;"><i class="fas fa-map-marker-alt" style="color: var(--info); margin-right: 6px;"></i>${location}</p>
                    <div style="display: flex; gap: 8px; flex-wrap: wrap;">
                        <span style="background: var(--bg); padding: 4px 12px; border-radius: 20px; font-size: 12px; font-weight: 600;">${panel.count} disjuntor${panel.count > 1 ? 'es' : ''}</span>
                        <span style="background: var(--bg); padding: 4px 12px; border-radius: 20px; font-size: 12px; font-weight: 600;">${firstBreaker?.voltage || '-'}V</span>
                    </div>
                </div>
            `;
        }).join('');
    }

    renderLocations() {
        const container = document.getElementById('locations-grid');
        const locations = {};

        this.breakers.forEach(b => {
            const key = `${b.address?.street}-${b.address?.number}`;
            if (!locations[key]) {
                locations[key] = {
                    street: b.address?.street,
                    number: b.address?.number,
                    propertyType: b.propertyType,
                    block: b.block,
                    apartment: b.apartment,
                    panels: new Set(),
                    breakers: 0,
                    photo: null
                };
            }
            locations[key].panels.add(b.panelName);
            locations[key].breakers++;
            if (b.photoPanel && !locations[key].photo) locations[key].photo = b.photoPanel;
        });

        const locationList = Object.values(locations);
        if (locationList.length === 0) {
            container.innerHTML = `<div class="empty-state" style="grid-column: 1/-1;"><i class="fas fa-map"></i><p>Nenhuma localizacao cadastrada</p></div>`;
            return;
        }

        container.innerHTML = locationList.map(loc => {
            const isApt = loc.propertyType === 'apartment';
            const detail = isApt && loc.block ? `Bloco ${loc.block}, Apt ${loc.apartment}` : 'Casa';

            return `
                <div class="location-card">
                    ${loc.photo
                        ? `<img src="${loc.photo}" style="width: 100%; height: 140px; object-fit: cover; border-radius: 8px 8px 0 0; margin: -20px -20px 12px -20px; width: calc(100% + 40px);">`
                        : `<div style="width: 100%; height: 100px; background: linear-gradient(135deg, #42a5f5, #1976d2); border-radius: 8px 8px 0 0; margin: -20px -20px 12px -20px; width: calc(100% + 40px); display: flex; align-items: center; justify-content: center; color: rgba(255,255,255,0.3); font-size: 40px;"><i class="fas fa-map-marker-alt"></i></div>`
                    }
                    <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 8px;">
                        <span class="breaker-badge ${isApt ? 'apartment' : 'house'}">${isApt ? 'Apartamento' : 'Casa'}</span>
                    </div>
                    <h4><i class="fas fa-map-marker-alt" style="color: var(--error); margin-right: 8px;"></i>${loc.street}</h4>
                    <p style="margin-bottom: 4px;"><strong>Numero:</strong> ${loc.number}</p>
                    <p style="margin-bottom: 12px;"><strong>${isApt ? 'Detalhe' : 'Tipo'}:</strong> ${detail}</p>
                    <div style="display: flex; gap: 8px; flex-wrap: wrap;">
                        <span style="background: var(--bg); padding: 4px 12px; border-radius: 20px; font-size: 12px; font-weight: 600;">${loc.breakers} disjuntor${loc.breakers > 1 ? 'es' : ''}</span>
                        <span style="background: var(--bg); padding: 4px 12px; border-radius: 20px; font-size: 12px; font-weight: 600;">${loc.panels.size} quadro${loc.panels.size > 1 ? 's' : ''}</span>
                    </div>
                </div>
            `;
        }).join('');
    }

    formatDate(dateString) {
        if (!dateString) return '-';
        const date = new Date(dateString);
        return date.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
    }

    escapeHtml(text) {
        if (!text) return '';
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
}

window.dashboardApp = new DashboardApp();

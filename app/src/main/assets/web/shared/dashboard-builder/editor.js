/* Dashboard builder. The editor keeps authoring data separate from vehicle settings. */
(function () {
    'use strict';
    const D = window.DashboardDesign, $ = id => document.getElementById('db-' + id);
    const tr = (key, vars) => BYD.i18n.t('dashboardBuilder.' + key, vars);
    const local = '/api/custom-layouts/dashboards', community = '/api/community/dashboards/';
    const copy = o => JSON.parse(JSON.stringify(o));
    const state = { page: 'design', recipe: D.initial('cobalt-pair'), name: '', id: null, revision: null, baseline: '', selected: -1, mode:'widgets', camera:'right', busy: false,
        signalLabels: {}, signalCatalog: [], units: {distance:'km',tyre:'psi'}, currency:'INR', phev: null, pick: null, query: '',
        library: [], activeId: null, publicItems: [], next: null, listRequest: 0, publicRequest: 0, panel: 720, size: 12.3, theme: 'dark', scenario: 'drive' };
    const sizes = [12.3, 10.25, 8.8];
    let modalAction = null, returnFocus = null, drag = null, filterTimer = null, drawRequest = 0;
    let documentGeneration = 0, navigationGeneration = 0, publishRequest = 0;
    let past = [], future = [], lastEdit = '';
    function text(tag, value, cls) {
        const e = document.createElement(tag);
        if (cls)
            e.className = cls;
        if (value != null)
            e.textContent = value;
        return e;
    }
    function button(name, action) {
        const b = text('button', name);
        b.type = 'button';
        b.onclick = action;
        return b;
    }
    function options(select, choices, value) {
        select.textContent = '';
        choices.forEach(k => select.add(new Option(k[1], k[0])));
        if (value != null)
            select.value = value;
    }
    function entries(o) { return Object.keys(o).map(k => [k, o[k]]); }
    function store(k, v, tabOnly) {
        try {
            const storage = tabOnly ? sessionStorage : localStorage;
            if (v == null)
                storage.removeItem(k);
            else
                storage.setItem(k, JSON.stringify(v));
        }
        catch (ignored) { }
    }
    function read(k, tabOnly) { try {
        return JSON.parse((tabOnly ? sessionStorage : localStorage).getItem(k));
    }
    catch (ignored) {
        return null;
    } }
    function tell(message, error) {
        $('message').textContent = message || '';
        $('message').dataset.error = error ? 'true' : 'false';
    }
    function signature() { return JSON.stringify([state.name, state.recipe]); }
    function dirty() { return signature() !== state.baseline; }
    function remember() {
        const draft = { name: state.name, recipe: state.recipe, id: state.id, revision: state.revision, baseline: state.baseline };
        store('od.dashboard.work.v1', draft, true);
        store('od.dashboard.work.v1', draft);
    }
    function stamp(clean) {
        if (clean)
            state.baseline = signature();
        $('save').disabled = state.busy || !state.name.trim() || !!(state.id && !dirty());
        $('copy').hidden = !state.id;
        remember();
    }
    function mark() {
        const now = signature();
        if (lastEdit && lastEdit !== now) {
            past.push(lastEdit);
            if (past.length > 70) past.shift();
            future = [];
        }
        lastEdit = now;
        historyButtons();
        stamp(false);
        tell(tr('unsaved'));
    }
    function historyButtons() {
        $('undo').disabled = !past.length;
        $('redo').disabled = !future.length;
    }
    function moveHistory(backward) {
        const from = backward ? past : future, to = backward ? future : past;
        if (!from.length) return;
        to.push(signature());
        lastEdit = from.pop();
        const restored = JSON.parse(lastEdit);
        state.name = restored[0]; state.recipe = restored[1];
        editor(); historyButtons(); tell(dirty() ? tr('unsaved') : '');
    }
    function lock(value) {
        state.busy = value;
        const main = $('design');
        if (value)
            main.setAttribute('aria-busy', 'true');
        else
            main.removeAttribute('aria-busy');
        $('new').disabled = value;
        $('ai').disabled = value;
        $('copy').disabled = value;
        stamp(false);
    }
    async function api(method, path, payload) {
        const opts = { method: method, cache: 'no-store', headers: { Accept: 'application/json' } };
        if (payload !== undefined) {
            opts.headers['Content-Type'] = 'application/json';
            opts.body = JSON.stringify(payload);
        }
        let response;
        try {
            response = await (typeof BYDAuth !== 'undefined' ? BYDAuth.fetch(path, opts) : fetch(path, opts));
        }
        catch (e) {
            throw new Error(tr('offline'));
        }
        let json;
        try {
            json = await response.json();
        }
        catch (e) {
            json = {};
        }
        if (!response.ok || json.success === false) {
            const err = new Error(json.error || json.message || (tr('requestStatus', {status: response.status})));
            err.status = response.status;
            err.reason = json.reason;
            throw err;
        }
        return json;
    }
    async function run(action) {
        if (state.busy)
            return;
        lock(true);
        try {
            await action();
        }
        catch (e) {
            tell(e.message || tr('requestError'), true);
        }
        finally {
            lock(false);
        }
    }
    function stageOptions(width) {
        return { panel:state.panel, theme:state.theme, scenario:state.scenario, width:width || 1200,
            typeScale:{'12.3':.92,'10.25':1,'8.8':1.12}[String(state.size)] || 1,
            labels:state.signalLabels, units:state.units, currency:state.currency };
    }
    function draw() {
        D.preview($('canvas'), state.recipe, stageOptions());
        carMarks();
        tryOnSync();
    }
    // Panels are 8:3 (1920 × 720); the band option shows the 480-row strip of the same glass.
    function stageSize() {
        const stage = $('stage'), diagonal = state.size, inches = 2.54 / Math.sqrt(73);
        stage.style.width = (diagonal / sizes[0] * 100).toFixed(2) + '%';
        const width = diagonal * 8 * inches, height = diagonal * 3 * inches * state.panel / 720;
        $('size-hint').textContent = tr('sizeHint', {size: String(diagonal), width: width.toFixed(1), height: height.toFixed(1),
            pixels: '1920 × ' + state.panel});
    }
    function redrawCards() {
        document.querySelectorAll('#db canvas[data-recipe-preview]').forEach(c =>
            D.preview(c, c._recipe, cardOptions(c.dataset.recipePreview === 'large' ? 1440 : 600)));
    }
    function cardOptions(width) { return Object.assign(stageOptions(width), {scenario:'drive'}); }
    function presetImage(img, id) {
        const day = state.theme === 'light';
        const src = '../shared/dashboard-builder/images/previews/' + (day ? 'day/' : 'night/') + id + '.webp';
        if (img.getAttribute('src') !== src) {
            img.width = 720; img.height = day ? 270 : 180; img.src = src;
        }
    }
    function recipePreview(recipe, name, large) {
        const canvas = document.createElement('canvas');
        canvas.dataset.recipePreview = large ? 'large' : 'card';
        canvas.setAttribute('aria-label', tr('namedPreview', {name}));
        canvas._recipe = recipe;
        D.preview(canvas,recipe,cardOptions(large ? 1440 : 600));
        return canvas;
    }
    window.addEventListener('dashboard-art-loaded', () => {
        if (drawRequest)
            return;
        drawRequest = requestAnimationFrame(() => {
            drawRequest = 0;
            draw();
            redrawCards();
        });
    });
    function widget() { return state.recipe.widgets[state.selected]; }
    // The layer selected by default: the top one, which is the speed whenever there is one; none on an empty panel.
    function topIndex() { return state.recipe.widgets.indexOf(D.stack(state.recipe.widgets).pop()); }
    function hasSpeed() { return state.recipe.widgets.some(w => w.type === 'speed'); }
    function signalLabel(key) { return state.signalLabels[key] || D.signals[key].label; }
    function widgetName(w) {
        if (w.type === 'label') return kindName('label') + ' · “' + w.text + '”';
        return w.signal ? signalLabel(w.signal) + ' · ' + kindName(w.type) : kindName(w.type);
    }
    function cameraMode() { return state.mode === 'cameras'; }
    // An older document of a map design still shows the design's artwork disc. Its handle turns that disc into an
    // editable map widget at the same place the first time the author picks it.
    function mapArtBox() {
        const art = state.recipe.space === 'panel' && D.mapArt(state.recipe, state.panel);
        if (!art) return null;
        const [cx, cy, r] = art, min = D.minimum(state.recipe, 'map');
        const w = Math.max(min[0], Math.round(2 * r / 1.92)), h = Math.max(min[1], Math.round(2 * r * 1000 / state.panel));
        return { type: 'map', shape: 'round', w, h,
            x: Math.max(0, Math.min(1000 - w, Math.round(cx / 1.92 - w / 2))), y: Math.max(0, Math.min(1000 - h, Math.round(cy * 1000 / state.panel - h / 2))) };
    }
    function adoptMapArt() {
        const map = mapArtBox();
        if (!map) return;
        D.upgrade(state.recipe);
        state.recipe.widgets.unshift(map);
        state.selected = 0;
        editor(); mark();
    }
    function activeBox() { return cameraMode() ? D.editableCamera(state.recipe,state.panel,state.camera) : widget(); }
    function assignBox(box) {
        if (cameraMode()) {
            D.upgrade(state.recipe);
            if (!state.recipe.cameras) state.recipe.cameras = {};
            state.recipe.cameras[state.camera] = copy(box);
        } else Object.assign(widget(),box);
    }
    function chooseCamera(side) {
        state.camera=side;
        state.scenario=side;
        $('scenario').value=side;
    }
    function values() {
        const w = activeBox();
        if (w)
            ['x', 'y', 'w', 'h'].forEach(k => $(k).value = w[k] / 10);
    }
    function position(e, w) {
        ['left', 'top', 'width', 'height'].forEach((k, i) => { e.style[k] = (w[['x', 'y', 'w', 'h'][i]] / 10) + '%'; });
    }
    function handles() {
        const box = $('handles');
        const area = cameraMode() ? {x:0,y:0,w:1,h:1} : D.area(state.recipe);
        box.style.left = area.x * 100 + '%'; box.style.top = area.y * 100 + '%';
        box.style.width = area.w * 100 + '%'; box.style.height = area.h * 100 + '%';
        box.textContent = '';
        const entries = cameraMode() ? ['left','right'].map(side => {
            const [x,y,w,h,round]=D.cameraFrame(state.recipe,state.panel,side);
            return { key:side, name:side === 'left' ? tr('leftCamera') : tr('rightCamera'), round,
                box:{x:x/1.92,y:y*1000/state.panel,w:w/1.92,h:h*1000/state.panel} };
        }) : D.stack(state.recipe.widgets).map(w => ({key:String(state.recipe.widgets.indexOf(w)),name:widgetName(w),box:w}));
        const art = !cameraMode() && mapArtBox();
        if (art) entries.unshift({key:'map-art',name:D.kinds.map,box:art});
        entries.forEach(item => {
            const b=button('',()=>pick(item.key));
            b.className = 'db-handle';
            b.dataset.key=item.key;
            if (cameraMode()) {
                b.dataset.side=item.key;
                b.dataset.round=String(item.round);
                b.classList.add('db-camera-handle');
                b.appendChild(text('span',item.name,'db-camera-name'));
            } else {
                b.dataset.kind=item.box.type;
                b.dataset.round=String(item.box.shape==='round');
            }
            b.setAttribute('aria-label',tr('selectInstrument', {name: item.name}));
            b.setAttribute('aria-pressed',String(item.key===String(cameraMode()?state.camera:state.selected)));
            const corner = text('span', null, 'db-resize');
            corner.setAttribute('aria-hidden', 'true');
            b.appendChild(corner);
            position(b,item.box);
            box.appendChild(b);
        });
    }
    function inspector() {
        const w = widget();
        const ordered = D.stack(state.recipe.widgets);
        const cameras=cameraMode();
        $('inspector-title').textContent=cameras ? tr('blindSpotViews') : tr('instruments');
        $('stage').dataset.mode=state.mode;
        $('stage-help').textContent=cameras ? tr('cameraHelp') : tr('widgetGeometryHelp');
        $('edit-mode').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===state.mode)));
        $('camera-tools').hidden=!cameras;
        $('add-menu').hidden=cameras; $('layers').hidden=cameras; $('layer-foot').hidden=cameras || !w;
        $('precise').hidden=!cameras && !w;
        $('speed-note').hidden=cameras || hasSpeed();
        $('binding').hidden=cameras || !w || !w.signal;
        $('map-shape').hidden=cameras || !w || w.type!=='map';
        inspectElement(w, cameras);
        if (w && w.type==='map') $('round').checked=w.shape==='round';
        $('convert').hidden=cameras || !w || !['power','range','speed'].includes(w.type);
        if (!$('convert').hidden) $('convert').textContent=w.type==='speed' ? tr('addReading') : tr('changeReading');
        $('expand').hidden=cameras || state.recipe.space === 'panel';
        if (cameras) {
            $('camera-tools').querySelectorAll('[data-side]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.side===state.camera)));
            $('camera-reset').disabled=!(state.recipe.cameras && state.recipe.cameras[state.camera]);
            $('w').min=15; $('h').min=22; $('w').max=50; $('h').max=70;
            values();
            return;
        }
        options($('selected'),state.recipe.widgets.map((w,i)=>[String(i),widgetName(w)]),String(state.selected));
        if (w && w.signal) {
            fillSignals(w);
            $('signal').value=w.signal;
            $('face').value=w.type;
        }
        const layers = $('layers'); layers.textContent = '';
        if (!ordered.length) layers.appendChild(text('p', tr('emptyPanel'), 'db-empty-note'));
        ordered.slice().reverse().forEach(layer => {
            const i=state.recipe.widgets.indexOf(layer);
            const b = button(widgetName(layer), () => pick(String(i)));
            b.setAttribute('aria-pressed', String(layer===w));
            layers.appendChild(b);
        });
        if (!w) return;
        $('remove').disabled = false;
        const depth = ordered.indexOf(w);
        // The map always stays at the back, as the cluster draws it; speed always in front.
        const fixed = w.type === 'speed' || w.type === 'map';
        $('back').disabled = depth <= 0 || fixed || ordered[depth - 1].type === 'map';
        $('front').disabled = depth >= movable(ordered) - 1 || fixed;
        $('depth').textContent = w.type==='speed' ? tr('speedForeground') : w.type==='map' ? tr('mapBackground') : tr('layerIndex', {layer: depth + 1, total: ordered.length});
        const min = D.minimum(state.recipe,w.type);
        $('w').max=100; $('h').max=100;
        $('w').min = min[0] / 10; $('h').min = min[1] / 10;
        values();
    }
    // How many back-to-front layers may change places: all but a speed, which stays on top.
    function movable(ordered) { return ordered.length - (ordered.some(w => w.type === 'speed') ? 1 : 0); }
    function shiftLayer(step) {
        if (cameraMode() || !widget() || widget().type === 'speed' || widget().type === 'map') return;
        const current=widget(),ordered = D.stack(state.recipe.widgets), i = ordered.indexOf(current), to = i + step;
        if (i < 0 || to < 0 || to >= movable(ordered) || ordered[to].type === 'map') return;
        [ordered[i], ordered[to]] = [ordered[to], ordered[i]];
        state.recipe.widgets = ordered; state.selected=to; editor(); mark();
    }
    function pick(key) {
        if (key === 'map-art') { adoptMapArt(); return; }
        if (cameraMode()) chooseCamera(key); else state.selected=Number(key);
        inspector();
        Array.from($('handles').children).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.key===String(key))));
        if (cameraMode()) draw();
    }
    function editor() {
        $('name').value = state.name;
        $('template').value = state.recipe.template;
        $('accent').value = state.recipe.accent;
        $('background').value=state.recipe.background || 'template';
        $('background-sample').dataset.background=$('background').value;
        $('background-sample').dataset.theme=state.theme;
        $('templates').querySelectorAll('button').forEach(b => {
            b.setAttribute('aria-pressed', String(b.dataset.template === state.recipe.template));
            presetImage(b.querySelector('img'), b.dataset.template);
        });
        $('swatches').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.accent === state.recipe.accent)));
        $('light-choices').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.value === state.theme)));
        const missing = state.recipe.widgets.length >= 24 ? [] : entries(D.faces).concat(entries(D.elements), entries(D.kinds).filter(row => !state.recipe.widgets.some(w => w.type === row[0])));
        options($('add-kind'), missing);
        $('add-kind').disabled = !missing.length;
        $('add').disabled = !missing.length;
        $('add-menu').disabled = !missing.length;
        $('add-list').hidden = true; $('add-menu').setAttribute('aria-expanded','false');
        state.pick = null;
        renderAddMenu();
        if (!widget())
            state.selected=topIndex();
        $('artwork').checked = state.recipe.artwork !== false;
        inspector();
        handles();
        $('stage').dataset.height = String(state.panel);
        $('stage').dataset.theme = state.theme;
        stageSize();
        draw();
        stamp(false);
    }
    function enter(name, recipe, id, revision) {
        documentGeneration++;
        drag = null;
        state.recipe = copy(recipe);
        state.id = id || null;
        state.revision = Number.isInteger(revision) ? revision : null;
        state.name = name;
        state.selected=topIndex();
        if (cameraMode()) { state.mode='widgets'; state.scenario='drive'; $('scenario').value='drive'; }
        state.baseline = signature();
        past = []; future = []; lastEdit = signature(); historyButtons();
        show('design');
        editor();
    }
    function changeDoc(action) {
        if (dirty()) {
            modal(tr('replaceEdits'), [], tr('replace'), action, tr('keepDraft'));
        }
        else
            action();
    }
    function show(page) {
        if (page !== 'design') tryOnStop(tr('tryOnLeft'));
        if (state.page !== page) {
            navigationGeneration++;
            publishRequest++;
        }
        state.page = page;
        ['design', 'library', 'community'].forEach(k => $(k).hidden = k !== page);
        document.querySelectorAll('#db .db-nav button').forEach(b => {
            if (b.dataset.page === page)
                b.setAttribute('aria-current', 'page');
            else
                b.removeAttribute('aria-current');
        });
        if (location.hash !== '#' + page)
            history.replaceState(null, '', location.pathname + location.search + '#' + page);
        if (page === 'library')
            loadLibrary();
        else if (page === 'community')
            loadCommunity(true);
    }
    function modal(title, fields, confirm, act, desc) {
        publishRequest++;
        const m = $('modal'), body = $('modal-body');
        body.textContent = '';
        $('modal-title').textContent = title;
        if (desc)
            body.appendChild(text('p', desc, 'db-copy'));
        const inputs = {};
        fields.forEach(f => {
            const l = text('label', f.label);
            let e;
            if (f.options) {
                e = document.createElement('select');
                options(e, f.options, f.value);
            }
            else {
                e = document.createElement(f.multiline ? 'textarea' : 'input');
                e.value = f.value || '';
                e.maxLength = f.max || 100;
                if (f.required)
                    e.required = true;
            }
            inputs[f.key] = e;
            e.dataset.field = f.key;
            l.appendChild(e);
            body.appendChild(l);
            if (f.key === 'template') {
                const image = document.createElement('img');
                image.className = 'db-preset-frame';
                function update() {
                    presetImage(image,e.value);
                    image.alt = tr('namedPreview', {name:D.templates[e.value][0]});
                }
                update(); e.addEventListener('change',update); body.appendChild(image);
            }
        });
        returnFocus = document.activeElement;
        modalAction = () => {
            const values = {};
            for (const k of Object.keys(inputs)) {
                const e = inputs[k];
                if (e.required && !e.value.trim()) {
                    e.focus();
                    return;
                }
                values[k] = e.value.trim();
            }
            closeModal();
            act(values);
        };
        $('confirm').textContent = confirm;
        m.hidden = false;
        (Object.values(inputs)[0] || $('cancel')).focus();
    }
    function closeModal() {
        const previous = returnFocus;
        $('modal').hidden = true;
        $('modal').classList.remove('db-preview-dialog');
        $('cancel').hidden = false;
        modalAction = null;
        returnFocus = null;
        if (previous && previous.isConnected)
            previous.focus();
    }
    function identify(data) {
        const item = data && data.item;
        if (!item || typeof item.id !== 'string' || !D.valid(item.recipe))
            throw new Error(tr('badDashboard'));
        return item;
    }
    async function save(asCopy) {
        const name = state.name.trim();
        if (!name || !D.valid(state.recipe))
            throw new Error(tr('invalidLayout'));
        const editing = !asCopy && !!state.id, sourceId = state.id, body = { name: name, recipe: copy(state.recipe) };
        const generation = documentGeneration, before = signature();
        if (editing)
            body.revision = state.revision;
        let data;
        try {
            data = await api(editing ? 'PUT' : 'POST', editing ? local + '/' + encodeURIComponent(sourceId) : local, body);
        }
        catch (e) {
            if (generation !== documentGeneration)
                return;
            if (e.status === 409 && editing)
                throw new Error(tr('revisionConflict'));
            throw e;
        }
        const item = identify(data);
        if (generation === documentGeneration) {
            const editedWhileSaving = before !== signature();
            state.id = item.id;
            state.revision = item.revision;
            state.baseline = JSON.stringify([item.name, editedWhileSaving ? body.recipe : item.recipe]);
            if (!editedWhileSaving) {
                state.name = item.name;
                state.recipe = copy(item.recipe);
                editor();
            }
            stamp(false);
            tell(editedWhileSaving ? tr('earlierSaved') : tr('saved'));
        }
        if (state.page === 'library')
            await loadLibrary();
    }
    function geometryEdit() {
        const w = activeBox();
        if (!w)
            return;
        const candidate = Object.assign({}, w);
        for (const k of ['x', 'y', 'w', 'h']) {
            const e = $(k);
            if (!e.value.trim() || !Number.isFinite(e.valueAsNumber)) {
                values();
                tell(tr('percentageRequired'), true);
                return;
            }
            candidate[k] = Math.round(e.valueAsNumber * 10);
        }
        if (!canPlace(candidate)) {
            values();
            tell(cameraMode() ? tr('cameraBounds') : tr('instrumentBounds'), true);
            return;
        }
        assignBox(candidate);
        inspector();
        handles();
        values();
        draw();
        mark();
    }
    function canPlace(candidate) { return cameraMode() ? D.cameraGeometry(candidate) : D.geometry(candidate,state.recipe); }
    function bindHandles() {
        const area = $('handles');
        area.addEventListener('pointerdown', e => {
            let b = e.target.closest('.db-handle');
            if (!b || drag || e.button !== 0)
                return;
            const adopting = b.dataset.key === 'map-art';
            pick(b.dataset.key);
            // The artwork became a widget: drag the new widget's handle instead.
            if (adopting) b = $('handles').querySelector('[data-key="0"]');
            const w=activeBox();
            if (!b || !w) return;
            b.focus();
            const r = area.getBoundingClientRect();
            if (!r.width || !r.height)
                return;
            drag = { id:e.pointerId,b,original:copy(w),recipeBefore:copy(state.recipe),startX:e.clientX,startY:e.clientY,rect:r,resize:e.target.classList.contains('db-resize') };
            if (b.setPointerCapture)
                b.setPointerCapture(e.pointerId);
            e.preventDefault();
        });
        area.addEventListener('pointermove', e => {
            if (!drag || drag.id !== e.pointerId)
                return;
            const d = drag, a = d.original, n = copy(a), dx = Math.round((e.clientX - d.startX) * 1000 / d.rect.width), dy = Math.round((e.clientY - d.startY) * 1000 / d.rect.height);
            if (d.resize) {
                const min=cameraMode() ? [150,220] : D.minimum(state.recipe,n.type);
                n.w = Math.max(min[0], Math.min(1000-a.x,cameraMode()?500:1000,a.w+dx));
                n.h = Math.max(min[1], Math.min(1000-a.y,cameraMode()?700:1000,a.h+dy));
            }
            else {
                n.x = Math.max(0, Math.min(1000 - a.w, a.x + dx));
                n.y = Math.max(0, Math.min(1000 - a.h, a.y + dy));
            }
            const ok=canPlace(n);
            d.b.dataset.invalid = String(!ok);
            if (ok) {
                if (cameraMode() && !dx && !dy && !d.changed) return;
                d.changed=true;
                assignBox(n);
                if (cameraMode()) d.b.dataset.round='false';
                position(d.b,n);
                values();
                draw();
            }
        });
        function finish(e, cancel) {
            if (!drag || drag.id !== e.pointerId)
                return;
            const d = drag;
            drag = null;
            if (cancel) state.recipe=d.recipeBefore;
            d.b.dataset.invalid = 'false';
            if (d.changed) {
                inspector();
                if (cancel) handles();
                draw();
                if (!cancel && JSON.stringify(d.recipeBefore)!==JSON.stringify(state.recipe)) mark();
            }
        }
        area.addEventListener('pointerup', e => finish(e, false));
        area.addEventListener('pointercancel', e => finish(e, true));
        area.addEventListener('lostpointercapture', e => finish(e, false));
        area.addEventListener('keydown', e => {
            const b = e.target.closest('.db-handle');
            if (!b || !/^Arrow(Up|Down|Left|Right)$/.test(e.key))
                return;
            e.preventDefault();
            pick(b.dataset.key);
            if (b.dataset.key === 'map-art') return;
            const n=copy(activeBox());
            const prop = e.key === 'ArrowLeft' || e.key === 'ArrowRight' ? 'x' : 'y';
            n[prop] += (e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 1) * (e.shiftKey ? 20 : 5);
            if (canPlace(n)) {
                assignBox(n);
                if (cameraMode()) b.dataset.round='false';
                position(b,n);
                inspector();
                draw();
                mark();
            }
        });
    }
    function card(host, name, recipe) {
        const node = text('article', null, 'db-entry');
        if (D.valid(recipe)) {
            const preview = button('', () => {
                modal(name, [], tr('closePreview'), () => {});
                $('modal').classList.add('db-preview-dialog');
                $('modal-body').appendChild(recipePreview(recipe,name,true));
                $('cancel').hidden = true;
                $('confirm').focus();
            });
            preview.className = 'db-card-preview';
            preview.setAttribute('aria-label',tr('openNamedPreview',{name}));
            preview.appendChild(recipePreview(recipe,name,false));
            preview.appendChild(text('span','⤢','db-enlarge'));
            node.appendChild(preview);
        }
        const body = text('div', null, 'db-entry-body');
        body.appendChild(text('h3', name));
        node.appendChild(body);
        host.appendChild(node);
        return { body: body, actions: function () {
                const a = text('div', null, 'db-actions');
                body.appendChild(a);
                return a;
            } };
    }
    async function loadLibrary() {
        const seq = ++state.listRequest;
        const status = $('library-state');
        status.textContent = tr('loadingLibrary');
        try {
            const data = await api('GET', local);
            if (seq !== state.listRequest)
                return;
            if (!Array.isArray(data.items))
                throw new Error(tr('libraryError'));
            state.library = data.items;
            state.activeId = data.activeId || null;
            const host = $('saved-list');
            host.textContent = '';
            state.library.forEach(it => {
                if (!it || typeof it.id !== 'string' || !D.valid(it.recipe))
                    return;
                const c = card(host, it.name, it.recipe), summary = [D.templates[it.recipe.template][0]];
                if (it.id === state.activeId)
                    summary.push(tr('selectedCluster'));
                if (it.communityId)
                    summary.push(it.source === 'community' ? tr('communityCopy') : tr('published'));
                c.body.appendChild(text('p', summary.join(' · ')));
                const a = c.actions();
                a.appendChild(button(tr('edit'), () => {
                    if (state.id === it.id && dirty())
                        show('design');
                    else
                        changeDoc(() => enter(it.name, it.recipe, it.id, it.revision));
                }));
                if (state.id === it.id && dirty())
                    a.appendChild(button(tr('reloadSaved'), () => changeDoc(() => enter(it.name, it.recipe, it.id, it.revision))));
                a.appendChild(button(tr('apply'), () => run(async () => {
                    await api('POST', local + '/' + encodeURIComponent(it.id) + '/apply', {});
                    await loadLibrary();
                    tell(tr('appliedSoon'));
                })));
                a.appendChild(button(it.communityId && it.source !== 'community' ? tr('updateListing') : tr('publish'), () => publish(it)));
                a.appendChild(button(tr('delete'), () => modal(tr('confirmDelete', {name: it.name}), [], tr('delete'), () => run(async () => {
                    await api('DELETE', local + '/' + encodeURIComponent(it.id));
                    if (state.id === it.id) {
                        state.id = null;
                        state.revision = null;
                        state.baseline = '';
                        remember();
                    }
                    await loadLibrary();
                    tell(tr('deleted'));
                }), tr('deleteDescription'))));
            });
            const skipped = Array.isArray(data.skipped) ? data.skipped.filter(s => typeof s === 'string') : [];
            const notes = [];
            if (!host.children.length) notes.push(tr('emptyLibrary'));
            if (skipped.length) notes.push(tr('skippedSaved', {count: skipped.length, names: skipped.join('; ')}));
            status.textContent = notes.join(' ');
        }
        catch (e) {
            if (seq === state.listRequest)
                status.textContent = e.message;
        }
    }
    async function publish(it) {
        const editing = !!it.communityId && it.source === 'local';
        const request = ++publishRequest;
        let listing = {};
        if (editing) {
            try {
                const data = await api('GET', community + 'item/' + encodeURIComponent(it.communityId));
                listing = data.item || {};
            } catch (e) {
                if (e.status !== 404) {
                    if (request === publishRequest) tell(e.message, true);
                    return;
                }
            }
        }
        if (state.page !== 'library' || request !== publishRequest) return;
        modal(editing ? tr('editListing') : tr('publishCommunity'), [
            { key: 'author', label: tr('publicAuthor'), required: true, max: 40, value: listing.authorName || read('od.dashboard.author') || '' },
            { key: 'about', label: tr('descriptionOptional'), max: 500, multiline: true, value: listing.description || '' }
        ], tr('publish'), v => run(async () => {
            await api('POST', community + 'publish', { id: it.id, authorName: v.author, description: v.about });
            store('od.dashboard.author', v.author);
            await loadLibrary();
            tell(tr('publishedCommunity'));
        }), tr('publicDescription', {name: it.name}));
    }
    async function loadCommunity(reset) {
        const seq = ++state.publicRequest, status = $('community-state');
        if (reset) {
            state.next = null;
            state.publicItems = [];
            $('public-list').textContent = '';
        }
        status.textContent = tr('loadingCommunity');
        $('more').hidden = true;
        try {
            const query = new URLSearchParams({ q: $('search').value.trim(), sort: $('sort').value, pageSize: '12' });
            if (!reset && state.next)
                query.set('cursor', state.next);
            const data = await api('GET', community + 'list?' + query);
            if (seq !== state.publicRequest)
                return;
            if (!Array.isArray(data.items))
                throw new Error(tr('communityError'));
            const seen = new Set(state.publicItems.map(it => it.id));
            data.items.forEach(it => {
                if (it && typeof it.id === 'string' && !seen.has(it.id)) {
                    state.publicItems.push(it);
                    seen.add(it.id);
                }
            });
            state.next = data.nextCursor || null;
            renderCommunity();
            $('more').hidden = !state.next;
            const hidden = Array.isArray(data.skipped) ? data.skipped.filter(s => s && typeof s === 'object') : [];
            const notes = state.publicItems.length ? [] : [tr('noMatches')];
            if (hidden.length) notes.push(tr('skippedCommunity', {count: hidden.length,
                reasons: hidden.map(s => (s.name ? s.name + ': ' : '') + (s.reason || '')).join('; ')}));
            status.textContent = notes.join(' ');
        }
        catch (e) {
            if (seq === state.publicRequest) {
                status.textContent = e.message;
                $('more').hidden = !state.next;
            }
        }
    }
    // Stars, average and votes, or none yet; the stars and figures are read out as one sentence.
    function ratingLine(it) {
        const count = Number.isFinite(it.ratingCount) ? it.ratingCount : 0, avg = Number.isFinite(it.ratingAvg) ? it.ratingAvg : 0;
        const line = text('p', count ? null : tr('noRatings'), 'db-rating');
        if (!count) return line;
        const full = Math.max(0, Math.min(5, Math.round(avg)));
        const stars = text('b', '★★★★★'.slice(0, full) + '☆☆☆☆☆'.slice(0, 5 - full)), figures = text('span', ' ' + avg.toFixed(1) + ' (' + count + ')');
        stars.setAttribute('aria-hidden', 'true'); figures.setAttribute('aria-hidden', 'true');
        line.append(stars, figures, text('span', tr('ratingAria', {avg: avg.toFixed(1), count}), 'db-sr'));
        return line;
    }
    function renderCommunity() {
        const host = $('public-list');
        host.textContent = '';
        state.publicItems.forEach(it => {
            const c = card(host, it.name, it.dashboard);
            const summary = [];
            if (it.authorName)
                summary.push(tr('byAuthor', {author: it.authorName}));
            if (it.downloads)
                summary.push(tr('imports', {count: it.downloads}));
            if (summary.length)
                c.body.appendChild(text('p', summary.join(' · ')));
            c.body.appendChild(ratingLine(it));
            if (it.description)
                c.body.appendChild(text('p', it.description));
            const a = c.actions(), key = encodeURIComponent(it.id);
            a.appendChild(button(tr('addToLibrary'), () => run(async () => {
                const item = identify(await api('POST', community + 'import/' + key, {}));
                tell(tr('addedToLibrary', {name: item.name}));
            })));
            a.appendChild(button(tr('rate'), () => modal(tr('rateName', {name: it.name}), [{ key: 'stars', label: tr('rating'), options: [1, 2, 3, 4, 5].map(n => [String(n), n + ' / 5']), value: '5' }], tr('rate'), v => run(async () => {
                await api('POST', community + 'rate/' + key, { stars: Number(v.stars) });
                await loadCommunity(true);
                tell(tr('ratingSaved'));
            }))));
            if (it.mine)
                a.appendChild(button(tr('unpublish'), () => modal(tr('confirmUnpublish', {name: it.name}), [], tr('unpublish'), () => run(async () => {
                    await api('DELETE', community + 'item/' + key);
                    await loadCommunity(true);
                    tell(tr('unpublished'));
                }))));
            else
                a.appendChild(button(tr('report'), () => modal(tr('reportName', {name: it.name}), [{ key: 'reason', label: tr('reason'), max: 200, multiline: true, required: true }], tr('report'), v => run(async () => {
                    await api('POST', community + 'report/' + key, { reason: v.reason });
                    tell(tr('reported'));
                }))));
        });
    }
    function signalOptions(catalog) {
        Object.entries(D.signals).forEach(([key,s])=>{
            const entry=catalog.find(it=>it && it.key===key && it.type==='number');
            const translated=entry && entry.labelKey && window.BYD && BYD.i18n && BYD.i18n.t && BYD.i18n.t(entry.labelKey);
            state.signalLabels[key]=translated && translated!==entry.labelKey ? String(translated) : s.label;
        });
        const w=widget();
        if (w && w.signal) fillSignals(w);
    }
    // ---- The typed catalog: the kind first, then the data it can show (DashboardSignal); the format 3 elements.
    const say = (key, english, vars) => {
        const value = tr(key, vars);
        return typeof value === 'string' && value && value !== 'dashboardBuilder.' + key ? value
            : english.replace(/\{(\w+)\}/g, (match, name) => vars && vars[name] != null ? vars[name] : match);
    };
    function kindName(type) { return D.faces[type] || D.elements[type] || D.kinds[type] || type; }
    // Data the car never reports stays out of the lists: fuel and engine on an electric car, the arrival charge on a
    // plug-in hybrid. While the type of car is unknown (offline, older app) everything shows.
    function available(key) {
        const fit = D.signals[key].fit;
        return fit === 'all' || state.phev === null || (fit === 'phev') === state.phev;
    }
    function unitLabel(key) {
        const u = D.signals[key].unit, miles = state.units.distance === 'mi';
        if (u === 'km') return miles ? 'mi' : 'km';
        if (u === 'km/h') return miles ? 'mph' : 'km/h';
        if (u === 'kWh/100km') return miles ? 'kWh/100 mi' : 'kWh/100 km';
        if (u === 'bar') return state.units.tyre === 'kpa' ? 'kPa' : state.units.tyre;
        if (u === 'deg') return '°';
        if (u === 'currency') return state.currency || '';
        return u;
    }
    const fold = value => String(value).toLocaleLowerCase().normalize('NFD').replace(/\p{M}/gu, '');
    // The inspector's "Shows" list: this widget's kind only, by category; the bound reading stays even where hidden.
    function fillSignals(w) {
        const select = $('signal'), kind = D.bindsTo[w.type] || 'number';
        select.textContent = '';
        Object.keys(D.categories).forEach(category => {
            const keys = Object.keys(D.signals).filter(key => D.signals[key].kind === kind && D.signals[key].category === category && (available(key) || key === w.signal));
            if (!keys.length) return;
            const group = document.createElement('optgroup');
            group.label = D.categories[category];
            keys.forEach(key => {
                const unit = kind === 'number' ? unitLabel(key) : '';
                group.appendChild(new Option(signalLabel(key) + (unit ? ' · ' + unit : ''), key));
            });
            select.appendChild(group);
        });
        select.value = w.signal;
    }
    const pickKinds = ['reading', 'gauge', 'bar', 'trend', 'text', 'indicator', 'clock'];
    const kindHints = { reading: 'A figure with its unit', gauge: 'A dial', bar: 'A level bar', trend: 'The last minute as a line',
        text: 'Gear, drive mode, route, track, or your own words', indicator: 'A telltale that lights up', clock: 'The time' };
    function renderAddMenu() {
        const list = $('add-list'), full = state.recipe.widgets.length >= 24;
        list.textContent = '';
        if (state.pick) { renderDataList(list, state.pick); return; }
        const live = text('div', null, 'db-add-group db-add-kinds');
        live.appendChild(text('strong', say('catalog.liveData', 'Live data and elements')));
        pickKinds.forEach(type => {
            const b = button('', () => {
                if (type === 'clock') { addWidget('clock'); return; }
                state.pick = type; state.query = '';
                renderAddMenu();
                $('pick-search').focus();
            });
            b.dataset.kind = type;
            b.disabled = full;
            b.appendChild(text('span', kindName(type), 'db-add-name'));
            b.appendChild(text('span', say('catalog.kindHints.' + type, kindHints[type]), 'db-add-hint'));
            live.appendChild(b);
        });
        list.appendChild(live);
        const rest = entries(D.kinds).filter(([type]) => !state.recipe.widgets.some(w => w.type === type));
        if (!rest.length) return;
        const group = text('div', null, 'db-add-group');
        group.appendChild(text('strong', tr('dashboardInstruments')));
        rest.forEach(([type, name]) => { const b = button(name, () => addWidget(type)); b.dataset.kind = type; b.disabled = full; group.appendChild(b); });
        list.appendChild(group);
    }
    function renderDataList(list, type) {
        const head = text('div', null, 'db-pick-head');
        const back = button('‹ ' + say('catalog.back', 'Back'), () => {
            state.pick = null;
            renderAddMenu();
            const again = $('add-list').querySelector('[data-kind="' + type + '"]');
            if (again) again.focus();
        });
        back.className = 'db-pick-back';
        head.appendChild(back);
        head.appendChild(text('strong', say('catalog.chooseData', 'What should the {kind} show?', {kind: kindName(type).toLocaleLowerCase()})));
        list.appendChild(head);
        const search = document.createElement('input');
        search.type = 'search'; search.id = 'db-pick-search'; search.value = state.query;
        search.autocomplete = 'off'; search.spellcheck = false;
        search.placeholder = say('catalog.search', 'Search data');
        search.setAttribute('aria-label', search.placeholder);
        const results = text('div', null, 'db-pick-results');
        search.oninput = () => { state.query = search.value; fillData(results, type); };
        search.onkeydown = e => {
            if (e.key === 'Enter') {
                const first = results.querySelector('button');
                if (first) { e.preventDefault(); first.click(); }
            } else if (e.key === 'Escape') { e.preventDefault(); back.click(); }
        };
        list.appendChild(search);
        list.appendChild(results);
        fillData(results, type);
    }
    function fillData(host, type) {
        const kind = D.bindsTo[type], query = fold(state.query.trim());
        const matches = (...words) => !query || words.some(word => fold(word).includes(query));
        host.textContent = '';
        let shown = 0, hidden = 0;
        if (type === 'text' && matches(say('catalog.ownText', 'Your own words'), kindName('label'))) {
            const own = button('', () => addWidget('label'));
            own.dataset.own = 'label';
            own.appendChild(text('span', say('catalog.ownText', 'Your own words'), 'db-pick-name'));
            own.appendChild(text('span', say('catalog.ownTextHint', 'Up to 40 characters'), 'db-pick-unit'));
            host.appendChild(own);
            shown++;
        }
        Object.keys(D.categories).forEach(category => {
            const keys = Object.keys(D.signals).filter(key => {
                const s = D.signals[key];
                if (s.kind !== kind || s.category !== category) return false;
                if (!available(key)) { hidden++; return false; }
                return matches(signalLabel(key), s.categoryLabel, unitLabel(key), s.hint, key);
            });
            if (!keys.length) return;
            const group = text('div', null, 'db-pick-group');
            group.setAttribute('role', 'group');
            group.setAttribute('aria-label', D.categories[category]);
            group.appendChild(text('strong', D.categories[category]));
            keys.forEach(key => {
                const s = D.signals[key], b = button('', () => addWidget(type, key));
                b.dataset.signal = key;
                b.title = s.hint;
                b.appendChild(text('span', signalLabel(key), 'db-pick-name'));
                if (kind === 'bool') {
                    const tone = text('span', null, 'db-pick-tone');
                    tone.dataset.tone = s.tone;
                    tone.setAttribute('aria-hidden', 'true');
                    b.appendChild(tone);
                } else if (kind === 'number') b.appendChild(text('span', unitLabel(key), 'db-pick-unit'));
                group.appendChild(b);
                shown++;
            });
            host.appendChild(group);
        });
        if (!shown) host.appendChild(text('p', say('catalog.noMatch', 'Nothing matches “{query}”.', {query: state.query.trim()}), 'db-pick-note'));
        if (hidden) host.appendChild(text('p', say('catalog.hiddenForCar', 'Hidden because this car does not report them: {count}', {count: hidden}), 'db-pick-note'));
    }
    function addWidget(type, signal) {
        const w = D.addSlot(state.recipe, type, signal);
        if (!w) {
            tell(tr('limitReached'), true);
            return;
        }
        if (D.third(w)) D.upgrade(state.recipe, 3);
        else if (w.signal || w.type === 'map') D.upgrade(state.recipe);
        state.pick = null; state.query = '';
        if (w.type === 'map') {
            // A new map goes behind the instruments, like the artwork it replaces.
            delete state.recipe.templateMap;
            state.recipe.widgets.unshift(w);
            state.selected=0;
            editor(); mark();
            return;
        }
        state.recipe.widgets.push(w);
        state.selected=state.recipe.widgets.length-1;
        editor();
        mark();
        if (w.type === 'label') { $('label-text').focus(); $('label-text').select(); }
        else if (w.signal) $('signal').focus();
    }
    // The inspector's tools for the new elements: a label's words, a lamp's name, the clock's note.
    function buildElementTools() {
        const label = text('div', null, 'db-element-tools'), field = text('label', null), input = document.createElement('input');
        label.id = 'db-label-tools'; label.hidden = true;
        const caption = text('span', ''); caption.id = 'db-label-caption';
        input.id = 'db-label-text'; input.autocomplete = 'off';
        field.appendChild(caption); field.appendChild(input);
        const note = text('p', '', 'db-element-note'); note.id = 'db-label-note';
        label.appendChild(field); label.appendChild(note);
        const lamp = text('div', null, 'db-element-tools'), toggle = text('label', null), box = document.createElement('input');
        lamp.id = 'db-lamp-tools'; lamp.hidden = true;
        box.type = 'checkbox'; box.id = 'db-lamp-caption';
        const toggleText = text('span', ''); toggleText.id = 'db-lamp-caption-text';
        toggle.appendChild(box); toggle.appendChild(toggleText); lamp.appendChild(toggle);
        const clock = text('div', null, 'db-element-tools'), clockNote = text('p', '', 'db-element-note');
        clock.id = 'db-clock-tools'; clock.hidden = true; clockNote.id = 'db-clock-note';
        clock.appendChild(clockNote);
        $('binding').after(label, lamp, clock);
        input.oninput = labelEdited;
        box.onchange = () => {
            const w = widget();
            if (!w || w.type !== 'indicator') return;
            if (box.checked) w.caption = true; else delete w.caption;
            draw(); mark();
        };
    }
    function inspectElement(w, cameras) {
        const type = !cameras && w ? w.type : null;
        $('label-tools').hidden = type !== 'label';
        $('lamp-tools').hidden = type !== 'indicator';
        $('clock-tools').hidden = type !== 'clock';
        const face = $('face').closest('label');
        if (face) face.hidden = !!type && !D.faces[type];
        $('label-caption').textContent = say('catalog.labelText', 'Words');
        $('lamp-caption-text').textContent = say('catalog.showName', 'Show its name');
        $('clock-note').textContent = say('catalog.clockHelp', 'The time, in the car’s 12- or 24-hour format.');
        if (type === 'label') {
            if (document.activeElement !== $('label-text')) $('label-text').value = w.text;
            labelNote(w.text);
        }
        if (type === 'indicator') $('lamp-caption').checked = w.caption === true;
    }
    function labelEdited() {
        const w = widget(), input = $('label-text');
        if (!w || w.type !== 'label') return;
        const chars = Array.from(input.value);
        if (chars.length > D.LABEL_MAX) input.value = chars.slice(0, D.LABEL_MAX).join('');
        const words = D.labelText(input.value);
        labelNote(words);
        if (!words || D.hasLink(words) || words === w.text) return;
        w.text = words;
        // Rename the layer in place: rebuilding the inspector would move the caret.
        const name = widgetName(w), key = String(state.recipe.widgets.indexOf(w));
        const handle = $('handles').querySelector('[data-key="' + key + '"]');
        if (handle) handle.setAttribute('aria-label', tr('selectInstrument', {name}));
        $('layers').querySelectorAll('button[aria-pressed=true]').forEach(b => { b.textContent = name; });
        const option = $('selected').querySelector('option[value="' + key + '"]');
        if (option) option.textContent = name;
        draw(); mark();
    }
    function labelNote(words) {
        const note = $('label-note'), link = !!words && D.hasLink(words);
        note.textContent = !words ? say('catalog.labelEmpty', 'Write the words this label shows.')
            : link ? say('catalog.labelLink', 'Labels can’t contain web links.')
            : say('catalog.labelCount', '{count} of {max} characters', {count: Array.from(words).length, max: D.LABEL_MAX});
        note.dataset.error = String(!words || link);
    }
    async function loadPreviewPreferences() {
        const [catalog,data]=await Promise.all(['/api/widgets/signals','/api/widgets/values'].map(path=>api('GET',path).catch(()=>null)));
        if (catalog && Array.isArray(catalog.signals)) {
            state.signalCatalog = catalog.signals;
            signalOptions(state.signalCatalog);
        }
        if (catalog && catalog.units) {
            const u=catalog.units;
            state.units={distance:u.distance==='mi'?'mi':'km',tyre:['bar','kpa','psi'].includes(u.tyre)?u.tyre:'psi'};
        }
        // Only the currency code is used; the preview itself always uses sample readings.
        if (data && data.values) {
            const unit=data.values.currency;
            state.currency=typeof unit==='string' && unit.trim() ? unit.trim() : null;
            // The car's type decides which readings it can report (available).
            state.phev=typeof data.values.is_phev==='boolean' ? data.values.is_phev : null;
        }
        draw(); redrawCards(); inspector();
    }
    function refreshChoices() {
        options($('accent'), entries(D.accents), state.recipe.accent);
        options($('face'), entries(D.faces), widget() && widget().type);
        options($('background'), entries(D.backgrounds), state.recipe.background || 'template');
        signalOptions(state.signalCatalog);
        $('swatches').querySelectorAll('[data-accent]').forEach(b => {
            const label = D.accents[b.dataset.accent];
            b.title = label;
            b.setAttribute('aria-label', label);
        });
    }
    // "Describe it": the owner's own AI (Assistant settings) drafts an unsaved dashboard for the shown panel.
    const aiReasons = { ai_not_configured: 'aiNotConfigured', ai_busy: 'aiBusy' };
    function describe() {
        changeDoc(() => modal(tr('aiTitle'), [{ key: 'prompt', label: tr('aiPrompt'), multiline: true, max: 600, required: true }],
            tr('aiCreate'), v => run(async () => {
                tell(tr('aiWorking'));
                try {
                    const r = await api('POST', local + '/ai', { prompt: v.prompt, panel: state.panel === 480 ? 480 : 720 });
                    enter(r.item.name, r.item.recipe);
                    tell(tr('aiDone'));
                } catch (e) {
                    if (aiReasons[e.reason]) throw new Error(tr(aiReasons[e.reason]));
                    if (e.status === 422) throw new Error(tr('aiInvalid'));
                    if (e.reason && e.reason.indexOf('ai_') === 0) throw new Error(tr('aiProvider', { error: e.message || '' }));
                    throw e;
                }
            }), tr('aiDesc')));
    }
    function restoreDraft() {
        const preview = read('od.dashboard.preview.v1');
        if (preview && preview.panel === 480) state.panel = 480;
        if (preview && sizes.indexOf(preview.size) >= 0) state.size = preview.size;
        state.name = tr('defaultName');
        state.baseline = signature();
        const saved = read('od.dashboard.work.v1', true) || read('od.dashboard.work.v1');
        if (saved && D.valid(saved.recipe) && typeof saved.name === 'string') {
            state.recipe = saved.recipe;
            state.name = saved.name.slice(0, 60);
            state.id = typeof saved.id === 'string' ? saved.id : null;
            state.revision = Number.isInteger(saved.revision) ? saved.revision : null;
            state.baseline = typeof saved.baseline === 'string' ? saved.baseline : '';
        }
        $('name').value = state.name;
        $('name').oninput = () => {
            state.name = $('name').value;
            mark();
        };
    }
    function init() {
        if (state.name == null && !dirty()) {
            state.name = tr('defaultName');
            state.baseline = signature();
        }
        if (dirty()) tell(tr('restored'));
        options($('template'), entries(D.templates).map(r => [r[0], r[1][0]]));
        buildElementTools();
        refreshChoices();
        $('background').onchange=()=>{
            const background=$('background').value;
            if (background===(state.recipe.background || 'template')) return;
            D.upgrade(state.recipe); state.recipe.background=background; editor(); mark();
        };
        $('edit-mode').querySelectorAll('button').forEach(b=>b.onclick=()=>{
            if (state.mode===b.dataset.mode) return;
            state.mode=b.dataset.mode;
            if (cameraMode()) {
                state.priorScenario=state.scenario;
                chooseCamera(state.camera);
            } else {
                state.scenario=state.priorScenario || 'drive'; $('scenario').value=state.scenario;
            }
            editor();
        });
        $('camera-tools').querySelectorAll('[data-side]').forEach(b=>b.onclick=()=>pick(b.dataset.side));
        $('camera-reset').onclick=()=>{
            const cameras=state.recipe.cameras;
            if (!cameras || !cameras[state.camera]) return;
            delete cameras[state.camera];
            if (!Object.keys(cameras).length) delete state.recipe.cameras;
            editor(); mark();
        };
        $('round').onchange=()=>{
            const w=widget();
            if (!w || w.type!=='map') return;
            if ($('round').checked) w.shape='round'; else delete w.shape;
            editor(); mark();
        };
        $('face').onchange=()=>{ const w=widget(); if(w && w.signal && D.faces[w.type] && D.faces[$('face').value]) { w.type=$('face').value; editor(); mark(); } };
        $('signal').onchange=()=>{ const w=widget(); if(w && w.signal) { w.signal=$('signal').value; if (D.third(w)) D.upgrade(state.recipe, 3); editor(); mark(); } };
        $('convert').onclick=()=>{
            const w=widget();
            if (w.type==='speed') {
                $('add-kind').value='gauge'; $('add').click();
                return;
            }
            if (w.type!=='power' && w.type!=='range') return;
            D.upgrade(state.recipe);
            w.signal=w.type==='power'?'power':'range_km';
            w.type='gauge';
            editor(); mark(); $('signal').focus();
        };
        entries(D.templates).forEach(([key, meta]) => {
            const b = button('', () => {
                if (state.recipe.template === key) return;
                $('template').value = key; $('template').onchange();
            });
            b.dataset.template = key;
            const image = document.createElement('img');
            presetImage(image,key); image.alt = '';
            b.appendChild(image); b.appendChild(text('b', meta[0])); $('templates').appendChild(b);
        });
        entries(D.accents).forEach(([key, name]) => {
            const b = button('', () => { $('accent').value = key; $('accent').onchange(); });
            b.className = 'db-swatch'; b.dataset.accent = key; b.title = name;
            b.setAttribute('aria-label', name);
            b.style.setProperty('--chip-colour', D.colours[key] || 'linear-gradient(135deg,#90ceec,#7b9982,#cfac94)');
            $('swatches').appendChild(b);
        });
        $('next').onclick = () => $('templates').scrollBy(240, 0);
        $('previous').onclick = () => $('templates').scrollBy(-240, 0);
        $('light-choices').querySelectorAll('button').forEach(b => b.onclick = () => { $('theme').value = b.dataset.value; $('theme').onchange(); });
        $('front').onclick = () => shiftLayer(1); $('back').onclick = () => shiftLayer(-1);
        $('undo').onclick = () => moveHistory(true); $('redo').onclick = () => moveHistory(false);
        $('expand').onclick = () => { D.fullCanvas(state.recipe); editor(); mark(); };
        $('add-menu').onclick = () => {
            const list = $('add-list');
            if (list.hidden) { state.pick = null; state.query = ''; renderAddMenu(); }
            list.hidden = !list.hidden; $('add-menu').setAttribute('aria-expanded', String(!list.hidden));
        };
        $('accent').onchange = () => {
            state.recipe.accent = $('accent').value;
            editor();
            mark();
        };
        $('template').onchange = () => {
            const key = $('template').value;
            if (key === state.recipe.template) return;
            const starter = D.initial(state.recipe.template);
            const rearranged = JSON.stringify(state.recipe.widgets) !== JSON.stringify(starter.widgets) || state.recipe.space !== starter.space;
            const apply = retain => {
                if (retain) state.recipe.template = key;
                else {
                    const next = D.initial(key); next.accent = state.recipe.accent;
                    if (state.recipe.version>=2) {
                        D.upgrade(next); next.background=state.recipe.background;
                        if (state.recipe.cameras) next.cameras=copy(state.recipe.cameras);
                    }
                    state.recipe = next;
                    state.selected=topIndex();
                }
                editor(); mark();
            };
            if (rearranged) {
                $('template').value = state.recipe.template;
                modal(tr('changeStartingDesign'), [{key:'layout',label:tr('instrumentPositions'),options:[['keep',tr('keepPositions')],['preset',tr('usePresetPositions')]]}], tr('changeDesign'), v => apply(v.layout === 'keep'));
            } else apply(false);
        };
        $('ai').onclick = describe;
        $('new').onclick = () => changeDoc(() => {
            modal(tr('newDashboard'), [{ key: 'name', label: tr('dashboardName'), max: 60, required: true, value: tr('defaultName') },
                { key: 'start', label: tr('startWith'), options: [['design', tr('startDesign')], ['empty', tr('startEmpty')]], value: 'design' },
                { key: 'template', label: tr('startingDesign'), options: entries(D.templates).map(r => [r[0], r[1][0]]), value: state.recipe.template }], tr('create'), v => {
                enter(v.name, v.start === 'empty' ? D.empty(v.template) : D.initial(v.template), null, null);
                state.baseline = '';
                mark();
            });
            // An empty panel only borrows the design's look, so its full preview would mislead.
            const start = $('modal-body').querySelector('[data-field=start]'), frame = $('modal-body').querySelector('.db-preset-frame');
            start.onchange = () => { frame.hidden = start.value === 'empty'; };
        });
        $('artwork').onchange = () => {
            if ($('artwork').checked) delete state.recipe.artwork;
            else { D.upgrade(state.recipe, 4); state.recipe.artwork = false; }
            editor(); mark();
        };
        $('save').onclick = () => run(() => save(false));
        $('copy').onclick = () => run(() => save(true));
        $('selected').onchange = () => pick($('selected').value);
        $('add').onclick = () => addWidget($('add-kind').value);
        $('remove').onclick = () => {
            const w = widget();
            if (!w)
                return;
            state.recipe.widgets = state.recipe.widgets.filter(item => item !== w);
            // Removing a map design's map must not bring its artwork disc back.
            if (w.type === 'map' && D.mapArt(state.recipe, state.panel)) { D.upgrade(state.recipe); state.recipe.templateMap = false; }
            // Without a speed layer (or any layer) the car shows its own speed reading, a format 4 document.
            if (!hasSpeed()) D.upgrade(state.recipe, 4);
            state.selected=topIndex();
            editor();
            mark();
        };
        ['x', 'y', 'w', 'h'].forEach(k => $(k).onchange = geometryEdit);
        bindHandles();
        carInit(); tryOnInit();
        document.addEventListener('keydown', e => {
            if (!(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== 'z' || e.target.closest('input,textarea,select') || !$('modal').hidden || state.page !== 'design') return;
            e.preventDefault(); moveHistory(!e.shiftKey);
        });
        $('height').value = String(state.panel);
        $('size').value = String(state.size);
        $('height').onchange = () => {
            state.panel = Number($('height').value) === 480 ? 480 : 720;
            store('od.dashboard.preview.v1', {panel: state.panel, size: state.size});
            editor();
        };
        $('size').onchange = () => {
            const size = Number($('size').value);
            state.size = sizes.indexOf(size) >= 0 ? size : sizes[0];
            store('od.dashboard.preview.v1', {panel: state.panel, size: state.size});
            stageSize(); draw(); redrawCards();
        };
        $('theme').onchange = () => {
            state.theme = $('theme').value;
            editor();
        };
        $('scenario').onchange = () => {
            state.scenario = $('scenario').value;
            if (cameraMode()) {
                const side=state.scenario.split('-')[0];
                if (side==='left' || side==='right') state.camera=side; else state.mode='widgets';
                inspector(); handles();
            }
            draw();
        };
        document.querySelectorAll('#db .db-nav button').forEach(b => b.onclick = () => { if (b.dataset.page !== state.page)
            show(b.dataset.page); });
        $('cancel').onclick = closeModal;
        $('confirm').onclick = () => { if (modalAction)
            modalAction(); };
        $('modal').onkeydown = e => {
            if (e.key === 'Escape') {
                e.preventDefault();
                closeModal();
            }
            else if (e.key === 'Tab') {
                const f = $('modal').querySelectorAll('input:not([hidden]),textarea:not([hidden]),select:not([hidden]),button:not([hidden])');
                if (e.shiftKey && document.activeElement === f[0]) {
                    e.preventDefault();
                    f[f.length - 1].focus();
                }
                else if (!e.shiftKey && document.activeElement === f[f.length - 1]) {
                    e.preventDefault();
                    f[0].focus();
                }
            }
        };
        $('refresh-library').onclick = loadLibrary;
        $('refresh-community').onclick = () => loadCommunity(true);
        $('sort').onchange = () => loadCommunity(true);
        $('search').oninput = () => {
            clearTimeout(filterTimer);
            filterTimer = setTimeout(() => loadCommunity(true), 300);
        };
        $('more').onclick = () => { if (state.next)
            loadCommunity(false); };
        lastEdit = signature(); historyButtons(); editor();
        BYD.i18n.onChange(() => {
            refreshChoices();
            editor();
            if (state.page === 'library') loadLibrary();
            if (state.page === 'community') renderCommunity();
        });
        loadPreviewPreferences();
        window.addEventListener('hashchange', () => {
            const page = location.hash.slice(1);
            if (['design', 'library', 'community'].includes(page) && page !== state.page) show(page);
        });
        const editId = new URLSearchParams(location.search).get('edit');
        if (editId) {
            const link = new URL(location.href);
            link.searchParams.delete('edit');
            history.replaceState(null, '', link.pathname + link.search + link.hash);
            const generation = documentGeneration, navigation = navigationGeneration;
            if (editId === state.id && dirty()) return;
            run(async () => {
                const item = identify(await api('GET', local + '/' + encodeURIComponent(editId)));
                if (generation === documentGeneration && navigation === navigationGeneration)
                    changeDoc(() => enter(item.name, item.recipe, item.id, item.revision));
            });
        }
        else {
            const target = location.hash.slice(1);
            if (target === 'library' || target === 'community')
                show(target);
        }
    }
    // ── Car lamps and outlines: where the car paints over the panel (car-lamps.json, from CarKeepOut) ──
    const overlays = { lamps: false, outlines: false };
    const car = { data: null, loading: false, layerKey: '', notes: '' };
    const zoneKinds = { lamp: 'carZoneLamp', icon: 'carZoneIcon', sign: 'carZoneSign', adas: 'carZoneAdas', range: 'carZoneRange' };
    function carZones() {
        const panel = car.data && car.data[state.panel === 480 ? 'band' : 'full'];
        return panel && Array.isArray(panel.zones) ? panel.zones : [];
    }
    function loadCar() {
        if (car.data || car.loading) return;
        car.loading = true;
        fetch('../shared/dashboard-builder/car-lamps.json?v=1', { cache: 'no-cache' })
            .then(r => { if (!r.ok) throw new Error(String(r.status)); return r.json(); })
            .then(d => { car.loading = false; car.data = d; carMarks(); })
            .catch(() => { car.loading = false; tell(tr('carLampsUnavailable'), true); });
    }
    // A dial's face is its circle, as the cluster nudges it (DashboardRecipe.face); anything else is its box.
    function carMeets(w, z) {
        const a = D.area(state.recipe), tpl = state.recipe.template;
        const b = { x: (a.x + a.w * w.x / 1000) * 1920, y: (a.y + a.h * w.y / 1000) * state.panel, w: a.w * w.w / 1000 * 1920, h: a.h * w.h / 1000 * state.panel };
        const round = (w.type === 'speed' || w.type === 'power') && tpl !== 'cutline' && !(tpl === 'yawline' && w.type === 'power');
        if (!round) return D.overlap(b, z);
        const r = Math.min(b.w, b.h) * .486, cx = b.x + b.w / 2, cy = b.y + b.h / 2;
        const nx = Math.min(Math.max(cx, z.x), z.x + z.w) - cx, ny = Math.min(Math.max(cy, z.y), z.y + z.h) - cy;
        return nx * nx + ny * ny < r * r;
    }
    function carLayer() {
        const on = overlays.lamps && !!car.data, key = on ? state.panel + '|' + tr('carZoneLamp') : '';
        if (key === car.layerKey) return;
        car.layerKey = key;
        const layer = $('car-layer'), legend = $('car-legend'), counts = {};
        layer.textContent = ''; legend.textContent = '';
        layer.hidden = legend.hidden = !on;
        if (!on) return;
        carZones().forEach(z => {
            const e = text('i', null, 'db-zone');
            e.dataset.kind = z.kind;
            e.style.left = z.x / 19.2 + '%'; e.style.top = z.y * 100 / state.panel + '%';
            e.style.width = z.w / 19.2 + '%'; e.style.height = z.h * 100 / state.panel + '%';
            layer.appendChild(e);
            counts[z.kind] = (counts[z.kind] || 0) + 1;
        });
        Object.keys(zoneKinds).filter(k => counts[k]).forEach(k => {
            const item = text('span', tr(zoneKinds[k]), 'db-legend-item');
            item.dataset.kind = k;
            legend.appendChild(item);
        });
        legend.appendChild(text('span', tr(state.panel === 480 ? 'carLampsBandNote' : 'carLampsNote'), 'db-legend-note'));
        const notes = text('ul', null, 'db-car-notes');
        notes.id = 'db-car-notes';
        legend.appendChild(notes);
        car.notes = '';
    }
    // Every redraw: the zones, each handle's name for the outlines, and a badge where a widget meets the car's drawing.
    function carMarks() {
        carLayer();
        const zones = overlays.lamps ? carZones() : [], cameras = cameraMode(), flagged = [];
        $('stage').dataset.outlines = String(overlays.outlines);
        Array.from($('handles').children).forEach((b, i) => {
            const w = !cameras && /^\d+$/.test(b.dataset.key || '') ? state.recipe.widgets[Number(b.dataset.key)] : null;
            const name = w ? widgetName(w) : (b.textContent || D.kinds.map);
            b.dataset.name = name;
            b.style.setProperty('--db-outline-hue', String(i * 67 % 360));
            const hits = w ? zones.filter(z => carMeets(w, z)) : [];
            const notes = [];
            if (hits.some(z => z.kind === 'lamp' || z.kind === 'icon' || z.kind === 'sign')) notes.push(tr('carNudge'));
            if (hits.some(z => z.kind === 'adas')) notes.push(tr('carCoversAdas'));
            if (hits.some(z => z.kind === 'range')) notes.push(tr('carCoversRange'));
            let badge = b.querySelector('.db-car-badge');
            if (notes.length && !badge) {
                badge = text('span', '!', 'db-car-badge');
                badge.setAttribute('aria-hidden', 'true');
                b.appendChild(badge);
            } else if (!notes.length && badge) badge.remove();
            b.dataset.car = notes.length ? 'true' : 'false';
            b.title = notes.join(' ');
            b.setAttribute('aria-label', tr('selectInstrument', {name}) + (notes.length ? '. ' + notes.join(' ') : ''));
            if (notes.length) flagged.push(name + ' — ' + notes.join(' '));
        });
        // The same notes under the legend, for touch screens and screen readers; rewritten only when they change.
        const list = $('car-notes'), joined = flagged.join('\n');
        if (list && joined !== car.notes) {
            car.notes = joined;
            list.textContent = '';
            flagged.forEach(line => list.appendChild(text('li', line)));
        }
    }
    function carInit() {
        const saved = read('od.dashboard.overlays.v1') || {};
        overlays.lamps = saved.lamps === true;
        overlays.outlines = saved.outlines === true;
        const keep = () => store('od.dashboard.overlays.v1', {lamps: overlays.lamps, outlines: overlays.outlines});
        $('car-lamps').checked = overlays.lamps;
        $('outlines').checked = overlays.outlines;
        $('car-lamps').onchange = () => { overlays.lamps = $('car-lamps').checked; keep(); if (overlays.lamps) loadCar(); carMarks(); };
        $('outlines').onchange = () => { overlays.outlines = $('outlines').checked; keep(); carMarks(); };
        if (overlays.lamps) loadCar();
    }

    // ── Try on the cluster: the design replaces the car's own dashboard until a minute after the last change ──
    const tryRoute = local + '/try';
    const tryOn = { token: null, seq: null, ends: 0, sent: '', timer: 0, since: 0, inFlight: false, again: false, tick: 0, poll: 0, starting: false, polling: false };
    // Refusals (start or change) and endings (seen by the poll) have their own words.
    const tryRefused = { try_busy: 'tryOnBusy', try_off: 'tryOnOff', try_inactive: 'tryOnInactive', try_moving: 'tryOnMoving',
        try_acc_off: 'tryOnAccOff', try_ended: 'tryOnEnded', try_invalid: 'tryOnInvalid' };
    const tryEnded = { try_timeout: 'tryOnTimeout', try_stopped: 'tryOnStopped', try_moving: 'tryOnMovedOff', try_acc_off: 'tryOnSwitchedOff',
        try_off: 'tryOnTurnedOff', try_inactive: 'tryOnLeftCluster' };
    function tryOnLive() { return !!tryOn.token; }
    function tryOnRefusal(e) {
        const key = e && tryRefused[e.reason];
        return key ? tr(key, {error: e.message || ''}) : (e && e.message) || tr('requestError');
    }
    function tryOnShow() {
        const live = tryOnLive();
        $('tryon-start').hidden = live;
        $('tryon-start').disabled = tryOn.starting;
        $('tryon-live').hidden = !live;
        if (!live) return;
        const left = Math.max(0, Math.ceil((tryOn.ends - performance.now()) / 1000));
        $('tryon-time').textContent = tr('tryOnLive', {time: Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0')});
    }
    function tryOnUntil(ms) { tryOn.ends = performance.now() + Math.max(0, Number(ms) || 0); }
    function tryOnEnd(message, error) {
        clearTimeout(tryOn.timer); clearInterval(tryOn.tick); clearInterval(tryOn.poll);
        tryOn.token = tryOn.seq = null; tryOn.timer = tryOn.tick = tryOn.poll = tryOn.since = 0; tryOn.again = false;
        tryOnShow();
        if (message) tell(message, error);
    }
    async function tryOnStart() {
        if (tryOnLive() || tryOn.starting) return;
        if (!D.valid(state.recipe)) { tell(tr('invalidLayout'), true); return; }
        const doc = JSON.stringify(state.recipe);
        tryOn.starting = true;
        tryOnShow();
        try {
            const data = await api('POST', tryRoute, { recipe: JSON.parse(doc), name: state.name.trim() || undefined });
            if (typeof data.token !== 'string') throw new Error(tr('requestError'));
            tryOn.token = data.token; tryOn.seq = data.seq; tryOn.sent = doc;
            tryOnUntil(data.remainingMs);
            tryOn.tick = setInterval(tryOnTick, 1000);
            tryOn.poll = setInterval(tryOnPoll, 3000);
            tell(tr('tryOnStarted'));
        } catch (e) {
            tell(tryOnRefusal(e), true);
        } finally {
            tryOn.starting = false;
            tryOnShow();
        }
        tryOnSync();
    }
    // From every redraw: a changed design goes out ~400 ms after the last change, and at least once a second while dragging.
    function tryOnSync() {
        if (!tryOnLive() || JSON.stringify(state.recipe) === tryOn.sent) return;
        const now = performance.now();
        if (!tryOn.since) tryOn.since = now;
        clearTimeout(tryOn.timer);
        tryOn.timer = setTimeout(tryOnPush, Math.max(0, Math.min(400, tryOn.since + 1000 - now)));
    }
    async function tryOnPush() {
        tryOn.timer = 0; tryOn.since = 0;
        if (!tryOnLive()) return;
        if (tryOn.inFlight) { tryOn.again = true; return; }
        const doc = JSON.stringify(state.recipe), token = tryOn.token;
        // An edit that is not a valid dashboard yet waits for one that is.
        if (doc === tryOn.sent || !D.valid(state.recipe)) return;
        tryOn.inFlight = true;
        try {
            const data = await api('POST', tryRoute, { recipe: JSON.parse(doc), token, name: state.name.trim() || undefined });
            if (tryOn.token === token) { tryOn.sent = doc; tryOnUntil(data.remainingMs); tryOnShow(); }
        } catch (e) {
            // A refusal ends it; an unreachable car keeps the countdown, and the next change or poll tries again.
            if (tryOn.token === token && e.reason) tryOnEnd(tryOnRefusal(e), true);
            else if (tryOn.token === token) tell(e.message, true);
        } finally {
            tryOn.inFlight = false;
            if (tryOn.again) { tryOn.again = false; tryOnSync(); }
        }
    }
    function tryOnTick() {
        if (!tryOnLive()) return;
        if (performance.now() >= tryOn.ends) tryOnEnd(tr('tryOnTimeout'));
        else tryOnShow();
    }
    async function tryOnPoll() {
        if (!tryOnLive() || tryOn.polling) return;
        const token = tryOn.token, seq = tryOn.seq;
        tryOn.polling = true;
        try {
            const data = await api('GET', tryRoute);
            if (tryOn.token !== token) return;
            // Still ours: a change that could not reach the car goes out again now.
            if (data.tryOn && data.tryOn.seq === seq) { tryOnUntil(data.tryOn.remainingMs); tryOnShow(); tryOnSync(); return; }
            const why = data.ended && data.ended.seq === seq ? data.ended.reason : null;
            tryOnEnd(tr(tryEnded[why] || 'tryOnEnded'), why !== 'try_timeout' && why !== 'try_stopped');
        } catch (e) {
            // Offline: the countdown goes on; the next poll or change catches up.
        } finally {
            tryOn.polling = false;
        }
    }
    // Stop, leaving the editor, hiding or closing the page. keepalive lets it go out while the page unloads.
    function tryOnStop(message) {
        if (!tryOnLive()) return;
        const token = tryOn.token, opts = { method: 'POST', keepalive: true, cache: 'no-store',
            headers: { Accept: 'application/json', 'Content-Type': 'application/json' }, body: JSON.stringify({ token }) };
        tryOnEnd(message);
        (typeof BYDAuth !== 'undefined' ? BYDAuth.fetch(tryRoute + '/stop', opts) : fetch(tryRoute + '/stop', opts)).catch(() => {});
    }
    function tryOnInit() {
        $('tryon-start').onclick = tryOnStart;
        $('tryon-stop').onclick = () => tryOnStop(tr('tryOnStopped'));
        document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') tryOnStop(tr('tryOnLeft')); });
        window.addEventListener('pagehide', () => tryOnStop(tr('tryOnLeft')));
        tryOnShow();
    }
    // A language fetch can outlive the page's load event. Restore the
    // private draft before that fetch so typing or reloading cannot lose it.
    restoreDraft();
    BYD.i18n.init().then(init);
})();

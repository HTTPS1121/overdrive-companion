/* Coordinates are thousandths of the document's instrument area; camera slots always use the full panel. */
(function () {
    'use strict';
    const templates = {
        motorcourt: ['Motorcourt', 'drive', 'sleeve', '#ddb77e'],
        'cobalt-pair': ['Cobalt Pair', 'dual', 'record', '#72b4ff'],
        yawline: ['Yawline', 'race', 'signal', '#f39387'],
        nightwater: ['Nightwater', 'halo', 'ambient', '#86dfcd'],
        miler: ['Miler', 'drive', 'ribbon', '#89b9e1'],
        'ion-trio': ['Ion Trio', 'rings', 'record', '#7acebd'],
        crosscheck: ['Crosscheck', 'rings', 'signal', '#78b4ff'],
        'navy-quadrant': ['Navy Quadrant', 'dual', 'console', '#799fcf'],
        laneform: ['Laneform', 'drive', 'ambient', '#81c8b6'],
        cutline: ['Cutline', 'race', 'ribbon', '#ef857f'],
        longhand: ['Longhand', 'dual', 'record', '#e4887a'],
        'flux-ledger': ['Flux Ledger', 'rings', 'console', '#77b7ef'],
        'brass-mile': ['Brass Mile', 'dual', 'sleeve', '#d4a06f']
    };
    function translated(key, fallback, vars) {
        const i18n = window.BYD && window.BYD.i18n;
        const fullKey = 'dashboardBuilder.' + key;
        const value = i18n && i18n.t(fullKey, vars);
        if (typeof value === 'string' && value !== fullKey) return value;
        return vars ? fallback.replace(/\{(\w+)\}/g, (match, name) => vars[name] == null ? match : vars[name]) : fallback;
    }
    function translatedChoices(section, english) {
        const choices = {};
        for (const key of Object.keys(english)) {
            Object.defineProperty(choices, key, { enumerable: true, get: () => translated(section + '.' + key, english[key]) });
        }
        return choices;
    }
    const accents = translatedChoices('accents', { auto: 'Template colour', ice: 'Ice', mint: 'Mint', amber: 'Amber', rose: 'Rose', indigo: 'Indigo' });
    const colours = { ice: '#77c6e9', mint: '#78d8af', amber: '#eab567', rose: '#e79aa5', indigo: '#aaa1ed' };
    // "nav" is the turn-by-turn card (its key predates the map); "map" hosts the chosen navigation app or OverDrive's map.
    const kinds = translatedChoices('kinds', { speed: 'Speed', power: 'Power', range: 'Range', gear: 'Gear', music: 'Music', trip: 'Trip', tyres: 'Tyres', nav: 'Turn-by-turn', map: 'Map' });
    const faces = translatedChoices('faces', { reading: 'Reading', gauge: 'Gauge', bar: 'Bar', trend: 'Trend' });
    // Format 3 elements: a word reading, a lamp, the author's own text and the clock (DashboardRecipe).
    const elements = translatedChoices('catalog.kinds', { text: 'Text', indicator: 'Lamp', label: 'Label', clock: 'Clock' });
    // The kind of reading each bound type shows; the face accepts only that kind.
    const bindsTo = { reading: 'number', gauge: 'number', bar: 'number', trend: 'number', text: 'text', indicator: 'bool' };
    const backgrounds = translatedChoices('backgrounds', { template: 'Starting design', aurora: 'Aurora', road: 'Driving scene', plain: 'Plain' });
    const signalGroups = translatedChoices('signalGroups', { energy: 'Energy & range', driving: 'Driving', trip: 'Trip', meters: 'Car meters', climate: 'Climate', tyres: 'Tyres' });
    const categories = translatedChoices('catalog.categories', { energy: 'Energy & charging', fuel: 'Fuel & engine', lights: 'Lights',
        assists: 'Assists & sensors', body: 'Body & doors', climate: 'Climate', trip: 'Trip', tyres: 'Tyres', media: 'Media & connection', vehicle: 'Vehicle' });
    const cardinals = translatedChoices('cardinals', { n: 'N', ne: 'NE', e: 'E', se: 'SE', s: 'S', sw: 'SW', w: 'W', nw: 'NW' });
    // The typed catalog (DashboardSignal): [category] groups the builder's list; [fit] names the cars that report it.
    const signals = {};
    function signal(key, label, group, unit, min, max, sample, category, more) {
        const extra = more || {}, since = extra.since || 2;
        signals[key] = {
            get label() { return translated((since === 3 ? 'catalog.signals.' : 'signals.') + key, label); },
            get group() { return signalGroups[group]; },
            get categoryLabel() { return categories[category]; },
            get hint() { return extra.hint ? translated('catalog.hints.' + key, extra.hint) : ''; },
            unit, min, max, sample, category, since, kind: extra.kind || 'number', fit: extra.fit || 'all', icon: extra.icon, tone: extra.tone
        };
    }
    signal('soc', 'Battery charge', 'energy', '%', 0, 100, 74, 'energy');
    signal('electric_range_km', 'Electric range', 'energy', 'km', 0, 1000, 60, 'energy');
    signal('fuel_range_km', 'Fuel range', 'energy', 'km', 0, 1000, 311, 'fuel', { fit: 'phev' });
    signal('range_km', 'Total range', 'energy', 'km', 0, 1500, 371, 'energy');
    signal('fuel_pct', 'Fuel level', 'energy', '%', 0, 100, 48, 'fuel', { fit: 'phev' });
    signal('speed', 'Speed', 'driving', 'km/h', 0, 250, 72, 'vehicle');
    signal('power', 'Power', 'driving', 'kW', -150, 300, 34, 'energy');
    // The car shows a dash while cruise is not engaged.
    signal('cruise_set_kmh', 'Cruise set speed', 'driving', 'km/h', 0, 250, 100, 'assists');
    signal('trip_km', 'Trip distance', 'trip', 'km', 0, 1000, 17.2, 'trip');
    signal('trip_minutes', 'Trip time', 'trip', 'min', 0, 1440, 29, 'trip');
    signal('trip_kwh', 'Trip energy', 'trip', 'kWh', 0, 150, 4.3, 'trip');
    signal('trip_top_kmh', 'Trip top speed', 'trip', 'km/h', 0, 250, 65, 'trip');
    signal('trip_cost', 'Trip cost', 'trip', 'currency', 0, 1000, 27.45, 'trip');
    signal('trip_avg_kwh100', 'Average consumption', 'trip', 'kWh/100km', 0, 40, 13.7, 'trip');
    signal('recovered_kwh', 'Recovered energy', 'trip', 'kWh', 0, 50, 1.2, 'energy');
    // The car's own Trip A / Trip B meters and odometer, as its stock cluster shows them.
    signal('trip_a_km', 'Trip A', 'meters', 'km', 0, 2000, 17.2, 'trip');
    signal('trip_b_km', 'Trip B', 'meters', 'km', 0, 10000, 1284.6, 'trip');
    signal('odo_km', 'Odometer', 'meters', 'km', 0, 500000, 7549, 'vehicle');
    signal('heading_deg', 'Compass', 'driving', '°', 0, 360, 42, 'assists');
    signal('outside_c', 'Outside temperature', 'climate', '°C', -40, 60, 21, 'climate');
    signal('cabin_c', 'Cabin temperature', 'climate', '°C', -20, 60, 22, 'climate');
    signal('tyre_fl', 'Front-left tyre', 'tyres', 'bar', 0, 4, 2.42, 'tyres');
    signal('tyre_fr', 'Front-right tyre', 'tyres', 'bar', 0, 4, 2.41, 'tyres');
    signal('tyre_rl', 'Rear-left tyre', 'tyres', 'bar', 0, 4, 2.39, 'tyres');
    signal('tyre_rr', 'Rear-right tyre', 'tyres', 'bar', 0, 4, 2.40, 'tyres');
    // Format 3 numbers. Steering is positive to the right; both g readings are signed.
    const three = (more) => Object.assign({ since: 3 }, more);
    signal('steer_deg', 'Steering angle', 'driving', 'deg', -540, 540, 8, 'assists', three({ hint: 'Positive turns right' }));
    signal('lat_g', 'Lateral g', 'driving', 'g', -1, 1, .10, 'assists', three({ hint: 'From GPS course, above 8 km/h' }));
    signal('lon_g', 'Longitudinal g', 'driving', 'g', -1, 1, .15, 'assists', three({ hint: 'From speed changes' }));
    signal('cons_now', 'Consumption now', 'energy', 'kWh/100km', -40, 80, 14.2, 'energy', three({ hint: 'Battery power over speed, above 8 km/h' }));
    signal('used_kwh', 'Energy used', 'energy', 'kWh', 0, 50, 4.8, 'energy', three({ hint: 'Drawn from the battery this drive' }));
    signal('route_km', 'Distance to go', 'trip', 'km', 0, 500, 12.8, 'trip', three({ hint: 'While a route is active' }));
    signal('route_min', 'Time to go', 'trip', 'min', 0, 600, 22, 'trip', three({ hint: 'While a route is active' }));
    signal('arrive_soc', 'Battery on arrival', 'trip', '%', 0, 100, 61, 'trip', three({ fit: 'bev', hint: 'Estimated from range, electric cars' }));
    signal('limit_kmh', 'Speed limit', 'driving', 'km/h', 0, 250, 50, 'assists', three({ hint: 'Camera sign, where the car shows none' }));
    signal('journey_km', 'Journey distance', 'trip', 'km', 0, 1000, 17.2, 'trip', three({ hint: 'Since the car was switched on' }));
    // Format 3 words.
    const word = (more) => three(Object.assign({ kind: 'text' }, more));
    signal('gear', 'Gear', 'driving', '', 0, 1, 'D', 'vehicle', word());
    signal('drive_mode', 'Drive mode', 'driving', '', 0, 1, 'NORMAL', 'vehicle', word());
    signal('regen_level', 'Regen level', 'energy', '', 0, 1, 'High', 'energy', word());
    signal('eta', 'Arrival time', 'trip', '', 0, 1, '16:46', 'trip', word({ hint: 'While a route is active' }));
    signal('next_road', 'Next road', 'trip', '', 0, 1, 'Market Street', 'trip', word({ hint: 'While a route is active' }));
    signal('media_title', 'Track', 'trip', '', 0, 1, 'Violet Hour', 'media', word());
    signal('media_artist', 'Artist', 'trip', '', 0, 1, 'Amber Coast', 'media', word());
    // Format 3 lamps: the cluster's icon and telltale colour (green, blue, amber or red).
    const lamp = (icon, tone, more) => three(Object.assign({ kind: 'bool', icon, tone }, more));
    signal('turn_l', 'Left indicator', 'driving', '', 0, 1, false, 'lights', lamp('turnL', 'green'));
    signal('turn_r', 'Right indicator', 'driving', '', 0, 1, false, 'lights', lamp('turnR', 'green'));
    signal('low_beam', 'Low beam', 'driving', '', 0, 1, true, 'lights', lamp('lowBeam', 'green'));
    signal('high_beam', 'High beam', 'driving', '', 0, 1, false, 'lights', lamp('highBeam', 'blue'));
    signal('cruise_on', 'Cruise engaged', 'driving', '', 0, 1, true, 'assists', lamp('acc', 'green'));
    signal('lane_keep', 'Lane keeping', 'driving', '', 0, 1, true, 'assists', lamp('lka', 'green'));
    signal('auto_hold', 'Auto hold', 'driving', '', 0, 1, false, 'assists', lamp('autoHold', 'green'));
    signal('ready', 'Ready', 'driving', '', 0, 1, true, 'vehicle', lamp('ready', 'green'));
    signal('parking_brake', 'Parking brake', 'driving', '', 0, 1, false, 'vehicle', lamp('epb', 'red'));
    signal('reverse', 'Reverse', 'driving', '', 0, 1, false, 'vehicle', lamp('reverse', 'green'));
    signal('bat12_warn', '12 V battery warning', 'driving', '', 0, 1, false, 'vehicle', lamp('bat12', 'red'));
    signal('belt_warn', 'Seat belt warning', 'driving', '', 0, 1, false, 'body', lamp('belt', 'red'));
    signal('door_open', 'Door open', 'driving', '', 0, 1, false, 'body', lamp('door', 'red'));
    signal('tyre_warn', 'Tyre pressure warning', 'tyres', '', 0, 1, false, 'tyres', lamp('tpms', 'amber'));
    signal('regen_on', 'Regenerating', 'energy', '', 0, 1, false, 'energy', lamp('regen', 'green'));
    signal('engine_on', 'Engine running', 'energy', '', 0, 1, false, 'fuel', lamp('engine', 'green', { fit: 'phev' }));
    signal('ev_mode', 'EV mode', 'energy', '', 0, 1, false, 'fuel', lamp('ev', 'green', { fit: 'phev' }));
    signal('hev_mode', 'HEV mode', 'energy', '', 0, 1, false, 'fuel', lamp('hev', 'green', { fit: 'phev' }));
    signal('route_on', 'Route guidance', 'trip', '', 0, 1, true, 'trip', lamp('route', 'green'));
    signal('media_playing', 'Media playing', 'trip', '', 0, 1, true, 'media', lamp('music', 'green'));
    const owned = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
    const exact = (o, fields) => o && typeof o === 'object' && !Array.isArray(o)
        && Object.keys(o).length === fields.length && fields.every(k => owned(o, k));
    const bounds = { x: .03, y: .22, w: .94, h: .61 };
    // The reviewed 1920 × 480 placements from ReviewGeometry. Built-in-only auxiliary gauges stay with their preset.
    const compositions = {
        'motorcourt': [['speed',56,70,290,150], ['power',64,234,385,70], ['range',1450,86,412,96], ['trip',1450,198,412,124], ['music',1450,338,412,82]],
        'cobalt-pair': [['power',107,47,386,386], ['speed',1427,47,386,386], ['trip',680,68,555,61], ['music',675,148,570,190], ['range',747,371,425,59]],
        'longhand': [['speed',372,48,376,376], ['power',1172,48,376,376], ['gear',850,95,220,118], ['music',748,260,424,94], ['range',34,310,245,99], ['trip',752,366,416,55]],
        'navy-quadrant': [['power',367,63,346,346], ['speed',1207,63,346,346], ['gear',808,128,304,85], ['music',773,230,374,145], ['trip',745,384,430,54]],
        'flux-ledger': [['power',271,93,318,318], ['speed',1331,93,318,318], ['trip',740,94,440,105], ['music',740,226,440,92], ['range',740,350,440,65]],
        'brass-mile': [['power',148,58,364,364], ['speed',1408,58,364,364], ['gear',692,73,536,56], ['music',656,169,608,161], ['trip',668,343,584,74]],
        // The round maps start on the artwork discs these designs drew before the map was a widget (mapArt).
        'nightwater': [['map',235,113,212,212,'round'], ['speed',857,71,302,302], ['music',1370,161,440,94], ['range',1500,354,349,72], ['trip',78,354,565,75]],
        'ion-trio': [['map',1448,102,284,284,'round'], ['range',190,104,280,280], ['speed',782,66,356,356], ['music',1125,76,320,72], ['trip',86,396,461,63]],
        'yawline': [['speed',472,90,652,288], ['power',67,91,306,115], ['trip',66,229,353,66], ['music',70,315,330,76]],
        'miler': [['map',145,182,182,182,'round'], ['speed',1405,82,300,300], ['music',86,374,285,72], ['nav',373,191,365,96], ['trip',394,382,370,67], ['range',1432,387,394,61]],
        'crosscheck': [['speed',825,71,270,270], ['range',1397,90,433,109], ['power',1397,219,428,81], ['trip',1397,319,436,100], ['music',757,352,406,70]],
        'laneform': [['speed',711,70,498,111], ['power',1420,107,373,247], ['nav',92,105,530,95], ['music',90,222,450,110], ['trip',90,346,450,72], ['range',1285,362,537,62]],
        'cutline': [['speed',379,80,396,289], ['power',1151,80,390,289], ['nav',1570,94,292,207], ['music',1570,322,292,78], ['range',62,250,280,102]],
    };
    const fullPanel = { x: 0, y: 0, w: 1, h: 1 };
    function area(recipe) { return recipe.space === 'panel' ? fullPanel : bounds; }
    function initial(template) {
        const widgets = compositions[template].map(([type, left, top, width, height, shape]) => {
            const min = minimum({space: 'panel'}, type);
            const w = Math.max(min[0], Math.round(width / 1.92)), h = Math.max(min[1], Math.round(height / .48));
            const x = Math.max(0, Math.min(1000 - w, Math.round((left + width / 2) / 1.92 - w / 2)));
            const y = Math.max(0, Math.min(1000 - h, Math.round((top + height / 2) / .48 - h / 2)));
            return shape ? { type, x, y, w, h, shape } : { type, x, y, w, h };
        });
        // A map widget is a version 2 instrument (DashboardRecipe.parse, community validation).
        return widgets.some(w => w.type === 'map') ? { version: 2, space: 'panel', template, accent: 'auto', widgets, background: 'template' }
            : { version: 1, space: 'panel', template, accent: 'auto', widgets };
    }
    // Format 4: an empty panel in [template]'s style, with none of the design's own extras.
    function empty(template) {
        return { version: 4, space: 'panel', template, accent: 'auto', widgets: [], background: 'plain', artwork: false };
    }
    // The map disc a starting design draws as artwork, [cx, cy, r] in panel px (ReviewMapPort). Shown only while a
    // document has no map widget and has not removed it.
    const artDiscs = { nightwater: [[341,219,106],[353,311,141]], miler: [[236,273,91],[260,438,130]], 'ion-trio': [[1590,244,142],[1610,380,214]] };
    function mapArt(recipe, panel) {
        const disc = artDiscs[recipe.template];
        if (!disc || recipe.templateMap === false || recipe.artwork === false || recipe.widgets.some(w => w.type === 'map')) return null;
        return disc[panel === 480 ? 0 : 1];
    }
    // Back to front. The map is a hole in the cluster's backdrop behind every layer; speed is always in front.
    function stack(widgets) {
        return widgets.filter(w => w.type === 'map').concat(widgets.filter(w => w.type !== 'speed' && w.type !== 'map'), widgets.filter(w => w.type === 'speed'));
    }
    function fullCanvas(recipe) {
        if (recipe.space === 'panel') return;
        recipe.widgets.forEach(w => {
            const x = Math.round((bounds.x + bounds.w * w.x / 1000) * 1000);
            const y = Math.round((bounds.y + bounds.h * w.y / 1000) * 1000);
            const min = minimum({space: 'panel'}, w.type);
            w.w = Math.max(min[0], Math.round(w.w * bounds.w)); w.h = Math.max(min[1], Math.round(w.h * bounds.h));
            w.x = Math.min(x, 1000 - w.w); w.y = Math.min(y, 1000 - w.h);
        });
        recipe.space = 'panel';
    }
    function overlap(a, b) { return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h; }
    // A lamp, a label and the clock may be as small as a factory telltale or a status line (DashboardRecipe.minimum).
    const smallest = { speed: [100,120], map: [100,200], indicator: [30,60], label: [40,40], clock: [50,60] };
    function minimum(recipe, type) {
        return recipe && recipe.space === 'panel' ? (smallest[type] || [60,70]) : [120,160];
    }
    function geometry(w, recipe) {
        const min = minimum(recipe, w.type);
        return [w.x, w.y, w.w, w.h].every(Number.isInteger) && w.x >= 0 && w.y >= 0 && w.w >= min[0] && w.h >= min[1] && w.x + w.w <= 1000 && w.y + w.h <= 1000;
    }
    // Raises a document to format [to] (2 by default): format 2 adds the background, format 3 the new elements, format 4
    // an empty panel, no speed instrument and the design's extras turned off.
    function upgrade(recipe, to) {
        const target = to || 2;
        if (recipe.version === 1 && target >= 2) {
            recipe.version = 2;
            recipe.background = 'template';
        }
        if (recipe.version === 2 && target >= 3) recipe.version = 3;
        if (recipe.version === 3 && target >= 4) recipe.version = 4;
    }
    // Whether a widget needs format 3: a new element, or a reading added in format 3.
    function third(w) {
        return !!w && (owned(elements, w.type) || (typeof w.signal === 'string' && owned(signals, w.signal) && signals[w.signal].since === 3));
    }
    // A label's words as the cluster draws them: printable, trimmed, at most 40 characters (DashboardRecipe.labelText).
    const LABEL_MAX = 40;
    const LABEL_BLOCKED = /[\p{Cc}\p{Cs}\p{Co}\p{Zl}\p{Zp}\u00AD\u200B\u202A-\u202E\u2060-\u2064\u2066-\u2069\uFEFF]/gu;
    function labelText(raw) {
        let text = String(raw == null ? '' : raw).replace(LABEL_BLOCKED, '').trim();
        const chars = Array.from(text);
        if (chars.length > LABEL_MAX) text = chars.slice(0, LABEL_MAX).join('').trim();
        return text;
    }
    // The link rule the car, the widget builder and the community share: NFKC, invisible marks dropped, lower case.
    const INVISIBLE = /[\u00AD\u200B-\u200F\u202A-\u202E\u2060-\u2064\uFEFF]/g;
    function hasLink(text) {
        let t = String(text);
        try { t = t.normalize('NFKC'); } catch (ignored) { }
        t = t.replace(INVISIBLE, '').toLowerCase();
        return t.indexOf('://') >= 0 || t.indexOf('www.') >= 0 || t.indexOf('javascript:') >= 0;
    }
    function labelOk(text) { return typeof text === 'string' && !!text && labelText(text) === text && !hasLink(text); }
    function cameraGeometry(box) {
        return exact(box, ['x', 'y', 'w', 'h']) && Object.values(box).every(Number.isInteger) &&
            box.w >= 150 && box.w <= 500 && box.h >= 220 && box.h <= 700 &&
            box.x >= 0 && box.y >= 0 && box.x + box.w <= 1000 && box.y + box.h <= 1000;
    }
    function valid(recipe) {
        if (!recipe || ![1, 2, 3, 4].includes(recipe.version)) return false;
        const next = recipe.version >= 2, open = recipe.version === 4, fields = ['version', 'template', 'accent', 'widgets'];
        if (owned(recipe, 'space')) fields.push('space');
        if (next) fields.push('background');
        if (owned(recipe, 'artwork')) {
            if (!open || recipe.artwork !== false) return false;
            fields.push('artwork');
        }
        if (next && owned(recipe, 'templateMap')) {
            if (recipe.templateMap !== false) return false;
            fields.push('templateMap');
        }
        if (next && owned(recipe, 'cameras')) {
            fields.push('cameras');
            const ports = recipe.cameras;
            if (!ports || typeof ports !== 'object' || Array.isArray(ports) || !Object.keys(ports).length ||
                Object.keys(ports).some(side => !['left', 'right'].includes(side) || !cameraGeometry(ports[side]))) return false;
        }
        if (!exact(recipe, fields) || (next && (typeof recipe.background !== 'string' || !owned(backgrounds, recipe.background)))
            || (owned(recipe, 'space') && recipe.space !== 'panel') || typeof recipe.template !== 'string'
            || !owned(templates, recipe.template) || typeof recipe.accent !== 'string' || !owned(accents, recipe.accent)
            || !Array.isArray(recipe.widgets) || (!open && !recipe.widgets.length) || recipe.widgets.length > (next ? 24 : 8))
            return false;
        const seen = new Set();
        const latest = recipe.version >= 3;
        return recipe.widgets.every(w => {
            if (latest && w && typeof w.type === 'string' && owned(elements, w.type) && !owned(bindsTo, w.type)) {
                if (w.type === 'label') return exact(w, ['type','text','x','y','w','h']) && labelOk(w.text) && geometry(w, recipe);
                return exact(w, ['type','x','y','w','h']) && geometry(w, recipe);
            }
            if (next && w && typeof w.type === 'string' && owned(bindsTo, w.type) && (latest || owned(faces, w.type))) {
                const captioned = w.type === 'indicator' && owned(w, 'caption');
                if (captioned && w.caption !== true) return false;
                const s = typeof w.signal === 'string' && owned(signals, w.signal) ? signals[w.signal] : null;
                return exact(w, captioned ? ['type','signal','x','y','w','h','caption'] : ['type','signal','x','y','w','h'])
                    && !!s && s.kind === bindsTo[w.type] && (latest || s.since === 2) && geometry(w, recipe);
            }
            const shaped = next && w && w.type === 'map' && owned(w, 'shape');
            if (!exact(w, shaped ? ['type', 'x', 'y', 'w', 'h', 'shape'] : ['type', 'x', 'y', 'w', 'h']) || typeof w.type !== 'string'
                || !owned(kinds, w.type) || (w.type === 'map' && !next) || (shaped && w.shape !== 'round') || seen.has(w.type) || !geometry(w, recipe))
                return false;
            seen.add(w.type);
            return true;
        }) && (open || seen.has('speed'));
    }
    // Where a new widget of each small kind starts, largest first.
    const startSizes = { indicator: [[60,120],[45,90],[30,60]], label: [[220,110],[150,80],[80,60],[40,40]],
        clock: [[170,160],[120,120],[50,60]], text: [[245,300],[200,240],[160,200],[120,160]] };
    // [signal] binds a reading or lamp; [text] is a label's words. A clock takes neither.
    function addSlot(recipe, type, signal, text) {
        const binds = bindsTo[type], element = owned(elements, type);
        if (recipe.widgets.length >= 24 || (!binds && !element && (!owned(kinds, type) || recipe.widgets.some(w => w.type === type))))
            return null;
        const fits = key => typeof key === 'string' && owned(signals, key) && signals[key].kind === binds;
        const widget = binds ? { type, signal: fits(signal) ? signal : binds === 'text' ? 'gear' : binds === 'bool' ? 'low_beam' : type === 'trend' ? 'power' : 'soc' }
            : type === 'label' ? { type, text: labelText(text) || translated('catalog.labelDefault', 'Label') } : { type };
        // Without a speed layer the car's own speed reading takes the top centre (cameraHud's speed dock); start clear of it.
        const backup = recipe.space === 'panel' && type !== 'speed' && !recipe.widgets.some(w => w.type === 'speed');
        const others = backup ? recipe.widgets.concat([{ x: 440, y: 0, w: 120, h: 160 }]) : recipe.widgets;
        const xs = [0].concat(others.map(w => w.x + w.w)).sort((a, b) => a - b);
        const ys = [0].concat(others.map(w => w.y + w.h)).sort((a, b) => a - b);
        const sizes = startSizes[type] || [[245, 350], [200, 280], [160, 220], [120, 160]];
        for (const size of sizes) {
            for (const y of ys)
                for (const x of xs) {
                    const w = Object.assign({}, widget, { x, y, w: size[0], h: size[1] });
                    if (geometry(w, recipe) && !others.some(b => overlap(w, b)))
                        return w;
                }
        }
        const offset = (recipe.widgets.length % 4) * 44, min = minimum(recipe, type), first = startSizes[type] ? sizes[0] : [250, 350];
        return Object.assign(widget, { x: 285 + offset, y: 260 + offset, w: Math.max(min[0], first[0]), h: Math.max(min[1], first[1]) });
    }
    const art = {};
    function load(name) {
        if (!art[name]) {
            const i = new Image();
            art[name] = i;
            i.onload = () => window.dispatchEvent(new Event('dashboard-art-loaded'));
            i.src = '../shared/dashboard-builder/images/' + name + '.webp';
        }
        return art[name].naturalWidth ? art[name] : null;
    }
    function label(c, s, x, y, size, col, align, weight, maxWidth) {
        c.fillStyle = col;
        c.textAlign = align || 'center';
        c.textBaseline = 'middle';
        c.font = (weight || 500) + ' ' + Math.max(3, size) + 'px system-ui, sans-serif';
        c.fillText(s, x, y, maxWidth || 5000);
    }
    function line(c, x, y, x2, y2, color, width) {
        c.strokeStyle = color;
        c.lineWidth = width || 1;
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x2, y2);
        c.stroke();
    }
    function arc(c, x, y, r, start, end, color, width) {
        c.strokeStyle = color;
        c.lineWidth = width;
        c.beginPath();
        c.arc(x, y, r, start, end);
        c.stroke();
    }
    function disc(c, x, y, r, color) {
        c.fillStyle = color;
        c.beginPath();
        c.arc(x, y, r, 0, Math.PI * 2);
        c.fill();
    }
    function rect(c, x, y, w, h, color) {
        c.fillStyle = color;
        c.fillRect(x, y, w, h);
    }
    function scene(c, w, h, dark, template) {
        const staged = template === 'motorcourt' || template === 'yawline';
        const cx = w * (template === 'yawline' ? .69 : template === 'crosscheck' ? .16 : .5);
        c.save();
        if (template === 'crosscheck') {
            c.beginPath(); c.rect(w * .03, h * .16, w * .26, h * .66); c.clip();
        }
        if (!staged) {
            const horizon = h * .43, bottom = h * 1.05;
            c.fillStyle = dark ? '#27323e' : '#a0aab1';
            c.beginPath(); c.moveTo(cx - 10, horizon); c.lineTo(cx + 10, horizon);
            c.lineTo(cx + w * .27, bottom); c.lineTo(cx - w * .27, bottom); c.fill();
            for (const dir of [-1, 1]) {
                c.setLineDash([4, 10]);
                line(c, cx + 3 * dir, horizon, cx + w * .17 * dir, bottom, dark ? '#8d9ca7' : '#e9f1ef', 2);
            }
            c.setLineDash([]);
        }
        const y = h * (template === 'crosscheck' ? .71 : .83);
        if (template === 'motorcourt') {
            c.strokeStyle = '#b99a70'; c.lineWidth = 2; c.beginPath();
            c.ellipse(cx, y, w * .087, h * .045, 0, 0, Math.PI * 2); c.stroke();
        }
        const car = load('vehicle');
        if (car) {
            const width = w * (template === 'yawline' ? .14 : .12), height = width * car.naturalHeight / car.naturalWidth;
            c.drawImage(car, cx - width * .5, y - height, width, height);
        }
        c.restore();
    }
    // Same factory camera slots as ReviewGeometry. The simulator paints a sample view in the native slot.
    function cameraSlot(tpl, panel, left) {
        const compact = panel === 480;
        const rings = {
            'cobalt-pair': compact ? [300,240,193,1620,240,193] : [352,370,274,1568,370,274],
            'longhand': compact ? [560,236,188,1360,236,188] : [430,372,265,1490,372,265],
            'navy-quadrant': compact ? [540,236,173,1380,236,173] : [520,354,246,1400,354,246],
            'flux-ledger': compact ? [430,252,159,1490,252,159] : [440,380,220,1480,380,220],
            'brass-mile': compact ? [330,240,182,1590,240,182] : [360,375,267,1560,375,267],
            'nightwater': compact ? [341,219,106,1579,219,106] : [353,311,141,1567,311,141],
            'ion-trio': compact ? [330,244,140,1590,244,142] : [310,380,210,1610,380,214],
            'miler': compact ? [236,273,91] : [260,438,130]
        };
        if (owned(rings, tpl) && (tpl !== 'miler' || left)) {
            const start = left ? 0 : 3, row = rings[tpl];
            const r = row[start + 2] * (['cobalt-pair','longhand','navy-quadrant','flux-ledger','brass-mile'].indexOf(tpl) >= 0 ? .66 : 1);
            return [row[start] - r, row[start + 1] - r, 2*r, 2*r, true];
        }
        if (tpl === 'crosscheck') {
            return compact ? [left ? 64 : 1376, 78, 480, 316, false] : [left ? 60 : 1340, 100, 520, 465, false];
        }
        if (tpl === 'miler') return compact ? [1135,157,330,208,false] : [1090,245,412,260,false];
        // The full Motorcourt docks each camera on its column (ReviewMapPort.templateCameras).
        if (tpl === 'motorcourt' && !compact) return left ? [100,172,410,275,false] : [1416,172,410,275,false];
        return compact ? [left ? 70 : 1495,106,355,220,false] : [left ? 70 : 1425,174,425,275,false];
    }
    function cameraFrame(recipe, panel, side) {
        const custom = recipe.cameras && recipe.cameras[side];
        if (custom) return [custom.x * 1.92, custom.y * panel / 1000, custom.w * 1.92, custom.h * panel / 1000, false];
        return cameraSlot(recipe.template, panel, side === 'left');
    }
    function editableCamera(recipe, panel, side) {
        if (recipe.cameras && recipe.cameras[side]) return recipe.cameras[side];
        const [left, top, width, height] = cameraFrame(recipe, panel, side);
        const w = Math.max(150, Math.min(500, Math.round(width / 1.92)));
        const h = Math.max(220, Math.min(700, Math.round(height * 1000 / panel)));
        return {
            x: Math.max(0, Math.min(1000 - w, Math.round((left + width / 2) / 1.92 - w / 2))),
            y: Math.max(0, Math.min(1000 - h, Math.round((top + height / 2) * 1000 / panel - h / 2))), w, h
        };
    }
    // Mirrors CameraHudPlacement, in native 1920-wide coordinates. Real camera video sits above the HUD.
    function cameraHud(panel, camera, custom, withAlert) {
        const small=panel===480, at=(a,b)=>small?a:b, box=(x,y,w,h)=>({x,y,w,h});
        const home={
            alert:box(662,at(6,12),596,at(82,100)), warning:box(1227,at(6,26),128,109),
            left:box(at(40,92),at(18,52),at(330,356),at(58,62)),
            right:box(at(1450,1376),at(18,52),at(430,452),at(58,62)),
            hazard:box(at(386,100),at(24,6),at(256,336),44), gear:box(887,at(427,661),146,at(39,44)),
            limit:box(618,at(425,652),at(36,40),at(36,40)),acc:box(675,at(424,656),137,42),
            speed:box(withAlert?1095:845,withAlert?at(400,632):at(11,20),230,at(63,80))
        };
        const placed=Object.assign({},home);
        if (camera && custom) {
            const obstacles=[box(...camera.slice(0,4))];
            function closest(slot,w,h,occupied) {
                const clear=r=>occupied.every(o=>r.x>=o.x+o.w+2 || r.x+w+2<=o.x || r.y>=o.y+o.h+2 || r.y+h+2<=o.y);
                const start=box(slot.x,slot.y,w,h);
                if (clear(start)) return start;
                const xs=[slot.x,0,1920-w],ys=[slot.y,0,panel-h];
                for (const o of occupied) { xs.push(o.x-w-5,o.x+o.w+5); ys.push(o.y-h-5,o.y+o.h+5); }
                let distance=Infinity, nearest=null;
                for(const x of xs) for(const y of ys) {
                    const r=box(x,y,w,h), delta=(x-slot.x)**2+(y-slot.y)**2;
                    if(x>=0 && y>=0 && x+w<=1920 && y+h<=panel && delta<distance && clear(r)) {
                        nearest=r; distance=delta;
                    }
                }
                return nearest;
            }
            for (const key of Object.keys(home)) {
                if (key==='alert' && !withAlert) continue;
                const slot=home[key];
                let dock=null;
                for (let percent=100;percent>=60&&!dock;percent-=5) {
                    dock=closest(slot,slot.w*percent/100,slot.h*percent/100,obstacles);
                }
                placed[key]=dock || closest(slot,slot.w*.6,slot.h*.6,[obstacles[0]]);
                obstacles.push(placed[key]);
            }
        }
        return {home,placed};
    }
    function formatReading(key, value, p) {
        if (!Number.isFinite(value)) return '—';
        const u = signals[key].unit, unit = p.units || {}, miles = unit.distance === 'mi';
        if (u === 'currency') {
            const unit=typeof p.currency === 'string' ? p.currency.trim() : '';
            if (!unit || value < 0) return '—';
            const last=unit.slice(-1), gap=last.toLocaleUpperCase()!==last.toLocaleLowerCase() ? '\u00a0' : '';
            return unit+gap+value.toFixed(2);
        }
        if (u === 'bar') {
            const kpa = Math.round(value * 100);
            if (unit.tyre === 'bar') return (kpa / 100).toFixed(1) + ' bar';
            if (unit.tyre === 'kpa') return kpa + ' kPa';
            return (kpa * .1450377).toFixed(1) + ' psi';
        }
        // Format 3 numbers, as DashboardSignal.number writes them: true minus signs, tenths below 100 km to go.
        if (key === 'limit_kmh') return miles ? '—' : Math.round(value) + ' km/h';
        if (key === 'route_km' || key === 'journey_km') {
            const d = miles ? value * .621371192 : value;
            return (key === 'journey_km' || d < 100 ? d.toFixed(1) : String(Math.round(d))) + ' ' + (miles ? 'mi' : 'km');
        }
        if (u === 'deg') return signedWhole(value) + '°';
        if (u === 'g') return signedFixed(value, 2) + ' g';
        if (key === 'cons_now') return signedFixed(miles ? value * 1.609344 : value, 1) + ' ' + (miles ? 'kWh/100 mi' : 'kWh/100 km');
        if (key === 'used_kwh') return value.toFixed(1) + ' kWh';
        if (u === 'km' || u === 'km/h') {
            const distance = miles ? value * .621371192 : value, tenths = ['trip_km','trip_a_km','trip_b_km'].includes(key);
            const shown = tenths && distance < 10000 ? distance.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 })
                : key === 'odo_km' || tenths ? Math.round(distance).toLocaleString('en-US') : String(Math.round(distance));
            return shown + ' ' + (miles ? (u === 'km' ? 'mi' : 'mph') : u);
        }
        if (u === 'kWh/100km') return (miles ? value * 1.609344 : value).toFixed(1) + ' ' + (miles ? 'kWh/100 mi' : 'kWh/100 km');
        if (u === '°') return cardinals[['n','ne','e','se','s','sw','w','nw'][Math.floor(((value % 360 + 360) % 360 + 22.5) / 45) % 8]] + ' ' + Math.round(value) % 360 + '°';
        if (u === '°C') return (value < 0 ? '\u2212' + Math.round(-value) : String(Math.round(value))) + '°C';
        return (key === 'trip_kwh' || key === 'recovered_kwh' ? value.toFixed(1) : String(Math.round(value))) + (u === '%' ? '' : ' ') + u;
    }
    function signedWhole(v) { const n = Math.round(v); return n < 0 ? '\u2212' + (-n) : String(n); }
    function signedFixed(v, n) { return Math.round(v * Math.pow(10, n)) < 0 ? '\u2212' + (-v).toFixed(n) : Math.abs(v).toFixed(n); }
    function sampleValue(key, p) {
        if (p.missing) return null;
        if (p.readings && owned(p.readings, key)) return p.readings[key];
        if (key === 'speed') return p.speed;
        if (key === 'power') return p.power;
        // Like the cluster: no instant consumption or lateral g below 8 km/h, no route while parked.
        if ((key === 'cons_now' || key === 'lat_g') && !(p.speed >= 8)) return null;
        if (['route_km', 'route_min', 'arrive_soc'].includes(key) && p.gear === 'P') return null;
        return signals[key].sample;
    }
    // Sample words and lamp states for the preview; [missing] reads as unknown (a dash, an unlit lamp).
    function sampleText(key, p) {
        if (p.missing) return null;
        if (p.readings && owned(p.readings, key)) return p.readings[key];
        const parked = p.gear === 'P';
        if (key === 'gear') return p.gear;
        if (key === 'drive_mode') return translated('normalMode', 'NORMAL');
        if (key === 'regen_level') return regenWords()[1];
        if (parked && ['eta', 'next_road', 'media_title', 'media_artist'].includes(key)) return null;
        return signals[key].sample;
    }
    function sampleLit(key, p) {
        if (p.missing) return false;
        if (p.readings && owned(p.readings, key)) return !!p.readings[key];
        const parked = p.gear === 'P';
        if (key === 'turn_l' || key === 'turn_r') return p.side === (key === 'turn_l' ? 'left' : 'right');
        if (key === 'door_open') return !!p.doorOpen;
        if (key === 'parking_brake') return parked;
        if (key === 'regen_on') return p.power < -1.5;
        if (['low_beam', 'cruise_on', 'lane_keep', 'route_on', 'media_playing'].includes(key)) return !parked;
        return !!signals[key].sample;
    }
    function cameraPreview(c, bounds, side, scale, dark) {
        const [xx,yy,w,h,round]=bounds.map((n,i)=>i<4?n*scale:n);
        // Illustrated view for arranging the slot. The projector supplies live video on the car.
        c.save();
        c.beginPath();
        if (round) c.arc(xx+w/2,yy+h/2,Math.min(w,h)/2,0,Math.PI*2);
        else c.rect(xx,yy,w,h);
        c.clip();
        c.translate(xx,yy);
        c.save();
        if (side==='left') { c.translate(w,0); c.scale(-1,1); }
        const horizon=h*.37;
        const sky=c.createLinearGradient(0,0,0,horizon);
        sky.addColorStop(0,dark?'#26344c':'#9fb8c8');sky.addColorStop(1,dark?'#667484':'#d3deda');
        rect(c,0,0,w,h,sky);
        const road=c.createLinearGradient(0,horizon,0,h);
        road.addColorStop(0,dark?'#536068':'#8c9d9e');road.addColorStop(1,dark?'#263039':'#58666b');
        rect(c,0,horizon,w,h-horizon,road);
        function band(points,colour) {
            c.fillStyle=colour;c.beginPath();
            points.forEach(([x,y],i)=>i?c.lineTo(x*w,y*h):c.moveTo(x*w,y*h));c.closePath();c.fill();
        }
        band([[0,.29],[.11,.19],[.20,.28],[.35,.23],[.53,.34],[.7,.36],[1,.37],[1,.39],[0,.41]],dark?'#384746':'#738b82');
        band([[0,.34],[.62,.365],[0,.49]],dark?'#829196':'#c9d5d2');
        band([[0,.39],[.62,.367],[0,.43]],dark?'#4c5862':'#89999b');
        for (let i=0;i<4;i++) {
            const z=(i+1)/4, start=z*z*.62, end=Math.max(0,start-(.018+.15*z*z));
            band([[.66-start*.58,.38+start],[.66-end*.58,.38+end],[.66-end*.5,.38+end],[.66-start*.5,.38+start]],dark?'#b8bdbe':'#e0e6df');
        }
        band([[1,.17],[.96,.22],[.9,.48],[.84,1],[1,1]],dark?'#142027':'#536773');
        band([[.98,.24],[.94,.33],[.88,.63],[.87,.69],[.93,.51]],dark?'#6e8797':'#a9bdc6');
        c.restore();
        c.translate(-xx,-yy);
        const chipW=Math.min(w*.72,h*.98), chipH=Math.min(h*.19,w*.14);
        rect(c,xx+(w-chipW)/2,yy+h*.74,chipW,chipH,'rgba(12,22,28,.79)');
        label(c, side==='left'?translated('leftCamera','Left camera'):translated('rightCamera','Right camera'),xx+w/2,yy+h*.74+chipH*.53,chipH*.61,'#f1f5f4','center',550,chipW*.88);
        c.restore();
    }
    // ---- Cluster look (ReviewKit / ReviewInstrument / BoundInstrument / ReviewMusic), drawn in native panel pixels.
    const RAD = Math.PI / 180;
    function hex(v, a) { return [(v >> 16) & 255, (v >> 8) & 255, v & 255, a == null ? 1 : a]; }
    function rgba(col, a) { return [col[0], col[1], col[2], a]; }
    function fade(col, k) { return [col[0], col[1], col[2], col[3] * k]; }
    function mix(a, b, f) { return a.map((v, i) => v + (b[i] - v) * f); }
    function css(col) { return 'rgba(' + Math.round(col[0]) + ',' + Math.round(col[1]) + ',' + Math.round(col[2]) + ',' + (+col[3].toFixed(3)) + ')'; }
    const WHITE = hex(0xffffff);
    function tokens(dark, band) {
        const ink = dark ? [231,242,237] : band ? [18,40,54] : [16,28,24];
        const a = dark ? [.72,.6,.32,.08] : band ? [.88,.8,.5,.12] : [.8,.68,.38,.1];
        return {
            light: !dark,
            T1: dark ? hex(0xE7F2ED) : band ? hex(0x122836) : hex(0x101C18),
            T2: ink.concat(a[0]), T3: ink.concat(a[1]), T4: ink.concat(a[2]), T5: ink.concat(a[3]),
            ACCENT: dark ? hex(0x5DDBB6) : band ? hex(0x0A5A47) : hex(0x06714F),
            WARN: dark ? hex(0xFFB870) : band ? hex(0x7A4100) : hex(0xC26A00),
            TT_RED: dark ? hex(0xFF4438) : hex(0xD12E25), TT_GREEN: dark ? hex(0x3BDB7E) : band ? hex(0x054A27) : hex(0x066B35),
            TT_AMBER: dark ? hex(0xFFB020) : hex(0xB86E00), TT_BLUE: dark ? hex(0x4A90FF) : hex(0x235FD0),
            DANGER: dark ? hex(0xFF8A7E) : hex(0xCF3A2F), BATT_DIV: dark ? [4,8,7,.9] : [240,244,242,.95],
            SOLID_TOP: dark ? [30,41,37,.93] : [255,255,255,.96], SOLID_BOT: dark ? [4,11,9,.95] : [236,241,239,.97],
            DIAL0: dark ? hex(0x16221f) : WHITE, DIAL_RIM: dark ? [255,255,255,.07] : [16,28,24,.1]
        };
    }
    function accentFor(t, tpl, accent) {
        const palette = accent !== 'auto' ? accent : ['brass-mile','motorcourt','laneform'].includes(tpl) ? 'amber'
            : ['nightwater','ion-trio'].includes(tpl) ? 'mint' : ['yawline','longhand','cutline'].includes(tpl) ? 'rose' : 'ice';
        const l = t.light;
        if (palette === 'amber') return hex(l ? 0x7a4f24 : 0xd7a876);
        if (palette === 'mint') return t.ACCENT;
        if (palette === 'rose') return hex(l ? 0x9c3532 : 0xf2817b);
        if (palette === 'indigo') return hex(l ? 0x514cb1 : 0xa4a0ff);
        return hex(l ? 0x1b5a90 : 0x87b9f3);
    }
    const caps = s => String(s).toLocaleUpperCase();
    // Drawing kit in local native coordinates; [ts] is the cluster type scale.
    function kit(c, w, h, t, ts, compact) {
        const K = { c, w, h, t, ts, compact: !!compact };
        function font(size, weight) { c.font = (weight || 500) + ' ' + Math.max(1, size) + 'px system-ui, sans-serif'; }
        function track(px) { if ('letterSpacing' in c) c.letterSpacing = px + 'px'; }
        K.txt = (s, x, y, size, ink, align, weight, max, o) => {
            s = s == null ? '' : String(s);
            max = max == null ? w * .96 : max;
            if (!s || size <= 0 || max <= 0) return;
            const tr = o && o.track || 0;
            let k = size * ts;
            font(k, weight); track(k * tr);
            const width = c.measureText(s).width;
            if (width > max) { k = k * max / width; font(k, weight); track(k * tr); }
            c.textAlign = align || 'center'; c.textBaseline = 'alphabetic';
            if (o && o.overRoad) {
                const surround = rgba(t.light ? t.SOLID_TOP : t.SOLID_BOT, 1);
                c.save(); c.lineJoin = 'round'; c.lineWidth = Math.max(2, Math.min(7, k * .058)); c.strokeStyle = css(surround);
                c.shadowColor = css(rgba(surround, .86)); c.shadowBlur = c.lineWidth * .8; c.strokeText(s, x, y); c.restore();
            }
            c.fillStyle = css(ink); c.fillText(s, x, y);
            track(0);
        };
        K.cap = (s, x, y, size, ink, align, max) => K.txt(s, x, y, size, ink || t.T3, align || 'left', 600, max, { track: .12 });
        // Value with its unit at .42 em, fitted together; a missing value drops the unit.
        K.vu = (v, u, x, y, size, align, max, vInk, uInk, weight) => {
            v = String(v);
            if (!v || size <= 0 || max <= 0) return 0;
            const unitOn = !!u && v !== '—';
            let k = size * ts;
            font(k, weight || 600); const vw = c.measureText(v).width;
            font(k * .42, 500); const uw = unitOn ? c.measureText(u).width : 0;
            const gap = unitOn ? k * .12 : 0, total = vw + gap + uw, f = total > max ? max / total : 1;
            k *= f;
            const left = align === 'left' ? x : align === 'right' ? x - total * f : x - total * f / 2;
            c.textAlign = 'left'; c.textBaseline = 'alphabetic';
            font(k, weight || 600); c.fillStyle = css(vInk || t.T1); c.fillText(v, left, y);
            if (unitOn) { font(k * .42, 500); c.fillStyle = css(uInk || t.T2); c.fillText(u, left + (vw + gap) * f, y); }
            return total * f;
        };
        K.round = (l, top, r, b, k) => {
            k = Math.max(0, Math.min(k || 0, (r - l) / 2, (b - top) / 2));
            c.beginPath();
            c.moveTo(l + k, top); c.arcTo(r, top, r, b, k); c.arcTo(r, b, l, b, k); c.arcTo(l, b, l, top, k); c.arcTo(l, top, r, top, k); c.closePath();
        };
        K.solid = (l, top, r, b, col, k) => { if (r <= l || b <= top) return; K.round(l, top, r, b, k); c.fillStyle = css(col); c.fill(); };
        K.line = (x, y, xx, yy, width, col, cap) => {
            c.lineCap = cap || 'butt'; c.lineWidth = width; c.strokeStyle = css(col);
            c.beginPath(); c.moveTo(x, y); c.lineTo(xx, yy); c.stroke(); c.lineCap = 'butt';
        };
        K.arc = (x, y, r, start, span, width, col, cap) => {
            if (r <= 0 || !span) return;
            c.lineCap = cap || 'butt'; c.lineWidth = width; c.strokeStyle = typeof col === 'string' ? col : css(col);
            c.beginPath(); c.arc(x, y, r, start * RAD, (start + span) * RAD, span < 0); c.stroke(); c.lineCap = 'butt';
        };
        K.disc = (x, y, r, col) => { c.fillStyle = css(col); c.beginPath(); c.arc(x, y, Math.max(0, r), 0, Math.PI * 2); c.fill(); };
        K.glow = (x, y, r, start, span, width, col, k, cap) => {
            if (!span) return;
            if (!t.light) { K.arc(x, y, r, start, span, width * 3.4, rgba(col, .07 * k), cap); K.arc(x, y, r, start, span, width * 2, rgba(col, .16 * k), cap); }
            K.arc(x, y, r, start, span, width, col, cap);
        };
        K.capsule = (l, top, r, b, frac, col) => {
            const k = (b - top) / 2;
            K.solid(l, top, r, b, t.T5, k);
            if (Number.isFinite(frac) && frac > 0) K.solid(l, top, Math.max(l + (r - l) * Math.min(1, frac), l + 2 * k), b, col, k);
        };
        K.spot = (x, y, radius, col, alpha) => {
            if (radius <= 0) return;
            const g = c.createRadialGradient(x, y, 0, x, y, radius);
            g.addColorStop(0, css(rgba(col, alpha))); g.addColorStop(1, css(rgba(col, 0)));
            c.fillStyle = g; c.beginPath(); c.arc(x, y, radius, 0, Math.PI * 2); c.fill();
        };
        K.needleLine = (x, y, a, r0, r1, width, col) => {
            const dx = Math.cos(a), dy = Math.sin(a);
            if (!t.light) K.line(x + dx * r0, y + dy * r0, x + dx * r1, y + dy * r1, width * 3.2, rgba(col, .22), 'round');
            K.line(x + dx * r0, y + dy * r0, x + dx * r1, y + dy * r1, width, col, 'round');
        };
        K.taper = (x, y, a, tail, tip, width, col) => {
            if (!t.light) K.line(x - Math.cos(a) * tail, y - Math.sin(a) * tail, x + Math.cos(a) * tip, y + Math.sin(a) * tip, width * 3.2, rgba(col, .22), 'round');
            c.save(); c.translate(x, y); c.rotate(a);
            c.beginPath(); c.moveTo(-tail, -width * .7); c.lineTo(tip, -width * .22); c.lineTo(tip, width * .22); c.lineTo(-tail, width * .7); c.closePath();
            c.fillStyle = css(col); c.fill(); c.restore();
        };
        // Glass card: vertical fill, a fading top highlight and a hairline ring.
        K.surface = (l, top, r, b, radius) => {
            if (r - l < 2 || b - top < 2) return;
            const k = Math.min(radius, (r - l) / 2, (b - top) / 2);
            const fill = c.createLinearGradient(0, top, 0, b);
            fill.addColorStop(0, css(t.light ? [255,255,255,.94] : [28,40,48,.82])); fill.addColorStop(1, css(t.light ? [238,242,244,.96] : [7,12,16,.9]));
            K.round(l, top, r, b, k); c.fillStyle = fill; c.fill();
            K.round(l + .6, top + .6, r - .6, b - .6, k); c.lineWidth = 1.2; c.strokeStyle = css(t.light ? [16,32,28,.10] : [255,255,255,.07]); c.stroke();
            const glint = t.light ? [255,255,255,1] : [255,255,255,.16], hi = c.createLinearGradient(0, top, 0, top + Math.min(60, (b - top) * .5));
            hi.addColorStop(0, css(glint)); hi.addColorStop(1, css(rgba(glint, 0)));
            K.round(l + 1.2, top + 1.2, r - 1.2, b - 1.2, k); c.strokeStyle = hi; c.stroke();
        };
        // Machined bezel: a sweep of light around the rim, warm for the brass face.
        K.bezel = (x, y, r, width, warm) => {
            if (r <= 4) return;
            const stops = warm && t.light ? [0x9c7a55,0xf3e2c6,0x8a6a48,0xe6cfa8,0x9c7a55] : warm ? [0x4a3627,0xd6a878,0x3a2a1f,0xa77f5a,0x4a3627]
                : t.light ? [0xa9b4bc,0xfbfdff,0x9aa6af,0xe3e9ee,0xa9b4bc] : [0x1d2731,0x7d8c98,0x141b22,0x56636e,0x1d2731];
            const at = [0, .18, .5, .7, 1];
            let g;
            if (c.createConicGradient) g = c.createConicGradient(0, x, y);
            else g = c.createLinearGradient(x - r, y - r, x + r, y + r);
            stops.forEach((s, i) => g.addColorStop(at[i], css(hex(s))));
            c.lineWidth = width; c.strokeStyle = g; c.beginPath(); c.arc(x, y, r - width / 2, 0, Math.PI * 2); c.stroke();
            const inner = Math.max(1, width * .28);
            c.lineWidth = inner; c.strokeStyle = css(t.light ? [12,26,34,.14] : [0,0,0,.55]);
            c.beginPath(); c.arc(x, y, r - width - inner / 2, 0, Math.PI * 2); c.stroke();
        };
        return K;
    }
    function fixed(v, n) { return Number.isFinite(v) ? v.toFixed(n) : '—'; }
    // ---- Additions of the enriched Originals (ReviewEnergy / ReviewStatus / ReviewInstrument).
    function measured(c, s, size, weight, track) {
        c.font = (weight || 500) + ' ' + Math.max(1, size) + 'px system-ui, sans-serif';
        if ('letterSpacing' in c) c.letterSpacing = (track ? size * track : 0) + 'px';
        const m = c.measureText(String(s));
        return m && Number.isFinite(m.width) ? m.width : String(s).length * size * .55;
    }
    function ink(c, s, x, y, size, weight, track, col) {
        measured(c, s, size, weight, track);
        c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.fillStyle = css(col); c.fillText(String(s), x, y);
        if ('letterSpacing' in c) c.letterSpacing = '0px';
    }
    const regenWords = () => [translated('regenStandard', 'Standard'), translated('regenHigh', 'High'), translated('regenMax', 'Max')];
    // The car's regen setting: optional caption, the level word and three pips filled to the level; mint while regenerating.
    // The legible floor of the Originals' secondary text (ReviewType): reading, caption, unit, regen word.
    const floor = compact => ({ value: compact ? 19 : 23, caption: compact ? 14.5 : 15, unit: compact ? 16 : 17.5, regen: compact ? 17.5 : 20 });
    function regenWidth(K, S, size, o) {
        const { c, ts } = K, opt = o || {}, style = opt.style || 'capsule', fl = floor(K.compact), k = Math.max(size, fl.regen) * ts, gap = k * .34;
        const cap = opt.caption === undefined ? caps(translated('regen', 'Regen')) : opt.caption;
        const capK = Math.max(k * (opt.captionEm || .74), fl.caption * ts), capWeight = opt.captionWeight || 600, capTrack = opt.captionTrack === undefined ? .12 : opt.captionTrack;
        const pipW = k * (style === 'block' ? .42 : style === 'dot' ? .36 : .56), pipH = style === 'capsule' ? Math.max(4, k * .24) : style === 'dot' ? pipW : Math.max(4, k * .38);
        const pipGap = Math.max(3, k * .17), cw = cap ? measured(c, cap, capK, capWeight, capTrack) : 0, ww = measured(c, regenWords()[Math.max(0, S.regenLevel)], k, 600, 0);
        return { k, gap, cap, capK, capWeight, capTrack, pipW, pipH, pipGap, cw, ww, style,
            total: (cap ? cw + gap : 0) + ww + (opt.pips !== false ? gap + 3 * pipW + 2 * pipGap : 0) };
    }
    // The car's regen setting: optional caption, the level word and three pips; unset pips outlined, mint while regenerating.
    function regenRow(K, S, x, y, align, maxW, size, o) {
        if (!(S.regenLevel >= 0) || maxW <= 0) return;
        const { c, t } = K, opt = o || {}, m = regenWidth(K, S, size, opt);
        const f = m.total > maxW ? maxW / m.total : 1, drawn = m.total * f;
        const left = align === 'center' ? x - drawn / 2 : align === 'right' ? x - drawn : x;
        if (opt.backing) {
            const pad = m.k * .55, top = y - m.k * .95, bottom = y + m.k * .38;
            K.solid(left - pad, top, left + drawn + pad, bottom, t.light ? [255,255,255,.74] : [3,8,12,.56], (bottom - top) / 2);
        }
        c.save(); c.translate(left, y); c.scale(f, f);
        let cx = 0;
        if (m.cap) { ink(c, m.cap, cx, 0, m.capK, m.capWeight, m.capTrack, opt.captionInk || t.T3); cx += m.cw + m.gap; }
        ink(c, regenWords()[S.regenLevel], cx, 0, m.k, 600, 0, S.regen ? t.ACCENT : (opt.idleInk || t.T1)); cx += m.ww + m.gap;
        if (opt.pips !== false) regenPips(K, S, cx, -m.k * .36, m.pipW, m.pipH, m.pipGap, m.style, Math.max(1.3, m.k * .075));
        c.restore();
    }
    function regenPips(K, S, x, cy, pipW, pipH, gap, style, stroke) {
        const { c, t } = K;
        for (let i = 0; i < 3; i++) {
            const lit = i <= S.regenLevel, inset = lit ? 0 : stroke / 2, l = x + i * (pipW + gap) + inset, r = x + i * (pipW + gap) + pipW - inset;
            const top = cy - pipH / 2 + inset, bottom = cy + pipH / 2 - inset, col = !lit ? t.T3 : S.regen ? t.ACCENT : t.T2;
            c.beginPath();
            if (style === 'dot') c.arc((l + r) / 2, cy, (r - l) / 2, 0, Math.PI * 2);
            else K.round(l, top, r, bottom, style === 'block' ? 1.5 : (bottom - top) / 2);
            if (lit) { c.fillStyle = css(col); c.fill(); } else { c.lineWidth = stroke; c.strokeStyle = css(col); c.stroke(); }
        }
    }
    // Efficiency bands of the Horizon trip: Wh/km over a 300 Wh/km bar.
    function tripBand(wh) { return !(wh > 0) ? 0 : wh <= 130 ? 1 : wh <= 170 ? 2 : wh <= 220 ? 3 : 4; }
    function bandWord(b) {
        return [translated('effMeasuring', 'Measuring'), translated('effEfficient', 'Efficient'), translated('effNormal', 'Normal'),
            translated('effHeavy', 'Heavy'), translated('effVeryHeavy', 'Very heavy')][b];
    }
    function bandInk(t, b) { return [t.T3, t.TT_GREEN, t.ACCENT, t.light ? hex(0x8f4f00) : t.WARN, t.light ? hex(0xa8261c) : t.DANGER][b]; }
    function bandFill(t, b) { return [t.T4, t.TT_GREEN, t.ACCENT, t.WARN, t.DANGER][b]; }
    // ECO and NORMAL read neutral; Sport alone warms to amber, darkened by day.
    function modeInk(t, S, neutral) { return /sport/i.test(S.modeRaw || '') ? (t.light ? hex(0x8f4f00) : t.WARN) : neutral; }
    function whole(v) { return Number.isFinite(v) ? String(Math.round(v)) : '—'; }
    function signedKw(v) { if (!Number.isFinite(v)) return '—'; const n = Math.round(v); return n > 0 ? '+' + n : n < 0 ? '−' + (-n) : '0'; }
    // Sample cluster state for the editor; [missing] mirrors readings the car has not delivered.
    function sampleState(p) {
        const miles = p.units && p.units.distance === 'mi', none = p.missing, parked = p.gear === 'P';
        const dist = km => miles ? km * .621371192 : km;
        const speed = none ? NaN : p.speed;
        return {
            miles, kw: none ? NaN : p.power, speed: none ? NaN : dist(speed), speedUnit: miles ? 'mph' : 'km/h', distUnit: miles ? 'mi' : 'km',
            consUnit: miles ? 'kWh/100 mi' : 'kWh/100 km', cons: v => miles ? v * 1.609344 : v,
            soc: none ? NaN : 74, range: none ? NaN : dist(371), carRange: none ? NaN : dist(390), consNow: none ? NaN : (parked ? NaN : 14.2), consAvg: none ? NaN : 15.1,
            recovered: none ? NaN : .6, latG: none ? NaN : .10, lonG: none ? NaN : (parked ? 0 : .15), outside: none ? NaN : 21,
            mode: none ? '' : translated('normalMode', 'NORMAL'), gear: none ? ' ' : p.gear, dist,
            regenLevel: none ? -1 : 1, regen: !none && p.power < -1.5, tripA: none ? NaN : dist(17.2), tripB: none ? NaN : dist(1284.6),
            odo: none ? NaN : dist(7549), cabin: none ? NaN : 22, heading: none || parked ? NaN : 47, clock: none ? '' : '16:24'
        };
    }
    // The figure size the table's grid search reaches for [n] cells in a box.
    function gridSize(n, w, h) {
        let bestSize = 0;
        for (let cols = 1; cols <= n; cols++) {
            const bands = Math.ceil(n / cols), cw = w / cols, ch = h / bands;
            const size = cols === 1 && cw > ch * 4.2 ? Math.min(ch * .6, cw * .09) : Math.min(ch * .4, cw * .19);
            if (size > bestSize * 1.04) bestSize = size;
        }
        return Math.min(bestSize, 72);
    }
    // ---- The trip as the cluster draws it (ReviewTripDetail / ReviewTripCells). Sample: 17.2 km, 29 min, 137 Wh/km,
    // INR 27.45, 4.3 kWh, score 78, 37 / 65 km/h, 78→74 % (the trip used 4 %).
    function vuWidth(c, v, u, size, unit) { return measured(c, v, size, 600, 0) + (u ? size * .12 + measured(c, u, unit || size * .42, 500, .01) : 0); }
    function vuInk(c, v, u, x, y, size, vInk, uInk, unit) {
        ink(c, v, x, y, size, 600, 0, vInk);
        if (u) ink(c, u, x + measured(c, v, size, 600, 0) + size * .12, y, unit || size * .42, 500, .01, uInk);
    }
    // One baseline: a left group and a right group that shrink together when they do not fit.
    function fitRow(c, y, w, lw, rw, gap, left, right) {
        const total = lw + (lw && rw ? gap : 0) + rw, f = total > w ? w / total : 1;
        c.save(); c.translate(0, y); c.scale(f, f);
        left(); right(w / f - rw);
        c.restore();
    }
    function tripSample(S, p) {
        const live = p.gear !== 'P', money = formatReading('trip_cost', 27.45, p);
        return {
            live, heading: caps(live ? translated('thisTrip', 'This trip') : translated('lastTrip', 'Last trip')),
            band: tripBand(137), eff: S.cons(13.7).toFixed(1), dist: S.dist(17.2).toFixed(1), minutes: '29',
            cost: money === '—' ? null : (live ? '≈' : '') + money, energy: '4.3 kWh', used: '−4%', score: '78',
            speeds: translated('avgTop', 'Avg {avg} · Top {top} {unit}', { avg: whole(S.dist(37)), top: whole(S.dist(65)), unit: S.speedUnit })
        };
    }
    const joined = parts => parts.filter(Boolean).join(' · ');
    // Full (4 lines), short (3) or narrow (heading above the consumption); 0 when the box needs the cells.
    function tripForm(K, p) {
        const { w, h, ts } = K, cap = (p.compact ? 1 : 1.15) * ts;
        if (w < 380) { const u = Math.min(cap, w / 280, h / 151); return u >= .9 && w >= 240 ? [3, u] : [0, u]; }
        let u = Math.min(cap, w / 430, h / 133);
        if (u >= .95) return [1, u];
        u = Math.min(cap, w / 430, h / 99);
        return u >= .9 ? [2, u] : [0, u];
    }
    function tripStack(K, S, p, form, u) {
        const { c, w, t, ts } = K, fl = floor(p.compact), T = tripSample(S, p);
        const lbl = Math.max(18 * u, fl.caption * ts), big = 38 * u, fig = 28 * u, small = Math.max(23 * u, (p.compact ? 19 : 22) * ts);
        const unit = fl.unit * ts, barH = Math.max(6, 10 * u), gapX = 20 * u, word = caps(bandWord(T.band));
        let base1, base2, barTop, base3, base4;
        if (form === 3) { base1 = lbl; base2 = base1 + 8 * u + .9 * big; barTop = base2 + .2 * big + 6 * u; base3 = barTop + barH + 8 * u + small; base4 = base3 + .3 * small + small; }
        else { base1 = Math.max(lbl, .9 * big); base2 = base1; barTop = base1 + Math.max(.2 * lbl, .1 * big) + 10 * u; base3 = barTop + barH + 10 * u + Math.max(.9 * fig, small); base4 = base3 + Math.max(.1 * fig, .25 * small) + 4 * u + small; }
        const headW = measured(c, T.heading + ' · ', lbl, 600, .1), wordW = measured(c, word, lbl, 600, .1), scoreW = measured(c, T.score, lbl, 600, 0) + lbl * .7;
        const groupW = headW + wordW + lbl * .45 + scoreW, effW = vuWidth(c, T.eff, S.consUnit, big, Math.max(big * .42, unit));
        const heading = () => {
            ink(c, T.heading + ' · ', 0, 0, lbl, 600, .1, t.T3); ink(c, word, headW, 0, lbl, 600, .1, bandInk(t, T.band));
            const bx = headW + wordW + lbl * .45;
            K.round(bx + .65, -lbl * .92, bx + scoreW - .65, lbl * .26, lbl * .59); c.lineWidth = 1.3; c.strokeStyle = css(t.T4); c.stroke();
            ink(c, T.score, bx + lbl * .35, 0, lbl, 600, 0, t.T2);
        };
        if (form === 3) {
            fitRow(c, base1, w, groupW, 0, 0, heading, () => {});
            fitRow(c, base2, w, effW, 0, 0, () => vuInk(c, T.eff, S.consUnit, 0, 0, big, t.T1, t.T2, Math.max(big * .42, unit)), () => {});
        } else {
            const room = Math.max(1, w - effW - gapX), f = Math.min(1, room / groupW);
            c.save(); c.translate(0, base1); c.scale(f, f); heading(); c.restore();
            vuInk(c, T.eff, S.consUnit, w - effW, base1, big, t.T1, t.T2, Math.max(big * .42, unit));
        }
        const k = barH / 2;
        K.solid(0, barTop, w, barTop + barH, t.T5, k);
        K.solid(0, barTop, Math.max(2 * k, w * Math.min(1, 137 / 300)), barTop + barH, bandFill(t, T.band), k);
        for (const f of [130 / 300, 170 / 300, 220 / 300]) K.solid(w * f - 1.5, barTop, w * f + 1.5, barTop + barH, t.BATT_DIV);
        const figV = p.tripMeters ? T.minutes : T.dist, figU = p.tripMeters ? 'min' : S.distUnit, figUnit = Math.max(fig * .42, unit);
        const rest = p.tripMeters ? null : T.minutes + ' min';
        const line = (y, text) => fitRow(c, y, w, vuWidth(c, figV, figU, fig, figUnit), measured(c, text, small, 500, 0), gapX,
            () => vuInk(c, figV, figU, 0, 0, fig, t.T1, t.T2, figUnit), x => ink(c, text, x, 0, small, 500, 0, t.T1));
        const left = (y, text) => fitRow(c, y, w, measured(c, text, small, 500, 0), 0, 0, () => ink(c, text, 0, 0, small, 500, 0, t.T1), () => {});
        if (form === 3) {
            left(base3, joined([p.tripMeters ? null : T.dist + ' ' + S.distUnit, T.minutes + ' min', T.cost]));
            left(base4, joined([T.energy, T.used, T.speeds]));
        } else if (form === 2) line(base3, joined([rest, T.energy, T.cost, T.used]));
        else { line(base3, joined([rest, T.speeds])); left(base4, joined([T.energy, T.cost, T.used])); }
    }
    // Content-sized cells, at most five, each a tracked caption over its reading at the legible floor.
    function tripCells(K, S, p) {
        const { c, w, h, t, ts } = K, fl = floor(p.compact), T = tripSample(S, p), lab = fl.caption * ts, unit = fl.unit * ts;
        const rows = h >= (lab * 1.25 + fl.value * ts * 1.02) * 2.15 ? 2 : 1;
        const num = Math.max(fl.value * ts, Math.min((h / rows * .86 - lab * 1.25) / 1.02, 28 * ts));
        const cells = [];
        if (!p.tripMeters) cells.push([T.heading, '', T.dist, S.distUnit, 0]);
        cells.push([caps(translated('tripTimeCaption', 'Time')), '', T.minutes, 'min', 0]);
        cells.push([caps(translated('tripAvgShort', 'Trip avg')) + ' · ', caps(bandWord(T.band)), T.eff, S.consUnit, T.band]);
        if (T.cost) cells.push([caps(translated('cost', 'Cost')), '', T.cost, '', 0]);
        cells.push([caps(signals.trip_kwh.label), '', '4.3', 'kWh', 0], [caps(translated('scoreShort', 'Score')), '', T.score, '', 0],
            [caps(translated('battery', 'Battery')), '', T.used, '', 0], [caps(translated('average', 'Average')), '', whole(S.dist(37)), S.speedUnit, 0]);
        const widths = cells.map(([a, b, v, u]) => Math.max(measured(c, a, lab, 600, .08) + (b ? measured(c, b, lab, 600, .08) : 0), vuWidth(c, v, u, num, unit)));
        const perRow = n => rows === 2 && n > 2 ? Math.ceil(n / 2) : n;
        const widest = n => { let most = 0; for (let from = 0; from < n; from += perRow(n)) { const part = widths.slice(from, Math.min(n, from + perRow(n))); most = Math.max(most, part.reduce((x, y) => x + y, 0) + 24 * (part.length - 1)); } return most; };
        let n = Math.min(cells.length, 5);
        while (n > 1 && widest(n) > w) n--;
        const scale = Math.min(1, w / Math.max(1, widest(n))), k = perRow(n), bandsN = Math.ceil(n / k), rowH = h / bandsN, block = lab * 1.25 + num * 1.02;
        c.save(); c.scale(scale, scale);
        for (let r = 0, from = 0; from < n; r++, from += k) {
            const take = Math.min(k, n - from), sum = widths.slice(from, from + take).reduce((x, y) => x + y, 0);
            const gap = take > 1 ? Math.min((w / scale - sum) / (take - 1), 72) : 0, y0 = r * rowH + (rowH - block) / 2;
            let x = 0;
            for (let i = from; i < from + take; i++) {
                const [a, b, v, u, tone] = cells[i];
                if (i > from) rect(c, x - gap / 2 - .5, y0 + lab * .1, 1, lab * 1.15 + num * .96, css(t.T5));
                ink(c, a, x, y0 + lab, lab, 600, .08, t.T3);
                if (b) ink(c, b, x + measured(c, a, lab, 600, .08), y0 + lab, lab, 600, .08, bandInk(t, tone));
                vuInk(c, v, u, x, y0 + lab * 1.25 + num * .86, num, t.T1, t.T2, unit);
                x += widths[i] + gap;
            }
        }
        c.restore();
    }
    function tripFace(K, S, p) {
        if (p.missing) return;
        const [form, u] = tripForm(K, p);
        if (form) tripStack(K, S, p, form, Math.max(u, .5)); else tripCells(K, S, p);
    }
    // Pick the grid whose figures come out largest for this box.
    function table(K, rows) {
        const { w, h, t } = K, n = rows.length;
        if (!n) return;
        let best = 1, bestSize = 0;
        for (let cols = 1; cols <= n; cols++) {
            const bands = Math.ceil(n / cols), cw = w / cols, ch = h / bands;
            const size = cols === 1 && cw > ch * 4.2 ? Math.min(ch * .6, cw * .09) : Math.min(ch * .4, cw * .19);
            if (size > bestSize * 1.04) { best = cols; bestSize = size; }
        }
        const cols = best, bands = Math.ceil(n / cols), cw = w / cols, ch = h / bands, oneLine = cols === 1 && cw > ch * 4.2;
        const numberSize = Math.min(bestSize, 72), gutter = cols > 1 ? Math.min(16, cw * .07) : 0;
        rows.forEach(([label, value, unit, tone], i) => {
            const capInk = tone ? bandInk(t, tone) : t.T3;
            const col = i % cols, band = Math.floor(i / cols);
            const left = col * cw + (col > 0 ? gutter : 0), top = band * ch, cell = cw - (col > 0 ? gutter : 0) - (col < cols - 1 ? gutter : 0);
            if (col > 0) K.line(col * cw, top + ch * .18, col * cw, top + ch * .86, 1, t.T5);
            if (oneLine) {
                const y = top + ch * .5 + numberSize * .36;
                K.cap(label, left, y, numberSize * .5, capInk, 'left', cell * .46);
                K.vu(value, unit, left + cell, y, numberSize, 'right', cell * .52);
                if (band > 0) K.line(left, top, left + cell, top, 1, t.T5);
            } else {
                const labelSize = Math.max(10, numberSize * .44), block = labelSize * 1.25 + numberSize * 1.02, y0 = top + (ch - block) / 2;
                K.cap(label, left, y0 + labelSize, labelSize, capInk, 'left', cell);
                K.vu(value, unit, left, y0 + labelSize * 1.25 + numberSize * .86, numberSize, 'left', cell);
            }
        });
    }
    function detail(K, row, x, y, size, max, align) {
        const { t, c } = K;
        if (!row[1]) { K.txt(row[0], x, y, size, t.T2, align, 500, max); return; }
        c.font = '500 ' + size * K.ts + 'px system-ui, sans-serif';
        const lw = Math.min(c.measureText(row[0]).width + size * .35, max * .5);
        if (align === 'right') {
            const vw = K.vu(row[1], row[2], x, y, size, 'right', max - lw);
            K.txt(row[0], x - vw - size * .35, y, size, t.T3, 'right', 500, lw);
        } else {
            K.txt(row[0], x, y, size, t.T3, 'left', 500, max * .45);
            K.vu(row[1], row[2], x + Math.min(lw, max * .45), y, size, 'left', max - Math.min(lw, max * .45));
        }
    }
    function rangeFace(K, S, accent) {
        const { w, h, t } = K, amount = S.soc / 100, low = Number.isFinite(amount) && amount < .15;
        const warn = t.light ? hex(0x8f4f00) : t.WARN, fillCol = low ? warn : accent;
        const value = whole(S.range), unit = S.distUnit, hint = Number.isFinite(S.soc) ? whole(S.soc) + '%' : '';
        const rows = Number.isFinite(S.carRange) ? [[translated('carEstimateValue', 'Car estimate {value}', { value: whole(S.carRange) + ' ' + unit }), '', '']] : [];
        const wide = w > h * 2.2, labelSize = Math.max(floor(K.compact).caption, Math.min(h * (wide ? .15 : .085), w * .06));
        if (wide) {
            const valueSize = Math.min(h * .44, w * .15);
            K.cap(caps(kinds.range), 0, h * .2, labelSize);
            K.vu(value, unit, 0, h * .64, valueSize, 'left', w * .56);
            K.txt(hint, w, h * .64, Math.max(valueSize * .56, floor(K.compact).value), low ? warn : t.T1, 'right', 600, w * .3);
            if (rows.length) detail(K, rows[0], w, h * .2, labelSize * 1.05, w * .44, 'right');
            K.capsule(0, h * .8, w, h * .8 + Math.min(10, Math.max(4, h * .07)), amount, fillCol);
            return;
        }
        const valueSize = Math.min(h * .26, w * .22);
        K.cap(caps(kinds.range), 0, h * .13, labelSize);
        K.txt(hint, w, h * .13 + labelSize * .1, labelSize * 1.35, low ? warn : t.T1, 'right', 600, w * .4);
        K.vu(value, unit, 0, h * .42, valueSize, 'left', w);
        K.capsule(0, h * .52, w, h * .52 + Math.min(12, Math.max(4, h * .035)), amount, fillCol);
        rows.slice(0, 2).forEach((row, i) => detail(K, row, 0, h * (.72 + .17 * i), Math.min(labelSize * 1.3, h * .11), w, 'left'));
    }
    function rangeRing(K, S, accent) {
        const { w, h, t } = K, r = Math.min(w, h) * .46, x = w / 2, y = h / 2, amount = S.soc / 100;
        const low = Number.isFinite(amount) && amount < .15, fillCol = low ? (t.light ? hex(0x8f4f00) : t.WARN) : accent;
        K.arc(x, y, r, 128, 284, r * .05, t.T5, 'round');
        if (Number.isFinite(amount) && amount > 0) K.glow(x, y, r, 128, 284 * Math.min(1, amount), r * .052, fillCol, .8, 'round');
        for (let i = 0; i <= 10; i++) {
            const a = (128 + 28.4 * i) * RAD, inner = i % 5 === 0 ? .8 : .83;
            K.line(x + r * .86 * Math.cos(a), y + r * .86 * Math.sin(a), x + r * inner * Math.cos(a), y + r * inner * Math.sin(a), i % 5 === 0 ? 2 : 1.2, t.T4);
        }
        K.cap(translated('battery', 'Battery'), x, h * .31, h * .07, t.T3, 'center', r * 1.2);
        K.txt(Number.isFinite(S.soc) ? whole(S.soc) + '%' : '—', x, h * .6, h * .22, t.T1, 'center', 600, r * 1.3);
        K.vu(whole(S.range), S.distUnit, x, h * .74, h * .1, 'center', r * 1.2, t.T2, t.T3, 500);
    }
    function gearFace(K, S, accent) {
        const { w, h, t } = K, index = 'PRND'.indexOf(S.gear), hint = S.mode;
        if (w >= h * 2.1 && index >= 0) {
            const modeOn = !!hint && h >= 64, rowH = modeOn ? h * .7 : h, size = Math.min(rowH * .62, w * .11);
            const cell = Math.min(w / 4.6, size * 2.1), x0 = (w - cell * 4) / 2 + cell / 2, base = rowH * .5 + size * .36;
            for (let i = 0; i < 4; i++) {
                const cx = x0 + i * cell;
                if (i === index) {
                    const pw = Math.min(cell * .86, size * 1.5), ph = size * 1.32, mid = base - size * .36;
                    K.solid(cx - pw / 2, mid - ph / 2, cx + pw / 2, mid + ph / 2, rgba(accent, t.light ? .14 : .22), ph * .3);
                    K.round(cx - pw / 2, mid - ph / 2, cx + pw / 2, mid + ph / 2, ph * .3); K.c.lineWidth = 1.5; K.c.strokeStyle = css(rgba(accent, .7)); K.c.stroke();
                }
                K.txt('PRND'[i], cx, base, size, i === index ? t.T1 : t.T4, 'center', i === index ? 700 : 600);
            }
            if (modeOn) {
                const size = Math.min(h * .17, 20);
                if (S.regenHost === 'gear' && S.regenLevel >= 0) {
                    const mw = measured(K.c, hint, size * K.ts, 600, .12), gap = size * 1.4, m = regenWidth(K, S, 0, { style: 'block' });
                    const left = w * .5 - Math.min(mw + gap + m.total, w) / 2;
                    K.cap(hint, left, h * .93, size, modeInk(t, S, t.T2), 'left', w);
                    regenRow(K, S, left + mw + gap, h * .93, 'left', Math.max(1, w - left - mw - gap), 0, { style: 'block' });
                } else K.cap(hint, w * .5, h * .93, size, modeInk(t, S, t.T2), 'center');
            }
            return;
        }
        const modeOn = !!hint;
        K.txt(S.gear === ' ' ? '—' : S.gear, w * .5, modeOn ? h * .66 : h * .78, modeOn ? h * .66 : h * .8, t.T1, 'center', 600);
        if (modeOn) K.cap(hint, w * .5, h * .93, Math.min(h * .17, w * .12), modeInk(t, S, t.T2), 'center');
    }
    function turnIcon(K, x, y, size, col) {
        const c = K.c;
        c.save(); c.translate(x, y); c.scale(size / 100, size / 100);
        c.strokeStyle = css(col); c.fillStyle = css(col); c.lineWidth = 11; c.lineCap = 'round'; c.lineJoin = 'round';
        c.beginPath(); c.moveTo(38, 92); c.lineTo(38, 52); c.quadraticCurveTo(38, 36, 54, 36); c.lineTo(66, 36); c.stroke();
        c.beginPath(); c.moveTo(64, 16); c.lineTo(88, 36); c.lineTo(64, 56); c.closePath(); c.fill();
        c.restore();
    }
    function navFace(K, S, p, accent) {
        const { w, h, t, c } = K, stacked = h > w * .8;
        // Without a route (parked here) the cluster keeps a quiet placeholder: muted tile, caption only.
        const idle = !!p.parked, ink = idle ? t.T4 : accent;
        const tile = stacked ? Math.min(h * .4, w * .6) : Math.min(h * .82, w * .26);
        const tx = stacked ? (w - tile) / 2 : 0, ty = stacked ? 0 : (h - tile) / 2;
        K.solid(tx, ty, tx + tile, ty + tile, rgba(ink, t.light ? .1 : .16), tile * .24);
        K.round(tx + .65, ty + .65, tx + tile - .65, ty + tile - .65, tile * .24); c.lineWidth = 1.3; c.strokeStyle = css(rgba(ink, t.light ? .4 : .32)); c.stroke();
        const icon = tile * .7;
        if (idle) {
            c.save(); c.strokeStyle = css(ink); c.lineWidth = icon * .11; c.lineCap = 'round'; c.lineJoin = 'round';
            const x = tx + tile / 2, y0 = ty + (tile - icon) / 2;
            c.beginPath(); c.moveTo(x, y0 + icon * .9); c.lineTo(x, y0 + icon * .12); c.moveTo(x - icon * .25, y0 + icon * .37); c.lineTo(x, y0 + icon * .12); c.lineTo(x + icon * .25, y0 + icon * .37); c.stroke(); c.restore();
            const caption = translated('noRoute', 'No route');
            if (stacked) K.txt(caption, w * .5, tile + h * .3, Math.min(h * .12, w * .11), t.T3, 'center', 500, w);
            else { const x = tile + Math.min(18, w * .035); K.txt(caption, x, h * .5, Math.min(h * .24, 30), t.T3, 'left', 500, Math.max(1, w - x)); }
            return;
        }
        turnIcon(K, tx + (tile - icon) / 2, ty + (tile - icon) / 2, icon, accent);
        const miles = S.miles, value = p.missing ? '—' : miles ? '262' : '240', unit = miles ? 'yd' : 'm', hint = 'Market Street';
        if (stacked) {
            K.vu(value, unit, w * .5, tile + h * .26, Math.min(h * .22, w * .26), 'center', w);
            K.txt(hint, w * .5, tile + h * .42, Math.min(h * .1, w * .11), t.T2, 'center', 500, w);
            return;
        }
        const x = tile + Math.min(18, w * .035), tw = Math.max(1, w - x);
        K.vu(value, unit, x, h * .5, Math.min(h * .46, 58), 'left', tw);
        K.txt(hint, x, h * .84, Math.min(h * .24, 30), t.T2, 'left', 500, tw);
    }
    function dynamicsFace(K, S, accent) {
        const { w, h, t } = K, r = Math.min(w * .29, h * .31), x = w * .5, y = h * .45;
        K.cap(translated('gForce', 'G-force'), x, h * .12, Math.min(20, h * .09), t.T3, 'center');
        K.disc(x, y, r, rgba(accent, t.light ? .05 : .07));
        K.arc(x, y, r, 0, 360, 1.6, t.T4); K.arc(x, y, r * .5, 0, 360, 1, t.T5);
        K.line(x - r, y, x + r, y, 1, t.T5); K.line(x, y - r, x, y + r, 1, t.T5);
        K.txt('0.5', x + r * .5 + 3, y - 4, Math.min(13, r * .13), t.T3, 'left', 500, r * .4);
        if (Number.isFinite(S.latG) && Number.isFinite(S.lonG)) {
            const dx = x + S.latG * r * .9, dy = y - S.lonG * r * .9;
            K.spot(dx, dy, r * .3, accent, .55); K.disc(dx, dy, Math.max(4, r * .075), accent);
        }
        K.cap(translated('lateral', 'Lateral'), w * .25, h * .84, Math.min(h * .07, 15), t.T3, 'center', w * .46);
        K.cap(translated('longitudinal', 'Longitudinal'), w * .75, h * .84, Math.min(h * .07, 15), t.T3, 'center', w * .46);
        K.txt(Number.isFinite(S.latG) ? S.latG.toFixed(2) + ' g' : '—', w * .25, h * .97, Math.min(h * .12, 25), t.T1, 'center', 500, w * .46);
        K.txt(Number.isFinite(S.lonG) ? S.lonG.toFixed(2) + ' g' : '—', w * .75, h * .97, Math.min(h * .12, 25), t.T1, 'center', 500, w * .46);
    }
    function auxFace(K, S, right) {
        const { w, h, t } = K, r = Math.min(w * .45, h * .215), red = t.light ? hex(0xc5361a) : hex(0xff5a3a);
        const regen = Number.isFinite(S.kw) ? Math.max(0, -S.kw) : NaN;
        const now = S.cons(S.consNow), values = right ? [.5 + now / 80, regen / 90] : [S.soc / 100, (S.outside + 10) / 60];
        const texts = right ? [fixed(now, 1).replace('-', '−'), Number.isFinite(S.kw) ? whole(regen) + ' kW' : '—'] : [Number.isFinite(S.soc) ? whole(S.soc) + '%' : '—', Number.isFinite(S.outside) ? whole(S.outside) + ' °C' : '—'];
        const names = right ? [translated('now', 'Now') + ' · ' + S.consUnit, translated('regen', 'Regen')] : [translated('battery', 'Battery'), translated('outside', 'Outside')];
        for (let i = 0; i < 2; i++) {
            const y = h * (i ? .755 : .255), x = w * .5, v = values[i];
            K.disc(x, y, r, t.DIAL0); K.arc(x, y, r, 0, 360, 1.8, t.DIAL_RIM); K.arc(x, y, r * .79, 150, 240, 3, t.T4);
            if (Number.isFinite(v)) {
                const u = Math.max(0, Math.min(1, v)), a = (150 + u * 240) * RAD;
                if (!right && i === 0 || right && i === 1) K.arc(x, y, r * .79, 150, 240 * u, r * .07, t.ACCENT);
                if (right && i === 0 && u < .5) K.arc(x, y, r * .79, 270, 240 * (u - .5), r * .07, t.ACCENT);
                K.line(x, y, x + r * .76 * Math.cos(a), y + r * .76 * Math.sin(a), Math.max(2, r * .07), red);
                K.disc(x, y, Math.max(2.5, r * .08), t.T3);
            }
            const mint = right && (i === 1 ? S.regen : now < -.05);
            K.txt(texts[i], x, y + r * .49, r * .27, mint ? t.ACCENT : t.T1, 'center', 500, r * 1.35);
            K.txt(names[i], x, y + r * .98, r * .19, t.T2, 'center', 500, r * (right && i === 0 ? 1.6 : 1.4));
        }
    }
    function meterFace(K, S, drive, accent) {
        const { w, h, t } = K, kw = S.kw, pos = drive ? kw : -kw;
        const f = Number.isFinite(pos) ? Math.max(0, Math.min(1, pos / (drive ? 250 : 90))) : 0, col = drive ? accent : t.ACCENT;
        K.cap(drive ? translated('power', 'Power') : translated('regen', 'Regen'), w / 2, h * .07, Math.min(18, w * .17), t.T3, 'center', w);
        const markSize = Math.max(Math.min(18, w * .18), floor(K.compact).regen) * K.ts, markBase = h * .07 + markSize + 6, level = S.regenLevel >= 0;
        if (!drive && level) regenRow(K, S, w / 2, markBase, 'center', w * .96, Math.min(18, w * .18), { caption: null });
        const l = w * .4, r = w * .6, top = level ? Math.max(h * .11, markBase + markSize * .3 + 8) : h * .11, bottom = h * .88, k = (r - l) / 2;
        K.solid(l, top, r, bottom, t.T5, k);
        for (let i = 1; i <= 4; i++) { const y = bottom - (bottom - top) * i / 5; K.line(l - w * .1, y, l - w * .03, y, 1.2, t.T4); }
        if (f > 0) {
            const y = Math.min(bottom - (bottom - top) * f, bottom - 2 * k);
            K.solid(l, y, r, bottom, col, k);
            if (!t.light) K.solid(l - k * .6, y - k * .2, r + k * .6, y + k * 1.2, rgba(col, .22), k);
        }
    }
    function powerBar(K, x0, y0, bw, bh, kw) {
        const t = K.t, zero = x0 + bw * (90 / 250);
        K.solid(x0, y0, x0 + bw, y0 + bh, t.T4, bh / 2);
        if (kw > .5) K.solid(zero, y0, Math.min(x0 + bw, zero + (x0 + bw - zero) * Math.min(1, kw / 160)), y0 + bh, t.T1, bh / 2);
        else if (kw < -.5) K.solid(Math.max(x0, zero - (zero - x0) * Math.min(1, -kw / 90)), y0, zero, y0 + bh, t.ACCENT, bh / 2);
        K.solid(zero - 1, y0 - bh * .6, zero + 1, y0 + bh * 1.6, t.T3);
    }
    function kwSegments(K, x0, y0, r, kw, regen) {
        const t = K.t, n = 24, gap = Math.max(1.5, r * .012), sw = (r - gap * (n - 1)) / n, sh = Math.max(4, r * .045);
        const lit = Number.isFinite(kw) ? Math.min(1, Math.abs(kw) / 250) * n : 0, on = regen ? t.ACCENT : t.light ? hex(0xb86e00) : hex(0xffb020);
        for (let i = 0; i < n; i++) { const l = x0 + i * (sw + gap); K.solid(l, y0, l + sw, y0 + sh, lit - i > .5 ? on : t.T4, 1.5); }
    }
    function ladder(K, S, power, value, unit) {
        const { w, h, t, c } = K, kw = S.kw, regen = kw < -1.5;
        const fv = power ? (Number.isFinite(kw) ? Math.abs(kw) / 250 : NaN) : S.speed / (S.miles ? 150 : 240);
        const n = 22, gap = Math.max(2, h * .0105), total = h * .87, yb = h * .93, sh = (total - gap * (n - 1)) / n, lean = w * .22, w0 = w * .14;
        const red = t.light ? hex(0xc51e39) : hex(0xff3448), cyan = t.light ? hex(0x1167b8) : hex(0x38b6ff), warm = t.light ? hex(0xc5363e) : hex(0xff6b6b);
        for (let i = 0; i < n; i++) {
            const y0 = yb - i * (sh + gap), y1 = y0 - sh, k0 = lean * (yb - y0) / total, k1 = lean * (yb - y1) / total, ww = w0 * (1 - .35 * i / n);
            const u = i / n, on = Number.isFinite(fv) && (i + .5) / n <= fv;
            c.fillStyle = css(!on ? t.T4 : power ? (regen ? t.ACCENT : u > .75 ? red : warm) : u > .8 ? red : cyan);
            c.beginPath();
            if (power) { const e = w - w * .06; c.moveTo(e - k0, y0); c.lineTo(e - k0 - ww, y0); c.lineTo(e - k1 - ww, y1); c.lineTo(e - k1, y1); }
            else { c.moveTo(w * .06 + k0, y0); c.lineTo(w * .06 + k0 + ww, y0); c.lineTo(w * .06 + k1 + ww, y1); c.lineTo(w * .06 + k1, y1); }
            c.closePath(); c.fill();
        }
        K.txt(value, w * .54, h * .57, Math.min(w * .31, h * .45), power && regen ? t.ACCENT : t.T1, 'center', 700, w * .58);
        K.txt(unit, w * .54, h * .73, h * .105, t.T2);
        if (power) regenRow(K, S, w * .5, h * .86, 'center', w * .36, Math.min(h * .06, w * .06), { style: 'dot', captionInk: t.T2 });
    }
    function archBand(c, cx, cy, rx, ry, fraction, w0, w1) {
        const t0 = 158, span = 211 * fraction, steps = Math.max(2, Math.ceil(span / 2));
        const k = th => (w0 + (w1 - w0) * (th - t0) / 211) / 2;
        c.beginPath();
        for (let i = 0; i <= steps; i++) { const th = t0 + span * i / steps, a = th * RAD, q = k(th); const px = cx + (rx + q) * Math.cos(a), py = cy + (ry + q * ry / rx) * Math.sin(a); if (i) c.lineTo(px, py); else c.moveTo(px, py); }
        for (let i = steps; i >= 0; i--) { const th = t0 + span * i / steps, a = th * RAD, q = k(th); c.lineTo(cx + (rx - q) * Math.cos(a), cy + (ry - q * ry / rx) * Math.sin(a)); }
        c.closePath();
    }
    const ANALOG = ['cobalt-pair','longhand','navy-quadrant','flux-ledger','brass-mile'];
    /** Per-template field: dark top, dark bottom, light top, light bottom, dark bloom tint. */
    const TONES = {
        'cobalt-pair': [0x0f2036,0x050a12,0xf1f5f9,0xe2e9ef,0x3a7bd5], 'navy-quadrant': [0x132a46,0x07111d,0xedf2f6,0xdde5ec,0x4a78b0],
        'flux-ledger': [0x0d1a2b,0x04080e,0xf2f6f9,0xe4eaf0,0x3f86d8], 'brass-mile': [0x221a15,0x0b0807,0xf6f1ea,0xe9e0d3,0xd08a4a],
        'longhand': [0x111821,0x040609,0xf3f5f6,0xe5e9ec,0x8fa3b5], 'ion-trio': [0x0c1d17,0x030806,0xf1f6f3,0xe1eae5,0x3fd69a]
    };
    // Glow behind the template's own dial slots (compact x,y,r then full x,y,r); independent of the author's layout.
    const BLOOMS = {
        'cobalt-pair': [[300,240,193,352,370,274],[1620,240,193,1568,370,274]], 'navy-quadrant': [[540,236,173,520,354,246],[1380,236,173,1400,354,246]],
        'flux-ledger': [[430,252,159,440,380,220],[1490,252,159,1480,380,220]], 'brass-mile': [[330,240,182,360,375,267],[1590,240,182,1560,375,267]],
        'longhand': [[560,236,188,430,372,265],[1360,236,188,1490,372,265]], 'ion-trio': [[330,244,140,310,380,210],[960,244,178,960,380,265]]
    };
    function gaugeFace(K, S, tpl, power, accent, gearInDial) {
        const { w, h, t, c } = K, r = Math.min(w, h) * .486, x = w * .5, y = h * .5;
        const kw = S.kw, regen = kw < -1.5, sRegen = regen;
        const value = power ? signedKw(kw) : whole(S.speed), unit = power ? 'kW' : S.speedUnit, measured = power ? kw : S.speed;
        const powerCaption = caps(translated('power', 'Power')), regenCaption = caps(translated('regen', 'Regen'));
        if (tpl === 'cutline') { ladder(K, S, power, value, unit); return; }
        if (tpl === 'yawline' && power) {
            const values = [kw / 250, -kw / 90];
            const fin = Number.isFinite(kw);
            const labels = [powerCaption, regenCaption];
            const rows = [fin ? whole(Math.max(0, kw)) + ' kW' : '—', fin ? whole(Math.max(0, -kw)) + ' kW' : '—'];
            for (let i = 0; i < 2; i++) {
                const yy = h * (.22 + i * .33);
                K.cap(labels[i], 0, yy, Math.min(19, h * .12), t.T3, 'left', w * .29);
                K.solid(w * .32, yy - 9, w * .65, yy - 3, t.T4, 3);
                if (Number.isFinite(values[i]) && values[i] > 0) K.solid(w * .32, yy - 9, w * (.32 + .33 * Math.min(1, values[i])), yy - 3, i === 1 ? t.ACCENT : i === 2 ? t.T2 : accent, 3);
                K.txt(rows[i], w, yy, Math.min(23, h * .15), i === 1 && regen ? t.ACCENT : t.T1, 'right', 600, w * .31);
            }
            if (S.regenLevel >= 0) {
                K.cap(caps(translated('regenSetting', 'Regen level')), 0, h * .88, Math.min(19, h * .12), t.T3, 'left', w * .5);
                regenRow(K, S, w, h * .88, 'right', w * .48, Math.min(23, h * .15), { caption: null });
            }
            return;
        }
        if (tpl === 'motorcourt' || tpl === 'laneform' && !power || tpl === 'crosscheck' && power) {
            const lifted = tpl === 'motorcourt' && !power && !K.compact, overRoad = tpl === 'laneform' && !power || lifted, lift = lifted ? h * .067 : 0;
            const showRegen = power && regen, slim = power && tpl === 'motorcourt' && h < 90;
            if (!slim) K.txt(!power ? unit : showRegen ? regenCaption : powerCaption, x, h * .27, Math.min(22, h * .14), t.T2, 'center', 600, null, { overRoad, track: .14 });
            K.txt(value, x, (slim ? h * .6 : power ? h * .74 : h * .78) - lift, power ? (slim ? h * .6 : h * .54) : h * .61, showRegen ? t.ACCENT : t.T1, 'center', 600, null, { overRoad });
            if (power) {
                K.txt(unit, x, h * .98, slim ? h * .17 : h * .15, t.T2);
                if (tpl === 'motorcourt') powerBar(K, w * .05, slim ? h * .66 : h * .80, w * .9, Math.max(6, h * .05), kw);
                else K.line(w * .05, h * .89, w * .22, h * .89, 2, showRegen ? t.ACCENT : accent);
                if (tpl === 'crosscheck' && S.regenHost === 'power') regenRow(K, S, w, h * .74, 'right', w * .33, Math.min(22, h * .2), { style: 'block' });
                else if (tpl === 'motorcourt' && S.regenHost === 'power') regenRow(K, S, w * .05, h * .27, 'left', w * .3, Math.min(16, h * .13));
            }
            return;
        }
        const minV = !power ? 0 : tpl === 'brass-mile' || tpl === 'navy-quadrant' ? 0 : tpl === 'cobalt-pair' || tpl === 'flux-ledger' ? -50 : -100;
        const maxV = power && (tpl === 'navy-quadrant' || tpl === 'longhand') ? 300 : power ? 250 : S.miles ? 140
            : tpl === 'brass-mile' || tpl === 'flux-ledger' ? 220 : tpl === 'longhand' ? 260 : tpl === 'navy-quadrant' || tpl === 'ion-trio' ? 200 : 240;
        const start = { 'cobalt-pair': 140, 'flux-ledger': 130, longhand: 125, 'ion-trio': 150 }[tpl] || 135;
        const sweep = { 'cobalt-pair': 260, 'flux-ledger': 280, 'ion-trio': 240 }[tpl] || 270;
        const frac = v => Math.max(0, Math.min(1, (v - minV) / (maxV - minV)));
        const f = Number.isFinite(measured) ? frac(measured) : NaN, zero = frac(0);
        if (tpl === 'laneform') {
            const radius = Math.min(h * .46, w * .49), cx = w * .19, cy = h * .5;
            const bow = v => 58 - 116 * ((Math.max(-100, Math.min(300, v)) + 100) / 400);
            K.arc(cx, cy, radius, -58, 116, 2.5, t.T3);
            K.arc(cx, cy, radius, bow(0), bow(-100) - bow(0), 3, t.ACCENT);
            for (const v of [-100, -50, 0, 100, 200, 300]) { const a = bow(v) * RAD; K.line(cx + (radius - 8) * Math.cos(a), cy + (radius - 8) * Math.sin(a), cx + (radius + 8) * Math.cos(a), cy + (radius + 8) * Math.sin(a), 1.5, t.T3); }
            if (Number.isFinite(kw)) {
                const a0 = bow(0), a1 = bow(kw), col = regen ? t.ACCENT : accent;
                K.arc(cx, cy, radius, a0, a1 - a0, 7, col);
                const mx = cx + radius * Math.cos(a1 * RAD), my = cy + radius * Math.sin(a1 * RAD);
                K.disc(mx, my, Math.max(5, h * .032), col);
                K.txt(signedKw(kw) + ' kW', w, h * .5 + Math.min(28, h * .11) * .36, Math.min(28, h * .11), regen ? t.ACCENT : t.T1, 'right', 600, w - (cx + radius) - h * .08);
            }
            if (S.regenLevel >= 0) {
                // The trip's own figures carry its average; this corner holds the car's regen setting.
                K.txt(translated('regenSetting', 'Regen level'), w, h * .82, Math.min(20, h * .075), t.T2, 'right', 500, w * .4);
                regenRow(K, S, w, h * .95, 'right', w * .4, Math.min(24, h * .09), { caption: null });
            } else if (!S.tripInLayout && Number.isFinite(S.consAvg)) {
                K.txt(translated('tripAverage', 'Trip average'), w, h * .82, Math.min(20, h * .075), t.T2, 'right', 500, w * .4);
                K.txt(fixed(S.cons(S.consAvg), 1) + ' ' + S.consUnit, w, h * .95, Math.min(24, h * .09), t.T1, 'right', 600, w * .4);
            }
            return;
        }
        if (tpl === 'yawline') {
            const rx = w * .433, ry = h * .50, centerY = h * .65, fraction = Number.isFinite(kw) ? Math.max(0, Math.min(1, kw / 250)) : NaN;
            c.save(); c.translate(x, centerY); c.rotate(-7 * RAD); c.translate(-x, -centerY);
            const w0 = h * .064, w1 = h * .033;
            archBand(c, x, centerY, rx, ry, 1, w0, w1); c.fillStyle = css(rgba(accent, .20)); c.fill();
            if (fraction > .003) {
                archBand(c, x, centerY, rx, ry, fraction, w0, w1);
                if (!t.light) { c.lineWidth = h * .014; c.strokeStyle = css(rgba(accent, .35)); c.stroke(); }
                c.fillStyle = css(accent); c.fill();
                const a = (158 + 211 * fraction) * RAD;
                K.spot(x + rx * Math.cos(a), centerY + ry * Math.sin(a), h * .083, accent, t.light ? .3 : .6);
            }
            for (let i = 0; i <= 50; i++) {
                const a = (158 + 211 * i / 50) * RAD, dx = Math.cos(a), dy = Math.sin(a), depth = i % 10 === 0 ? .067 : .037;
                K.line(x + rx * .956 * dx, centerY + ry * .945 * dy, x + rx * (.956 - depth) * dx, centerY + ry * (.945 - depth) * dy, 1.4, t.T3);
                if (i % 10 === 0) K.txt(String(i * 5), x + rx * .83 * dx, centerY + ry * .78 * dy + h * .02, h * .054, i >= 40 ? t.TT_RED : t.T2, 'center', 500, w * .11);
            }
            c.restore();
            K.txt(S.mode, x, h * .44, h * .066, modeInk(t, S, t.T2), 'center', 600);
            K.txt(value, x, h * .73, h * .38, t.T1, 'center', 600); K.txt(unit, x, h * .83, h * .07, t.T2);
            return;
        }
        const roundPlate = ANALOG.includes(tpl);
        if (roundPlate) {
            const base = tpl === 'navy-quadrant' || tpl === 'cobalt-pair' ? hex(t.light ? 0xe7edf2 : 0x1c344e) : tpl === 'brass-mile' ? hex(t.light ? 0xefdfc5 : 0x332e2c) : t.SOLID_TOP;
            const face = c.createRadialGradient(x, y - r * .28, 0, x, y - r * .28, r * 1.4);
            face.addColorStop(0, css(base)); face.addColorStop(1, css(t.SOLID_BOT));
            c.fillStyle = face; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
            K.bezel(x, y, r, r * (tpl === 'brass-mile' ? .04 : .032), tpl === 'brass-mile');
            if (tpl === 'flux-ledger') K.glow(x, y, r * .985, 0, 360, r * .022, mix(accent, WHITE, .2), .8);
        }
        const blue = tpl === 'cobalt-pair' || tpl === 'flux-ledger';
        if (blue) {
            const wedge = tpl === 'flux-ledger' && !power, ring = tpl === 'cobalt-pair' ? .285 : wedge ? .43 : .112;
            const radius = wedge ? r * .715 : r * (.95 - ring * .5);
            K.arc(x, y, radius, start, sweep, r * ring, rgba(accent, wedge ? .06 : .12));
            if (Number.isFinite(f) && Math.abs(f - zero) > .001) {
                const a0 = start + sweep * zero, angle = sweep * (f - zero), col = power && regen ? t.ACCENT : accent;
                const top = t.light ? .5 : wedge ? .78 : .82;
                for (let i = 0; i < 14; i++) { const u0 = i / 14, u1 = (i + 1) / 14; K.arc(x, y, radius, a0 + angle * u0, angle * (u1 - u0) * 1.04, r * ring, rgba(col, .02 + (top - .02) * u1)); }
                const edge = mix(col, WHITE, .45);
                if (!wedge) K.glow(x, y, r * (.95 - .0125), a0, angle, r * .025, edge, .8);
                const a = (a0 + angle) * RAD;
                if (tpl === 'cobalt-pair') K.needleLine(x, y, a, r * .45, r * .97, r * .03, hex(t.light ? 0x0c1a2c : 0xf4f8ff));
                else K.line(x + Math.cos(a) * (radius - r * ring * .5), y + Math.sin(a) * (radius - r * ring * .5), x + Math.cos(a) * (radius + r * ring * .5), y + Math.sin(a) * (radius + r * ring * .5), r * (wedge ? .03 : .012), edge);
            }
        }
        const tickStep = power ? 10 : 5, majorStep = power ? 50 : S.miles || maxV <= 220 ? 20 : 40, tickCount = Math.round((maxV - minV) / tickStep);
        const labelsOn = (roundPlate || tpl === 'ion-trio') && r > 55;
        for (let i = 0; i <= tickCount; i++) {
            const a = (start + sweep * i / tickCount) * RAD, dx = Math.cos(a), dy = Math.sin(a), tick = minV + i * tickStep, major = tick % majorStep === 0, inner = major ? .824 : .90;
            K.line(x + r * dx * inner, y + r * dy * inner, x + r * dx * .957, y + r * dy * .957, major ? r * .012 : r * .005, major ? t.T2 : t.T4);
            if (labelsOn && major) {
                const numR = tpl === 'cobalt-pair' ? .573 : .715;
                K.txt(tick < 0 ? '−' + (-tick) : String(tick), x + r * dx * numR, y + r * dy * numR + r * .032, r * .094,
                    power && tick < 0 ? t.ACCENT : power && tick >= 200 || !power && tpl === 'cobalt-pair' && tick >= 200 ? t.TT_RED : t.T2, 'center', 500, r * .33);
            }
        }
        const needle = tpl === 'longhand' || tpl === 'brass-mile' || tpl === 'navy-quadrant';
        if (blue) {
            if (tpl === 'cobalt-pair') K.arc(x, y, r * .435, 0, 360, r * .009, t.DIAL_RIM);
            const showGear = false;
            K.txt(showGear ? S.gear : value, x, y + r * .14, r * .45, t.T1, 'center', 600, r * .86);
            K.txt(showGear ? value + ' ' + unit : unit, x, y - r * .20, r * .105, power && sRegen ? t.ACCENT : t.T2, 'center', 500, r * .78);
            if (power) K.txt(S.mode, x, y + r * .31, r * .087, modeInk(t, S, t.T2), 'center', 500, r * .75);
            if (tpl === 'cobalt-pair') {
                const lower = power ? -kw / 90 : S.soc / 100;
                K.arc(x, y, r * .91, 61, 58, r * .017, t.T4);
                if (Number.isFinite(lower)) K.arc(x, y, r * .91, 119, -58 * Math.max(0, Math.min(1, lower)), r * .022, power ? t.ACCENT : accent);
                if (power && S.regenLevel >= 0) regenRow(K, S, x, y + r * .745, 'center', r * 1.05, r * .085);
                else if (power) K.txt(translated('regen', 'Regen'), x, y + r * .695, r * .09, t.T2);
                else if (!S.rangeInLayout && Number.isFinite(S.soc)) K.txt(whole(S.soc) + '%', x, y + r * .695, r * .09, t.T2);
            }
            return;
        }
        if (needle) {
            if (power) {
                K.arc(x, y, r * .95, start, sweep * (minV < 0 ? frac(0) - frac(minV) : 60 / (maxV - minV)), r * .023, t.ACCENT);
                K.arc(x, y, r * .95, start + sweep * frac(maxV - 50), sweep * (1 - frac(maxV - 50)), r * .023, t.TT_RED);
                // A scale that starts at zero cannot point below it: regeneration sweeps back from zero into the open foot.
                if (minV >= 0 && kw < -1.5) K.glow(x, y, r * .95, start, -(tpl === 'brass-mile' ? 30 : 40) * Math.min(1, -kw / 90), r * .03, t.ACCENT, .9);
            } else if (tpl === 'navy-quadrant') K.arc(x, y, r * .985, start + sweep * frac(120), sweep * (frac(maxV) - frac(120)), r * .03, rgba(t.T1, .25));
            const red = tpl === 'longhand' ? hex(t.light ? 0xc51e2a : 0xff3b30) : tpl === 'navy-quadrant' ? hex(t.light ? 0xc5361a : 0xff5a3a) : hex(t.light ? 0xc3261b : 0xff3d2e);
            if (Number.isFinite(f)) {
                const a = (start + sweep * f) * RAD, tip = tpl === 'longhand' ? .96 : .9, tail = tpl === 'longhand' ? .16 : tpl === 'navy-quadrant' ? .14 : .18;
                K.taper(x, y, a, r * tail, r * tip, r * (tpl === 'longhand' ? .022 : .03), red);
                K.disc(x, y, r * (tpl === 'brass-mile' ? .085 : .07), t.T3);
            }
            if (tpl === 'brass-mile' && !power) K.solid(x - r * .39, y + r * .21, x + r * .39, y + r * .66, t.SOLID_BOT, r * .05);
            if (tpl === 'brass-mile' && power) {
                kwSegments(K, x - r * .5, y + r * .74, r, kw, regen);
                if (Number.isFinite(S.soc)) {
                    const sy = y + r * .44, sr = r * .22;
                    K.arc(x, sy, sr, 200, 140, r * .012, t.T3);
                    const angle = (200 + 1.4 * Math.max(0, Math.min(100, S.soc))) * RAD;
                    K.line(x, sy, x + sr * Math.cos(angle), sy + sr * Math.sin(angle), r * .013, red);
                    K.txt(whole(S.soc) + '%', x, sy + r * .14, r * .092, t.T2);
                }
                K.txt(value + ' ' + unit, x, y - r * .29, r * .12, sRegen ? t.ACCENT : t.T2, 'center', 500, r * .8);
                return;
            }
            K.txt(value, x, y + r * .43, r * .26, power && sRegen ? t.ACCENT : t.T1, 'center', tpl === 'longhand' ? 300 : 600, r * .7);
            K.txt(unit, x, y + r * .59, r * .105, t.T2);
            if (power && tpl === 'longhand') regenRow(K, S, x, y + r * .77, 'center', r, r * .07);
            return;
        }
        if (tpl === 'ion-trio') {
            K.arc(x, y, r * .985, start, sweep, 1.7, t.T4);
            K.arc(x, y, r * .97, 100, 45, r * .03, t.T4); K.arc(x, y, r * .97, 35, 45, r * .03, t.T4);
            if (Number.isFinite(f)) {
                K.glow(x, y, r * .985, start, sweep * f, r * .02, t.T1, .8);
                const a = (start + sweep * f) * RAD; K.disc(x + r * .985 * Math.cos(a), y + r * .985 * Math.sin(a), r * .03, t.T1);
            }
            if (Number.isFinite(kw)) {
                const rf = Math.max(0, Math.min(1, -kw / 90)), bf = Math.max(0, Math.min(1, (kw - 80) / 170));
                if (rf > 0) K.glow(x, y, r * .97, 145, -45 * rf, r * .03, t.ACCENT, .9);
                if (bf > 0) K.glow(x, y, r * .97, 35, 45 * bf, r * .03, hex(t.light ? 0xc62a2a : 0xff4a3d), .9);
            }
        } else if (tpl === 'nightwater') {
            if (Number.isFinite(kw)) {
                const pf = Math.max(0, Math.min(1, kw / 250)), rf = Math.max(0, Math.min(1, -kw / 90));
                if (pf > 0) K.arc(x, y, r * .95, 180, 180 * pf, r * .025, hex(t.light ? 0x1f5fbf : 0xbfd8ff));
                if (rf > 0) K.arc(x, y, r * .95, 180, -60 * rf, r * .025, t.ACCENT);
            }
        } else if (tpl === 'miler' && !power) {
            const pf = Number.isFinite(kw) ? Math.min(1, Math.abs(kw) / 250) : 0, on = regen ? t.ACCENT : accent;
            for (let i = 0; i < 36; i++) K.arc(x, y, r * .95, 150 + i * 240 / 36, 240 / 36 - 2.2, r * .06, (i + .5) / 36 <= pf ? on : t.T4);
            K.txt(value, x, y + r * .22, r * .71, t.T1, 'center', 600, r * 1.6); K.txt(unit, x, y + r * .5, r * .14, t.T2);
            if (Number.isFinite(kw)) K.txt(whole(Math.abs(kw)) + ' kW', x, y - r * .42, r * .13, sRegen ? t.ACCENT : t.T2);
            if (Number.isFinite(S.consNow)) K.txt(translated('now', 'Now') + ' ' + fixed(S.cons(S.consNow), 1) + ' ' + S.consUnit, x, y + r * .8, r * .1, t.T2, 'center', 500, r * 1.5);
            regenRow(K, S, x, y - r * .62, 'center', r, r * .1, { style: 'block' });
            return;
        } else if (tpl === 'crosscheck' && !power) {
            K.arc(x, y, r * .78, 140, 260, r * .02, t.T4);
            if (Number.isFinite(f) && f > 0) K.glow(x, y, r * .78, 140, 260 * Math.min(1, measured / (S.miles ? 125 : 200)), r * .034, accent, .9);
            const pf = Number.isFinite(kw) ? Math.min(1, Math.abs(kw) / 250) : 0, sf = Number.isFinite(S.soc) ? Math.min(1, S.soc / 100) : 0;
            for (let i = 0; i < 16; i++) {
                const a0 = 250 - i * 6.25;
                K.arc(x, y, r * .955, a0 - 6.25 + 1.5, 4.75, r * .058, (i + .5) / 16 <= pf ? (regen ? t.ACCENT : i > 12 ? t.TT_RED : t.T1) : t.T4);
                K.arc(x, y, r * .955, 290 + i * 6.25, 4.75, r * .058, (i + .5) / 16 <= sf ? accent : t.T4);
            }
            const gw = r * .35, gh = r * .19;
            K.round(x - gw / 2, y - r * .5, x + gw / 2, y - r * .5 + gh, 8); c.lineWidth = 2; c.strokeStyle = css(t.T3); c.stroke();
            K.txt(S.gear === ' ' ? '—' : S.gear, x, y - r * .345, r * .15, t.T1, 'center', 700);
            K.txt(value, x, y + r * .2, r * .48, t.T1, 'center', 700, r * 1.2); K.txt(unit, x, y + r * .36, r * .075, t.T2);
            return;
        } else {
            for (let i = 0; i < 40; i++) {
                const u = (i + .5) / 40, active = Number.isFinite(f) && u >= Math.min(zero, f) && u <= Math.max(zero, f);
                K.arc(x, y, r * .977, start + i * sweep / 40, sweep / 40 - 1.8, r * .037, active ? (power && regen ? t.ACCENT : accent) : t.T4);
            }
        }
        K.txt(value, x, y + r * .22, r * .71, t.T1, 'center', tpl === 'nightwater' ? 500 : 600, r * 1.6);
        K.txt(unit, x, y + r * .53, r * .16, t.T2);
        if (!power && Number.isFinite(kw)) K.txt(signedKw(kw) + ' kW', x, y - r * .35, r * .14, sRegen ? t.ACCENT : t.T2);
        if (!power && tpl === 'nightwater') regenRow(K, S, x, y + r * .86, 'center', r * 1.05, r * .105, { backing: true });
        if (!power && tpl === 'ion-trio') regenRow(K, S, x, y + r * .8, 'center', r * .9, r * .075);
    }
    // Opaque speed pill shown when a camera covers the speed instrument.
    function speedPill(K, S, accent) {
        const { w, h, t, c } = K;
        K.solid(0, 0, w, h, hex(t.light ? 0xf4f7f8 : 0x0a1116), h / 2);
        K.round(.75, .75, w - .75, h - .75, h / 2); c.lineWidth = 1.5; c.strokeStyle = css(rgba(accent, .55)); c.stroke();
        K.vu(whole(S.speed), S.speedUnit, w * .5, h * .7, h * .58, 'center', w * .84, null, null, 700);
    }
    function boundFace(K, b, p, accent) {
        const { w, h, t, c } = K, key = b.signal, s = signals[key], kind = b.type;
        const gauge = kind === 'gauge', plain = kind === 'reading', pad = Math.min(w * .07, h * .11);
        const v = sampleValue(key, p), full = formatReading(key, v, p);
        let value = full, unit = '';
        const m = /^(.*?)(?:\s([^\s\d]+(?:\/[^\s\d]+)?))?$/.exec(full);
        if (s.unit === '%' && full !== '—') { value = full.replace(/%$/, ''); unit = '%'; }
        else if (full !== '—' && (s.unit === 'kWh/100km' || s.unit === '°')) { const at = full.indexOf(' '); value = full.slice(0, at); unit = full.slice(at + 1); }
        else if (s.unit === '°C') value = full;
        else if (s.unit !== 'currency' && m && m[2]) { value = m[1]; unit = m[2]; }
        const ratio = val => Math.max(0, Math.min(1, (val - s.min) / (s.max - s.min))), zero = ratio(0), finite = Number.isFinite(v) && full !== '—';
        K.surface(0, 0, w, h, Math.min(20, Math.min(w, h) * .12));
        const radius = Math.min(w * .41, h * .425), cy = h * .49, ts = K.ts;
        const title = caps(p.labels && p.labels[key] || s.label);
        const titleSize = gauge ? Math.min(w * .085, h * .095) : Math.min(w * .085, h * .13, 22);
        const valueSize = gauge ? radius * .5 : Math.min(w * .33, h * (plain ? .48 : .36));
        if (gauge) {
            K.arc(w / 2, cy, radius, 145, 250, radius * .085, t.T5, 'round');
            if (finite) {
                const offset = ratio(v) - zero;
                if (Math.abs(offset) > .0001) {
                    const a0 = 145 + Math.min(0, offset) * 250 + zero * 250, span = Math.abs(offset) * 250;
                    if (!t.light) K.arc(w / 2, cy, radius, a0, span, radius * .2, rgba(accent, .16), 'round');
                    K.arc(w / 2, cy, radius, a0, span, radius * .085, accent, 'round');
                }
            }
            if (s.min < 0) {
                const a = (145 + zero * 250) * RAD;
                K.line(w / 2 + Math.cos(a) * radius * .86, cy + Math.sin(a) * radius * .86, w / 2 + Math.cos(a) * radius * 1.12, cy + Math.sin(a) * radius * 1.12, 2, t.T2, 'round');
            }
            K.vu(value, unit, w * .5, cy + radius * .17, valueSize / ts, 'center', radius * 1.55);
            K.cap(title, w / 2, Math.min(h - pad * .6, cy + radius * 1.02), titleSize, t.T3, 'center', w - pad * 2);
            return;
        }
        const titleBase = pad + titleSize * ts * .9;
        K.cap(title, pad, titleBase, titleSize, t.T3, 'left', w - pad * 2);
        const valueBase = plain ? h * .5 + titleBase * .5 + valueSize * .36 : h * .66;
        K.vu(value, unit, pad, Math.min(valueBase, h - pad * .8), valueSize / ts, 'left', w - 2 * pad);
        if (kind === 'bar') {
            const span = w - 2 * pad, z = pad + zero * span, thick = Math.min(12, Math.max(4, h * .07)), yy = h * .84;
            K.line(pad, yy, w - pad, yy, thick, t.T5, 'round');
            if (finite && v !== 0) K.line(z, yy, pad + ratio(v) * span, yy, thick, accent, 'round');
            if (s.min < 0) K.line(z, yy - thick, z, yy + thick, 2, t.T2, 'round');
        } else if (kind === 'trend') {
            const BASE = .9, SPAN = .26;
            K.line(pad, h * BASE, w - pad, h * BASE, 1, t.T5);
            if (finite) {
                // Representative one-minute history in the editor only.
                const moving = ['speed','power'].includes(key) && p.gear !== 'P', n = 61, pts = [];
                for (let i = 0; i < n; i++) { const z = i / (n - 1); pts.push(moving ? .5 + .32 * Math.sin(z * 9) + .12 * Math.sin(z * 27) : .5); }
                const xs = i => pad + (w - 2 * pad) * i / (n - 1), ys = u => h * (BASE - SPAN * Math.max(0, Math.min(1, u)));
                const area = c.createLinearGradient(0, h * (BASE - SPAN), 0, h * BASE);
                area.addColorStop(0, css(rgba(accent, t.light ? .2 : .3))); area.addColorStop(1, css(rgba(accent, 0)));
                c.beginPath(); pts.forEach((u, i) => i ? c.lineTo(xs(i), ys(u)) : c.moveTo(xs(i), ys(u)));
                c.lineTo(xs(n - 1), h * BASE); c.lineTo(xs(0), h * BASE); c.closePath(); c.fillStyle = area; c.fill();
                const sw = Math.min(3, Math.max(1.6, h * .022));
                c.beginPath(); pts.forEach((u, i) => i ? c.lineTo(xs(i), ys(u)) : c.moveTo(xs(i), ys(u)));
                c.lineWidth = sw; c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = css(accent); c.stroke(); c.lineCap = 'butt';
                const py = ys(pts[n - 1]);
                K.disc(w - pad, py, sw * 3, rgba(accent, .25)); K.disc(w - pad, py, sw * 1.4, accent);
            }
            c.font = '500 ' + Math.min(w * .07, h * .1, 18) * ts + 'px system-ui, sans-serif';
            const scaleW = c.measureText('60 s').width;
            c.font = '600 ' + titleSize * ts + 'px system-ui, sans-serif';
            if (c.measureText(title).width + scaleW + 3 * pad < w) K.txt('60 s', w - pad, titleBase, Math.min(w * .07, h * .1, 18), t.T3, 'right', 500, scaleW + 1);
        }
    }
    // ---- Format 3 elements, drawn as DashboardElements.kt draws them on the cluster.
    // One line in [max] px: it shrinks to [floor] of [size], then ellipsises (FitLine).
    function fitLine(c, s, size, max, weight, floor, track) {
        let k = size, width = measured(c, s, k, weight, track);
        if (width > max && max > 0) { k = Math.max(size * floor, size * max / width); width = measured(c, s, k, weight, track); }
        let text = s;
        if (width > max && max > 0) {
            const chars = Array.from(s), room = max - measured(c, '…', k, weight, track);
            let n = chars.length;
            while (n > 0 && measured(c, chars.slice(0, n).join(''), k, weight, track) > room) n--;
            while (n > 0 && chars[n - 1] === ' ') n--;
            text = chars.slice(0, n).join('') + '…';
            width = measured(c, text, k, weight, track);
        }
        return { text, size: k, width, weight, track };
    }
    function drawLine(c, line, x, y, col) { ink(c, line.text, x, y, line.size, line.weight, line.track, col); }
    // A word reading on the reading face's glass card (BoundText).
    function textFace(K, b, p) {
        const { w, h, t, c, ts } = K, key = b.signal, pad = Math.min(w * .07, h * .11);
        K.surface(0, 0, w, h, Math.min(20, Math.min(w, h) * .12));
        const title = fitLine(c, caps(p.labels && p.labels[key] || signals[key].label), ts * Math.min(w * .085, h * .13, 22), w - 2 * pad, 600, 1, .12);
        const titleBase = pad + title.size * .9;
        drawLine(c, title, pad, titleBase, t.T3);
        const word = sampleText(key, p), value = fitLine(c, word == null || word === '' ? '—' : String(word), ts * Math.min(w * .33, h * .4), w - 2 * pad, 600, .62, 0);
        drawLine(c, value, pad, Math.min(h * .5 + titleBase * .5 + value.size * .36, h - pad * .8), t.T1);
    }
    // The author's own words, centred like a heading (DashboardLabel).
    function labelFace(K, b) {
        const { w, h, t, c, ts } = K, line = fitLine(c, b.text || '', ts * h * .58, w - 2 * Math.min(w * .04, h * .1), 600, .5, 0);
        drawLine(c, line, (w - line.width) / 2, h / 2 + line.size * .35, t.T1);
    }
    // The head unit's time; the cluster follows the car's 12/24-hour setting (DashboardClock).
    function clockFace(K, p) {
        const { w, h, t, c, ts } = K, line = fitLine(c, p.state.clock || '16:24', ts * h * .62, w - 2 * Math.min(w * .05, h * .08), 600, .1, 0);
        drawLine(c, line, (w - line.width) / 2, h / 2 + line.size * .35, t.T1);
    }
    // The cluster's telltale shapes (HudIcons SvgIcon.SRC) on a 48 px grid, drawn in the lamp's colour.
    const LAMP_BODY = 'M27 10 C38 10 44 16 44 24 C44 32 38 38 27 38 Z';
    const paren = ch => '<path d="M9.4 11.8 A19 19 0 0 0 9.4 36.2 M38.6 11.8 A19 19 0 0 1 38.6 36.2" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round"/><circle cx="24" cy="24" r="13" fill="none" stroke="currentColor" stroke-width="3.4"/><text x="24" y="31.2" font-size="19" font-weight="700" text-anchor="middle" fill="currentColor">' + ch + '</text>';
    const badge = (txt, w) => '<rect x="' + (24 - w / 2) + '" y="11" width="' + w + '" height="26" rx="7" fill="none" stroke="currentColor" stroke-width="3.2"/><text x="24" y="30.6" font-size="17" font-weight="700" text-anchor="middle" fill="currentColor" letter-spacing=".5">' + txt + '</text>';
    const LAMP_ICONS = {
        turnL: '<path d="M2 24 L21 6 V16 H46 V32 H21 V42 Z" fill="currentColor"/>',
        turnR: '<path d="M46 24 L27 6 V16 H2 V32 H27 V42 Z" fill="currentColor"/>',
        lowBeam: '<path d="' + LAMP_BODY + '" fill="currentColor"/><g stroke="currentColor" stroke-width="3.4" stroke-linecap="round"><path d="M21 13 L6 17.5"/><path d="M21 20.5 L6 25"/><path d="M21 28 L6 32.5"/><path d="M21 35.5 L6 40"/></g>',
        highBeam: '<path d="' + LAMP_BODY + '" fill="currentColor"/><g stroke="currentColor" stroke-width="3.4" stroke-linecap="round"><path d="M21 13 H5"/><path d="M21 20.3 H5"/><path d="M21 27.7 H5"/><path d="M21 35 H5"/></g>',
        belt: '<circle cx="21" cy="8.5" r="5" fill="currentColor"/><path d="M13 19.5 C13 16.5 16 15 21 15 C26 15 29 16.5 29 19.5 L30.6 32 H33 C35 32 36.2 33.2 36.8 35 L39.5 44 H34.2 L31.6 38 H16 C13.4 38 12 36.4 12 34 Z" fill="currentColor"/><path d="M30.5 15.8 L14.2 38.6" stroke="#050908" stroke-width="3.6"/>',
        door: '<path d="M18 6 H30 C33.5 6 35.5 8.5 35.5 12 V37 C35.5 40.5 33.5 43 30 43 H18 C14.5 43 12.5 40.5 12.5 37 V12 C12.5 8.5 14.5 6 18 6 Z" fill="none" stroke="currentColor" stroke-width="3.2"/><path d="M16.5 15 H31.5 M16.5 33 H31.5" stroke="currentColor" stroke-width="2.6" stroke-opacity=".75"/>',
        epb: paren('P'), autoHold: paren('A'),
        tpms: '<path d="M11.5 33.5 C7.5 29.5 6 25.5 6 21 C6 12.5 14 7 24 7 C34 7 42 12.5 42 21 C42 25.5 40.5 29.5 36.5 33.5" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round"/><path d="M8 39 H40" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-dasharray="4 3.6"/><path d="M24 14 V25" stroke="currentColor" stroke-width="4" stroke-linecap="round"/><circle cx="24" cy="31" r="2.5" fill="currentColor"/>',
        bat12: '<rect x="6" y="14" width="36" height="24" rx="3.5" fill="none" stroke="currentColor" stroke-width="3.4"/><path d="M11.5 14 V9.5 H18.5 V14 M29.5 14 V9.5 H36.5 V14" fill="currentColor"/><path d="M12 26 H19 M15.5 22.5 V29.5 M29 26 H36" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>',
        acc: '<path d="M8.5 31 A15.5 15.5 0 1 1 39.5 31" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round"/><path d="M24 30 L31.5 19.5" stroke="currentColor" stroke-width="3.4" stroke-linecap="round"/><circle cx="24" cy="30" r="3.2" fill="currentColor"/><path d="M13 40.5 H35" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-dasharray="5 4"/>',
        lka: '<path d="M9 43 L18 6" stroke="currentColor" stroke-width="3.4" stroke-linecap="round"/><path d="M39 43 L30 6" stroke="currentColor" stroke-width="3.4" stroke-linecap="round"/><path d="M18 35 C18 30.5 19.8 27.5 24 27.5 C28.2 27.5 30 30.5 30 35 V39.5 H18 Z" fill="currentColor"/>',
        ready: badge('OK', 38),
        warn: '<path d="M24 5 L45 41 H3 Z" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linejoin="round"/><path d="M24 17 V29" stroke="currentColor" stroke-width="4" stroke-linecap="round"/><circle cx="24" cy="35" r="2.5" fill="currentColor"/>',
        music: '<path d="M18 36 V11 L40 6 V31" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linejoin="round"/><circle cx="13" cy="36" r="5.5" fill="currentColor"/><circle cx="35" cy="31" r="5.5" fill="currentColor"/>',
        regen: '<rect x="4" y="14" width="34" height="20" rx="4" fill="none" stroke="currentColor" stroke-width="3.2"/><rect x="39.5" y="20" width="4.5" height="8" rx="1.5" fill="currentColor"/><path d="M30 24 H13 M18.5 18.5 L13 24 L18.5 29.5" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>',
        engine: '<path d="M11 19 H16 V15 H28 V19 H33 L36 22 H41 V35 H36 L33 38 H17 L13 34 H11 Z" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linejoin="round"/><path d="M5 23 V31 M5 27 H11 M17 10 H27 M22 10 V15" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"/>',
        route: '<path d="M24 44 C24 44 10 29.5 10 19 A14 14 0 0 1 38 19 C38 29.5 24 44 24 44 Z" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linejoin="round"/><circle cx="24" cy="19" r="5" fill="currentColor"/>',
        reverse: badge('R', 28), ev: badge('EV', 38), hev: badge('HEV', 44)
    };
    const lampOps = {};
    function lampShapes(name) {
        if (lampOps[name]) return lampOps[name];
        const src = LAMP_ICONS[name] || LAMP_ICONS.warn, ops = [], stack = [], tag = /<(\/?)(\w+)([^>]*?)(\/?)>([^<]*)/g;
        let m;
        while ((m = tag.exec(src))) {
            if (m[1]) { if (m[2] === 'g') stack.pop(); continue; }
            const at = Object.assign({}, stack[stack.length - 1] || {}), attr = /([\w-]+)="([^"]*)"/g;
            let a;
            while ((a = attr.exec(m[3]))) at[a[1]] = a[2];
            if (m[2] === 'g') stack.push(at); else ops.push({ el: m[2], at, text: m[5].trim() });
        }
        return lampOps[name] = ops;
    }
    function drawLamp(c, name, x, y, size, col, glow) {
        if (typeof Path2D !== 'function') return;
        const k = size / 48, paint = v => v === 'currentColor' ? css(col) : v, matrix = c.getTransform && c.getTransform(), device = matrix && matrix.a || 1;
        c.save(); c.translate(x, y); c.scale(k, k);
        // The lit arrow's glow: 12 panel px, and a canvas blur is in device pixels.
        if (glow) { c.shadowColor = 'rgba(59,219,126,.55)'; c.shadowBlur = 12 * device; }
        for (const op of lampShapes(name)) {
            const at = op.at;
            if (op.el === 'text') {
                c.font = (at['font-weight'] || 400) + ' ' + (+at['font-size'] || 16) + 'px system-ui, sans-serif';
                c.textAlign = at['text-anchor'] === 'middle' ? 'center' : 'left'; c.textBaseline = 'alphabetic';
                if ('letterSpacing' in c) c.letterSpacing = (+at['letter-spacing'] || 0) + 'px';
                c.fillStyle = paint(at.fill || 'currentColor'); c.fillText(op.text, +at.x || 0, +at.y || 0);
                if ('letterSpacing' in c) c.letterSpacing = '0px';
                continue;
            }
            const path = new Path2D();
            if (op.el === 'path') path.addPath(new Path2D(at.d || ''));
            else if (op.el === 'circle') path.arc(+at.cx, +at.cy, +at.r, 0, Math.PI * 2);
            else if (op.el === 'rect') {
                const l = +at.x, tp = +at.y, r = l + +at.width, bt = tp + +at.height, q = Math.min(+at.rx || 0, (r - l) / 2, (bt - tp) / 2);
                path.moveTo(l + q, tp); path.arcTo(r, tp, r, bt, q); path.arcTo(r, bt, l, bt, q); path.arcTo(l, bt, l, tp, q); path.arcTo(l, tp, r, tp, q); path.closePath();
            } else continue;
            const fill = at.fill || '#000', stroke = at.stroke || 'none';
            if (fill !== 'none') { c.fillStyle = paint(fill); c.fill(path, at['fill-rule'] === 'evenodd' ? 'evenodd' : 'nonzero'); }
            if (stroke !== 'none') {
                c.strokeStyle = paint(stroke); c.lineWidth = +at['stroke-width'] || 1;
                c.lineCap = at['stroke-linecap'] || 'butt'; c.lineJoin = at['stroke-linejoin'] || 'miter';
                const dash = (at['stroke-dasharray'] || '').split(/[ ,]+/).filter(Boolean).map(Number);
                c.setLineDash(dash.length % 2 ? dash.concat(dash) : dash);
                c.globalAlpha = +at['stroke-opacity'] || 1;
                c.stroke(path);
                c.globalAlpha = 1; c.setLineDash([]);
            }
        }
        c.restore();
    }
    function toneColour(t, tone) { return tone === 'blue' ? t.TT_BLUE : tone === 'amber' ? t.TT_AMBER : tone === 'red' ? t.TT_RED : t.TT_GREEN; }
    // A telltale bound to an on/off reading: lit in its colour, a ghost while off or unknown (DashboardLamp).
    function lampFace(K, b, p) {
        const { w, h, t, c, ts } = K, key = b.signal, s = signals[key], lit = sampleLit(key, p);
        const col = lit ? toneColour(t, s.tone) : fade(t.T4, .62), pad = Math.min(w, h) * .08;
        const title = caps(p.labels && p.labels[key] || s.label);
        let size, x, y, name = null, nx = 0, nb = 0;
        if (!b.caption) { size = Math.min(w, h) * .78; x = (w - size) / 2; y = (h - size) / 2; }
        else if (w >= h * 1.8) {
            size = Math.min(h * .74, w * .42); x = pad; y = (h - size) / 2;
            const left = x + size + size * .24;
            name = fitLine(c, title, ts * Math.min(h * .3, 20), w - left - pad, 600, .7, .08); nx = left; nb = h / 2 + name.size * .35;
        } else {
            const text = ts * Math.min(h * .16, w * .16, 18);
            size = Math.max(Math.min(w * .7, h - text * 1.7 - pad * 2), Math.min(w, h) * .3); x = (w - size) / 2; y = pad;
            name = fitLine(c, title, text, w - 2 * pad, 600, .7, .08); nx = (w - name.width) / 2; nb = y + size + name.size * 1.15;
        }
        drawLamp(c, s.icon, x, y, size, col, lit && (key === 'turn_l' || key === 'turn_r'));
        // A door warning that names no door marks the door with an exclamation, as the cluster does.
        if (lit && key === 'door_open' && typeof Path2D === 'function') {
            const k = size / 48;
            c.save(); c.translate(x, y); c.scale(k, k); c.strokeStyle = css(col); c.lineWidth = 3.8; c.lineCap = 'round';
            c.beginPath(); c.moveTo(24, 20); c.lineTo(24, 25); c.moveTo(24, 30); c.lineTo(24, 30.01); c.stroke(); c.restore();
        }
        if (name) drawLine(c, name, nx, nb, lit ? t.T2 : t.T4);
    }
    function musicFace(K, S, tpl, p) {
        const { w, h, t, c } = K, style = templates[tpl][2], sleeve = style === 'sleeve', record = style === 'record';
        const pad = Math.max(4, Math.min(14, h * .068)), side = Math.min(h - 2 * pad, w * (record ? .43 : .33)), radius = side / 2, cx = pad + radius, cy = h / 2;
        const coverSize = record ? side * .66 : sleeve || style === 'console' ? side * .92 : side;
        const cover = [cx - coverSize / 2, cy - coverSize / 2, coverSize];
        const corners = record ? radius : style === 'ambient' ? Math.min(side * .29, 19) : 2;
        const cut = style === 'ribbon' ? Math.max(12, Math.min(26, h * .21)) : 0;
        const textX = pad + side + Math.max(9, Math.min(24, h * .11)), textWidth = Math.max(1, w - textX - pad - cut);
        const accent = sleeve ? hex(t.light ? 0x905730 : 0xd89d6f) : t.ACCENT;
        const startCol = sleeve ? hex(t.light ? 0xefe0c8 : 0x382a23) : t.SOLID_TOP, endCol = sleeve ? hex(t.light ? 0xd8c5a6 : 0x231d19) : t.SOLID_BOT;
        let surface;
        if (style === 'ambient') {
            surface = c.createLinearGradient(0, 0, w, 0);
            [[0, rgba(startCol, 0)], [.24, rgba(startCol, .72)], [.78, rgba(endCol, .72)], [1, rgba(endCol, 0)]].forEach(([o, col]) => surface.addColorStop(o, css(col)));
        } else { surface = c.createLinearGradient(0, 0, w, h); surface.addColorStop(0, css(startCol)); surface.addColorStop(1, css(endCol)); }
        const rim = () => { c.lineWidth = 1.3; c.strokeStyle = css(t.DIAL_RIM); c.stroke(); };
        if (sleeve || style === 'console') { K.round(1, 1, w - 1, h - 1, sleeve ? 3 : 8); c.fillStyle = surface; c.fill(); rim(); }
        else if (style === 'ribbon') {
            c.beginPath(); c.moveTo(1, 1); c.lineTo(w - cut - 1, 1); c.lineTo(w - 1, h / 2); c.lineTo(w - cut - 1, h - 1); c.lineTo(1, h - 1); c.closePath();
            c.fillStyle = surface; c.fill(); rim();
        } else if (style === 'ambient') { c.beginPath(); c.ellipse(w / 2, h / 2, w / 2, (h - 2) / 2, 0, 0, Math.PI * 2); c.fillStyle = surface; c.fill(); }
        else if (style === 'signal') K.line(textX, 4, w - pad, 4, 1, t.T4);
        else if (record) {
            let metal;
            const stops = [0x222e3b, 0x667780, 0x191f29, 0x687783, 0x222e3b];
            if (c.createConicGradient) { metal = c.createConicGradient(0, cx, cy); stops.forEach((s, i) => metal.addColorStop(i / 4, css(hex(s)))); }
            else { metal = c.createLinearGradient(cx - radius, cy - radius, cx + radius, cy + radius); stops.forEach((s, i) => metal.addColorStop(i / 4, css(hex(s)))); }
            c.fillStyle = metal; c.beginPath(); c.arc(cx, cy, radius, 0, Math.PI * 2); c.fill();
            for (let i = 0; i <= 5; i++) K.arc(cx, cy, radius * (.74 + i * .041), 0, 360, .9, i % 2 === 0 ? [0x5b,0x69,0x73,.32] : [0x05,0x13,0x1b,.3]);
        }
        c.save();
        if (sleeve) { c.translate(cx, cy); c.rotate(-2.4 * RAD); c.translate(-cx, -cy); c.fillStyle = '#eedbb8'; c.fillRect(cx - radius, cy - radius, side, side); }
        K.round(cover[0], cover[1], cover[0] + coverSize, cover[1] + coverSize, corners); c.clip();
        const art = load('album');
        if (art) { const sw = Math.min(art.naturalWidth, art.naturalHeight); c.drawImage(art, (art.naturalWidth - sw) / 2, (art.naturalHeight - sw) / 2, sw, sw, cover[0], cover[1], coverSize, coverSize); }
        else {
            K.solid(cover[0], cover[1], cover[0] + coverSize, cover[1] + coverSize, t.DIAL0);
            for (let i = 1; i <= 4; i++) K.arc(cover[0], cover[1] + coverSize, coverSize * (.22 + i * .18), 0, 360, 2, t.T4);
        }
        c.restore();
        const br = Math.max(6, Math.min(17, side * .126)), bx = cover[0] + coverSize - br * .75, by = cover[1] + coverSize - br * .85;
        K.disc(bx, by, br, [9,21,27,.86]); K.arc(bx, by, br, 0, 360, 1, [255,255,255,.79]);
        K.solid(bx - .36 * br, by - .39 * br, bx - .13 * br, by + .39 * br, WHITE); K.solid(bx + .13 * br, by - .39 * br, bx + .36 * br, by + .39 * br, WHITE);
        const times = h >= 124 && textWidth >= 132 && (record || style === 'console');
        const titleSize = Math.min(h * .31, textWidth * .16, 44), artistSize = Math.min(titleSize * .68, 28);
        const titleY = times ? .39 * h : .45 * h;
        c.save(); c.beginPath(); c.rect(textX, 0, textWidth, h); c.clip();
        K.txt('Violet Hour', textX, titleY, titleSize, t.T1, 'left', 600, textWidth);
        K.txt('Amber Coast', textX, titleY + artistSize * K.ts * 1.47, artistSize, t.T2, 'left', 500, textWidth);
        c.restore();
        const y = h - pad - 1, fraction = 68 / 206;
        if (times) {
            const size = Math.min(h * .11, 17);
            K.txt('1:08', textX, y - 5, size, t.T2, 'left', 500, textWidth / 2);
            K.txt('3:26', textX + textWidth, y - 5, size, t.T2, 'right', 500, textWidth / 2);
        }
        if (record) K.arc(cx, cy, radius - 2, -90, 360 * fraction, Math.max(2, Math.min(4, radius * .045)), accent, 'round');
        else if (style === 'signal') {
            const count = Math.max(4, Math.min(64, Math.floor(textWidth / 8))), bw = textWidth / count;
            for (let i = 0; i < count; i++) K.solid(textX + i * bw, y - (i % 5 === 0 ? 8 : 4), textX + (i + 1) * bw - 1.5, y, i + .5 <= count * fraction ? accent : t.T4);
        } else {
            const barWidth = style === 'ambient' ? .74 * textWidth : textWidth;
            K.line(textX, y, textX + barWidth, y, 2, t.T4, 'round'); K.line(textX, y, textX + barWidth * fraction, y, 2.8, accent, 'round');
        }
    }
    // A still street grid and route; on the cluster the box shows the chosen navigation app or OverDrive's map.
    function mapArtwork(c, p, cx, cy, r) {
        rect(c,cx-r,cy-r,r*2,r*2,p.dark?'#233237':'#dae2da');
        c.strokeStyle=p.dark?'#435956':'#c1cec4';c.lineWidth=r*.035;
        for(let i=-4;i<=4;i++){
            line(c,cx+i*r*.4,cy-r,cx+(i-.55)*r*.4,cy+r,p.dark?'#405754':'#bac9c0',r*.04);
            line(c,cx-r,cy+i*r*.38,cx+r,cy+(i+.3)*r*.38,p.dark?'#405754':'#bac9c0',r*.04);
        }
        c.strokeStyle='#65bea9';c.lineWidth=r*.075;c.beginPath();c.moveTo(cx-r*.76,cy+r);c.lineTo(cx+r*.08,cy+r*.22);c.lineTo(cx+r*.2,cy-r*.32);c.lineTo(cx+r*.7,cy-r);c.stroke();
        disc(c,cx+r*.08,cy+r*.22,r*.075,'#6cc5ae');
    }
    function mapFace(c, b, p) {
        const round = b.shape === 'round', d = Math.min(b.w, b.h), r = round ? d / 2 : Math.max(b.w, b.h) / 2;
        const cx = b.x + b.w / 2, cy = b.y + b.h / 2, corner = 18 * p.scale;
        c.save(); c.beginPath();
        if (round) c.arc(cx, cy, d / 2, 0, Math.PI * 2);
        else if (c.roundRect) c.roundRect(b.x, b.y, b.w, b.h, corner);
        else c.rect(b.x, b.y, b.w, b.h);
        c.clip(); mapArtwork(c, p, cx, cy, r); c.restore();
        c.strokeStyle = css(p.tokens.DIAL_RIM); c.lineWidth = 2 * p.scale; c.beginPath();
        if (round) c.arc(cx, cy, d / 2, 0, Math.PI * 2);
        else if (c.roundRect) c.roundRect(b.x, b.y, b.w, b.h, corner);
        else c.rect(b.x, b.y, b.w, b.h);
        c.stroke();
    }
    function instrument(c, b, tpl, p) {
        if (b.type === 'map') return mapFace(c, b, p);
        const sf = p.scale, w = b.w / sf, h = b.h / sf, t = p.tokens;
        c.save();
        c.beginPath(); c.rect(b.x, b.y, b.w, b.h); c.clip();
        c.translate(b.x, b.y); c.scale(sf, sf);
        const K = kit(c, w, h, t, p.typeScale, p.compact), S = p.state, accent = p.accent, type = b.type;
        if (owned(faces, type)) boundFace(K, b, p, accent);
        else if (type === 'text') textFace(K, b, p);
        else if (type === 'label') labelFace(K, b);
        else if (type === 'clock') clockFace(K, p);
        else if (type === 'indicator') lampFace(K, b, p);
        else if (type === 'speed' || type === 'power') gaugeFace(K, S, tpl, type === 'power', accent, tpl === 'cobalt-pair' && !p.separateGear);
        else if (type === 'music') musicFace(K, S, tpl, p);
        else if (type === 'gear') gearFace(K, S, accent);
        else if (type === 'range') rangeFace(K, S, accent);
        else if (type === 'nav') navFace(K, S, p, accent);
        else if (type === 'trip') tripFace(K, S, p);
        else if (type === 'tyres') table(K, ['tyre_fl','tyre_fr','tyre_rl','tyre_rr'].map(key => [caps(signals[key].label), p.missing ? '—' : formatReading(key, signals[key].sample, p), '']));
        c.restore();
    }
    // Motorcourt's energy strip: regen setting, consumption now and energy recovered, sized to their content.
    function energyFace(K, S) {
        const { c, w, h, t, ts } = K, fl = floor(K.compact), num = fl.value, lab = fl.caption * ts, unit = fl.unit * ts, cells = [];
        if (S.regenLevel >= 0) cells.push('regen');
        if (Number.isFinite(S.kw)) cells.push('now');
        if (Number.isFinite(S.recovered)) cells.push('recovered');
        if (!cells.length) return;
        const labS = lab, numS = num * ts, y0 = (h - (labS * 1.25 + numS * 1.02)) / 2, capY = y0 + labS, valY = y0 + labS * 1.25 + numS * .86;
        const now = Number.isFinite(S.consNow) ? fixed(S.cons(S.consNow), 1) : '—', rec = fixed(S.recovered, 1);
        const labels = { regen: caps(translated('regenSetting', 'Regen level')), now: caps(translated('now', 'Now')), recovered: caps(translated('recovered', 'Recovered')) };
        const widths = cells.map(k => Math.max(measured(c, labels[k], lab, 600, .08), k === 'regen' ? regenWidth(K, S, num, { caption: null }).total
            : k === 'now' ? vuWidth(c, now, S.consUnit, numS, unit) : vuWidth(c, rec, 'kWh', numS, unit)));
        const sum = widths.reduce((x, y) => x + y, 0), need = sum + 24 * (cells.length - 1), f = need > w ? w / need : 1;
        c.save(); c.scale(f, f);
        const gap = cells.length > 1 ? Math.min((w / f - sum) / (cells.length - 1), 64) : 0;
        let x = 0;
        cells.forEach((k, i) => {
            if (i) K.line(x - gap / 2, h * .18, x - gap / 2, h * .86, 1, t.T5);
            ink(c, labels[k], x, capY, lab, 600, .08, t.T3);
            if (k === 'regen') regenRow(K, S, x, valY, 'left', widths[i], num, { caption: null });
            else if (k === 'now') vuInk(c, now, S.consUnit, x, valY, numS, S.regen ? t.ACCENT : t.T1, t.T2, unit);
            else vuInk(c, rec, 'kWh', x, valY, numS, t.ACCENT, t.T2, unit);
            x += widths[i] + gap;
        });
        c.restore();
    }
    // The status rail along the foot of the panel (ReviewGeometry.statusRails): aligned to the design's outer columns,
    // running toward the gear selector (giving way to ACC and the limit sign). [faces] are the document's layers.
    function railSpecs(tpl, panel, faces, regenOnRail) {
        const compact = panel === 480, at = (a, b) => compact ? a : b;
        const ownMode = ['cobalt-pair','flux-ledger'].includes(tpl) ? faces.some(f => f.type === 'power')
            : tpl === 'yawline' ? true
            : ['navy-quadrant','brass-mile','longhand'].includes(tpl) ? faces.some(f => f.type === 'gear' && (f.w < f.h * 2.1 || f.h >= 64)) : false;
        const climate = ['clock'].concat(ownMode ? [] : ['mode'], regenOnRail ? ['regen'] : [], tpl === 'navy-quadrant' ? [] : ['outside'], ['cabin', 'compass']);
        const top = at(434, 660), tall = at(30, 42), base = at(453, 691);
        const edges = (columnEdges[tpl] || {})[compact ? 0 : 1] || [at(60, 96), at(1860, 1828)];
        const start = edges[0], end = edges[1], right = { x: 1340, y: top, w: end - 1340, h: tall };
        if (compact && tpl === 'miler') return [];
        if (compact && tpl === 'ion-trio') return [{ box: { x: 1340, y: top, w: 520, h: tall }, base, end: true, reach: 1060,
            items: ['clock', 'mode'].concat(regenOnRail ? ['regen'] : [], ['outside','odo','tripA','tripB','cabin','compass']) }];
        return [{ box: { x: start, y: top, w: 660 - start, h: tall }, base, end: false, reach: 870, items: climate },
            { box: right, base, end: true, reach: 1060, items: ['odo', 'tripA', 'tripB'] }];
    }
    // Each design's outer column edges on the compact and full panels (as ReviewGeometry derives them from its slots).
    const columnEdges = {
        motorcourt: [[60, 1860], [100, 1826]], 'cobalt-pair': [[112, 1808], [86, 1834]], yawline: [[66, 1860], [96, 1828]],
        nightwater: [[78, 1849], [96, 1829]], miler: [[86, 1826], [96, 1826]], 'ion-trio': [[86, 1732], [96, 1824]],
        crosscheck: [[64, 1833], [60, 1829]], 'navy-quadrant': [[90, 1830], [96, 1824]], laneform: [[90, 1822], [90, 1795]],
        cutline: [[62, 1860], [96, 1830]], longhand: [[40, 1700], [96, 1748]], 'flux-ledger': [[75, 1845], [96, 1828]],
        'brass-mile': [[148, 1772], [100, 1820]]
    };
    function railReading(S, key) {
        if (key === 'clock') return S.clock ? { value: S.clock, k: 1.1 } : null;
        if (key === 'mode') return S.mode ? { value: S.mode, k: .76, track: .1, mode: true } : null;
        if (key === 'regen') return S.regenLevel >= 0 ? { regen: true } : null;
        if (key === 'outside' || key === 'cabin') {
            const v = key === 'outside' ? S.outside : S.cabin;
            return Number.isFinite(v) ? { cap: caps(translated(key, key === 'outside' ? 'Outside' : 'Cabin')), value: whole(v) + '°C' } : null;
        }
        const grouped = v => Math.floor(v).toLocaleString('en-US') + '.' + Math.round((v % 1) * 10) % 10;
        if (key === 'odo') return Number.isFinite(S.odo) ? { cap: caps(translated('odo', 'Odo')), value: Math.round(S.odo).toLocaleString('en-US'), unit: S.distUnit } : null;
        if (key === 'tripA' || key === 'tripB') {
            const v = key === 'tripA' ? S.tripA : S.tripB;
            return Number.isFinite(v) ? { cap: caps(translated(key, key === 'tripA' ? 'Trip A' : 'Trip B')), value: grouped(v), unit: S.distUnit } : null;
        }
        if (key === 'compass') return Number.isFinite(S.heading) ? { compass: true, value: translated('dirNE', 'NE'), deg: Math.round(S.heading) + '°' } : null;
        return null;
    }
    function railFace(c, p, rail) {
        const t = p.tokens, S = p.state, fl = floor(p.compact), size = fl.value * p.typeScale, label = (p.compact ? 14.5 : 16) * p.typeScale, unit = fl.unit * p.typeScale;
        const capGap = size * .3, unitGap = size * .14, gap = size * 1.05, glyph = size, pinned = ['clock', 'mode', 'tripA'];
        const K = kit(c, 1920, 720, t, p.typeScale, p.compact);
        // In the preview's drive state the ACC chip is lit, so the left rail stops short of it.
        const room = rail.end ? rail.box.x + rail.box.w - rail.reach : (p.gear === 'P' ? rail.reach : 660) - rail.box.x;
        const items = rail.items.map(key => ({ key, r: railReading(S, key) })).filter(i => i.r);
        items.forEach(i => {
            const r = i.r, vs = size * (r.k || 1);
            i.w = r.regen ? regenWidth(K, S, size / p.typeScale, { captionEm: label / size, captionTrack: .08 }).total
                : r.compass ? glyph + capGap + measured(c, r.value, vs, 600, 0) + unitGap + measured(c, r.deg, size * .8, 500, 0)
                : (r.cap ? measured(c, r.cap, label, 600, .08) + capGap : 0) + measured(c, r.value, vs, 600, r.track || 0)
                + (r.unit ? unitGap + measured(c, r.unit, unit, 500, .01) : 0);
        });
        let used = 0, count = 0;
        items.forEach(i => { i.on = pinned.includes(i.key); if (i.on) { used += i.w + (count ? gap : 0); count++; } });
        items.forEach(i => { if (i.on) return; const extra = i.w + (count ? gap : 0); if (used + extra <= room) { i.on = true; used += extra; count++; } });
        if (!count) return;
        const f = used > room ? room / used : 1, x1 = rail.box.x + rail.box.w;
        c.save(); c.translate(rail.end ? x1 - Math.min(used, room) : rail.box.x, rail.base); c.scale(f, f);
        let x = 0, first = true;
        items.forEach(i => {
            if (!i.on) return;
            if (!first) { rect(c, x + gap / 2 - .5, -size * .78, 1, size * .9, css(t.T5)); x += gap; }
            first = false;
            const r = i.r, vs = size * (r.k || 1);
            if (r.regen) { regenRow(K, S, x, 0, 'left', i.w, size / p.typeScale, { captionEm: label / size, captionTrack: .08 }); x += i.w; return; }
            if (r.compass) {
                const rr = glyph / 2, cy = -size * .36;
                arc(c, x + rr, cy, rr - 1, 0, Math.PI * 2, css(t.T3), Math.max(1.3, glyph * .07));
                disc(c, x + rr, cy - rr + 2, Math.max(1.6, glyph * .08), css(t.ACCENT));
                c.save(); c.translate(x + rr, cy); c.rotate(S.heading * RAD); c.fillStyle = css(t.T1);
                c.beginPath(); c.moveTo(0, -rr * .62); c.lineTo(rr * .42, rr * .5); c.lineTo(0, rr * .26); c.lineTo(-rr * .42, rr * .5); c.closePath(); c.fill(); c.restore();
                x += glyph + capGap; ink(c, r.value, x, 0, vs, 600, 0, t.T1); x += measured(c, r.value, vs, 600, 0) + unitGap;
                ink(c, r.deg, x, 0, size * .8, 500, 0, t.T3); x += measured(c, r.deg, size * .8, 500, 0);
                return;
            }
            if (r.cap) { ink(c, r.cap, x, 0, label, 600, .08, t.T3); x += measured(c, r.cap, label, 600, .08) + capGap; }
            ink(c, r.value, x, 0, vs, 600, r.track || 0, r.mode ? modeInk(t, S, t.T2) : t.T1); x += measured(c, r.value, vs, 600, r.track || 0);
            if (r.unit) { x += unitGap; ink(c, r.unit, x, 0, unit, 500, .01, t.T2); x += measured(c, r.unit, unit, 500, .01); }
        });
        c.restore();
    }
    // A factory instrument at its fixed native slot.
    function baseFace(c, p, x, y, w, h, draw) {
        c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.translate(x, y);
        draw(kit(c, w, h, p.tokens, p.typeScale, p.compact)); c.restore();
    }
    // Retained instruments live behind the author's layers, like their native counterparts.
    function baseInstruments(c,tpl,p,panel,width) {
        const compact=panel===480, factor=width/1920;
        c.save();c.scale(factor,factor);
        if(p.mapArt){
            const [cx,cy,r]=p.mapArt;
            c.save();c.beginPath();c.arc(cx,cy,r,0,Math.PI*2);c.clip();mapArtwork(c,p,cx,cy,r);c.restore();arc(c,cx,cy,r,0,Math.PI*2,css(p.tokens.DIAL_RIM),2);
        }
        const at=(small,large)=>compact?small:large, S=p.state, accent=p.accent, extras=p.extras;
        if(extras&&(tpl==='yawline'||tpl==='cutline')){
            const box=tpl==='yawline'?[1563,100,300,256,1486,169,342,353]:[62,94,275,133,96,157,272,171];
            baseFace(c,p,at(box[0],box[4]),at(box[1],box[5]),at(box[2],box[6]),at(box[3],box[7]),K=>dynamicsFace(K,S,accent));
        }
        if(extras&&tpl==='navy-quadrant'){
            baseFace(c,p,at(90,96),at(85,139),at(198,180),at(315,424),K=>auxFace(K,S,false));
            baseFace(c,p,at(1632,1644),at(85,139),at(198,180),at(315,424),K=>auxFace(K,S,true));
        }
        if(extras&&tpl==='flux-ledger'){
            baseFace(c,p,at(75,96),at(113,152),at(98,100),at(283,440),K=>meterFace(K,S,true,accent));
            baseFace(c,p,at(1747,1728),at(113,152),at(98,100),at(283,440),K=>meterFace(K,S,false,accent));
        }
        if(extras&&tpl==='ion-trio'){
            const x=at(330,310),y=at(244,380),r=at(140,210);
            baseFace(c,p,x-r,y-r,2*r,2*r,K=>rangeRing(K,S,accent));
        }
        if(p.energyBox){const b=p.energyBox;baseFace(c,p,b.x,b.y,b.w,b.h,K=>energyFace(K,S));}
        (p.rails||[]).forEach(rail=>railFace(c,p,rail));
        c.restore();
    }
    function preview(canvas, recipe, options) {
        if (!canvas || !valid(recipe))
            return;
        const width = options.width || 1200, height = Math.round(width * options.panel / 1920);
        if (canvas.width !== width)
            canvas.width = width;
        if (canvas.height !== height)
            canvas.height = height;
        const dark = options.theme !== 'light', tpl = recipe.template;
        const parked = options.scenario === 'idle';
        const speed = Number.isFinite(options.speed) ? options.speed : parked ? 0 : 72;
        const power = Number.isFinite(options.power) ? options.power : parked ? 0 : 34;
        const p = { dark, speed, power, scale: width/1920, units:options.units, labels:options.labels,
            missing:options.scenario==='missing', readings:options.readings, currency:options.currency === undefined ? 'INR' : options.currency,
            gear: parked ? 'P' : 'D', separateGear: recipe.widgets.some(w=>w.type==='gear'), ink: dark ? '#f1f5f5' : '#15262e', sub: dark ? '#c4cfd3' : '#38505b', face: dark ? 'rgba(19,33,42,.88)' : 'rgba(229,238,239,.91)', edge: dark ? '#455967' : '#9caeb7' };
        p.tokens = tokens(dark, options.panel === 480);
        p.accent = accentFor(p.tokens, tpl, recipe.accent);
        p.typeScale = Number.isFinite(options.typeScale) ? options.typeScale : 1;
        p.compact = options.panel === 480;
        p.parked = parked;
        // The camera scenes indicate toward their side; the alert scenes open a door (sampleLit).
        p.side = /^(left|right)/.test(options.scenario || '') ? options.scenario.split('-')[0] : null;
        p.doorOpen = /-alert$/.test(options.scenario || '');
        p.mapArt = mapArt(recipe, options.panel);
        // Format 4 may turn off the design's extras: its status rails, side faces, energy strip and map artwork.
        p.extras = recipe.artwork !== false;
        p.state = sampleState(p);
        // Template artwork added after documents were published (the status rails, Motorcourt's energy strip) yields to an
        // author's layers and to any protected reading a custom camera docks onto it, exactly as on the cluster.
        const layerSpace = area(recipe), layers = recipe.widgets.map(w => ({ type: owned(faces, w.type) ? 'bound' : w.type,
            x: (layerSpace.x + layerSpace.w * w.x / 1000) * 1920, y: (layerSpace.y + layerSpace.h * w.y / 1000) * options.panel,
            w: layerSpace.w * w.w / 1000 * 1920, h: layerSpace.h * w.h / 1000 * options.panel }));
        const docked = [];
        for (const side of ['left', 'right']) if (recipe.cameras && recipe.cameras[side]) for (const alert of [false, true]) {
            const placed = cameraHud(options.panel, cameraFrame(recipe, options.panel, side), true, alert).placed;
            Object.keys(placed).forEach(key => { if (placed[key]) docked.push(placed[key]); });
        }
        const faceOf = type => layers.some(l => l.type === type);
        const gearShowsMode = layers.some(l => l.type === 'gear' && (l.w < l.h * 2.1 || l.h >= 64));
        const strip0 = p.extras && tpl === 'motorcourt' ? { x: 64, y: 330 * options.panel / 480, w: 445, h: 70 * options.panel / 480 } : null;
        const stripShown = !!strip0 && !layers.some(b => overlap(b, strip0));
        p.state.regenHost = tpl === 'motorcourt' ? (stripShown ? 'energy' : faceOf('power') ? 'power' : 'rail')
            : ['nightwater','miler','ion-trio'].includes(tpl) ? 'speed' : tpl === 'flux-ledger' ? 'meterR'
            : ['navy-quadrant','brass-mile'].includes(tpl) ? (gearShowsMode ? 'gear' : 'rail') : faceOf('power') ? 'power' : 'rail';
        p.state.rangeInLayout = faceOf('range');
        p.rails = !p.extras ? [] : railSpecs(tpl, options.panel, layers, p.state.regenHost === 'rail').filter(r => !layers.some(b => overlap(b, r.box)) && !docked.some(b => overlap(b, r.box)));
        p.tripMeters = p.rails.some(r => r.items.includes('tripA')) && Number.isFinite(p.state.tripA);
        const strip = p.extras && tpl === 'motorcourt' ? { x: 64, y: 330 * options.panel / 480, w: 445, h: 70 * options.panel / 480 } : null;
        p.energyBox = strip && !layers.some(b => overlap(b, strip)) ? strip : null;
        p.state.energyStrip = !!p.energyBox;
        p.state.tripInLayout = recipe.widgets.some(w => w.type === 'trip');
        const c = canvas.getContext('2d'), sf = width / 1920, t = p.tokens;
        const background = recipe.background || 'template', original = background === 'template';
        const stage = background === 'road' || original && ['motorcourt','yawline','miler','crosscheck','laneform','cutline'].includes(tpl);
        // ReviewBackdrop: an opaque field (per-template tones) unless the 3D world shows behind the instruments.
        const world = background === 'road' ? 'road' : !original ? null : { motorcourt: 'stage', yawline: 'stage', crosscheck: 'inset', laneform: 'road', cutline: 'road', miler: 'road' }[tpl] || null;
        const tone = original && TONES[tpl];
        if (!world || world === 'inset') {
            const top = tone ? hex(tone[dark ? 0 : 2]) : rgba(t.SOLID_TOP, 1), bottom = tone ? hex(tone[dark ? 1 : 3]) : rgba(t.SOLID_BOT, 1);
            const field = c.createLinearGradient(0, 0, 0, height);
            field.addColorStop(0, css(top)); field.addColorStop(.5, css(mix(top, bottom, .55))); field.addColorStop(1, css(bottom));
            c.fillStyle = field; c.fillRect(0, 0, width, height);
            if (tone && !world) (BLOOMS[tpl] || []).forEach(d => {
                const x = (options.panel === 480 ? d[0] : d[3]) * sf, y = (options.panel === 480 ? d[1] : d[4]) * sf, r = (options.panel === 480 ? d[2] : d[5]) * 2 * .68 * sf;
                const glow = dark ? hex(tone[4], .17) : rgba(WHITE, .75), g = c.createRadialGradient(x, y, 0, x, y, r);
                g.addColorStop(0, css(glow)); g.addColorStop(.55, css(fade(glow, .35))); g.addColorStop(1, css(rgba(glow, 0)));
                c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r);
            });
        } else {
            const g = c.createLinearGradient(0, 0, 0, height);
            g.addColorStop(0, dark ? '#17222e' : '#dce5e9'); g.addColorStop(1, dark ? '#0b1117' : '#b4c2ca');
            c.fillStyle = g; c.fillRect(0, 0, width, height);
        }
        if (background === 'aurora' || original && tpl === 'nightwater') {
            const a = load('aurora-' + (dark ? 'night' : 'day'));
            if (a)
                c.drawImage(a, 0, 0, width, height);
        }
        if (stage) scene(c, width, height, dark, original ? tpl : 'laneform');
        if (world === 'road') {
            const edge = hex(dark ? 0x101721 : 0xd7e1e6), sides = c.createLinearGradient(0, 0, width, 0);
            [[0, edge], [.16, rgba(edge, .88)], [.37, rgba(edge, 0)], [.63, rgba(edge, 0)], [.84, rgba(edge, .88)], [1, edge]].forEach(([o, col]) => sides.addColorStop(o, css(col)));
            c.fillStyle = sides; c.fillRect(0, 0, width, height);
        }
        baseInstruments(c,tpl,p,options.panel,width);
        const a = area(recipe), sx = width * a.x, sy = height * a.y, sw = width * a.w, sh = height * a.h;
        const speedBox = recipe.widgets.find(a => a.type === 'speed');
        const withAlert=options.scenario==='left-alert' || options.scenario==='right-alert';
        const side = withAlert ? options.scenario.split('-')[0] : options.scenario==='left' || options.scenario==='right' ? options.scenario : null;
        const camera=side && cameraFrame(recipe,options.panel,side);
        const occupied=camera && {x:(camera[0]*sf-sx)/sw*1000,y:(camera[1]*sf-sy)/sh*1000,w:camera[2]*sf/sw*1000,h:camera[3]*sf/sh*1000};
        const pieces=cameraHud(options.panel,camera,!!(recipe.cameras && recipe.cameras[side]),withAlert);
        const shiftX=key=>(pieces.placed[key].x-pieces.home[key].x)*sf, shiftY=key=>(pieces.placed[key].y-pieces.home[key].y)*sf;
        function paint(a) {
            if (parked && a.type === 'music' || occupied && overlap(a,occupied)) return;
            instrument(c, { type: a.type, signal:a.signal, shape:a.shape, text:a.text, caption:a.caption, x: sx + sw * a.x / 1000, y: sy + sh * a.y / 1000, w: sw * a.w / 1000, h: sh * a.h / 1000 }, tpl, p);
        }
        stack(recipe.widgets).forEach(paint);
        // The car's own speed reading, docked like its other protected readings; always on when no layer shows the speed.
        function backupSpeed() {
            const b=pieces.placed.speed;
            if (!b) return;
            c.save();c.scale(sf,sf);c.translate(b.x,b.y);speedPill(kit(c,b.w,b.h,t,p.typeScale),p.state,p.accent);c.restore();
        }
        if (camera) {
            cameraPreview(c,camera,side,sf,dark);
            if (withAlert) {
                const r=pieces.placed.alert;
                rect(c,r.x*sf,r.y*sf,r.w*sf,r.h*sf,dark?'#492b24':'#f2d7ce');
                label(c,translated('doorOpen','Door open'),(r.x+r.w/2)*sf,(r.y+r.h*.50)*sf,r.h*.37*sf,dark?'#f3c4b6':'#722b19','center',650,r.w*.9*sf);
            }
            const alertBox=pieces.placed.alert;
            const overAlert=withAlert && !!speedBox && overlap({x:sx+sw*speedBox.x/1000,y:sy+sh*speedBox.y/1000,w:sw*speedBox.w/1000,h:sh*speedBox.h/1000},{x:alertBox.x*sf,y:alertBox.y*sf,w:alertBox.w*sf,h:alertBox.h*sf});
            if (!speedBox || overlap(speedBox,occupied) || overAlert) backupSpeed();
        }
        else if (options.scenario === 'hazard') {
            const scale = width / 1920, compact = options.panel === 480;
            const xx = (compact?386:100)*scale, yy = (compact?24:6)*scale, ww = (compact?256:336)*scale, hh = 44*scale;
            rect(c,xx,yy,ww,hh,dark?'#4c3526':'#f3d1a2');label(c,translated('potholeDistance','Pothole · {distance}',{distance:p.units && p.units.distance==='mi'?'85 yd':'80 m'}),xx+ww/2,yy+hh*.53,hh*.53,dark?'#fff0d9':'#533116','center',650);
            const hazard = {x:(xx-sx)/sw*1000,y:(yy-sy)/sh*1000,w:ww/sw*1000,h:hh/sh*1000};
            const digits = speedBox && {x:speedBox.x+speedBox.w*.22,y:speedBox.y+speedBox.h*.25,w:speedBox.w*.56,h:speedBox.h*.5};
            if(digits&&recipe.space==='panel'&&overlap(digits,hazard)) label(c,formatReading('speed',speed,p),width*.5,height*.105,height*.082,p.ink,'center',700);
        }
        if (!camera && !speedBox) backupSpeed();
        const compact=options.panel===480;
        label(c,'⬅',(compact?69:123)*sf+shiftX('left'),(compact?47:83)*sf+shiftY('left'),40*sf,p.edge);
        label(c,'➡',(compact?1851:1797)*sf+shiftX('right'),(compact?47:83)*sf+shiftY('right'),40*sf,p.edge);
        const rx=(compact?1472:1399)*sf+shiftX('right'), ry=(compact?47:83)*sf+shiftY('right');
        c.strokeStyle=dark?'#68be92':'#427960';c.lineWidth=1.3*sf;c.strokeRect(rx-15*sf,ry-10*sf,30*sf,20*sf);label(c,'OK',rx,ry,14*sf,dark?'#8dddb5':'#286e47','center',650);
        if(!recipe.widgets.some(w=>w.type==='gear' && !(occupied && overlap(w,occupied))))label(c,'P   R   N   D',width*.5+shiftX('gear'),(compact?451:686)*sf+shiftY('gear'),(compact?22:25)*sf,p.sub);
        if(!parked)label(c,'⌁  88  ▪▪▪',width*.373+shiftX('acc'),(compact?447:675)*sf+shiftY('acc'),18*sf,p.sub);

    }
    window.DashboardDesign = { templates, accents, colours, kinds, faces, signals, backgrounds, area, stack,
        minimum, fullCanvas, initial, empty, valid, geometry, overlap, addSlot, upgrade, cameraGeometry, cameraFrame, cameraHud, editableCamera, formatReading, preview, mapArt,
        elements, categories, bindsTo, third, labelText, hasLink, LABEL_MAX };
})();

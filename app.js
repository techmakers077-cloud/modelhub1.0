var CATEGORIES = ['All','Characters','Architecture','Vehicles','Furniture','Nature','Weapons','SciFi','Other'];
var THREED_FORMATS = ['GLB','GLTF'];
var currentView = 'home';
var models = [];
var currentModel = null;
var selectedFile = null;
var likedModels = JSON.parse(localStorage.getItem('mh_liked') || '[]');
var savedModels = JSON.parse(localStorage.getItem('mh_saved') || '[]');
var views = {};
var savedModelsList = [];

var SAMPLE_MODELS = [
  { id: 1, title: "Low Poly Dragon", description: "A stylized low-poly dragon perfect for games and animations. Features 2,500 polygons with hand-painted textures. Great for mobile games or cartoon-style projects.", authorName: "Alex Chen", category: "Characters", fileFormat: "GLB", fileSize: 1245000, fileName: "low-poly-dragon.glb", filePath: "", downloadCount: 342, views: 1890, createdAt: "2025-01-15T10:00:00Z" },
  { id: 2, title: "Modern Minimalist Sofa", description: "Clean and modern sofa design suitable for architectural visualization. Includes detailed cushions and realistic fabric texture.", authorName: "Maria Santos", category: "Furniture", fileFormat: "GLB", fileSize: 892000, fileName: "modern-sofa.glb", filePath: "", downloadCount: 156, views: 870, createdAt: "2025-01-18T14:30:00Z" },
  { id: 3, title: "Sci-Fi Hover Bike", description: "Futuristic hover bike concept with detailed engine parts, glowing elements, and weathering details. Perfect for cyberpunk scenes.", authorName: "Kai Nakamura", category: "Vehicles", fileFormat: "GLTF", fileSize: 3200000, fileName: "hover-bike.gltf", filePath: "", downloadCount: 528, views: 2450, createdAt: "2025-02-01T09:00:00Z" },
  { id: 4, title: "Medieval Castle", description: "Detailed medieval castle with towers, battlements, and courtyard. Optimized for game engines with LOD support.", authorName: "Erik Johansson", category: "Architecture", fileFormat: "OBJ", fileSize: 8750000, fileName: "medieval-castle.obj", filePath: "", downloadCount: 267, views: 1230, createdAt: "2025-02-10T16:00:00Z" },
  { id: 5, title: "Crystal Formation", description: "Procedural crystal cluster with translucent materials and realistic refraction. Perfect for fantasy environments.", authorName: "Luna Park", category: "Nature", fileFormat: "STL", fileSize: 456000, fileName: "crystal-cluster.stl", filePath: "", downloadCount: 89, views: 445, createdAt: "2025-02-20T11:00:00Z" },
  { id: 6, title: "Space Station Module", description: "Detailed space station module with solar panels, antennas, and docking ports. PBR materials with realistic metal surfaces.", authorName: "Tom Rodriguez", category: "SciFi", fileFormat: "FBX", fileSize: 5600000, fileName: "space-station.fbx", filePath: "", downloadCount: 412, views: 1780, createdAt: "2025-03-05T08:00:00Z" },
  { id: 7, title: "Fantasy Sword - Excalibur", description: "Legendary sword with ornate hilt, gem inlays, and weathered blade. Game-ready with clean topology. Includes sheath variant.", authorName: "Sarah Kim", category: "Weapons", fileFormat: "GLB", fileSize: 1890000, fileName: "excalibur.glb", filePath: "", downloadCount: 678, views: 3210, createdAt: "2025-03-15T13:00:00Z" },
  { id: 8, title: "Retro Arcade Machine", description: "Classic 80s arcade cabinet with CRT screen, joystick, and buttons. Fully UV unwrapped with neon light effects.", authorName: "Jake Wilson", category: "Furniture", fileFormat: "GLB", fileSize: 2100000, fileName: "arcade-machine.glb", filePath: "", downloadCount: 198, views: 920, createdAt: "2025-04-01T10:00:00Z" }
];

function initViews() {
  views = { home: document.getElementById('view-home'), upload: document.getElementById('view-upload'), success: document.getElementById('view-success'), detail: document.getElementById('view-detail'), detailLoading: document.getElementById('view-detail-loading') };
}
function showView(name) {
  Object.keys(views).forEach(function(k) { views[k].classList.remove('active'); });
  views[name].classList.add('active'); currentView = name; window.scrollTo(0, 0);
}
function goHome() { showView('home'); renderModels(); }
function goToUpload() { resetUploadForm(); showView('upload'); }
function goToSuccess(modelId) {
  document.getElementById('btn-view-model').onclick = function() { goToDetail(modelId); };
  document.getElementById('btn-upload-another').onclick = goToUpload; showView('success');
}
function goToDetail(id) { showView('detailLoading'); fetchModelDetail(id); }

document.querySelectorAll('.back-btn').forEach(function(btn) { btn.addEventListener('click', function() { goHome(); }); });

function fetchModels(search, category) {
  document.getElementById('loading-spinner').style.display = 'flex';
  document.getElementById('empty-state').style.display = 'none';
  document.getElementById('models-grid').innerHTML = '';
  setTimeout(function() {
    var results = models;
    if (search) { var s = search.toLowerCase(); results = results.filter(function(m) { return m.title.toLowerCase().indexOf(s) !== -1 || m.authorName.toLowerCase().indexOf(s) !== -1 || m.description.toLowerCase().indexOf(s) !== -1; }); }
    if (category && category !== 'All') { results = results.filter(function(m) { return m.category === category; }); }
    models = results; renderModels(); updateStats();
    document.getElementById('loading-spinner').style.display = 'none';
  }, 300);
}

function fetchModelDetail(id) {
  setTimeout(function() {
    var found = null;
    for (var i = 0; i < models.length; i++) { if (models[i].id === id) { found = models[i]; break; } }
    if (!found) { for (var j = 0; j < SAMPLE_MODELS.length; j++) { if (SAMPLE_MODELS[j].id === id) { found = SAMPLE_MODELS[j]; break; } } }
    if (found) { currentModel = found; found.views++; renderDetail(); showView('detail'); } else { goHome(); }
  }, 200);
}

function renderModels() {
  var grid = document.getElementById('models-grid'); var empty = document.getElementById('empty-state');
  if (models.length === 0) {
    grid.innerHTML = '';
    var hasFilters = document.getElementById('search-input').value || document.getElementById('category-select').value !== 'All';
    document.getElementById('empty-msg').textContent = hasFilters ? 'Try adjusting your search or filters' : 'Be the first to upload a 3D model!';
    empty.style.display = 'block'; return;
  }
  empty.style.display = 'none'; grid.innerHTML = models.map(createCard).join('');
  document.querySelectorAll('.model-card').forEach(function(card) {
    card.addEventListener('click', function() { goToDetail(parseInt(card.dataset.id)); });
  });
}

function createCard(m) {
  var catClass = 'cat-' + m.category.toLowerCase();
  var thumb = '<div class="thumb-placeholder"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg><p class="thumb-format">.' + m.fileFormat.toLowerCase() + '</p></div>';
  return '<div class="model-card" data-id="' + m.id + '"><div class="card-thumb">' + thumb + '<span class="card-badge ' + catClass + '">' + m.category + '</span><span class="card-format-badge">' + m.fileFormat + '</span></div><div class="card-body"><h3 class="card-title">' + esc(m.title) + '</h3><p class="card-desc">' + esc(m.description || 'No description provided.') + '</p><div class="card-meta"><span class="card-meta-item"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>' + esc(m.authorName) + '</span><span class="card-meta-item"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>' + m.downloadCount + '</span><span class="card-meta-item"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>' + m.views + '</span></div><div class="card-footer"><span class="card-footer-date"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>' + formatDate(m.createdAt) + '</span><span class="card-footer-size">' + formatSize(m.fileSize) + '</span></div></div></div>';
}

function renderDetail() {
  if (!currentModel) return; var m = currentModel;
  var catClass = 'cat-' + m.category.toLowerCase();
  document.getElementById('detail-title').textContent = m.title;
  document.getElementById('detail-desc').textContent = m.description || 'No description provided.';
  document.getElementById('detail-author').textContent = m.authorName;
  document.getElementById('detail-cat').textContent = m.category;
  document.getElementById('detail-fmt').textContent = m.fileFormat;
  document.getElementById('detail-size').textContent = formatSize(m.fileSize);
  document.getElementById('detail-date').textContent = formatDate(m.createdAt);
  document.getElementById('detail-downloads').textContent = m.downloadCount;
  document.getElementById('detail-views').textContent = m.views;
  document.getElementById('detail-filename').textContent = m.fileName;
  var catEl = document.getElementById('detail-category'); catEl.textContent = m.category; catEl.className = 'tag ' + catClass;
  document.getElementById('detail-format').textContent = '.' + m.fileFormat.toLowerCase();
  document.getElementById('btn-like').classList.toggle('liked', likedModels.indexOf(m.id) !== -1);
  document.getElementById('btn-save').classList.toggle('saved', savedModels.indexOf(m.id) !== -1);
  var vc = document.getElementById('detail-viewer');
  vc.innerHTML = '<div class="viewer-placeholder"><svg class="placeholder-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg><p class="placeholder-text">' + esc(m.title) + '</p><p class="placeholder-sub">' + m.fileFormat + ' format - Preview available after download</p></div>';
  var dBtn = document.getElementById('btn-download'); var dText = document.getElementById('download-btn-text');
  dBtn.onclick = function() {
    m.downloadCount++;
    dText.textContent = 'Downloaded!';
    document.getElementById('detail-downloads').textContent = m.downloadCount;
    setTimeout(function() { dText.textContent = 'Download Model'; }, 2000);
  };
  document.getElementById('btn-like').onclick = function() {
    var idx = likedModels.indexOf(m.id); if (idx === -1) likedModels.push(m.id); else likedModels.splice(idx, 1);
    localStorage.setItem('mh_liked', JSON.stringify(likedModels));
    document.getElementById('btn-like').classList.toggle('liked', likedModels.indexOf(m.id) !== -1);
  };
  document.getElementById('btn-save').onclick = function() {
    var idx = savedModels.indexOf(m.id); if (idx === -1) savedModels.push(m.id); else savedModels.splice(idx, 1);
    localStorage.setItem('mh_saved', JSON.stringify(savedModels));
    document.getElementById('btn-save').classList.toggle('saved', savedModels.indexOf(m.id) !== -1);
  };
  document.getElementById('btn-share').onclick = function() {
    var btn = document.getElementById('btn-share'); var orig = btn.innerHTML;
    btn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"/></svg> Copied!';
    setTimeout(function() { btn.innerHTML = orig; }, 2000);
  };
}

function resetUploadForm() {
  document.getElementById('upload-form').reset(); selectedFile = null;
  document.getElementById('drop-zone').classList.remove('has-file', 'dragging');
  document.getElementById('drop-zone-content').style.display = '';
  document.getElementById('file-selected').style.display = 'none';
  document.getElementById('upload-error').style.display = 'none';
  var btn = document.getElementById('btn-submit'); btn.disabled = false;
  btn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg> Publish Model';
}

function handleFile(file) {
  var ext = '.' + file.name.split('.').pop().toLowerCase();
  var allowed = ['.glb','.gltf','.obj','.stl','.fbx','.ply','.3mf','.usdz'];
  if (allowed.indexOf(ext) === -1) { showUploadError('Unsupported format. Allowed: ' + allowed.join(', ')); return; }
  if (file.size > 500 * 1024 * 1024) { showUploadError('File size exceeds 500MB limit'); return; }
  selectedFile = file;
  document.getElementById('file-name').textContent = file.name;
  document.getElementById('file-size').textContent = formatSize(file.size);
  document.getElementById('drop-zone').classList.add('has-file');
  document.getElementById('drop-zone-content').style.display = 'none';
  document.getElementById('file-selected').style.display = 'flex';
  document.getElementById('upload-error').style.display = 'none';
}

function showUploadError(msg) {
  document.getElementById('upload-error-text').textContent = msg;
  document.getElementById('upload-error').style.display = 'flex';
}

document.getElementById('file-input').addEventListener('change', function() { if (this.files[0]) handleFile(this.files[0]); });
document.getElementById('file-remove').addEventListener('click', function() {
  selectedFile = null; document.getElementById('file-input').value = '';
  document.getElementById('drop-zone').classList.remove('has-file');
  document.getElementById('drop-zone-content').style.display = '';
  document.getElementById('file-selected').style.display = 'none';
});
var dropZone = document.getElementById('drop-zone');
dropZone.addEventListener('dragover', function(e) { e.preventDefault(); this.classList.add('dragging'); });
dropZone.addEventListener('dragleave', function() { this.classList.remove('dragging'); });
dropZone.addEventListener('drop', function(e) { e.preventDefault(); this.classList.remove('dragging'); if (e.dataTransfer.files[0]) handleFile(e.dataTransfer.files[0]); });

document.getElementById('upload-form').addEventListener('submit', function(e) {
  e.preventDefault();
  var title = document.getElementById('form-title').value.trim();
  var desc = document.getElementById('form-desc').value.trim();
  var author = document.getElementById('form-author').value.trim();
  var category = document.getElementById('form-category').value;
  if (!title || !author || !category || !selectedFile) { showUploadError('Please fill in all fields and select a file'); return; }
  var btn = document.getElementById('btn-submit'); btn.disabled = true;
  btn.innerHTML = '<div class="spinner" style="width:20px;height:20px;border-width:2px;"></div> Uploading...';
  document.getElementById('upload-error').style.display = 'none';
  var newId = SAMPLE_MODELS.length + 1;
  if (models.length > 0) { var maxId = 0; models.forEach(function(m) { if (m.id > maxId) maxId = m.id; }); newId = maxId + 1; }
  var newModel = { id: newId, title: title, description: desc, authorName: author, category: category, fileFormat: selectedFile.name.split('.').pop().toUpperCase(), fileSize: selectedFile.size, fileName: selectedFile.name, filePath: "", downloadCount: 0, views: 0, createdAt: new Date().toISOString() };
  SAMPLE_MODELS.push(newModel);
  setTimeout(function() { btn.disabled = false; goToSuccess(newModel.id); }, 1000);
});

var searchDebounce;
document.getElementById('search-input').addEventListener('input', function() {
  clearTimeout(searchDebounce); var self = this;
  searchDebounce = setTimeout(function() { fetchModels(self.value.trim(), document.getElementById('category-select').value); }, 300);
});
document.getElementById('category-select').addEventListener('change', function() {
  fetchModels(document.getElementById('search-input').value.trim(), this.value); updatePills(this.value);
});

function buildPills() {
  var container = document.getElementById('category-pills');
  container.innerHTML = CATEGORIES.map(function(cat) { return '<button class="pill' + (cat === 'All' ? ' active' : '') + '" data-cat="' + cat + '">' + cat + '</button>'; }).join('');
  container.querySelectorAll('.pill').forEach(function(pill) { pill.addEventListener('click', function() {
    var cat = pill.dataset.cat; document.getElementById('category-select').value = cat;
    updatePills(cat); fetchModels(document.getElementById('search-input').value.trim(), cat);
  }); });
}
function updatePills(activeCat) { document.querySelectorAll('.pill').forEach(function(pill) { pill.classList.toggle('active', pill.dataset.cat === activeCat); }); }

function updateStats() {
  animateNumber('stat-models', models.length);
  animateNumber('stat-downloads', models.reduce(function(s, m) { return s + m.downloadCount; }, 0));
  animateNumber('stat-views', models.reduce(function(s, m) { return s + m.views; }, 0));
}
function animateNumber(id, target) {
  var el = document.getElementById(id); var start = parseInt(el.textContent) || 0;
  if (start === target) return; var dur = 600; var st = performance.now();
  function update(now) { var p = Math.min((now - st) / dur, 1); var eased = 1 - Math.pow(1 - p, 3); el.textContent = Math.round(start + (target - start) * eased).toLocaleString(); if (p < 1) requestAnimationFrame(update); }
  requestAnimationFrame(update);
}

function formatSize(bytes) { if (bytes === 0) return '0 B'; var k = 1024, sizes = ['B','KB','MB','GB']; var i = Math.floor(Math.log(bytes) / Math.log(k)); return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i]; }
function formatDate(dateStr) { return new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }); }
function esc(str) { var d = document.createElement('div'); d.textContent = str; return d.innerHTML; }

document.getElementById('btn-upload-nav').addEventListener('click', goToUpload);
document.getElementById('btn-upload-first').addEventListener('click', goToUpload);
document.getElementById('logo-link').addEventListener('click', function(e) { e.preventDefault(); goHome(); });

initViews(); buildPills();
models = JSON.parse(JSON.stringify(SAMPLE_MODELS));
renderModels(); updateStats();
import React, { useState, useEffect } from 'react';
import { 
  Search, RotateCw, Filter, Shield, AlertTriangle, Languages, 
  Download, Layers, MessageSquare, Heart, Share2, Globe, 
  Clock, ChevronDown, ChevronUp, RefreshCw, BarChart2, CheckCircle, HelpCircle,
  Activity, Terminal, Cpu, HardDrive
} from 'lucide-react';

const API_BASE = import.meta.env.VITE_API_BASE || (import.meta.env.DEV ? 'http://localhost:8000' : '');

const PLATFORMS = {
  twitter: { name: 'Twitter/X', color: '#1d9bf0', icon: '🐦' },
  reddit: { name: 'Reddit', color: '#ff4500', icon: '👽' },
  facebook: { name: 'Facebook', color: '#1877f2', icon: '👥' },
  instagram: { name: 'Instagram', color: '#e1306c', icon: '📸' },
  linkedin: { name: 'LinkedIn', color: '#0a66c2', icon: '💼' },
  youtube: { name: 'YouTube', color: '#ff0000', icon: '📺' },
  tiktok: { name: 'TikTok', color: '#00f2fe', icon: '🎵' }
};

const LANGUAGES_SUPPORTED = [
  { name: 'English', code: 'english' },
  { name: 'Hindi', code: 'hindi' },
  { name: 'Punjabi', code: 'punjabi' },
  { name: 'Spanish', code: 'spanish' },
  { name: 'French', code: 'french' },
  { name: 'German', code: 'german' },
  { name: 'Arabic', code: 'arabic' },
  { name: 'Chinese', code: 'chinese' },
  { name: 'Russian', code: 'russian' },
  { name: 'Japanese', code: 'japanese' }
];

const CATEGORIES = [
  'Application', 'Renewal', 'Appointments', 'Tatkal', 'Visa', 
  'Travel Issues', 'Government Announcements', 'Scams/Fraud', 'News', 'Personal Experiences'
];

function App() {
  // Posts & Stats state
  const [posts, setPosts] = useState([]);
  const [stats, setStats] = useState({
    platforms: {},
    categories: {},
    sentiments: {},
    total_active: 0,
    gibberish_filtered: 0
  });
  
  // Loading & Action states
  const [isLoading, setIsLoading] = useState(true);
  const [isScraping, setIsScraping] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  
  // Filtering & Sorting state
  const [selectedPlatform, setSelectedPlatform] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedSentiment, setSelectedSentiment] = useState('');
  const [selectedRegion, setSelectedRegion] = useState('');
  const [selectedLanguage, setSelectedLanguage] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [showGibberish, setShowGibberish] = useState(false);
  const [clusteredView, setClusteredView] = useState(true);
  
  const [sortBy, setSortBy] = useState('time'); // time or engagement
  const [sortOrder, setSortOrder] = useState('desc');
  
  // Card-specific states
  const [translatedTexts, setTranslatedTexts] = useState({}); // { [postId_lang]: string }
  const [cardSelectedLang, setCardSelectedLang] = useState({}); // { postId: lang }
  const [loadingTranslations, setLoadingTranslations] = useState({}); // { [postId_lang]: boolean }
  const [expandedClusters, setExpandedClusters] = useState({}); // { clusterId: boolean }

  // Redesign state additions
  const [selectedPostId, setSelectedPostId] = useState(null);
  const [filtersExpanded, setFiltersExpanded] = useState(false);
  const [activeTab, setActiveTab] = useState('content'); // content, translation, engagement

  // Fetch posts & stats on filter change
  useEffect(() => {
    fetchData();
  }, [
    selectedPlatform, selectedCategory, selectedSentiment, 
    selectedRegion, selectedLanguage, searchQuery, showGibberish, 
    sortBy, sortOrder
  ]);

  const fetchData = async () => {
    setIsLoading(true);
    setErrorMessage('');
    try {
      const params = new URLSearchParams();
      if (selectedPlatform) params.append('platform', selectedPlatform);
      if (selectedCategory) params.append('category', selectedCategory);
      if (selectedSentiment) params.append('sentiment', selectedSentiment);
      if (selectedRegion) params.append('region', selectedRegion);
      if (selectedLanguage) params.append('language', selectedLanguage);
      if (searchQuery) params.append('search', searchQuery);
      params.append('is_gibberish', showGibberish ? 'true' : 'false');
      params.append('sort_by', sortBy);
      params.append('sort_order', sortOrder);
      
      const postsRes = await fetch(`${API_BASE}/api/posts?${params.toString()}`);
      if (!postsRes.ok) throw new Error('Failed to load posts');
      const postsData = await postsRes.json();
      setPosts(postsData);

      // Default select first post if not already selected or not in database
      if (postsData && postsData.length > 0) {
        setSelectedPostId(prev => {
          if (prev && postsData.some(p => p.id === prev)) {
            return prev;
          }
          return postsData[0].id;
        });
      } else {
        setSelectedPostId(null);
      }

      const statsRes = await fetch(`${API_BASE}/api/stats`);
      if (!statsRes.ok) throw new Error('Failed to load stats');
      const statsData = await statsRes.json();
      setStats(statsData);
    } catch (err) {
      setErrorMessage('Unable to connect to the backend server. Make sure it is running on port 8000.');
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  // Trigger manual scrape
  const handleScrapeTrigger = async () => {
    setIsScraping(true);
    setErrorMessage('');
    try {
      const res = await fetch(`${API_BASE}/api/scrape/trigger`, { method: 'POST' });
      if (!res.ok) throw new Error('Scraping request failed');
      await fetchData();
    } catch (err) {
      setErrorMessage('Scraping trigger failed. Check backend status.');
      console.error(err);
    } finally {
      setIsScraping(false);
    }
  };

  // Translate specific post content
  const handleTranslateCard = async (postId, langCode) => {
    if (langCode === 'english' || !langCode) {
      setCardSelectedLang(prev => ({ ...prev, [postId]: '' }));
      return;
    }
    
    const cacheKey = `${postId}_${langCode}`;
    setCardSelectedLang(prev => ({ ...prev, [postId]: langCode }));

    if (translatedTexts[cacheKey]) return; 

    setLoadingTranslations(prev => ({ ...prev, [cacheKey]: true }));
    try {
      const res = await fetch(`${API_BASE}/api/posts/${postId}/translate?lang=${langCode}`);
      if (!res.ok) throw new Error('Translation failed');
      const data = await res.json();
      setTranslatedTexts(prev => ({ ...prev, [cacheKey]: data.translated_text }));
    } catch (err) {
      console.error(err);
      setTranslatedTexts(prev => ({ ...prev, [cacheKey]: 'Translation service unreachable. Please check nlp_engine logs.' }));
    } finally {
      setLoadingTranslations(prev => ({ ...prev, [cacheKey]: false }));
    }
  };

  // Toggle cluster view expand/collapse
  const toggleExpandCluster = (clusterId) => {
    setExpandedClusters(prev => ({ ...prev, [clusterId]: !prev[clusterId] }));
  };

  // Export handlers
  const handleExportCSV = () => {
    const params = new URLSearchParams();
    if (selectedPlatform) params.append('platform', selectedPlatform);
    if (selectedCategory) params.append('category', selectedCategory);
    if (selectedSentiment) params.append('sentiment', selectedSentiment);
    if (selectedRegion) params.append('region', selectedRegion);
    if (selectedLanguage) params.append('language', selectedLanguage);
    if (searchQuery) params.append('search', searchQuery);
    params.append('is_gibberish', showGibberish ? 'true' : 'false');
    window.open(`${API_BASE}/api/export/csv?${params.toString()}`);
  };

  const handleExportPDF = () => {
    const params = new URLSearchParams();
    if (selectedPlatform) params.append('platform', selectedPlatform);
    if (selectedCategory) params.append('category', selectedCategory);
    if (selectedSentiment) params.append('sentiment', selectedSentiment);
    if (selectedRegion) params.append('region', selectedRegion);
    if (selectedLanguage) params.append('language', selectedLanguage);
    if (searchQuery) params.append('search', searchQuery);
    params.append('is_gibberish', showGibberish ? 'true' : 'false');
    window.open(`${API_BASE}/api/export/pdf?${params.toString()}`);
  };

  // Group posts by clusters
  const getClusteredGroups = () => {
    const clusters = {};
    const unclustered = [];
    
    posts.forEach(post => {
      if (post.cluster_id !== null && post.cluster_id !== undefined) {
        if (!clusters[post.cluster_id]) {
          clusters[post.cluster_id] = [];
        }
        clusters[post.cluster_id].push(post);
      } else {
        unclustered.push(post);
      }
    });
    
    return { clusters, unclustered };
  };

  const { clusters, unclustered } = getClusteredGroups();
  const selectedPost = posts.find(p => p.id === selectedPostId);

  // Stats summary helper
  const totalScraped = (stats.total_active || 0) + (stats.gibberish_filtered || 0);

  return (
    <div className="cyber-app-container">
      {/* Visual cyber backgrounds */}
      <div className="cyber-grid-overlay"></div>
      <div className="cyber-bg-lights">
        <div className="cyber-bg-light-cyan"></div>
        <div className="cyber-bg-light-violet"></div>
      </div>

      {/* TOP CONTROL NAVIGATION */}
      <nav className="cyber-nav">
        <div className="cyber-logo-area">
          <div className="cyber-logo-icon">🛂</div>
          <div>
            <h1 className="cyber-logo-text">Zebvo</h1>
            <div className="cyber-logo-subtitle">Passport Intelligence Telemetry Deck</div>
          </div>
        </div>

        {/* Live system state */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div className="cyber-status-pulse">
            <span className="cyber-dot"></span>
            SYS STATUS: ONLINE
          </div>
          
          {/* Main search */}
          <div className="cyber-search-wrapper">
            <Search size={16} className="cyber-search-icon" />
            <input 
              type="text" 
              placeholder="SCAN TELEMETRY UNITS FOR KEYWORDS..."
              className="cyber-search-input"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          {/* Scrape action */}
          <button 
            onClick={handleScrapeTrigger}
            disabled={isScraping}
            className="btn-cyber-primary"
            title="Force scrape cycle"
          >
            {isScraping ? (
              <RefreshCw size={12} className="animate-spin" style={{ animation: 'spin 1.5s linear infinite' }} />
            ) : (
              <Cpu size={12} />
            )}
            <span>{isScraping ? 'SCRAPING...' : 'TRIGGER SCRAPE'}</span>
          </button>

          {/* Collapsible Filter Button */}
          <button 
            onClick={() => setFiltersExpanded(prev => !prev)}
            className={`btn-cyber-secondary ${filtersExpanded ? 'active' : ''}`}
          >
            <Filter size={12} />
            <span>FILTERS</span>
            {filtersExpanded ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
          </button>
        </div>
      </nav>

      {/* COLLAPSIBLE FILTER DRAWER PANEL */}
      {filtersExpanded && (
        <div className="cyber-filter-drawer">
          <div className="cyber-filter-group">
            <label className="cyber-filter-label">Data Feed Origin</label>
            <select 
              value={selectedPlatform} 
              onChange={(e) => setSelectedPlatform(e.target.value)}
              className="cyber-filter-select"
            >
              <option value="">ALL SOURCES</option>
              {Object.keys(PLATFORMS).map(key => (
                <option key={key} value={key}>{PLATFORMS[key].name}</option>
              ))}
            </select>
          </div>

          <div className="cyber-filter-group">
            <label className="cyber-filter-label">Topic Category</label>
            <select 
              value={selectedCategory} 
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="cyber-filter-select"
            >
              <option value="">ALL TOPICS</option>
              {CATEGORIES.map(cat => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>

          <div className="cyber-filter-group">
            <label className="cyber-filter-label">Sentiment Filter</label>
            <select 
              value={selectedSentiment} 
              onChange={(e) => setSelectedSentiment(e.target.value)}
              className="cyber-filter-select"
            >
              <option value="">ALL SENTIMENTS</option>
              <option value="Positive">🟢 Positive Tone</option>
              <option value="Neutral">🟡 Neutral Tone</option>
              <option value="Negative">🔴 Negative Tone</option>
            </select>
          </div>

          <div className="cyber-filter-group">
            <label className="cyber-filter-label">Region Code</label>
            <select 
              value={selectedRegion} 
              onChange={(e) => setSelectedRegion(e.target.value)}
              className="cyber-filter-select"
            >
              <option value="">ALL REGIONS</option>
              <option value="India">India</option>
              <option value="USA">USA</option>
              <option value="Spain">Spain</option>
              <option value="Japan">Japan</option>
              <option value="Global">Global</option>
            </select>
          </div>

          <div className="cyber-filter-group">
            <label className="cyber-filter-label">Source Language</label>
            <select 
              value={selectedLanguage} 
              onChange={(e) => setSelectedLanguage(e.target.value)}
              className="cyber-filter-select"
            >
              <option value="">ALL LANGUAGES</option>
              <option value="English">English</option>
              <option value="Hindi">Hindi</option>
              <option value="Punjabi">Punjabi</option>
              <option value="Spanish">Spanish</option>
              <option value="Japanese">Japanese</option>
            </select>
          </div>

          {/* Sort selector */}
          <div className="cyber-filter-group">
            <label className="cyber-filter-label">Metrics Sort</label>
            <div style={{ display: 'flex', gap: '4px' }}>
              <select 
                value={sortBy} 
                onChange={(e) => setSortBy(e.target.value)}
                className="cyber-filter-select"
                style={{ flexGrow: 1 }}
              >
                <option value="time">TIMESTAMP</option>
                <option value="engagement">ENGAGEMENT</option>
              </select>
              <select 
                value={sortOrder} 
                onChange={(e) => setSortOrder(e.target.value)}
                className="cyber-filter-select"
              >
                <option value="desc">DESC</option>
                <option value="asc">ASC</option>
              </select>
            </div>
          </div>

          {/* Spam / Gibberish Switch */}
          <div className="cyber-filter-group">
            <label className="cyber-filter-label">Audit Engine</label>
            <div className="cyber-switch-container">
              <span className="cyber-switch-label">Spam Block (Gibberish)</span>
              <label className="cyber-switch">
                <input 
                  type="checkbox" 
                  checked={!showGibberish} 
                  onChange={(e) => setShowGibberish(!e.target.checked)}
                />
                <span className="cyber-slider"></span>
              </label>
            </div>
          </div>

          {/* View Cluster Switch */}
          <div className="cyber-filter-group">
            <label className="cyber-filter-label">NLP Clustered Threads</label>
            <div className="cyber-switch-container">
              <span className="cyber-switch-label">Similar Collapsed</span>
              <label className="cyber-switch">
                <input 
                  type="checkbox" 
                  checked={clusteredView} 
                  onChange={(e) => setClusteredView(e.target.checked)}
                />
                <span className="cyber-slider"></span>
              </label>
            </div>
          </div>
        </div>
      )}

      {/* Error alert */}
      {errorMessage && (
        <div style={{ backgroundColor: 'rgba(255, 42, 95, 0.1)', borderBottom: '1px solid var(--cyber-danger)', padding: '12px 24px', color: 'var(--cyber-danger)', display: 'flex', alignItems: 'center', gap: '12px', fontSize: '13px', zIndex: 80 }}>
          <AlertTriangle size={16} />
          <div>
            <strong>NETWORK DEVIATION:</strong> {errorMessage}
          </div>
        </div>
      )}

      {/* SPLIT SCREEN WORKSPACE */}
      <div className="cyber-workspace">
        
        {/* LEFT COLUMN: LISTING & MINIMAL ANALYTICS */}
        <aside className="cyber-feed-pane cyber-scrollable">
          {/* Quick Metrics display */}
          <div className="cyber-mini-stats">
            <div className="mini-stat-card">
              <span className="mini-stat-label">Total Ingested Units</span>
              <span className="mini-stat-value">{totalScraped}</span>
              <div className="mini-stat-bar-outer">
                <div className="mini-stat-bar-inner" style={{ width: '100%' }}></div>
              </div>
            </div>
            
            <div className="mini-stat-card">
              <span className="mini-stat-label">Clean Workspace</span>
              <span className="mini-stat-value">{stats.total_active || 0}</span>
              <div className="mini-stat-bar-outer">
                <div 
                  className="mini-stat-bar-inner" 
                  style={{ 
                    width: `${Math.round(((stats.total_active || 0) / (totalScraped || 1)) * 100)}%`,
                    backgroundColor: 'var(--cyber-accent)',
                    boxShadow: '0 0 5px var(--cyber-accent)'
                  }}
                ></div>
              </div>
            </div>
          </div>

          {/* List Feed cards */}
          <div className="cyber-feed-deck">
            {isLoading ? (
              // Cyber Skeleton Loading
              Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="shimmer-cyber" style={{ height: '90px', width: '100%', marginBottom: '8px' }}></div>
              ))
            ) : posts.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '40px 16px', color: 'var(--text-cyber-muted)' }}>
                <HelpCircle size={32} style={{ color: 'var(--cyber-primary)', margin: '0 auto 12px', opacity: 0.6 }} />
                <div style={{ fontSize: '13px', fontWeight: 'bold' }}>NO ACTIVE UNITS FOUND</div>
                <p style={{ fontSize: '11px', marginTop: '6px', lineHeight: 1.4 }}>
                  No posts fit telemetry search parameter grid. Adjust filters or trigger a fresh scrape.
                </p>
                <button onClick={handleScrapeTrigger} className="btn-cyber-primary" style={{ marginTop: '14px' }}>
                  RUN SYSTEM SCRAPER
                </button>
              </div>
            ) : (
              <>
                {clusteredView ? (
                  <>
                    {/* Clustered Event Folders */}
                    {Object.keys(clusters).map(clusterId => {
                      const clusterPosts = clusters[clusterId];
                      const isExpanded = expandedClusters[clusterId] || false;
                      const representative = clusterPosts[0];
                      
                      return (
                        <div key={`cluster-${clusterId}`} className="cyber-cluster-group">
                          <div 
                            className="cyber-cluster-header"
                            onClick={() => toggleExpandCluster(clusterId)}
                          >
                            <span className="cyber-cluster-title">
                              <Layers size={13} style={{ color: 'var(--cyber-primary)' }} />
                              {representative.category}
                            </span>
                            <span className="cyber-cluster-count">
                              {clusterPosts.length} SIMILAR
                            </span>
                          </div>
                          
                          {isExpanded && (
                            <div className="cyber-cluster-children">
                              {clusterPosts.map(post => (
                                <div 
                                  key={post.id}
                                  className={`scan-card sent-${post.sentiment} ${selectedPostId === post.id ? 'selected' : ''}`}
                                  onClick={() => setSelectedPostId(post.id)}
                                >
                                  <div className="scan-card-header">
                                    <span className="scan-card-user">{post.username}</span>
                                    <span className="scan-card-platform">
                                      {PLATFORMS[post.platform.toLowerCase()]?.icon || '🔗'}
                                    </span>
                                  </div>
                                  <p className="scan-card-summary">
                                    {post.is_gibberish ? '[SPAM CONTENT BLOCKED]' : post.summary}
                                  </p>
                                  <div className="scan-card-meta">
                                    <span>{new Date(post.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                                    <span className="cyber-badge-group">
                                      <span className="scan-card-badge">{post.region}</span>
                                    </span>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })}

                    {/* Unclustered single units */}
                    {unclustered.map(post => (
                      <div 
                        key={post.id}
                        className={`scan-card sent-${post.sentiment} ${selectedPostId === post.id ? 'selected' : ''}`}
                        onClick={() => setSelectedPostId(post.id)}
                      >
                        <div className="scan-card-header">
                          <span className="scan-card-user">{post.username}</span>
                          <span className="scan-card-platform">
                            {PLATFORMS[post.platform.toLowerCase()]?.icon || '🔗'} {post.platform}
                          </span>
                        </div>
                        <p className="scan-card-summary">
                          {post.is_gibberish ? '[SPAM BLOCKED]' : post.summary}
                        </p>
                        <div className="scan-card-meta">
                          <span>{new Date(post.timestamp).toLocaleDateString()}</span>
                          <span className="cyber-badge-group">
                            <span className="scan-card-badge">{post.category}</span>
                            <span className="scan-card-badge">{post.region}</span>
                          </span>
                        </div>
                      </div>
                    ))}
                  </>
                ) : (
                  // Flat listing
                  posts.map(post => (
                    <div 
                      key={post.id}
                      className={`scan-card sent-${post.sentiment} ${selectedPostId === post.id ? 'selected' : ''}`}
                      onClick={() => setSelectedPostId(post.id)}
                    >
                      <div className="scan-card-header">
                        <span className="scan-card-user">{post.username}</span>
                        <span className="scan-card-platform">
                          {PLATFORMS[post.platform.toLowerCase()]?.icon || '🔗'} {post.platform}
                        </span>
                      </div>
                      <p className="scan-card-summary">
                        {post.is_gibberish ? '[SPAM BLOCK]' : post.summary}
                      </p>
                      <div className="scan-card-meta">
                        <span>{new Date(post.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                        <span className="cyber-badge-group">
                          <span className="scan-card-badge">{post.category}</span>
                          <span className="scan-card-badge">{post.region}</span>
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </>
            )}
          </div>
        </aside>

        {/* RIGHT COLUMN: DETAIL TELEMETRY INSPECTOR & GLOBAL SYSTEM METRICS */}
        <main className="cyber-inspector-pane">
          {selectedPost ? (
            <div className="telemetry-screen">
              {/* Grid scanning effect overlays */}
              <div className="telemetry-scan-overlay"></div>
              <div className="telemetry-scan-line"></div>
              
              {/* Header Title bar */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-cyber)', paddingBottom: '14px', zIndex: 20 }}>
                <div>
                  <h2 style={{ fontFamily: 'var(--font-mono)', fontSize: '18px', color: 'var(--cyber-primary)' }}>
                    [UNIT INSPECTOR // ID-{selectedPost.id}]
                  </h2>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'var(--text-cyber-muted)', marginTop: '2px' }}>
                    GEO TELEMETRY: {selectedPost.region} // INGEST TIME: {new Date(selectedPost.timestamp).toLocaleString()}
                  </div>
                </div>

                {/* Export panel */}
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button onClick={handleExportCSV} className="btn-cyber-secondary" style={{ padding: '6px 12px', fontSize: '11px' }}>
                    <Download size={12} /> CSV EXPORT
                  </button>
                  <button onClick={handleExportPDF} className="btn-cyber-secondary" style={{ padding: '6px 12px', fontSize: '11px' }}>
                    <Download size={12} /> PDF EXPORT
                  </button>
                </div>
              </div>

              {/* Main detailed metadata panels */}
              <div className="telemetry-hud-grid" style={{ zIndex: 20 }}>
                {/* Panel 1: User data */}
                <div className="telemetry-panel">
                  <div className="telemetry-title">
                    <Activity size={12} /> INGEST ORIGIN DETAILS
                  </div>
                  <div className="metrics-list">
                    <div className="metrics-item">
                      <span className="metrics-name">User Account:</span>
                      <span className="metrics-val">{selectedPost.username}</span>
                    </div>
                    <div className="metrics-item">
                      <span className="metrics-name">Network handle:</span>
                      <span className="metrics-val">{selectedPost.user_handle || 'Not Indexed'}</span>
                    </div>
                    <div className="metrics-item">
                      <span className="metrics-name">Social Platform:</span>
                      <span className="metrics-val" style={{ color: PLATFORMS[selectedPost.platform.toLowerCase()]?.color || 'white' }}>
                        {selectedPost.platform.toUpperCase()}
                      </span>
                    </div>
                    <div className="metrics-item">
                      <span className="metrics-name">Original Language:</span>
                      <span className="metrics-val" style={{ textTransform: 'capitalize' }}>
                        {selectedPost.language || 'English'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Panel 2: NLP categorizer telemetry */}
                <div className="telemetry-panel">
                  <div className="telemetry-title">
                    <Terminal size={12} /> NLP ENGINE REPORT
                  </div>
                  <div className="metrics-list">
                    <div className="metrics-item">
                      <span className="metrics-name">Categorization:</span>
                      <span className="metrics-val" style={{ color: 'var(--cyber-primary)' }}>
                        {selectedPost.category.toUpperCase()}
                      </span>
                    </div>
                    <div className="metrics-item">
                      <span className="metrics-name">Sentiment Analysis:</span>
                      <span className={`cyber-tag-sentiment cyber-tag-${selectedPost.sentiment}`}>
                        {selectedPost.sentiment}
                      </span>
                    </div>
                    <div className="metrics-item">
                      <span className="metrics-name">Spam Audit status:</span>
                      <span className="metrics-val" style={{ color: selectedPost.is_gibberish ? 'var(--cyber-danger)' : 'var(--cyber-accent)' }}>
                        {selectedPost.is_gibberish ? 'BLOCKED/GIBBERISH' : 'AUDITED/CLEAN'}
                      </span>
                    </div>
                    <div className="metrics-item">
                      <span className="metrics-name">Clustering event:</span>
                      <span className="metrics-val">
                        {selectedPost.cluster_id !== null && selectedPost.cluster_id !== undefined ? `CLUSTER #${selectedPost.cluster_id}` : 'ISOLATED EVENT'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* AI Summarized Block */}
              {!selectedPost.is_gibberish && (
                <div className="cyber-summary-box" style={{ zIndex: 20 }}>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'var(--cyber-secondary)', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '8px', textTransform: 'uppercase' }}>
                    <Shield size={12} /> AI SUMMARY SHIELD (~30 words)
                  </div>
                  <p style={{ fontFamily: 'var(--font-mono)', color: 'white', fontStyle: 'italic', fontSize: '13px' }}>
                    "{selectedPost.summary}"
                  </p>
                </div>
              )}

              {/* Content Panel tabs layout */}
              <div style={{ display: 'flex', flexDirection: 'column', flexGrow: 1, zIndex: 20 }}>
                <div className="cyber-tabs">
                  <button 
                    onClick={() => setActiveTab('content')} 
                    className={`cyber-tab ${activeTab === 'content' ? 'active' : ''}`}
                  >
                    Decrypted Content
                  </button>
                  <button 
                    onClick={() => setActiveTab('translation')} 
                    className={`cyber-tab ${activeTab === 'translation' ? 'active' : ''}`}
                  >
                    Translate Telemetry
                  </button>
                  <button 
                    onClick={() => setActiveTab('engagement')} 
                    className={`cyber-tab ${activeTab === 'engagement' ? 'active' : ''}`}
                  >
                    Meta Analytics
                  </button>
                </div>

                {/* Tab content 1: raw content */}
                {activeTab === 'content' && (
                  <div className="telemetry-panel" style={{ flexGrow: 1, display: 'flex', flexDirection: 'column' }}>
                    <div className="telemetry-title">RAW DECRYPTED INPUT FEED</div>
                    <div 
                      className="telemetry-content cyber-scrollable" 
                      style={{ 
                        flexGrow: 1, 
                        whiteSpace: 'pre-wrap', 
                        fontFamily: 'var(--font-mono)', 
                        color: 'var(--cyber-accent)',
                        backgroundColor: 'rgba(0,0,0,0.4)',
                        padding: '12px',
                        borderRadius: '4px',
                        border: '1px solid rgba(16, 185, 129, 0.15)',
                        maxHeight: '220px'
                      }}
                    >
                      {selectedPost.content}
                    </div>
                  </div>
                )}

                {/* Tab content 2: translations */}
                {activeTab === 'translation' && (
                  <div className="telemetry-panel" style={{ flexGrow: 1, display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    <div className="telemetry-title">AUTOMATED TRANSLATION DECK</div>
                    
                    {selectedPost.is_gibberish ? (
                      <div style={{ color: 'var(--cyber-danger)', fontSize: '12px', fontFamily: 'var(--font-mono)' }}>
                        TRANSLATION RETRACTED: Content verified as spam/gibberish auditing system.
                      </div>
                    ) : (
                      <>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <span style={{ fontSize: '11px', color: 'var(--text-cyber-muted)', fontFamily: 'var(--font-mono)' }}>TARGET SYSTEM LANGUAGE:</span>
                          <select 
                            value={cardSelectedLang[selectedPost.id] || ''} 
                            onChange={(e) => handleTranslateCard(selectedPost.id, e.target.value)}
                            className="cyber-filter-select"
                            style={{ height: '28px', padding: '0 8px' }}
                          >
                            <option value="">Original Language</option>
                            {LANGUAGES_SUPPORTED.map(l => (
                              <option key={l.code} value={l.code}>{l.name}</option>
                            ))}
                          </select>
                        </div>

                        <div 
                          className="telemetry-content cyber-scrollable" 
                          style={{ 
                            flexGrow: 1, 
                            backgroundColor: 'rgba(0,0,0,0.4)', 
                            padding: '12px', 
                            borderRadius: '4px', 
                            border: '1px solid rgba(0, 229, 255, 0.1)',
                            minHeight: '140px',
                            maxHeight: '180px'
                          }}
                        >
                          {cardSelectedLang[selectedPost.id] ? (
                            loadingTranslations[`${selectedPost.id}_${cardSelectedLang[selectedPost.id]}`] ? (
                              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-cyber-muted)' }}>
                                <RefreshCw size={12} className="animate-spin" style={{ animation: 'spin 1.5s linear infinite' }} />
                                Contacting Translation Node API...
                              </div>
                            ) : (
                              translatedTexts[`${selectedPost.id}_${cardSelectedLang[selectedPost.id]}`] || 'Select standard target language for instant translation scan.'
                            )
                          ) : (
                            <div style={{ color: 'var(--text-cyber-muted)' }}>
                              Unit is currently displaying raw language feed: <strong style={{ color: 'white' }}>{selectedPost.language || 'English'}</strong>. Select translation node target languages from the dropdown list.
                            </div>
                          )}
                        </div>
                      </>
                    )}
                  </div>
                )}

                {/* Tab content 3: engagement statistics */}
                {activeTab === 'engagement' && (
                  <div className="telemetry-panel" style={{ flexGrow: 1, display: 'flex', flexDirection: 'column', gap: '16px' }}>
                    <div className="telemetry-title">SOCIAL ENGAGEMENT DIALS</div>
                    
                    <div className="cyber-telemetry-stats">
                      <div className="telemetry-dial">
                        <span className="dial-value" style={{ color: '#ef4444' }}>{selectedPost.likes}</span>
                        <span className="dial-label">Likes / Hearts</span>
                      </div>
                      
                      <div className="telemetry-dial">
                        <span className="dial-value" style={{ color: 'var(--cyber-primary)' }}>{selectedPost.comments}</span>
                        <span className="dial-label">Comments</span>
                      </div>
                      
                      <div className="telemetry-dial">
                        <span className="dial-value" style={{ color: 'var(--cyber-secondary)' }}>{selectedPost.shares}</span>
                        <span className="dial-label">Shares / Retweets</span>
                      </div>
                    </div>

                    {/* Engagement bar dial */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: 'var(--font-mono)', fontSize: '9px', color: 'var(--text-cyber-muted)' }}>
                        <span>ENGAGEMENT WEIGHT DECK:</span>
                        <span>{selectedPost.likes + selectedPost.comments + selectedPost.shares} total score</span>
                      </div>
                      <div className="scan-indicator-bar">
                        <div 
                          className="scan-indicator-fill" 
                          style={{ 
                            width: `${Math.min(100, Math.round(((selectedPost.likes + selectedPost.comments + selectedPost.shares) / 500) * 100))}%`,
                            background: 'var(--grad-cyber-hud)'
                          }}
                        ></div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : (
            // If no post selected, display beautiful global dashboard view
            <div className="telemetry-screen-empty">
              <div className="telemetry-cyber-pulse">🎛️</div>
              <h2 style={{ fontFamily: 'var(--font-mono)', fontSize: '18px', color: 'var(--cyber-primary)' }}>
                PASSPORT DATA DECK: STANDBY STATE
              </h2>
              <p style={{ maxWidth: '460px', fontSize: '12px', lineHeight: 1.5, color: 'var(--text-cyber-muted)' }}>
                System initialized. Please select a scanned passport telemetry unit from the left feed deck to decrypt full original content, access NLP translations, AI summarization modules, and social engagement weight metrics.
              </p>

              {/* Central Status widgets */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', width: '100%', maxWidth: '600px', marginTop: '24px', textAlign: 'left' }}>
                <div className="cyber-chart-card">
                  <div className="cyber-chart-title">Platform Distribution</div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '8px' }}>
                    {Object.keys(PLATFORMS).map(plat => {
                      const count = stats.platforms[plat] || 0;
                      const pct = Math.round((count / (stats.total_active || 1)) * 100);
                      return (
                        <div key={plat} style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <span style={{ fontSize: '14px', width: '18px' }}>{PLATFORMS[plat].icon}</span>
                          <div style={{ flexGrow: 1 }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: 'var(--font-mono)', fontSize: '9px', color: 'var(--text-cyber-primary)' }}>
                              <span>{PLATFORMS[plat].name.split('/')[0]}</span>
                              <span>{count} units</span>
                            </div>
                            <div className="scan-indicator-bar" style={{ height: '3px', marginTop: '2px' }}>
                              <div className="scan-indicator-fill" style={{ width: `${pct}%`, backgroundColor: PLATFORMS[plat].color, boxShadow: `0 0 6px ${PLATFORMS[plat].color}` }}></div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="cyber-chart-card">
                  <div className="cyber-chart-title">Public Sentiment index</div>
                  
                  {/* Percentage grid */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', marginTop: '16px' }}>
                    <div style={{ display: 'flex', height: '14px', borderRadius: '2px', overflow: 'hidden' }}>
                      {['Positive', 'Neutral', 'Negative'].map(sent => {
                        const count = stats.sentiments[sent] || 0;
                        const pct = (count / (stats.total_active || 1)) * 100;
                        const colorMap = { Positive: 'var(--cyber-accent)', Neutral: 'var(--cyber-warning)', Negative: 'var(--cyber-danger)' };
                        if (count === 0) return null;
                        return (
                          <div 
                            key={sent} 
                            style={{ 
                              width: `${pct}%`, 
                              backgroundColor: colorMap[sent],
                              boxShadow: `inset 0 0 6px rgba(0,0,0,0.3)`
                            }}
                            title={`${sent}: ${count}`}
                          ></div>
                        );
                      })}
                    </div>

                    <div className="metrics-list">
                      <div className="metrics-item">
                        <span className="metrics-name" style={{ color: 'var(--cyber-accent)' }}>🟢 Positive Sentiment:</span>
                        <span className="metrics-val">{stats.sentiments['Positive'] || 0}</span>
                      </div>
                      <div className="metrics-item">
                        <span className="metrics-name" style={{ color: 'var(--cyber-warning)' }}>🟡 Neutral Sentiment:</span>
                        <span className="metrics-val">{stats.sentiments['Neutral'] || 0}</span>
                      </div>
                      <div className="metrics-item">
                        <span className="metrics-name" style={{ color: 'var(--cyber-danger)' }}>🔴 Negative Sentiment:</span>
                        <span className="metrics-val">{stats.sentiments['Negative'] || 0}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

export default App;

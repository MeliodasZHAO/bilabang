import {apiUrl,sitesIdentityEnabled} from './deployment.js';
import CommunityReviews from './CommunityReviews.jsx';
import Select from './Select.jsx';
import React, { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  LinkSimple,
  ArrowUpRight,
  ArrowRight,
  MapPin,
  Mountains,
  Star,
  Plus,
  MagnifyingGlass,
  X,
  Check,
  ShieldCheck,
  Compass,
  UploadSimple,
  List,
  SignOut,
  Flag,
  Path,
  Drop,
  UserCircle,
} from "@phosphor-icons/react";
import {hasPublicPhoto,publicPhoto} from "./public-place-media.js";
import "./theme.css";
import "./style.css";
import './controls.css';
import './pages.css';
import './editorial.css';
import DiscoveryEdition from './DiscoveryEdition.jsx';
import { recordTraffic } from './traffic.js';
import PlaceGallery from './PlaceGallery.jsx';
import ContactPage from './ContactPage.jsx';
const EditorialPlaces=React.lazy(()=>import('./EditorialPlaces.jsx'));
import LegalPage,{LegalContent} from './LegalPage.jsx';
import {AgreementFields,agreementPayload,AccountRestriction} from './AccountAgreement.jsx';
import {registrationPasswordError} from './account-policy.js';
import RegionPicker from './RegionPicker.jsx';
import AdminDesk from './AdminDesk.jsx';
import ReceiptPanel from './ReceiptPanel.jsx';
import {api} from './api.js';
import SubmissionWizard from './SubmissionWizard.jsx';
import {withinRegion,regionLabel,regionMap} from './regions.js';
const labels = {
  overall: "综合推荐",
  scenery: "风景最美",
  cleanliness: "干净安心",
  access: "轻松到达",
  facilities: "设施齐全",
};
const dateNow = new Date().toISOString().slice(0, 10);
const pagePaths={editorial:'/editorial',contact:'/contact',submit:'/share',terms:'/terms',privacy:'/privacy',rules:'/rules'};
const pageHref = view => pagePaths[view] || (view === 'discover' ? '/' : '/?view=' + view);
const readView = () => Object.keys(pagePaths).find(key=>pagePaths[key]===location.pathname)||(['discover','ranking','about','admin','submit','contact'].includes(new URLSearchParams(location.search).get('view'))?new URLSearchParams(location.search).get('view'):'discover');
const readSort = params => Object.hasOwn(labels, params.get('sort')) ? params.get('sort') : 'overall';
function App() {
  const [failedPhotos,setFailedPhotos]=useState([]);
  const menuButton = useRef(null);
  const hideFailedPhoto=id=>setFailedPhotos(old=>old.includes(id)?old:[...old,id]);
  const [places, setPlaces] = useState([]),
    [loading, setLoading] = useState(true),
    [error, setError] = useState(""),
    [user, setUser] = useState(null),
    [config, setConfig] = useState({}),
    [view, setView] = useState(readView),
    [modal, setModal] = useState(null),
    [detail, setDetail] = useState(new URLSearchParams(location.search).has("place")?{loading:true}:null),
    [query, setQuery] = useState(new URLSearchParams(location.search).get("q")||""),
    [country, setCountry] = useState(new URLSearchParams(location.search).get("region")||""),
    [sort, setSort] = useState(() => readSort(new URLSearchParams(location.search))),
    [toast, setToast] = useState(""),
    [menu, setMenu] = useState(false);
  const updateRegion=(value)=>{const url=new URL(location.href);if(value)url.searchParams.set('region',value);else url.searchParams.delete('region');history.pushState(null,'',url);setCountry(value);};
  useEffect(()=>{const listener=()=>{const p=new URLSearchParams(location.search);setCountry(p.get('region')||'');setQuery(p.get('q')||'');setSort(Object.hasOwn(labels,p.get('sort'))?p.get('sort'):'overall');setView(readView());};window.addEventListener('popstate',listener);return()=>window.removeEventListener('popstate',listener);},[]);
  useEffect(()=>{const params=new URLSearchParams(location.search);if(query)params.set('q',query);else params.delete('q');if(sort!=='overall')params.set('sort',sort);else params.delete('sort');history.replaceState(history.state,'',location.pathname+(params.size?'?'+params:'')+location.hash);},[query,sort]);
  function openPlace(place){
    history.replaceState({...history.state,scrollY:window.scrollY},'',location.href);
    const params=new URLSearchParams(location.search);params.set('place',place.id);
    history.pushState({fromList:true},'','/?'+params);
    setDetail({place});setModal(null);setMenu(false);window.scrollTo(0,0);
  }
  function closeModal(){setModal(null);}
  function returnToList(){
    if(history.state?.fromList){history.back();return;}
    navigate(view, view === 'discover' ? '/#explore' : pageHref(view));
  }
  function jumpToPlaceSection(event) {
    if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const anchor = event.target.closest('a');
    if (!anchor) return;
    const section = document.getElementById(anchor.hash.slice(1));
    if (!section) return;
    event.preventDefault();
    history.replaceState(history.state, '', anchor.hash);
    section.scrollIntoView();
  }
  useEffect(()=>{
    if(loading||error)return;
    const restore=()=>{const id=new URLSearchParams(location.search).get('place');const place=places.find(p=>p.id===id&&hasPublicPhoto(p)&&!failedPhotos.includes(p.id));setDetail(id?(place?{place}:{unavailable:true}):null);};
    const pop=()=>{
      restore();
      setModal(null);
      setMenu(false);
      requestAnimationFrame(() => {
        const anchor = location.hash && document.getElementById(location.hash.slice(1));
        if (Number.isFinite(history.state?.scrollY)) window.scrollTo(0, history.state.scrollY);
        else if (anchor) anchor.scrollIntoView();
        else window.scrollTo(0, 0);
      });
    };
    restore();window.addEventListener('popstate',pop);return()=>window.removeEventListener('popstate',pop);
  },[places,loading,error,failedPhotos]);
  useEffect(()=>{
    const pageTitles={editorial:'全国30城厕所推荐榜',ranking:'用户评分榜',contact:'联系必拉榜',submit:'推荐一处厕所',about:'关于必拉榜',admin:'内容审核',terms:'服务协议',privacy:'隐私说明',rules:'社区规则'};
    const title=detail?.place?.name||pageTitles[view];
    document.title=title?`${title} · 必拉榜`:'必拉榜 · 这也能是厕所？';
  },[detail,view]);
  useEffect(() => {
    if (detail?.place && location.hash.startsWith('#place-')) {
      document.getElementById(location.hash.slice(1))?.scrollIntoView();
    }
  }, [detail?.place?.id]);
  useEffect(() => {
    if (detail?.place) recordTraffic('detail_view', 'community-detail');
    else if (detail?.unavailable) recordTraffic('entry', 'other');
    else if (!detail && view === 'discover') recordTraffic('home_view', 'home');
    else if (!detail && view === 'ranking') recordTraffic('rank_view', 'community-rank');
    else if (!detail && view !== 'editorial' && view !== 'admin' && view !== 'privacy') {
      recordTraffic('entry', view === 'submit' ? 'share' : 'other');
    }
  }, [view, detail?.place?.id, detail?.loading, detail?.unavailable]);
  const notify = (t) => setToast(t);
  const refresh = () =>
    api("/places")
      .then(p=>{setPlaces(p);setError("");})
      .catch((e) => setError(e.message));
  useEffect(() => {
    if(import.meta.env.MODE==='editorial-review'){
      setLoading(false);setConfig({writeEnabled:false});return;
    }
    let active=true;
    api('/places').then(p=>{if(active)setPlaces(p);}).catch(e=>{if(active)setError(e.message);}).finally(()=>{if(active)setLoading(false);});
    api('/me').then(u=>{if(active)setUser(u);}).catch(()=>{if(active)setToast('账号服务暂不可用，仍可浏览公开地点。刷新页面可重试。');});
    api('/config').then(c=>{if(active)setConfig(c);}).catch(()=>{if(active){setConfig({writeEnabled:false,unavailable:true});setToast('投稿服务暂不可用，仍可浏览公开地点。刷新页面可重试。');}});
    return()=>{active=false;};
  }, []);
  useEffect(()=>{
    if(!user?.account)return;
    let active=true;
    const sync=()=>{if(document.visibilityState==='visible')api('/me').then(next=>{if(active)setUser(next);}).catch(()=>{});};
    sync();const timer=setInterval(sync,15000);window.addEventListener('focus',sync);
    return()=>{active=false;clearInterval(timer);window.removeEventListener('focus',sync);};
  },[user?.id,view]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(""), 5000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  function navigate(v, href = pageHref(v), surface) {
    if (v !== view && (v === 'editorial' || v === 'ranking')) {
      recordTraffic('rank_click', surface || (v === 'ranking' ? 'community-rank' : 'nav'), view === 'discover' && !detail ? 'home' : 'other');
    }
    const url = new URL(href, location.origin);
    if (url.href !== location.href) {
      history.replaceState({ ...history.state, scrollY: window.scrollY }, '', location.href);
      history.pushState(null, '', url);
    }
    setCountry(url.searchParams.get('region') || '');
    setQuery(url.searchParams.get('q') || '');
    setSort(readSort(url.searchParams));
    setView(v);
    setDetail(null);setModal(null);
    setMenu(false);
    if (url.hash) requestAnimationFrame(() => document.getElementById(url.hash.slice(1))?.scrollIntoView());
    else window.scrollTo(0, 0);
  }
  function pageLink(event, view, href) {
    if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    if (view === 'editorial' && location.pathname === '/editorial') return;
    event.preventDefault();
    navigate(view, href);
  }
  function openEdition(event, href) {
    if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    navigate('editorial', href, event.currentTarget.dataset.traffic);
  }
  const items = places.filter(p=>hasPublicPhoto(p)&&!failedPhotos.includes(p.id));
  const ranking = view === 'ranking';
  const pool = ranking ? items.filter(place => (place.scores?.[sort]?.count ?? 0) >= 5) : items;
  const filtered = pool
    .filter(
      (p) =>
        withinRegion(p,country) &&
        `${p.name}${regionLabel(p.regionId)}${p.country}${p.city}${p.scene || ""}`
          .toLowerCase()
          .includes(query.trim().toLowerCase()),
    )
    .sort(
      (a, b) => (b.scores?.[sort]?.rank ?? -1) - (a.scores?.[sort]?.rank ?? -1),
    );
  const image = publicPhoto;
  return (
    <>
      <header className="site-header" onKeyDown={event => {
        if (event.key === 'Escape' && menu) {
          setMenu(false);
          menuButton.current?.focus();
        }
      }}>
        <a
          className="brand"
          href="/"
          onClick={event => pageLink(event, 'discover')}
        >
          <span className="brand-icon">
            <Mountains size={26} weight="bold" />
          </span>
          必拉榜
        </a>
        <nav id="main-nav" aria-label="主导航" className={menu ? "open" : ""}>
          {[
            ["discover", "首页", '/'],
            ["editorial", "全国30城榜", '/editorial'],
            ["discover", "旅人分享", '/#explore'],
            ["ranking", "用户评分榜", pageHref('ranking')],
          ].map(([target, label, href]) => (
            <a key={href} href={href}
              aria-current={!detail && view === target && href !== '/#explore' ? 'page' : undefined}
              onClick={event => pageLink(event, target, href)}>{label}</a>
          ))}
        </nav>
        <div className="header-actions">
          {user ? (
            <>
              <button
                className="login account-trigger"
                aria-label={user.role === 'admin' ? `${user.name} · 内容审核` : user.name}
                onClick={() =>
                  user.role === "admin"
                    ? navigate("admin")
                    : notify("你已登录，可以在地点详情评分和留言")
                }
              >
                <span className="account-name">{user.name}{user.role === 'admin' && ' · 管理'}</span>
                <UserCircle className="account-icon" size={24} aria-hidden="true"/>
              </button>
              <button
                className="icon-button"
                aria-label="退出登录"
                onClick={async () => {
                  if(sitesIdentityEnabled&&config.auth==='chatgpt'){location.assign('/signout-with-chatgpt?return_to=/');return;}
                    await api("/logout", { method: "POST" });
                  setUser(null);
                  navigate("discover");
                }}
              >
                <SignOut size={20} />
              </button>
            </>
          ) : (
            <button
              className="login"
              onClick={() => setModal({ type: "login" })}
            >
              登录
            </button>
          )}
          <a className="primary compact" href="/share" onClick={event => pageLink(event, 'submit')}><Plus size={16} /> 投稿</a>
          <button
            className="mobile-menu icon-button"
            ref={menuButton}
            aria-label={menu ? '收起导航' : '展开导航'}
            aria-controls="main-nav"
            aria-expanded={menu}
            onClick={() => setMenu(!menu)}
          >
            {menu ? <X size={21} /> : <List size={22} />}
          </button>
        </div>
      </header>
      {config.demo && (
        <div className="demo-bar">
          本地体验版 <span>· 投稿与评分仅用于测试，尚未开放公众服务</span>
        </div>
      )}
      {config.publicPreview && <div className="demo-bar">公开预览 <span>· 可浏览地点与体验地图；投稿、评论暂未开放，持续更新中</span></div>}
      {!detail && view === 'discover' && <DiscoveryEdition onEditionLink={openEdition}/>}
      {!detail && (view === "discover" || view === "ranking") && (
        <main id="explore" className="community-directory">
          <div className="section-heading">
            {ranking ? <h1>用户评分榜</h1> : <h2>旅人分享</h2>}
            {!ranking && <a className="text-action" href="/?view=ranking" onClick={event => pageLink(event, 'ranking')}>用户评分榜 <ArrowUpRight size={16} /></a>}
          </div>
          {(!ranking || pool.length > 0) && <div className="filter-bar">
            {ranking && (
            <div className="tabs" aria-label="排行榜维度">
              {Object.entries(labels).map(([k, v]) => (
                <button
                  aria-pressed={sort === k}
                  className={sort === k ? "selected" : ""}
                  onClick={() => setSort(k)}
                  key={k}
                >
                  {k === "overall" ? (
                    <Compass />
                  ) : k === "scenery" ? (
                    <Mountains />
                  ) : k === "cleanliness" ? (
                    <Drop />
                  ) : k === "access" ? (
                    <Path />
                  ) : (
                    <ShieldCheck />
                  )}
                  {v}
                </button>
              ))}
            </div>
            )}
            <div className="search-controls">
              <label className="search">
                <MagnifyingGlass size={19} />
                <input
                  aria-label="搜索地点"
                  placeholder="搜索地点或城市"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </label>
              <RegionPicker value={country} onChange={updateRegion} places={items}/>
            </div>
            {!loading && !error && <div className="directory-meta">
              <span aria-live="polite">{filtered.length} 处地点</span>
              {(country || query) && <button className="text-action" onClick={() => { setQuery(''); updateRegion(''); }}>清除筛选</button>}
              {ranking && <button className="text-action" onClick={() => setModal({ type: 'rules' })}>评分规则</button>}
            </div>}
          </div>}
          {loading ? (
            <div className="empty">正在寻找风景…</div>
          ) : error ? (
            <div className="empty" role="alert">
              {error}
              <button
                onClick={() => {
                  setError("");
                  refresh();
                }}
              >
                重新加载
              </button>
            </div>
          ) : ranking && pool.length === 0 ? (
            <section className="empty directory-empty">
              <h2>暂时没有上榜地点</h2>
              <p>同一地点收到至少 5 位旅人的有效评价后才会上榜。</p>
              <a className="edition-primary" href="/editorial#city-leaderboard" onClick={event => pageLink(event, 'editorial', '/editorial#city-leaderboard')}>看全国30城榜 <ArrowUpRight size={18} /></a>
              <a className="text-action" href="/#explore" onClick={event => pageLink(event, 'discover', '/#explore')}>去旅人分享</a>
            </section>
          ) : filtered.length === 0 ? (
            <div className="empty">
              <h3>{country || query ? '没有匹配的地点' : '还没有旅人分享'}</h3>
              <p>{country || query ? '试试其他关键词或地区。' : '可以先到全国30城榜看看。'}</p>
              {country && <button onClick={() => updateRegion(regionMap.get(country)?.parentId || '')}>扩大搜索地区</button>}
            </div>
          ) : (
            <div
              className={
                view === "ranking" ? "place-grid ranking-grid" : "place-grid"
              }
            >
              {filtered.map((p, i) => (
                <article key={p.id} className="place-card">
                 <a className="place-open" aria-label={`查看${p.name}`} href={p.preview?'#':`/?place=${encodeURIComponent(p.id)}`} onClick={e=>{if(e.button===0&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey){e.preventDefault();openPlace(p);}}}>
                  <div className="card-image">
                    <img
                      src={image(p)}
                      onError={()=>hideFailedPhoto(p.id)}
                      alt={p.preview ? `${p.name}，旅行风景示意` : p.name}
                      loading="lazy"
                    />
                    <span className="image-arrow">
                      <ArrowUpRight size={23} />
                    </span>
                    {view === "ranking" && (
                      <span className="rank-number">
                        {p.scores?.[sort]?.rank
                          ? String(i + 1).padStart(2, "0")
                          : "—"}
                      </span>
                    )}
                  </div>
                  <div className="card-body"><div className="card-meta">
                    <span>
                      <MapPin size={14} />
                      {p.regionId?regionLabel(p.regionId):`${p.country} · ${p.city}`}
                    </span>
                  </div>
                  <div className="card-title">
                    <h3>{p.name}</h3>
                    {p.scores?.[sort]?.average ? (
                      <strong>
                        <Star size={17} weight="fill" />
                        {p.scores[sort].average.toFixed(1)}
                      </strong>
                    ) : null}
                  </div>
                  <p>{p.description}</p>
                  <div className="card-bottom"><span>{p.preview ? '旅行风景示意' : p.demo ? '本地测试投稿' : p.template === 'source' ? '公开资料' : '实地分享'}{(p.scores?.overall?.count || 0) > 0 && ` · ${p.scores.overall.count} 位评价`}</span></div>
                  </div>
                 </a>
                </article>
              ))}
            </div>
          )}
          {!ranking && <section className="directory-invite">
            <div><h2>推荐一处你去过的厕所</h2><p>带上实拍和具体位置，游客也可以投稿。</p></div>
            <a className="edition-primary" href="/share" onClick={event => pageLink(event, 'submit')}>投稿 <ArrowUpRight size={18} /></a>
          </section>}
        </main>
      )}
      {!detail && view === "about" && (
        <main className="about">
          <h1>关于必拉榜</h1>
          <p className="lead">
            必拉榜收录旅途中值得留意的厕所。你可以看实拍、查入口，也可以补充自己的到访体验。
          </p>
          <div className="about-points">
            {[
              [
                "实拍与地点",
                "照片需说明拍摄视角。周边风景不等于厕内视野，示意图片不会进入正式榜单。",
              ],
              [
                "到访评分",
                "分开评价风景、卫生、到达和设施。每份评价都有到访日期，少量评价不会被包装成权威排名。",
              ],
              [
                "拍摄与隐私",
                "不拍摄如厕中的人，不暴露隔间隐私。投稿先审核，位置指向公共地点，而非个人行踪。",
              ],
            ].map(([t, p]) => (
              <article key={t}>
                <h2>{t}</h2>
                <p>{p}</p>
              </article>
            ))}
          </div>
          <a className="edition-primary" href="/editorial" onClick={event => pageLink(event, 'editorial')}>浏览全国30城榜 <ArrowUpRight size={18} /></a>
        </main>
      )}
      {!detail && view === 'contact' && <ContactPage notify={notify}/>}
      {!detail && view === 'editorial' && <React.Suspense fallback={<p role="status">正在载入城市精选…</p>}><EditorialPlaces/></React.Suspense>}
      {!detail && ['terms','privacy','rules'].includes(view) && <LegalPage type={view} config={config}/>}
      {!detail && view === "admin" && (
        <AdminDesk user={user} api={api} notify={notify} refresh={refresh} onAdd={()=>navigate("submit")} onOpen={openPlace} onLogin={()=>setModal({type:'login'})} accountRules={config.accountRules}/>
      )}
      {!detail && view === 'submit' && <main className="submission-page">
        <div className="submission-heading">
          <div><h1>推荐一处厕所</h1><p>游客也可以投稿，审核通过后公开。</p></div>
          <button className="text-action" onClick={()=>setModal({type:'receipt'})}>查询投稿进度 <ArrowUpRight size={16}/></button>
        </div>
        <section className="submission-main" aria-label="地点投稿">{user?.account?.status==='muted'?<AccountRestriction account={user.account}/>:<SubmissionWizard key={user?.id||'guest'} places={places} config={config} user={user} notify={notify} api={api} Verification={Verification} onDone={refresh} onReceipt={token=>setModal({type:'receipt',token})}/>}</section>
      </main>}
      {detail && <main className="place-page">
        <button className="outline place-back" onClick={returnToList}>← 返回地点列表</button>
        {detail.place?<>
          <div className="place-page-heading"><h1>{detail.place.name}</h1><p className="muted">{detail.place.regionId?regionLabel(detail.place.regionId):[detail.place.country,detail.place.city].filter(Boolean).join(' / ')}</p></div>
          <div className="place-page-layout"><article className="place-page-content"><Detail onPhotoUnavailable={()=>hideFailedPhoto(detail.place.id)} key={detail.place.id} place={detail.place} config={config} user={user} notify={notify} login={()=>setModal({type:'login'})}/></article>
            {!detail.place.preview && <aside className="place-page-nav" aria-label="地点详情目录" onClick={jumpToPlaceSection}><a href="#place-photos">实拍照片</a><a href="#place-directions">位置与入口</a><a href="#place-scores">到访评分</a><a href="#place-community">到访记录</a></aside>}
          </div>
        </>:<section className="empty" role="status"><h1>{error?'地点暂时加载失败':detail.loading?'正在载入地点…':'这个地点暂时无法查看'}</h1>{!detail.loading&&<p>{error||'链接可能有误，或地点尚未公开。'}</p>}{error&&<button onClick={refresh}>重新加载</button>}</section>}
      </main>}
      <footer>
        <div className="footer-bottom">
          <span>© {new Date().getFullYear()} 必拉榜</span>
          <div>
            {[
              ['about', '关于'],
              ['contact', '联系'],
              ['rules', '社区规则'],
              ['terms', '服务协议'],
              ['privacy', '隐私说明'],
            ].map(([target, label]) => <a key={target} href={pageHref(target)} onClick={event => pageLink(event, target)}>{label}</a>)}
            <button onClick={() => setModal({ type: "receipt" })}>
              查询投稿
            </button>
          </div>
        </div>
      </footer>
      {modal && (
        <Modal
          close={closeModal}
          title={
            {
              unavailable: "地点暂不可用",
              upload: "分享一处风景",
              login: "欢迎来到必拉榜",
              detail: modal.place?.name,
              privacy: "隐私与数据说明",
              rules: "投稿与评分规则",
              receipt: "查询投稿进度",
            }[modal.type]
          }
        >
          {modal.type === "unavailable" ? <div className="notice"><h3>这个地点暂时无法查看</h3><p>链接可能有误，或地点尚未公开、已下架。</p><button onClick={closeModal}>返回发现页</button></div> : modal.type === "upload" ? (
            <SubmissionWizard places={places} config={config} user={user} notify={notify} api={api} Verification={Verification} onDone={refresh} onReceipt={token=>setModal({type:"receipt",token})} />
          ) : modal.type === "login" ? (
            <Login
              config={config}
              onLogin={(u) => {
                setUser(u);
                setModal(null);
                notify("登录成功");
              }}
            />
          ) : modal.type === "receipt" ? (
            <ReceiptPanel api={api} initialToken={modal.token||""}/>
          ) : (
            <Policy type={modal.type} config={config} />
          )}
        </Modal>
      )}
      {toast && (
        <div className="toast" role="status">
          <Check size={18} />
          {toast}
        </div>
      )}
    </>
  );
}
function Modal({ children, title, close }) {
  const ref = useRef();
  useEffect(() => {
    const previous = document.activeElement;
    ref.current.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
      previous?.focus();
    };
  }, []);
  return (
    <dialog
      aria-label={title}
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div className="modal-header">
        <h2>{title}</h2>
        <button className="icon-button" aria-label="关闭弹窗" onClick={close}>
          <X size={24} />
        </button>
      </div>
      <div className="modal-body">{children}</div>
    </dialog>
  );
}
function Field({ label, children, ...props }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children || <input {...props} />}
    </label>
  );
}
function Login({ config, onLogin }) {
  const [register, setRegister] = useState(false),
    [verification, setVerification] = useState("");
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const [showPassword,setShowPassword]=useState(false);
  const strictRules=!!config.accountRules;
  if(sitesIdentityEnabled&&config.auth==='chatgpt')return <section className="notice"><h3>使用 ChatGPT 登录</h3><p>浏览和投稿不需要账户；评论、回复与评分会关联到你的登录身份。</p><p>首次登录会建立本站资料，公开显示旅人昵称，不公开邮箱。</p><a className="primary" href={'/signin-with-chatgpt?return_to='+encodeURIComponent(location.pathname+location.search)} target="_top">使用 ChatGPT 登录</a></section>;
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError("");
        try {
          const data=new FormData(e.currentTarget);
          if(register&&strictRules){
            const invalid=registrationPasswordError(data.get('password'),data.get('name')||'');
            if(invalid)throw Error(invalid);
            if(data.get('password')!==data.get('passwordConfirmation'))throw Error('两次输入的密码不一致，请检查');
          }
          onLogin(
            await api(register ? "/register" : "/login", {
              method: "POST",
              body: {
                ...Object.fromEntries(data),
                ...(register&&strictRules?agreementPayload(data):{}),
                verification,
              },
            }),
          );
        } catch (e) {
          setError(e.message);
        } finally {
          setBusy(false);
        }
      }}
      className="account-login"
    >
      <p className="form-intro">登录后，留下评价，也让每一份评分更可信。</p>
      <div className="notice">
        {config.demo
          ? "本地管理员：Meos / meos。也可使用模拟手机号验证注册测试账户；请勿填写真实个人信息。"
          : config.auth==='password' ? "用户名会公开显示。注册后可评论、补图和评分；发布内容需审核。请使用独立密码，当前不支持自助找回。" : "手机号注册与验证尚未开放。"}
      </div>
      <div className="tabs">
        <button
          type="button"
          className={!register ? "selected" : ""}
          disabled={busy}
          onClick={() => {setRegister(false);setError('');}}
        >
          登录
        </button>
        <button
          type="button"
          className={register ? "selected" : ""}
          disabled={busy}
          onClick={() => {setRegister(true);setError('');}}
        >
          注册账户
        </button>
      </div>
      <Field
        label={config.auth==='password' ? "用户名" : register ? "昵称" : "账号"}
        name="name"
        required
        autoComplete="username"
        maxLength={24}
        disabled={busy}
        aria-describedby="account-name-hint"
        placeholder={config.demo?'Meos':'例如：山海漫游者'}
      />
      <p id="account-name-hint" className="field-hint">2–24 位文字、数字、下划线或短横线；用户名会公开显示，请勿填写手机号或冒充他人。</p>
      <Field
        label="密码"
        name="password"
        type={showPassword?'text':'password'}
        required
        minLength={register&&strictRules?8:4}
        maxLength={128}
        disabled={busy}
        aria-describedby="account-password-hint"
        autoComplete={register ? "new-password" : "current-password"}
      />
      <div className="account-password-help"><p id="account-password-hint" className="field-hint">{register&&strictRules?'8–128 位，建议使用独立的长密码或短语。':'使用注册时设置的密码。当前不支持自助找回。'}</p><button type="button" className="text-action" aria-pressed={showPassword} onClick={()=>setShowPassword(value=>!value)}>{showPassword?'隐藏密码':'显示密码'}</button></div>
      {register&&strictRules&&<><Field label="再次输入密码" name="passwordConfirmation" type={showPassword?'text':'password'} autoComplete="new-password" minLength={8} maxLength={128} required disabled={busy}/><AgreementFields disabled={busy}/></>}
      {register && config.auth!=='password' && (
        <Verification config={config} onVerified={setVerification} purpose="register" />
      )}
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <button
        disabled={busy || !config.writeEnabled || (register && config.auth!=='password' && !verification)}
        className="primary full"
      >
        {busy ? "正在处理…" : register ? "创建账户" : "登录"}
        <ArrowRight />
      </button>
    </form>
  );
}
function Detail({ place: p, user, notify, login, config, onPhotoUnavailable }) {

  const [reviews, setReviews] = useState([]),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [report, setReport] = useState(false);
  useEffect(() => {
    if (!p.preview && config.writeEnabled != null && !config.community)
      api(`/places/${p.id}/reviews`)
        .then(setReviews)
        .catch((e) => setError(e.message));
  }, [p.id, config.community, config.writeEnabled]);
  const reviewCount = p.scores?.overall?.count || 0;
  const locationText = [p.address, p.landmark, p.directions].filter(Boolean).join('\n');
  const facilities = [['wheelchair','无障碍'],['babycare','母婴空间'],['paper','卫生纸'],['water','洗手水源']]
    .filter(([key]) => ['yes', 'no'].includes(p[key]));
  return (
    <>
      <PlaceGallery place={p} onUnavailable={onPhotoUnavailable}/>
      <section className="place-introduction"><div className="section-title"><h2>地点介绍</h2>{!p.preview&&<button className="text-action" onClick={async()=>{const url=new URL(location.origin);url.searchParams.set('place',p.id);try{await navigator.clipboard.writeText(url.href);notify('地点链接已复制');}catch{notify('复制不可用，可复制浏览器地址栏链接');}}}><LinkSimple size={16}/>复制链接</button>}</div><p>{p.description}</p></section>
      {p.preview ? (
        <div className="notice">
          这是一张旅行风景示意图，未核实为真实厕所。位置、导航和评分不开放；欢迎提交你亲自到访的地点。
        </div>
      ) : (
        <>
          <section id="place-directions" className="wayfinding">
            <div className="section-title"><h2>位置与入口</h2>{locationText && <button className="text-action" onClick={async () => {
              try { await navigator.clipboard.writeText(locationText); notify('位置已复制'); }
              catch { notify('请选中位置文字后复制'); }
            }}>复制位置</button>}</div>
            <dl className="visit-facts">
              <div><dt>地址</dt><dd>{p.address||'详细地址待补充'}</dd></div>
              {p.hours && <div><dt>开放时间</dt><dd>{p.hours}</dd></div>}
              {p.fee && <div><dt>费用与门票</dt><dd>{p.fee}</dd></div>}
              {(p.date || p.checkedAt) && <div><dt>{p.date?'最近到访':'资料核对'}</dt><dd>{p.date||p.checkedAt}</dd></div>}
            </dl>
            <div className="route-notes">{p.landmark&&<p className="landmark">参考地标 · {p.landmark}</p>}<p>{p.directions||'入口路线待补充，请留意现场指示。'}</p></div>
            {!!facilities.length && <div className="facility-list">{facilities.map(([key,label]) => <span key={key}><span>{label}</span><strong>{p[key] === 'yes' ? '有' : '无'}</strong></span>)}</div>}
            {p.lat != null && p.lng != null && <p className="coordinate-note">{p.locationMode==='reference'?'参考地标坐标':'厕所坐标'} · WGS84 {p.lat}, {p.lng}</p>}
          </section>
          {p.sourceUrl&&<div className="place-source"><span>资料来源</span><a href={p.sourceUrl} target="_blank" rel="noreferrer">{p.publisher||'查看原文'} <ArrowUpRight size={16}/></a><small>历史资料不代表当前卫生与开放状态，出发前请再次确认。</small></div>}
          <div className="section-title score-heading" id="place-scores"><h2>到访评分</h2>{reviewCount > 0 && <span className="muted">{reviewCount} 位有效评价</span>}</div>
          {reviewCount ? <div className="scores">
            {Object.entries(labels)
              .filter(([k]) => k !== "overall")
              .map(([k, v]) => (
                <div key={k}>
                  <strong>{p.scores[k]?.average?.toFixed(1) || "—"}</strong>
                  <span>{v}</span>
                </div>
              ))}
          </div> : <p className="muted">还没有到访评分。</p>}
          {config?.community?<CommunityReviews place={p} user={user} api={api} login={login} notify={notify}/>:<>
          <section id="place-community" aria-label="到访记录">
          <h2>到访记录</h2>
          {reviews.length ? (
            reviews.map((r) => (
              <article className="review" key={r.id}>
                <strong>{r.name}</strong>
                <small>{r.date} 到访</small>
                <p>{r.text}</p>
              </article>
            ))
          ) : (
            <p className="muted">还没有公开评价，期待第一份真实体验。</p>
          )}
          {user ? (
            <form
              className="review-form"
              onSubmit={async (e) => {
                e.preventDefault();
                setBusy(true);
                setError("");
                const b = Object.fromEntries(new FormData(e.currentTarget));
                for (const k of Object.keys(labels).filter(
                  (k) => k !== "overall",
                ))
                  b[k] = Number(b[k]);
                try {
                  await api(`/places/${p.id}/reviews`, {
                    method: "POST",
                    body: b,
                  });
                  notify("评价已提交，审核后公开；重复提交会更新你的评价");
                } catch (e) {
                  setError(e.message);
                } finally {
                  setBusy(false);
                }
              }}
            >
              <h3>留下这次到访的感受</h3>
              <div className="form-grid">
                {Object.entries(labels)
                  .filter(([k]) => k !== "overall")
                  .map(([k, v]) => (
                    <Field label={v} key={k}>
                      <Select name={k} required defaultValue="">
                        <option value="" disabled>
                          请选择评分
                        </option>
                        {[1, 2, 3, 4, 5].map((n) => (
                          <option key={n} value={n}>
                            {n} 分 ·{" "}
                            {["很差", "较差", "一般", "不错", "非常好"][n - 1]}
                          </option>
                        ))}
                      </Select>
                    </Field>
                  ))}
              </div>
              <Field
                label="到访日期"
                type="date"
                name="date"
                max={dateNow}
                required
              />
              <Field label="评价内容">
                <textarea
                  name="text"
                  required
                  minLength={2}
                  maxLength={1000}
                  rows={3}
                />
              </Field>
              <button className="primary" disabled={busy}>
                {busy ? "正在提交…" : "提交评价"}
              </button>
            </form>
          ) : (
            <button className="outline" onClick={login}>
              登录后评分与留言 <ArrowRight />
            </button>
          )}
          </section></>}
          <button className="report-button" onClick={() => setReport(!report)}>
            <Flag />
            举报 / 信息纠错
          </button>
          {report && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setError("");
                try {
                  await api(`/places/${p.id}/reports`, {
                    method: "POST",
                    body: Object.fromEntries(new FormData(e.currentTarget)),
                  });
                  setReport(false);
                  notify("已收到举报，管理员将核查处理");
                } catch (e) {
                  setError(e.message);
                }
              }}
            >
              <Field label="请说明侵权、隐私问题或需要纠正的信息">
                <textarea
                  name="reason"
                  required
                  minLength={4}
                  maxLength={1000}
                />
              </Field>
              <button className="outline">提交举报</button>
            </form>
          )}
        </>
      )}
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
    </>
  );
}
function Verification({ config, onVerified, skip = false, purpose = "submission" }) {
  const [phone, setPhone] = useState(""),
    [code, setCode] = useState(""),
    [challenge, setChallenge] = useState(""),
    [demoCode, setDemoCode] = useState(""),
    [done, setDone] = useState(false),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  if(config.guestSubmission&&!skip)return <div className="notice">无需账户或手机号，提交后会获得查询回执；审核通过才公开。</div>;
  if (skip) return <div className="notice">已登录，使用当前账户提交。</div>;
  return (
    <section className="verification">
      <h3>验证手机号，无需创建账户</h3>
      {done ? (
        <p className="notice">
          <Check size={15} /> 本地模拟验证已通过（5 分钟内有效）
        </p>
      ) : (
        <>
          <div className="form-grid">
            <Field
              label="手机号（本地请使用测试号码）"
              type="tel"
              value={phone}
              placeholder="例如 13800000000"
              maxLength={11}
              onChange={(e) => {
                setPhone(e.target.value);
                setChallenge("");
                setDemoCode("");
              }}
            />
            <button
              type="button"
              className="outline verification-button"
              disabled={busy || !config.writeEnabled}
              onClick={async () => {
                setBusy(true);
                setError("");
                try {
                  const r = await api("/verification/send", {
                    method: "POST",
                    body: { phone, purpose },
                  });
                  setChallenge(r.challenge);
                  setDemoCode(r.demoCode);
                } catch (e) {
                  setError(e.message);
                } finally {
                  setBusy(false);
                }
              }}
            >
              获取验证码
            </button>
          </div>
          {demoCode && (
            <p className="notice">
              模拟验证码：<strong>{demoCode}</strong> ·
              未发送短信，仅用于本地测试
            </p>
          )}
          {challenge && (
            <div className="form-grid">
              <Field
                label="验证码"
                inputMode="numeric"
                value={code}
                maxLength={6}
                onChange={(e) => setCode(e.target.value)}
              />
              <button
                type="button"
                className="outline verification-button"
                disabled={busy}
                onClick={async () => {
                  setBusy(true);
                  setError("");
                  try {
                    const r = await api("/verification/check", {
                      method: "POST",
                      body: { challenge, code },
                    });
                    onVerified(r.verification);
                    setDone(true);
                  } catch (e) {
                    setError(e.message);
                  } finally {
                    setBusy(false);
                  }
                }}
              >
                验证
              </button>
            </div>
          )}
        </>
      )}
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
    </section>
  );
}
function Policy({ type,config }) {
  return <LegalContent type={type} config={config}/>;
}
createRoot(document.getElementById("root")).render(<App />);

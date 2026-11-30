import React, { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowUpRight, GridFour, LinkSimple, ListBullets, MagnifyingGlass, X } from '@phosphor-icons/react';
import { cityRanking, editorialDate, editorialRecords, featuredStops, stopUrl } from './editorial-catalog.js';
import { recordTraffic } from './traffic.js';
import films from './data/discovery-films.json';

const reviewMode = import.meta.env.MODE === 'editorial-review';
const dimensions = [
  ['design', '设计', 35],
  ['setting', '景观', 30],
  ['access', '到访', 20],
  ['evidence', '资料', 15],
];
const rankLabel = rank => rank ? String(rank).padStart(2, '0') : '—';
const readFilters = () => {
  const params = new URLSearchParams(location.search);
  return { scope: params.get('scope') === 'all' ? 'all' : 'top', city: params.get('city') || '' };
};
const readStop = () => new URLSearchParams(location.search).get('stop');

function Photo({ place, onError, eager }) {
  return <img src={place.media.src} alt={place.name} loading={eager ? 'eager' : 'lazy'} decoding="async" onError={() => onError(place.id)} />;
}

function ScoreBar({ place, index, label, max, dimension, showLabel = true }) {
  const points = place.editorial.components[dimension];
  return <div className="ed-bar" data-axis={index}>
    {showLabel && <span>{label}</span>}
    <meter min="0" max={max} value={points} aria-label={`${label} ${points}/${max}`} />
    <b>{points}<small>/{max}</small></b>
  </div>;
}

function Credit({ place }) {
  return <a href={place.mediaSourceUrl || place.sourceUrl} target="_blank" rel="noopener noreferrer">
    摄影 {place.media.author || '见原文'} <ArrowUpRight size={12} />
  </a>;
}

function StopDetail({ place, close, onError }) {
  const dialog = useRef(null);
  const [copied, setCopied] = useState('');
  const permalink = new URL(stopUrl(place), location.origin).href;
  const story = featuredStops.find(item => item.id === place.id)?.story;
  const film = films.find(item => item.placeId === place.id);
  const accessNote = place.access?.replace(/^依据位置描述“[^”]*”评估寻找难度。(?:未实测路线；)?/, '');
  useEffect(() => {
    const modal = dialog.current;
    modal.showModal();
    return () => modal.close();
  }, []);

  async function copyText(value, message) {
    try {
      await navigator.clipboard.writeText(value);
      setCopied({ message });
    } catch {
      setCopied({ message: '请选中下方文字后复制', value });
    }
  }

  return <dialog ref={dialog} className="ed-dialog" aria-labelledby="ed-detail-title"
    onCancel={event => { event.preventDefault(); close(); }}
    onClick={event => { if (event.target === event.currentTarget) close(); }}>
    <div className="ed-dialog-panel">
      <button className="ed-close" autoFocus aria-label="关闭地点详情" onClick={close}><X size={22} /></button>
      <div className="ed-detail-photo"><Photo place={place} onError={onError} eager /></div>
      <div className="ed-detail-body">
        <div className="ed-detail-kicker"><span>{place.province} · {place.displayCity} / {place.category}</span>{place.rank && <b>全国第 {place.rank} 名</b>}</div>
        <h2 id="ed-detail-title">{place.name}</h2>
        <p>{story || place.feature}</p>
        <div className="ed-visit">
          <div><h3>位置</h3><p>{place.address}</p><button className="ed-copy-address" onClick={() => copyText(place.address, '位置已复制')}>复制位置</button></div>
          {accessNote && <div><h3>到访提示</h3><p>{accessNote}</p></div>}
        </div>
        <div className="ed-detail-score">
          <strong>{place.editorial.score}<small> / 100</small></strong>
          <span>编辑推荐分<small>依据公开资料评估</small></span>
        </div>
        <div className="ed-bars">{dimensions.map(([dimension, label, max], index) =>
          <ScoreBar key={dimension} {...{ place, dimension, index, label, max }} />
        )}</div>
        <div className="ed-source-links">
          {film && <a href={`/?film=${film.id}#discovery-feed`}>看这处的实拍短片 <ArrowUpRight size={14} /></a>}
          <a href={place.sourceUrl} target="_blank" rel="noopener noreferrer">项目原文 <ArrowUpRight size={14} /></a>
          <Credit place={place} />
          <button onClick={() => copyText(permalink, '地点链接已复制')}><LinkSimple size={16} /> 复制地点链接</button>
        </div>
        <details className="ed-source-notes"><summary>资料与图片说明</summary>
          <p>{place.publisher} · 资料日期 {place.publishedAt || '原文未注明'}</p>
          <p>{place.media.licenseLabel}</p>
        </details>
        {copied && <p role="status">{copied.message}{copied.value && <input aria-label="复制内容" readOnly value={copied.value} onFocus={event => event.target.select()} />}</p>}
      </div>
    </div>
  </dialog>;
}

function RankingCard({ place, linkHandler, onError }) {
  const href = stopUrl(place);
  return <article className="ed-card">
    <a className="ed-card-photo" href={href} onClick={event => linkHandler(event, place)}>
      <Photo place={place} onError={onError} />
      {place.rank && <span className="ed-rank">{rankLabel(place.rank)}</span>}
      <span className="ed-city">{place.displayCity}</span>
      <span className="ed-photo-open"><ArrowUpRight size={18} /></span>
    </a>
    <div className="ed-card-body">
      <div className="ed-card-title">
        <h3><a href={href} onClick={event => linkHandler(event, place)}>{place.name}</a></h3>
        <div className="ed-total" aria-label={`编辑分 ${place.editorial.score} / 100`}><b>{place.editorial.score}</b><span>分</span></div>
      </div>
      <p className="ed-feature">{place.feature}</p>
      <div className="ed-photo-credit"><span>{place.category}</span><Credit place={place} /></div>
    </div>
  </article>;
}

export default function EditorialPlaces() {
  const [filters, setFilters] = useState(readFilters);
  const [layout, setLayout] = useState('cards');
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState('score');
  const [page, setPage] = useState(1);
  const [openId, setOpenId] = useState(readStop);
  const [failed, setFailed] = useState([]);
  const board = useRef(null);

  useEffect(() => {
    const handlePop = () => {
      setOpenId(readStop());
      setFilters(readFilters());
    };
    window.addEventListener('popstate', handlePop);
    if (location.hash === '#city-leaderboard') requestAnimationFrame(() => board.current?.scrollIntoView());
    return () => window.removeEventListener('popstate', handlePop);
  }, []);

  const records = editorialRecords.filter(place => !failed.includes(place.id));
  const ranked = records.filter(place => place.rank);
  const pool = filters.scope === 'all' ? records : ranked;
  const cityCounts = new Map();
  for (const place of pool) cityCounts.set(place.city, (cityCounts.get(place.city) || 0) + 1);
  const cities = [...cityCounts.keys()].sort((a, b) => a.localeCompare(b, 'zh'));
  const scoreOf = place => sort === 'score' ? place.editorial.score : place.editorial.components[sort];
  const filtered = pool.filter(place => (!filters.city || place.city === filters.city) &&
    `${place.name} ${place.displayCity} ${place.province} ${place.category} ${place.address}`.includes(query.trim()))
    .sort((a, b) => scoreOf(b) - scoreOf(a) || (a.rank || Infinity) - (b.rank || Infinity) || a.id.localeCompare(b.id));
  const pages = Math.max(1, Math.ceil(filtered.length / 12));
  const current = Math.min(page, pages);
  const visible = filtered.slice((current - 1) * 12, current * 12);
  const cover = featuredStops.slice(1).find(place => !failed.includes(place.id));
  const selected = records.find(place => place.id === openId);
  useEffect(() => {
    if (selected) recordTraffic('detail_view', 'editorial-detail', 'editorial-detail', selected.id);
    else if (!openId) recordTraffic('rank_view', 'editorial');
    else recordTraffic('entry', 'other');
  }, [openId, selected?.id]);
  const onError = id => setFailed(previous => previous.includes(id) ? previous : [...previous, id]);

  function updateFilters(next) {
    setFilters(next);
    setPage(1);
    const url = new URL(location.href);
    if (next.scope === 'all') url.searchParams.set('scope', 'all');
    else url.searchParams.delete('scope');
    if (next.city) url.searchParams.set('city', next.city);
    else url.searchParams.delete('city');
    history.replaceState(history.state, '', url);
  }
  function openStop(event, place) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    event.preventDefault();
    const url = new URL(location.href);
    url.searchParams.set('stop', place.id);
    history.replaceState({ ...history.state, scrollY: window.scrollY }, '', location.href);
    history.pushState({ ...history.state, editorialDialog: true }, '', url);
    setOpenId(place.id);
  }
  function closeStop() {
    if (history.state?.editorialDialog) {
      history.back();
      return;
    }
    const url = new URL(location.href);
    url.searchParams.delete('stop');
    history.replaceState(history.state, '', url);
    setOpenId(null);
  }
  function changePage(next) {
    setPage(next);
    board.current?.scrollIntoView();
  }
  const changeSort = value => { setSort(value); setPage(1); };

  return <main className="ed-page">
    {reviewMode && <p className="ed-review-note">本地审阅版</p>}
    <section className="ed-hero" aria-labelledby="ed-title">
      <div>
        <h1 id="ed-title"><span>全国 <em>{cityRanking.length}</em> 城</span><span>厕所推荐榜</span></h1>
        <p className="ed-lead">每城选一处，可以看实拍、比评分、查位置。</p>
        <a className="edition-primary" href="#city-leaderboard">查看排名 <ArrowDown size={18} /></a>
      </div>
      {cover && <figure className="ed-cover">
        <a href={stopUrl(cover)} onClick={event => openStop(event, cover)} className="ed-hero-photo">
          <Photo place={cover} onError={onError} eager />
          <span className="ed-hero-caption"><span><small>{cover.province} · {cover.displayCity} / 全国第 {cover.rank} 名</small><strong>{cover.name}</strong></span><ArrowUpRight size={26} /></span>
        </a>
        <figcaption><Credit place={cover} /></figcaption>
      </figure>}
    </section>

    <section className="ed-board" ref={board} id="city-leaderboard" aria-labelledby="ed-board-title">
      <div className="ed-board-heading">
        <h2 id="ed-board-title">{filters.scope === 'all' ? '全部有图地点' : '城市榜单'}</h2>
        <div className="ed-view-switch" role="group" aria-label="榜单视图">
          <button aria-pressed={layout === 'cards'} onClick={() => setLayout('cards')}><GridFour size={17} /> 看实拍</button>
          <button aria-pressed={layout === 'table'} onClick={() => setLayout('table')}><ListBullets size={17} /> 评分对比</button>
        </div>
      </div>

      <div className="ed-filters">
        <div className="ed-scope" role="group" aria-label="推荐范围">
          <button aria-pressed={filters.scope === 'top'} onClick={() => updateFilters({ scope: 'top', city: '' })}>{cityRanking.length} 城榜</button>
          <button aria-pressed={filters.scope === 'all'} onClick={() => updateFilters({ scope: 'all', city: '' })}>全部 {records.length} 处</button>
        </div>
        <label className="ed-search"><MagnifyingGlass size={16} /><input value={query} onChange={event => { setQuery(event.target.value); setPage(1); }} aria-label="搜索地点" placeholder="搜索城市、地点或场景" /></label>
        <select value={filters.city} onChange={event => updateFilters({ ...filters, city: event.target.value })} aria-label="筛选城市">
          <option value="">全部城市</option>
          {filters.city && !cities.includes(filters.city) && <option value={filters.city}>{filters.city}</option>}
          {cities.map(city => <option key={city} value={city}>{city} · {cityCounts.get(city)} 处</option>)}
        </select>
        <select value={sort} onChange={event => changeSort(event.target.value)} aria-label="排序维度">
          <option value="score">综合分优先</option>
          {dimensions.map(([key, label]) => <option key={key} value={key}>{label}分优先</option>)}
        </select>
      </div>
      <div className="ed-results">
        <span aria-live="polite"><b>{filtered.length}</b> 处地点 · 编辑分满分 100</span>
        <details className="ed-method">
          <summary>分数怎么算？</summary>
          <p>设计 35 分、景观 30 分、到访 20 分、资料 15 分。依据截至 {editorialDate} 的公开资料。用户到访评分在用户评分榜展示。</p>
        </details>
      </div>
      {!visible.length ? <div className="ed-empty" role="status"><h3>没有符合条件的地点</h3>
        <button onClick={() => { setQuery(''); updateFilters({ ...filters, city: '' }); }}>清除筛选</button>
      </div> : layout === 'cards' ? <div className="ed-cards">
        {visible.map(place => <RankingCard key={place.id} place={place} linkHandler={openStop} onError={onError} />)}
      </div> : <div className="ed-table-scroll">
        <table className="ed-table" role="table" aria-label="城市排名与分项评分">
          <thead role="rowgroup"><tr role="row">
            <th role="columnheader" scope="col">排名</th><th role="columnheader" scope="col">地点</th>
            <th role="columnheader" scope="col" aria-sort={sort === 'score' ? 'descending' : 'none'}>综合分</th>
            {dimensions.map(([key, label]) => <th role="columnheader" scope="col" key={key} aria-sort={sort === key ? 'descending' : 'none'}>{label}</th>)}
          </tr></thead>
          <tbody role="rowgroup">{visible.map(place => <tr role="row" key={place.id}>
            <td role="cell" className="ed-table-rank">{rankLabel(place.rank)}</td>
            <td role="cell" className="ed-table-location"><a className="ed-table-place" href={stopUrl(place)} onClick={event => openStop(event, place)}><Photo place={place} onError={onError} /><span><small>{place.displayCity}</small><b>{place.name}</b></span></a></td>
            <td role="cell" className="ed-table-overall"><strong className="ed-table-total">{place.editorial.score}</strong></td>
            {dimensions.map(([dimension, label, max], index) => <td role="cell" className="ed-table-axis" key={dimension}><span className="ed-mobile-label" aria-hidden="true">{label}</span><ScoreBar {...{ place, dimension, index, label, max }} showLabel={false} /></td>)}
          </tr>)}</tbody>
        </table>
      </div>}
      {pages > 1 && <div className="ed-pagination">
        <button disabled={current === 1} onClick={() => changePage(current - 1)}>← 上一页</button>
        <span>{current} / {pages}</span>
        <button disabled={current === pages} onClick={() => changePage(current + 1)}>下一页 →</button>
      </div>}
      {failed.length > 0 && <p className="ed-load-note" role="status">{failed.length} 处照片暂未加载，已从本次展示中隐藏。</p>}
    </section>
    {selected && <StopDetail key={selected.id} place={selected} close={closeStop} onError={onError} />}
    {openId && !selected && <p className="ed-load-note" role="status">这处地点或照片暂不可用。 <button onClick={closeStop}>返回榜单</button></p>}
  </main>;
}

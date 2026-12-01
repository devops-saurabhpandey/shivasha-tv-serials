import React, { useEffect, useMemo, useState } from 'react';
import { INDIA_SHOW_TITLES } from './indiaCatalog.js';
import { Search, Play, Heart, Globe2, Languages, Tv, Film, Radio, Menu, ExternalLink, Bookmark, ChevronLeft, ChevronRight, LoaderCircle, X } from 'lucide-react';

const API = 'https://api.tvmaze.com';
const clean = (html='') => html.replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g,' ').replace(/&amp;/g,'&').replace(/&#39;|&apos;/g,"'").replace(/&quot;/g,'"').replace(/\s+/g,' ').trim();
const countryOf = s => s.network?.country?.name || s.webChannel?.country?.name || s.dvdCountry?.name || 'International';
const channelOf = s => s.network?.name || s.webChannel?.name || 'Not listed';

export default function App() {
  const [query,setQuery] = useState('');
  const [language,setLanguage] = useState('All languages');
  const [country,setCountry] = useState('All countries');
  const [genre,setGenre] = useState('All genres');
  const [tab,setTab] = useState('Explore');
  const [indiaMode,setIndiaMode] = useState(false);
  const [saved,setSaved] = useState(()=>{ try{return JSON.parse(localStorage.getItem('shivasha-tv-saved')||'[]')}catch{return []} });
  const [shows,setShows] = useState([]);
  const [loading,setLoading] = useState(true);
  const [error,setError] = useState('');
  const [page,setPage] = useState(0);
  const [hasMore,setHasMore] = useState(true);
  const [selected,setSelected] = useState(null);
  const [episodes,setEpisodes] = useState([]);
  const [episodesLoading,setEpisodesLoading] = useState(false);
  const [retryCount,setRetryCount] = useState(0);

  useEffect(()=>{ try{localStorage.setItem('shivasha-tv-saved',JSON.stringify(saved))}catch{} },[saved]);
  useEffect(()=>{
    let cancelled=false;
    const load=async()=>{
      setLoading(true);setError('');
      try{
        if(indiaMode && query.trim().length<2){
          const found=[];
          const normalize=value=>(value||'').toLowerCase().replace(/[^a-z0-9]/g,'');
          for(let i=0;i<INDIA_SHOW_TITLES.length;i+=8){
            const batch=INDIA_SHOW_TITLES.slice(i,i+8);
            const responses=await Promise.all(batch.map(title=>fetch(API+'/search/shows?q='+encodeURIComponent(title))));
            const payloads=await Promise.all(responses.map(response=>{
              if(!response.ok) throw new Error(response.status===429?'TVmaze is rate limiting requests. Please retry shortly.':'Could not load Indian serial catalogue.');
              return response.json();
            }));
            batch.forEach((title,index)=>{
              const match=payloads[index].find(item=>normalize(item.show?.name)===normalize(title));
              if(match) found.push(match.show);
            });
            if(i+8<INDIA_SHOW_TITLES.length) await new Promise(resolve=>setTimeout(resolve,4000));
          }
          if(!cancelled){
            const unique=[...new Map(found.map(show=>[show.id,show])).values()];
            setShows(unique);setHasMore(false);
          }
          return;
        }
        const url=query.trim().length>=2
          ? API+'/search/shows?q='+encodeURIComponent(query.trim())
          : API+'/shows?page='+page;
        const response=await fetch(url);
        if(!response.ok) throw new Error(response.status===429?'The global catalogue is busy. Please wait a moment and retry.':'Could not load the global catalogue.');
        const data=await response.json();
        const items=query.trim().length>=2?data.map(x=>x.show):data;
        if(!cancelled){
          if(query.trim().length>=2 || page===0) setShows(items);
          else setShows(previous=>{const ids=new Set(previous.map(show=>show.id));return [...previous,...items.filter(show=>!ids.has(show.id))]});
          setHasMore(!indiaMode && query.trim().length<2 && data.length===250);
        }
      }catch(e){if(!cancelled){setError(e.message||'Network error. Please check your internet connection.');setShows([])}}
      finally{if(!cancelled)setLoading(false)}
    };
    const timer=setTimeout(load,query.trim().length>=2?400:0);
    return ()=>{cancelled=true;clearTimeout(timer)};
  },[query,page,retryCount,indiaMode]);
  useEffect(()=>{
    if(!selected)return;
    let cancelled=false;
    setEpisodes([]);setEpisodesLoading(true);
    fetch(API+'/shows/'+selected.id+'/episodes')
      .then(r=>{if(!r.ok)throw new Error('Episodes unavailable');return r.json()})
      .then(data=>{if(!cancelled)setEpisodes(data)})
      .catch(()=>{if(!cancelled)setEpisodes([])})
      .finally(()=>{if(!cancelled)setEpisodesLoading(false)});
    return ()=>{cancelled=true};
  },[selected]);

  const languages=useMemo(()=>['All languages',...new Set(shows.map(s=>s.language).filter(Boolean))].sort((a,b)=>a==='All languages'?-1:a.localeCompare(b)),[shows]);
  const countries=useMemo(()=>['All countries',...new Set(shows.map(countryOf))].sort((a,b)=>a==='All countries'?-1:a.localeCompare(b)),[shows]);
  const genres=useMemo(()=>['All genres',...new Set(shows.flatMap(s=>s.genres||[]))].sort((a,b)=>a==='All genres'?-1:a.localeCompare(b)),[shows]);
  const filtered=useMemo(()=>shows.filter(s=>(tab!=='Saved'||saved.includes(s.id))&&(language==='All languages'||s.language===language)&&(country==='All countries'||countryOf(s)===country)&&(genre==='All genres'||(s.genres||[]).includes(genre))),[shows,tab,saved,language,country,genre]);
  const toggle=id=>setSaved(v=>v.includes(id)?v.filter(x=>x!==id):[...v,id]);

  return <div className="app">
    <header><div className="brand"><div className="brand-icon"><Tv size={23}/></div><div><b>SHIVASHA</b><span>TV SERIALS • WORLDWIDE</span></div></div><button className="avatar" aria-label="Menu"><Menu/></button></header>
    <section className="hero"><div className="eyebrow"><span className="live-dot"/> STORIES WITHOUT BORDERS</div><h1>One world.<br/><em>Every story.</em></h1><p>Discover television series from countries, cultures and languages around the world. Search a growing global catalogue.</p><div className="hero-pills"><span><Globe2 size={14}/> Worldwide discovery</span><span><Languages size={14}/> Mother tongues</span><span><Film size={14}/> Episodes & seasons</span></div></section>
    <div className="search"><Search size={19}/><input value={query} onChange={e=>{setQuery(e.target.value);setPage(0)}} placeholder="Search any serial, country or show title..."/><kbd>GLOBAL</kbd></div>
    <nav className="tabs">{['Explore','India','Saved'].map(t=><button className={(t==='India'?indiaMode:!indiaMode&&tab===t)?'active':''} onClick={()=>{setIndiaMode(t==='India');setTab(t==='India'?'Explore':t);setPage(0);setQuery('');setCountry('All countries')}} key={t}>{t==='Explore'?<Film size={16}/>:t==='India'?<span>🇮🇳</span>:<Bookmark size={16}/>} {t}</button>)}</nav>
    <section className="fta-live">
      <div className="section-head"><div><small>FREE-TO-AIR • OFFICIAL SOURCES</small><h2>Watch free live TV</h2></div><span className="count">Free</span></div>
      <p>Live channels from Prasar Bharati. These official streams open from the broadcaster; channel availability can vary by region.</p>
      <div className="fta-actions">
        <a className="primary-link" href="https://prasarbharati.gov.in/live-tv/" target="_blank" rel="noreferrer"><Play size={16} fill="currentColor"/> Watch official live TV <ExternalLink size={14}/></a>
        <a className="secondary-link" href="https://prasarbharati.gov.in/en/waves/" target="_blank" rel="noreferrer">Free serials & archive on WAVES <ExternalLink size={14}/></a>
      </div>
    </section>
    <section className="filters"><div className="section-head"><div><small>WORLDWIDE FILTERS</small><h2>Choose your culture</h2></div></div><div className="filter-grid">
      <label className="select-wrap"><Languages size={16}/><select value={language} onChange={e=>setLanguage(e.target.value)}>{languages.map(l=><option key={l}>{l}</option>)}</select></label>
      <label className="select-wrap"><Globe2 size={16}/><select value={country} onChange={e=>setCountry(e.target.value)}>{countries.map(c=><option key={c}>{c}</option>)}</select></label>
      <label className="select-wrap"><Film size={16}/><select value={genre} onChange={e=>setGenre(e.target.value)}>{genres.map(g=><option key={g}>{g}</option>)}</select></label>
    </div></section>
    <section className="catalog"><div className="section-head"><div><small>{indiaMode?'INDIAN SERIAL COLLECTION':query.trim().length>=2?'GLOBAL SEARCH RESULTS':tab==='Saved'?'YOUR COLLECTION':'WORLDWIDE TV DATABASE'}</small><h2>{indiaMode?'Discover Indian serials':query.trim().length>=2?'Matching serials':tab==='Saved'?'Saved serials':'Explore the world'}</h2></div><span className="count">{filtered.length} titles</span></div>
      {loading?<div className="empty"><LoaderCircle className="spin" size={28}/><b>{indiaMode?'Loading Indian serials...':'Loading worldwide catalogue...'}</b><span>{indiaMode?'Searching Indian-language TV titles across the TVmaze database. This may take a little longer.':'Connecting to the TV series database.'}</span></div>:error?<div className="empty"><Radio size={28}/><b>Catalogue temporarily unavailable</b><span>{error}</span><button className="retry" onClick={()=>setRetryCount(v=>v+1)}>Try again</button></div>:filtered.length===0?<div className="empty"><Tv size={30}/><b>No serials found</b><span>Try another title or change the filters.</span></div>:<div className="cards">{filtered.map(s=><article className="show-card" key={s.id}>
        <div className="poster">{s.image?.medium?<img src={s.image.medium} alt={s.name} loading="lazy"/>:<div className="poster-placeholder"><Tv size={36}/><b>{s.name}</b></div>}<div className="poster-top"><span>{countryOf(s)}</span><button onClick={()=>toggle(s.id)} aria-label="Save serial" className={saved.includes(s.id)?'saved':''}><Heart size={18} fill={saved.includes(s.id)?'currentColor':'none'}/></button></div><div className="poster-bottom"><span>{s.status||'TV SERIES'}</span><span>{s.premiered?.slice(0,4)||'Year N/A'}</span></div></div>
        <div className="show-info"><div><h3>{s.name}</h3><p>{[s.language,channelOf(s)].filter(Boolean).join(' • ')}</p><p>{(s.genres||[]).slice(0,2).join(' / ')||'Television series'}</p></div><button className="watch" onClick={()=>setSelected(s)}><Play size={15} fill="currentColor"/> Details</button></div>
      </article>)}</div>}
      {!loading&&!error&&!indiaMode&&query.trim().length<2&&tab==='Explore'&&<div className="pagination"><span>{shows.length} serials loaded • Page {page+1}</span><button disabled={!hasMore} onClick={()=>setPage(p=>p+1)}>Load 250 more <ChevronRight size={16}/></button></div>}
    </section>
    <section className="notice"><div className="notice-icon"><Radio size={20}/></div><div><b>Catalogue + verified free viewing</b><p>Serial details and episode metadata come from TVmaze; this catalogue does not itself stream those episodes. Use the official Prasar Bharati Live TV and WAVES links above for free-to-air live channels and available archive programmes. Availability depends on broadcaster and region. Shivasha does not host copyrighted streams.</p><a href="https://www.tvmaze.com/api" target="_blank" rel="noreferrer">TVmaze API attribution & licence <ExternalLink size={12}/></a></div></section>
    <footer><div className="brand small-brand"><div className="brand-icon"><Tv size={18}/></div><div><b>SHIVASHA</b><span>TV SERIALS</span></div></div><p>Entertainment across every language and border.</p><small>© 2026 Shivasha • Global discovery catalogue</small></footer>
    {selected&&<div className="modal-backdrop" onClick={()=>setSelected(null)}><div className="modal detail-modal" onClick={e=>e.stopPropagation()}><button className="close" onClick={()=>setSelected(null)}><X/></button>{selected.image?.medium&&<img className="detail-image" src={selected.image.medium} alt={selected.name}/>}<small>GLOBAL SHOW DETAILS</small><h2>{selected.name}</h2><p className="meta-line">{countryOf(selected)} • {selected.language||'Language not listed'} • {selected.premiered?.slice(0,4)||'Year unknown'}</p><p>{clean(selected.summary)||'No synopsis is available for this title yet.'}</p><div className="episode-head"><b>Episodes</b><span>{episodes.length?episodes.length+' listed':''}</span></div>{episodesLoading?<p>Loading episode list...</p>:episodes.length?<div className="episode-list">{episodes.slice(0,12).map(ep=><div key={ep.id}><b>{(ep.season?'S'+ep.season:'Special')+(ep.number?' • E'+ep.number:'')} — {ep.name}</b><small>{ep.airdate||'Air date not listed'} {ep.runtime?' • '+ep.runtime+' min':''}</small></div>)}</div>:<p>Episode details are not available in this database.</p>}<a className="primary-link" href={selected.officialSite||selected.url||'https://www.tvmaze.com'} target="_blank" rel="noreferrer">Visit official site / show page <ExternalLink size={16}/></a></div></div>}
  </div>;
}

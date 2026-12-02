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
  const [ftaSelected,setFtaSelected] = useState('');
  const [ftaCategory,setFtaCategory] = useState('All channels');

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
      <div className="section-head"><div><small>OFFICIAL FREE-TO-AIR DIRECTORY</small><h2>Free live TV channels</h2></div><span className="count">35 DD channels</span></div>
      <p>Choose a channel, then open the official WAVES platform and search its exact name. Shivasha does not embed a broken player or pretend that a channel is playing when no verified public stream URL is available.</p>
      <div className="fta-channel-filters">{['All channels','National','Regional'].map(x=><button key={x} className={ftaCategory===x?'selected':''} onClick={()=>setFtaCategory(x)}>{x}</button>)}</div>
      <div className="fta-channel-grid">{[
        {name:'DD National',group:'National',lang:'Hindi'},{name:'DD News',group:'National',lang:'Hindi'},{name:'DD Sports',group:'National',lang:'Sports'},{name:'DD Bharati',group:'National',lang:'Culture'},{name:'DD Urdu',group:'National',lang:'Urdu'},{name:'DD Kisan',group:'National',lang:'Hindi'},
        {name:'DD Uttar Pradesh',group:'Regional',lang:'Hindi'},{name:'DD Bihar',group:'Regional',lang:'Hindi'},{name:'DD Madhya Pradesh',group:'Regional',lang:'Hindi'},{name:'DD Rajasthan',group:'Regional',lang:'Hindi'},{name:'DD Uttarakhand',group:'Regional',lang:'Hindi'},{name:'DD Jharkhand',group:'Regional',lang:'Hindi'},{name:'DD Chhattisgarh',group:'Regional',lang:'Hindi'},
        {name:'DD Bangla',group:'Regional',lang:'Bengali'},{name:'DD Tamil',group:'Regional',lang:'Tamil'},{name:'DD Malayalam',group:'Regional',lang:'Malayalam'},{name:'DD Saptagiri',group:'Regional',lang:'Telugu'},{name:'DD Yadagiri',group:'Regional',lang:'Telugu'},{name:'DD Chandana',group:'Regional',lang:'Kannada'},{name:'DD Sahyadri',group:'Regional',lang:'Marathi'},{name:'DD Girnar',group:'Regional',lang:'Gujarati'},{name:'DD Punjabi',group:'Regional',lang:'Punjabi'},{name:'DD Kashir',group:'Regional',lang:'Kashmiri'},{name:'DD Assam',group:'Regional',lang:'Assamese'},{name:'DD Arunprabha',group:'Regional',lang:'North-East'},{name:'DD Odisha',group:'Regional',lang:'Odia'},{name:'DD Tripura',group:'Regional',lang:'Bengali / Kokborok'},
        {name:'DD Goa',group:'Regional',lang:'Konkani'},{name:'DD Haryana',group:'Regional',lang:'Haryanvi'},{name:'DD Manipur',group:'Regional',lang:'Manipuri'},{name:'DD Meghalaya',group:'Regional',lang:'Khasi / Garo'},{name:'DD Mizoram',group:'Regional',lang:'Mizo'},{name:'DD Nagaland',group:'Regional',lang:'English / Naga languages'}
      ].filter(ch=>ftaCategory==='All channels'||ch.group===ftaCategory).map(ch=><div className="fta-channel" key={ch.name}><div><b>{ch.name}</b><small>{ch.lang} • {ch.group}</small></div><a className="fta-watch-link" href="https://www.wavespb.com/" target="_blank" rel="noreferrer" onClick={()=>setFtaSelected(ch.name)}>Find on WAVES ↗</a></div>)}</div>
      {ftaSelected&&<div className="fta-player"><b>{ftaSelected}</b><p>WAVES khulne ke baad Live TV section mein <strong>{ftaSelected}</strong> search/select karein. Channel ki availability region aur platform par depend karti hai.</p><a className="primary-link" href="https://www.wavespb.com/" target="_blank" rel="noreferrer">Open official WAVES <ExternalLink size={14}/></a></div>}
      <div className="fta-actions">
        <a className="primary-link" href="https://www.wavespb.com/" target="_blank" rel="noreferrer"><Play size={16} fill="currentColor"/> Open WAVES Live TV</a>
        <a className="secondary-link" href="https://prasarbharati.gov.in/en/dd-channels/" target="_blank" rel="noreferrer">Official DD channel directory <ExternalLink size={14}/></a>
        <a className="secondary-link" href="https://prasarbharati.gov.in/wp-content/uploads/2026/11/List-of-channel-on-DD_Free_Dish_channels-as-on-01-11-2026.pdf" target="_blank" rel="noreferrer">DD Free Dish channel list <ExternalLink size={14}/></a>
      </div>
      <p className="dangal-footnote">Important: DD Free Dish is free satellite TV, not an internet stream. For phone streaming use official WAVES; some channels may require sign-in or may be unavailable in certain regions.</p>
    </section>
    <section className="free-watch">
      <div className="section-head"><div><small>NO PAID SUBSCRIPTION REQUIRED</small><h2>Watch free serials</h2></div><span className="count">Free / ad-supported</span></div>
      <p className="free-watch-intro">In platforms par free catalogue ya free episodes milte hain. Paid title par lock dikhe to use skip karein—Shivasha aapko free options tak le jayega.</p>
      <div className="dangal-shows">
        <div className="dangal-shows-heading"><b>Dangal TV – latest free serial episodes</b><a href="https://www.youtube.com/@DangalTVChannel" target="_blank" rel="noreferrer">Verified official channel ↗</a></div>
        <div className="dangal-shows-grid">{[
          'Sache Darbar Ki Jai','Ishq Junooni','Pati Brahmachari','Mann Atisundar','Mann Sundar',
          'Sohni – Aur Nahi Koi Honi','Hamari Bhabhi Number 1','Kaisi Teri Dillagi',
          'Rimjhim – Choti Umar Bada Safar','Mehak Tere Ishq Ki'
        ].map(title=><a className="dangal-show-link" key={title} href={'https://www.youtube.com/@DangalTVChannel/search?query='+encodeURIComponent(title+' full episode')} target="_blank" rel="noreferrer"><span className="free-tag">FREE ON YOUTUBE*</span><b>{title}</b><small>Official episodes & latest uploads</small><strong>Find episodes <ExternalLink size={13}/></strong></a>)}</div>
        <small className="dangal-footnote">*Availability depends on the episode and region. Links open the verified broadcaster channel's search results; no episodes are hosted by Shivasha.</small>
      </div>
      <div className="regional-free">
        <div className="dangal-shows-heading"><b>Regional language serials – official broadcaster channels</b><span>Free episodes where published</span></div>
        <div className="regional-show-grid">
          {[
            {language:'Bengali',channel:'Zee Bangla',handle:'zeebangla',shows:['Annapurnar Lokkhira','Parineeta','Kusum','Dulari','Jowar Bhanta']},
            {language:'Kannada',channel:'Zee Kannada',handle:'zeekannada',shows:['Lakshmi Nivasa','Sri Raghavendra Mahathme']},
            {language:'Tamil',channel:'Zee Tamil',handle:'zeetamil',shows:['Chinnan Siru Kiliye','Paarijatham','Samanthi','Idhayam']},
            {language:'Telugu',channel:'Zee Telugu',handle:'zeetvtelugu',shows:['Ummadi Kutumbam','Runanubandham','Premabhishekam','Nindu Noorella Saavasam','Jagadhatri']},
            {language:'Marathi',channel:'Zee Marathi',handle:'zeemarathi',shows:['Sanai Chaughade','Veen Doghatli Hi Tutena','Taarini','Mazhi Tuzhi Reshimgaath','Ratris Khel Chale']},
            {language:'Odia',channel:'Zee Sarthak',handle:'zsarthaktv',shows:['Suna Jhia','Tu Khara Mun Chhai','Bhagya Rekha','Tuma Bina','Madhura Sansar']},
            {language:'Malayalam',channel:'Zee Keralam',handle:'zeekeralam',shows:['Durga','Kanmashi','Valyettan','Chembarathi','Krishnagadha']},
            {language:'Punjabi',channel:'Zee Punjabi',handle:'punjabizee',shows:['Shivika','Dilan De Rishtey','Heer Tey Tedhi Kheer','Sehajveer','Dheeyan Meriyan']},
            {language:'Gujarati',channel:'Colors Gujarati',handle:'colorsgujarati',shows:['Kanku - Rang Paarko','Moti Baa Ni Nani Vahu','Manmelo','Rangai Jaane Rang Ma','Daily Jalso']},
            {language:'Assamese',channel:'Rang TV',handle:'rangtv',shows:['Ardhangini','Bristi','Akashi Ganga','Puwati Tora','Phut Gadhuli']},
            {language:'Bhojpuri',channel:'Tilak Bhojpuri',handle:'tilak-bhojpuri',shows:['Ramayan (Bhojpuri)','Shri Krishna (Bhojpuri)']},
            {language:'Kashmiri',channel:'DD Kashir',handle:'DDKashirchannel',shows:['Voubal-E-Jaan','Deke Bude','Kus Bani Koshur Karorpaet']},
            {language:'Haryanvi',channel:'Chaupal Haryanvi',handle:'ChaupalHaryanviOTT',shows:['Bhai Sahab','Zalimpur','Kchhadhari','Bahu Kale Ki','Haryana Kesari']}
          ].map(group=><div className="regional-language" key={group.channel}>
            <div className="regional-language-head"><div><span className="free-tag">{group.language}</span><b>{group.channel}</b></div><a href={'https://www.youtube.com/@'+group.handle} target="_blank" rel="noreferrer">Official channel ↗</a></div>
            {group.shows.map(title=><a className="regional-show" key={title} href={'https://www.youtube.com/@'+group.handle+'/search?query='+encodeURIComponent(title+' full episode')} target="_blank" rel="noreferrer"><span>{title}</span><strong>Find episodes ↗</strong></a>)}
          </div>)}
        </div>
        <small className="dangal-footnote">Regional catalogue is expanding. Full episodes are free only when the broadcaster publishes them without a paywall; some titles may require a licensed app.</small>
      </div>
      <div className="free-platform-grid">
        <a className="free-platform" href="https://wavespb.com/" target="_blank" rel="noreferrer"><span className="free-tag">FREE</span><b>WAVES – Doordarshan</b><small>Live DD channels, classic serials aur archive programmes.</small><strong>Open WAVES ↗</strong></a>
        <a className="free-platform" href="https://play.google.com/store/apps/details?id=com.dangalplay.tv" target="_blank" rel="noreferrer"><span className="free-tag">FREE EPISODES</span><b>Dangal Play</b><small>Dangal TV ke latest episodes free; ads ya account conditions ho sakti hain.</small><strong>Install / Open ↗</strong></a>
        <a className="free-platform" href="https://play.google.com/store/apps/details?id=com.mxtech.videoplayer.online" target="_blank" rel="noreferrer"><span className="free-tag">FREE WITH ADS</span><b>Amazon MX Player</b><small>Free shows, TV content aur dubbed international dramas; premium items alag hain.</small><strong>Install / Open ↗</strong></a>
        <a className="free-platform" href="https://www.primevideo.com/" target="_blank" rel="noreferrer"><span className="free-tag">FREE TO ME</span><b>Prime Video – Free To Me</b><small>Non-Prime users ke liye selected free ad-supported titles, availability badal sakti hai.</small><strong>Open Prime Video ↗</strong></a>
        <a className="free-platform" href="https://www.youtube.com/" target="_blank" rel="noreferrer"><span className="free-tag">FREE</span><b>Official YouTube channels</b><small>Broadcasters ke verified channels par full episodes aur classic serials.</small><strong>Open YouTube ↗</strong></a>
      </div>
      <p className="free-watch-note">Note: Har serial har platform par free nahi hota. Shivasha sirf official/licensed viewing sources kholta hai; kisi paid subscription ya paywall ko bypass nahi karta.</p>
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
    <section className="notice"><div className="notice-icon"><Radio size={20}/></div><div><b>Catalogue + verified free viewing</b><p>Serial details and episode metadata come from TVmaze; this catalogue does not itself stream those episodes. Use the embedded official Prasar Bharati Live TV page above to browse national and regional DD channels; if embedding is blocked by the broadcaster, open it separately. WAVES provides live TV and archived programmes. Availability depends on broadcaster and region. Shivasha does not host copyrighted streams.</p><a href="https://www.tvmaze.com/api" target="_blank" rel="noreferrer">TVmaze API attribution & licence <ExternalLink size={12}/></a></div></section>
    <footer><div className="brand small-brand"><div className="brand-icon"><Tv size={18}/></div><div><b>SHIVASHA</b><span>TV SERIALS</span></div></div><p>Entertainment across every language and border.</p><small>© 2026 Shivasha • Global discovery catalogue</small></footer>
    {selected&&<div className="modal-backdrop" onClick={()=>setSelected(null)}><div className="modal detail-modal" onClick={e=>e.stopPropagation()}><button className="close" onClick={()=>setSelected(null)}><X/></button>{selected.image?.medium&&<img className="detail-image" src={selected.image.medium} alt={selected.name}/>}<small>GLOBAL SHOW DETAILS</small><h2>{selected.name}</h2><p className="meta-line">{countryOf(selected)} • {selected.language||'Language not listed'} • {selected.premiered?.slice(0,4)||'Year unknown'}</p><p>{clean(selected.summary)||'No synopsis is available for this title yet.'}</p><div className="episode-head"><b>Episodes</b><span>{episodes.length?episodes.length+' listed':''}</span></div>{episodesLoading?<p>Loading episode list...</p>:episodes.length?<div className="episode-list">{episodes.slice(0,12).map(ep=><div key={ep.id}><b>{(ep.season?'S'+ep.season:'Special')+(ep.number?' • E'+ep.number:'')} — {ep.name}</b><small>{ep.airdate||'Air date not listed'} {ep.runtime?' • '+ep.runtime+' min':''}</small></div>)}</div>:<p>Episode details are not available in this database.</p>}<a className="primary-link" href={selected.officialSite||selected.url||'https://www.tvmaze.com'} target="_blank" rel="noreferrer">Visit official site / show page <ExternalLink size={16}/></a></div></div>}
  </div>;
}

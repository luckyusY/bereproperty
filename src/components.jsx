import React,{useEffect,useId,useRef,useState} from 'react';
import {Link,useNavigate,useSearchParams} from 'react-router-dom';
import { Armchair, BedDouble, Lamp, Sofa, ArrowLeft, ArrowRight, Box, Check, Droplets, Flower2, HardHat, Heart, Lightbulb, Package, PanelsTopLeft, Plus, Radio, Search, Shirt, Sparkles, Store, Truck, WifiOff, Wind, Wrench } from 'lucide-react';
import * as m from 'motion/react-m';
import {api} from './api';
import {useCart} from './contexts';
import {flyToBasket,riseIn} from './motion.jsx';
import {In3D,ProductFact,ProductLabels} from './ProductBadge.jsx';
import {cutOf} from './badges.js';
import {noteSaved} from './popups/news.js';
import {Verified} from './Verified.jsx';
import { categories,districts,imageUrl,money,PLACEHOLDER,slugify} from './data';

export const BERE_SAVED_KEY='bereproperty-saved';
export function readSavedProducts(){try{let value=localStorage.getItem(BERE_SAVED_KEY);return JSON.parse(value||'[]')}catch{return[]}}
const categoryIcons=[HardHat,Shirt,Sparkles,Lightbulb,Radio,PanelsTopLeft,Sofa,Flower2,Wind,Package,Droplets,Wrench,Truck];
export function CategoryIcon({name,size=20}){const Icon=categoryIcons[categories.indexOf(name)]||Package;return <Icon size={size} aria-hidden="true"/>}
export function showPlaceholder(event){if(!event.currentTarget.src.endsWith(PLACEHOLDER))event.currentTarget.src=PLACEHOLDER}

export const normalizeSearch=value=>value.trim().replace(/\s+/g,' ');
export function MarketplaceSearch({className='nav-search',label='Search products or shops',placeholder='Search products or shops'}){const navigate=useNavigate();const[params]=useSearchParams();const currentQuery=params.get('q')||'';const[value,setValue]=useState(currentQuery);const[open,setOpen]=useState(false);const[active,setActive]=useState(-1);const[items,setItems]=useState([]);const[loading,setLoading]=useState(false);const listId=useId();const blurTimer=useRef();const query=normalizeSearch(value);useEffect(()=>setValue(currentQuery),[currentQuery]);useEffect(()=>{if(query.length<2){setItems([]);setLoading(false);return}setItems([]);setLoading(true);let ready=true;const timer=setTimeout(async()=>{try{const data=await api(`/products?q=${encodeURIComponent(query)}&limit=8`);if(ready)setItems(data.items||[])}catch{if(ready)setItems([])}finally{if(ready)setLoading(false)}},220);return()=>{ready=false;clearTimeout(timer)}},[query]);const categoriesFound=query.length>=2?categories.filter(name=>name.toLocaleLowerCase().includes(query.toLocaleLowerCase())).slice(0,3):[];const products=items.slice(0,4).map(p=>({kind:'product',title:p.name,detail:`${p.category} · ${money(p.price)}`,to:`/products/${p.id||p._id}`,image:p.image||p.images?.[0]?.url}));const stores=[...new Map(items.map(p=>{const s=p.seller||p.store||{};return[s.slug||slugify(s.name||''),s]}).filter(([key,s])=>key&&s.name)).values()].slice(0,2).map(s=>({kind:'store',title:s.name,detail:[s.district,s.province].filter(Boolean).join(', ')||'Local supplier',to:`/stores/${s.slug||slugify(s.name)}`}));const suggestions=[...products,...categoriesFound.map(name=>({kind:'category',title:name,detail:'Browse category',to:`/categories/${slugify(name)}`})),...stores,{kind:'all',title:`Search all for “${query}”`,detail:'View matching listings',to:'/shop'}];const searchUrl=()=>query?`/shop?${new URLSearchParams({q:query})}`:'/shop';function go(suggestion){setOpen(false);if(suggestion.kind==='all')navigate(searchUrl());else navigate(suggestion.to)}function submit(e){e.preventDefault();setOpen(false);navigate(searchUrl())}function keyDown(e){if(e.key==='Escape'){setOpen(false);setActive(-1)}else if(e.key==='ArrowDown'&&open&&suggestions.length){e.preventDefault();setActive(i=>(i+1)%suggestions.length)}else if(e.key==='ArrowUp'&&open&&suggestions.length){e.preventDefault();setActive(i=>(i-1+suggestions.length)%suggestions.length)}else if(e.key==='Enter'&&open&&active>=0){e.preventDefault();go(suggestions[active])}}return <form className={`marketplace-search ${className}`} role="search" onSubmit={submit} onBlur={()=>{clearTimeout(blurTimer.current);blurTimer.current=setTimeout(()=>setOpen(false),180)}}><Search className="search-leading-icon" size={17}/><input aria-label={label} role="combobox" aria-autocomplete="list" aria-expanded={open&&query.length>=2} aria-controls={listId} aria-activedescendant={active>=0?`${listId}-${active}`:undefined} placeholder={placeholder} value={value} onChange={e=>{setValue(e.target.value);setOpen(true);setActive(-1)}} onFocus={()=>{clearTimeout(blurTimer.current);if(query.length>=2)setOpen(true)}} onKeyDown={keyDown}/><button type="submit" aria-label="Search"><ArrowRight size={17}/><span className="search-button-label">Search</span></button>{open&&query.length>=2&&<div className="search-suggestions" id={listId} role="listbox" aria-label="Search suggestions">{loading&&<div className="search-loading" role="status">Finding matches…</div>}{!loading&&suggestions.map((s,i)=><button type="button" role="option" tabIndex={-1} aria-selected={active===i} id={`${listId}-${i}`} key={`${s.kind}-${s.to}`} className={`search-suggestion ${s.kind==='all'?'search-suggestion-all':''} ${active===i?'is-active':''}`} onMouseDown={e=>e.preventDefault()} onMouseEnter={()=>setActive(i)} onClick={()=>go(s)}>{s.image?<img src={imageUrl(s.image,100)} alt=""/>:<span className="suggestion-icon">{s.kind==='category'?<Box size={16}/>:s.kind==='store'?<Store size={16}/>:<Search size={16}/>}</span>}<span><b>{s.title}</b><small>{s.detail}</small></span>{s.kind==='all'&&<ArrowRight size={15}/>}</button>)}</div>}</form>}

// Photos sit side by side in a native scroller, so they follow the finger. The scroll position is the only record of which photo is shown.
export function usePhotoTrack(resetKey){
  const track=useRef(null);
  const [index,setIndex]=useState(0);
  useEffect(()=>{track.current?.scrollTo({left:0,behavior:'instant'});setIndex(0)},[resetKey]);
  const go=next=>{const element=track.current;if(element)element.scrollTo({left:next*element.clientWidth,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})};
  const onScroll=event=>{const {scrollLeft,clientWidth}=event.currentTarget;if(clientWidth)setIndex(Math.round(scrollLeft/clientWidth))};
  return {index,go,trackProps:{ref:track,onScroll,className:'photo-track'}};
}
const outlines=[Sofa,BedDouble,Lamp,Armchair];
export function ProductSkeletons({count=8,view='grid'}){return Array.from({length:count},(_,i)=>{const Outline=outlines[i%4];return <article className={`product-skeleton product-${view}`} key={i} aria-hidden="true"><div className="skeleton-image"><Outline size={56} strokeWidth={1.2}/></div><div className="skeleton-copy"><span/><b/><i/><small/></div></article>})}
// Products already on screen open at once; the rest of the page then fills in.
export const seenProducts=new Map();
export const photoReady=event=>{event.currentTarget.dataset.ready=''};
export function ProductCard({product,view='grid',rise}){
  seenProducts.set(String(product.id),product);
  const {add,items}=useCart();
  const [saved,setSaved]=useState(()=>readSavedProducts().includes(String(product.id)));
  const {index:imageIndex,go,trackProps}=usePhotoTrack(product.id);
  const [loadAll,setLoadAll]=useState(false);
  const seller=product.seller||product.store||{};
  const images=(product.images||[]).map(image=>typeof image==='string'?image:image.url).filter(Boolean);
  if(!images.length&&product.image)images.push(product.image);
  const inBasket=items.find(item=>String(item.product.id)===String(product.id))?.quantity||0;
  const soldOut=product.stock<=0;
  function toggleSave(){const set=new Set(readSavedProducts());const id=String(product.id);set.has(id)?set.delete(id):(set.add(id),noteSaved([product]));localStorage.setItem(BERE_SAVED_KEY,JSON.stringify([...set]));setSaved(set.has(id))}
  // The other photos load once someone reaches for the card, to save mobile data.
  const reach=images.length>1&&!loadAll?()=>setLoadAll(true):undefined;
  function addOne(event){flyToBasket(event.currentTarget.closest('.product-card').querySelector('.photo-track')?.children[imageIndex]);add(product)}
  return <m.article className={`product-card product-${view} ${soldOut?'is-sold-out':''}`} {...(rise===undefined?{}:riseIn(rise))}>
    <div className="product-visual" onTouchStart={reach} onPointerEnter={reach} onFocus={reach}>
      <Link to={`/products/${product.id}`} aria-label={`View ${product.name}`}><div {...trackProps}>{(images.length?images:['']).map((image,i)=>i===0||loadAll?<img key={i} src={imageUrl(image,560)} alt={i===0?product.name:''} draggable={false} loading="lazy" style={{objectPosition:product.imageFocus||undefined}} onLoad={photoReady} onError={showPlaceholder}/>:<span key={i}/>)}</div></Link>
      {images.length>1&&<><button className="card-gallery-arrow card-gallery-prev" disabled={imageIndex===0} onClick={()=>go(imageIndex-1)} aria-label="Previous product photo"><ArrowLeft size={15}/></button><button className="card-gallery-arrow card-gallery-next" disabled={imageIndex===images.length-1} onClick={()=>go(imageIndex+1)} aria-label="Next product photo"><ArrowRight size={15}/></button></>}
      <span className="card-corner"><In3D product={product}/>{images.length>1&&<span className="card-photo-count" aria-hidden="true">{imageIndex+1}/{images.length}</span>}</span>
      <ProductLabels product={product}/>
      {!soldOut&&<button className={`card-add ${inBasket?'is-added':''}`} disabled={inBasket>=product.stock} aria-label={inBasket?`${inBasket} ${product.name} in basket. Add one more`:`Add ${product.name} to basket`} onClick={addOne}>{inBasket?<><Check size={17}/>{inBasket}<span> in basket</span></>:<><Plus size={17}/><b>Add</b><span> to basket</span></>}</button>}
      <m.button whileTap={{scale:.8}} transition={{type:'spring',stiffness:500,damping:14}} className={`save-button ${saved?'is-saved':''}`} aria-pressed={saved} aria-label={`Save ${product.name}`} onClick={toggleSave}><Heart size={17} fill={saved?'currentColor':'none'}/></m.button>
    </div>
    <div className="product-details">
      <div className="product-price">{money(product.price)}{product.unit&&product.unit!=='piece'&&<> <span>/ {product.unit}</span></>}{cutOf(product)>0&&<s><span className="visually-hidden">Before: RWF </span>{product.wasPrice.toLocaleString('en-US')}</s>}</div>
      <Link className="product-title" to={`/products/${product.id}`}>{product.name}</Link>
      <ProductFact product={product}/>
      <Link className="card-seller" to={`/stores/${seller.slug||slugify(seller.name||'supplier')}`}><b>{seller.name||'Local shop'}</b>{seller.verified&&<Verified short/>}<span>{seller.district||seller.province||'Rwanda'}</span></Link>
    </div>
  </m.article>;
}

// One shared read of the newest listings, used by the header and home page to show only categories and shops that have stock to browse.
let marketRequest,marketNow;
const loadMarket=()=>marketRequest||=api('/products?limit=48').then(data=>({items:data.items||[],complete:(data.total||0)<=(data.items||[]).length})).catch(()=>{marketRequest=undefined;return {items:[],complete:false,failed:true}});
export function useMarket(){
  const [market,setMarket]=useState(()=>marketNow||{items:[],complete:false,loading:true});
  useEffect(()=>{let active=true;loadMarket().then(data=>{if(!data.failed)marketNow={...data,loading:false};if(active)setMarket(marketNow||{...data,loading:false})});return()=>{active=false}},[]);
  return market;
}
// Grey shapes where the content will be, so only that part of the page waits.
export function Loading({label='Loading',page=false}){return <div className={page?'shell loading-page':'loading-rows'} role="status"><span className="visually-hidden">{label}</span>{page&&<b className="bone is-title" aria-hidden="true"/>}{[0,1,2].map(i=><div className="loading-row" key={i} aria-hidden="true"><i className="bone"/><span><b className="bone"/><b className="bone"/></span></div>)}</div>}
export function ProductPageSkeleton(){return <div className="item-page" style={{'--h':90,'--s':'16%'}} role="status"><span className="visually-hidden">Loading product details</span><div className="item-stage" aria-hidden="true"><div className="shell"><div className="breadcrumbs"><b className="bone"/></div><div className="item-grid"><div className="product-gallery"><div className="stage-frame"><div className="bone stage-bone"><Sofa size={96} strokeWidth={1}/></div></div></div><section className="item-buy bone-purchase"><b className="bone"/><b className="bone"/><div className="price-tag"><div className="tag-top"><b className="bone"/><b className="bone"/><b className="bone"/></div><div className="tag-stub is-bone"/></div></section></div></div></div></div>}
// Keeps the photo in view while the 3D view is being prepared.
export function StageWait({photo}){return <span className="stage-wait" role="status"><img src={imageUrl(photo,760)} alt=""/><i aria-hidden="true"/><b>Opening 3D</b></span>}
export function LoadFailed({onRetry=()=>window.location.reload()}){return <div className="empty-results" role="alert"><WifiOff/><h2>We couldn’t load this</h2><p>Check your internet connection, then try again.</p><button className="button-dark" onClick={onRetry}>Try again</button></div>}
export function PlaceFields({value,onChange}){
  const known=districts[value.province]||[];
  const options=value.district&&!known.includes(value.district)?[value.district,...known]:known;
  return <div className="form-row">
    <label>Province<select required value={value.province} onChange={event=>onChange({province:event.target.value,district:''})}>{!districts[value.province]&&<option value={value.province}>{value.province||'Choose a province'}</option>}{Object.keys(districts).map(name=><option key={name}>{name}</option>)}</select></label>
    <label>District<select required value={value.district} onChange={event=>onChange({district:event.target.value})}><option value="">Choose a district</option>{options.map(name=><option key={name}>{name}</option>)}</select></label>
  </div>;
}
export const photoOf=product=>product.image||product.images?.[0]?.url||'';
export function groupBy(items,keyOf){const groups=new Map();items.forEach(item=>{const key=keyOf(item);if(key)groups.set(key,[...(groups.get(key)||[]),item])});return groups}
export const byCategory=items=>[...groupBy(items,item=>item.category)].sort((a,b)=>b[1].length-a[1].length);

import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, X } from 'lucide-react';
import Countdown from '../festive/Countdown.jsx';
import Fireworks from '../festive/Fireworks.jsx';
import Garland, { PictureLights } from '../festive/Lights.jsx';
import { showPlaceholder } from '../components.jsx';
import { imageUrl } from '../data.js';

// The lights on the roof and in the trees of the Christmas house, measured on the picture (726 by 695).
const HOUSE = [[216, 296, 30], [244, 269, 30], [275, 238, 30], [306, 208, 30], [337, 177, 30], [363, 160], [389, 180, -30], [414, 205, -30], [439, 233, -30], [462, 258, -30], [126, 151], [429, 1], [594, 201], [100, 240], [142, 262], [84, 320], [160, 330], [118, 388], [566, 262], [612, 280], [556, 330], [626, 344]].filter(([, y]) => y > 20);
const STARS = [[8, 18, 1], [20, 9, 0.6], [31, 26, 0.7], [70, 10, 0.8], [82, 24, 1], [92, 12, 0.6], [14, 44, 0.6], [90, 47, 0.7]];

// A pop-up made like a page of a pop-up book: the page unfolds, then the picture stands up from it.
export default function PopupCard({ item, onUse, onClose, still = false }) {
  const { title, accent, text, button, link, picture, photo, tone = 'forest', effect = 'none', countdown, countdownLabel } = item;
  const heading = `pop-${item.id}`;
  const outside = /^https:/.test(link || '');
  const words = <>{button} <ArrowRight size={17}/></>;
  return <article className={`pop pop-${tone} ${photo ? 'has-photo' : ''} ${still ? 'is-still' : ''}`} aria-labelledby={heading}>
    <div className="pop-page">
      <div className="pop-sky" aria-hidden="true">
        {effect !== 'none' && STARS.map(([x, y, size], index) => <i key={x} style={{ left: `${x}%`, top: `${y}%`, '--size': size, '--late': `${index * 0.45}s` }}/>)}
        {effect === 'fireworks' && <Fireworks running={!still} area={[0.08, 0.92, 0.12, 0.5]} ground={1} size={0.34} pace={0.8}/>}
      </div>
      {effect === 'lights' && picture !== 'noel' && <Garland/>}
      <div className="pop-art">
        {photo ? <img src={/^blob:/.test(photo) ? photo : imageUrl(photo, 760)} alt="" onError={showPlaceholder}/> : <span><img src={`/graphics/${picture || 'gift'}.webp`} width="726" height="695" alt=""/>{effect === 'lights' && picture === 'noel' && <PictureLights box="0 0 726 695" points={HOUSE} size={0.62}/>}</span>}
      </div>
    </div>
    <div className="pop-words">
      <h2 id={heading}>{title}{accent && <em>{accent}</em>}</h2>
      {text && <p>{text}</p>}
      {countdown > Date.now() && <Countdown to={countdown} label={countdownLabel || 'Time left'}/>}
      <div className="pop-actions">
        {button && (link ? outside ? <a className="button-amber" href={link} target="_blank" rel="noopener noreferrer" onClick={onUse}>{words}</a> : <Link className="button-amber" to={link} onClick={onUse}>{words}</Link> : <button type="button" className="button-amber" onClick={onUse}>{words}</button>)}
        <button type="button" onClick={onClose}>{button ? 'Not now' : 'Close'}</button>
      </div>
    </div>
    <button type="button" className="pop-close" onClick={onClose} aria-label="Close"><X size={20}/></button>
  </article>;
}

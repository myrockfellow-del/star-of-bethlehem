import type {BlessingVerse} from '../constants/blessings';

// Draw the keepsake locally. Neither the public wish nor a URL is embedded.
export function saveBlessing(name:string,verse:BlessingVerse){
  const card=document.createElement('canvas');
  card.width=1080;card.height=1350;
  const g=card.getContext('2d');
  if(!g)throw Error('Canvas unavailable');
  g.fillStyle='#72142c';g.fillRect(0,0,1080,1350);
  g.strokeStyle='#dfbd76';g.lineWidth=2;
  for(const n of [45,55])g.strokeRect(n,n,1080-2*n,1350-2*n);
  function text(line:string,y:number,font:string,color='#fff5dc'){
    g!.fillStyle=color;g!.font=font;g!.textAlign='center';
    g!.fillText(line,540,y,875);
  }
  const gold='#f2ce86';
  text('T H E   W I S H I N G   T R E E',154,'27px Georgia',gold);
  text('✦',355,'164px Georgia',gold);
  text('Merry Christmas,',495,'italic 88px Georgia');
  text(name+'!',609,'italic 90px Georgia',gold);
  text('—   ✧   —',738,'35px Georgia',gold);
  const lines:string[]=[];
  let row='';
  g.font='48px Georgia';
  for(const word of verse.text.split(' ')){
    const next=(row+' '+word).trim();
    if(g.measureText(next).width>834){lines.push(row);row=word}else row=next;
  }
  lines.push(row);
  lines.forEach((line,i)=>text(line,922+(i-(lines.length-1)/2)*66,'48px Georgia'));
  text(verse.ref,1090,'italic 36px Georgia',gold);
  text('S T A R   O F   B E T H L E H E M',1220,'24px Georgia',gold);
  const triggerDownload = (href: string, revoke?: () => void) => {
    const link = document.createElement('a');
    link.download = 'Christmas-Blessing.png';
    link.href = href;
    link.rel = 'noopener';
    document.body.appendChild(link);
    link.click();
    link.remove();
    if (revoke) window.setTimeout(revoke, 1500);
  };
  if (typeof card.toBlob === 'function') {
    card.toBlob((blob) => {
      if (!blob) {
        triggerDownload(card.toDataURL('image/png'));
        return;
      }
      const url = URL.createObjectURL(blob);
      triggerDownload(url, () => URL.revokeObjectURL(url));
    }, 'image/png');
  } else {
    triggerDownload(card.toDataURL('image/png'));
  }
}

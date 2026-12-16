import type { BlessingVerse } from '../constants/blessings';
import {
  CHARACTER_SVG_MARKUP,
  FLAT_STAR_SVG_MARKUP,
  FRIEND_CHARACTERS,
} from '../components/ui/PostcardArtwork';
import type { FriendCard } from '../services/cardRepository';

function svgToImage(svgMarkup: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgMarkup);
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = url;
  });
}

function wrapText(
  g: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const paragraphs = text.split(/\r?\n/);
  const lines: string[] = [];
  for (const para of paragraphs) {
    if (!para.trim()) {
      lines.push('');
      continue;
    }
    let row = '';
    // Support both space-separated English and CJK characters cleanly
    const tokens = para.includes(' ') ? para.split(' ') : Array.from(para);
    const joiner = para.includes(' ') ? ' ' : '';
    for (const token of tokens) {
      const next = row ? row + joiner + token : token;
      if (g.measureText(next).width > maxWidth && row) {
        lines.push(row);
        row = token;
      } else {
        row = next;
      }
    }
    if (row) lines.push(row);
  }
  return lines;
}

function drawSnowDrape(g: CanvasRenderingContext2D, w: number) {
  g.save();
  const grad = g.createLinearGradient(0, 0, 0, 82);
  grad.addColorStop(0, 'rgba(255,255,255,0.98)');
  grad.addColorStop(0.7, 'rgba(242,248,255,0.94)');
  grad.addColorStop(1, 'rgba(218,235,255,0.72)');
  g.fillStyle = grad;
  g.beginPath();
  g.moveTo(0, 0);
  g.lineTo(w, 0);
  g.lineTo(w, 34);
  g.bezierCurveTo(w * 0.93, 62, w * 0.85, 24, w * 0.77, 48);
  g.bezierCurveTo(w * 0.69, 72, w * 0.61, 28, w * 0.52, 42);
  g.bezierCurveTo(w * 0.44, 56, w * 0.35, 22, w * 0.27, 46);
  g.bezierCurveTo(w * 0.19, 68, w * 0.1, 28, 0, 52);
  g.closePath();
  g.fill();
  g.restore();
}

function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.download = filename;
  link.href = url;
  link.rel = 'noopener';
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1800);
}

/**
 * Renders the 1080x1350 keepsake Friend Postcard PNG (with snow-draped top edge,
 * flat Jellycat Star of Bethlehem, English Christmas Bible verse, personal message,
 * and flat Jellycat character illustration).
 */
export async function renderFriendPostcardBlob(
  card: FriendCard,
  verse: BlessingVerse
): Promise<Blob> {
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1350;
  const g = canvas.getContext('2d');
  if (!g) throw new Error('Canvas unavailable');

  const isVelvet = card.theme === 'velvet';
  const bg = g.createRadialGradient(540, 260, 40, 540, 675, 920);
  if (isVelvet) {
    bg.addColorStop(0, '#8F1D36');
    bg.addColorStop(0.68, '#6B1126');
    bg.addColorStop(1, '#4B0A1A');
  } else {
    bg.addColorStop(0, '#FFFEF8');
    bg.addColorStop(0.62, '#FFF7E6');
    bg.addColorStop(1, '#F3DFBA');
  }
  g.fillStyle = bg;
  g.fillRect(0, 0, 1080, 1350);

  // Soft snow drape along top edge
  drawSnowDrape(g, 1080);

  // Double gold foil border
  const gold = isVelvet ? '#F2CE86' : '#C89B4C';
  const ink = isVelvet ? '#FFF6E0' : '#6E142B';
  const bodyInk = isVelvet ? '#FFF9EC' : '#153E35';
  g.strokeStyle = gold;
  g.lineWidth = 2.5;
  g.strokeRect(46, 56, 1080 - 92, 1350 - 102);
  g.strokeStyle = isVelvet ? 'rgba(242,206,134,0.45)' : 'rgba(200,155,76,0.48)';
  g.lineWidth = 1.5;
  g.strokeRect(58, 68, 1080 - 116, 1350 - 126);

  // Draw Flat Jellycat Star of Bethlehem + soft glory aura at top
  const starAura = g.createRadialGradient(540, 185, 16, 540, 185, 132);
  starAura.addColorStop(0, 'rgba(255,218,120,0.52)');
  starAura.addColorStop(1, 'rgba(255,218,120,0)');
  g.fillStyle = starAura;
  g.beginPath();
  g.arc(540, 185, 132, 0, Math.PI * 2);
  g.fill();

  const [starImg, charImg] = await Promise.all([
    svgToImage(FLAT_STAR_SVG_MARKUP),
    svgToImage(CHARACTER_SVG_MARKUP[card.characterId] ?? CHARACTER_SVG_MARKUP.santa),
  ]);
  g.drawImage(starImg, 540 - 92, 92, 184, 184);

  g.textAlign = 'center';
  g.fillStyle = gold;
  g.font = '600 22px Arial, sans-serif';
  g.fillText('S T A R   O F   B E T H L E H E M   ·   2 0 2 6', 540, 314);

  // Bible verse at top
  g.fillStyle = ink;
  g.font = 'italic 32px Georgia, serif';
  const verseLines = wrapText(g, `“${verse.text}”`, 820);
  verseLines.forEach((line, i) => {
    g.fillText(line, 540, 382 + i * 44, 860);
  });
  const refY = 382 + verseLines.length * 44 + 8;
  g.fillStyle = gold;
  g.font = '600 22px Arial, sans-serif';
  g.fillText(verse.ref.toUpperCase(), 540, refY);

  // Divider
  const divY = refY + 48;
  g.strokeStyle = isVelvet ? 'rgba(242,206,134,0.45)' : 'rgba(200,155,76,0.5)';
  g.beginPath();
  g.moveTo(310, divY);
  g.lineTo(495, divY);
  g.moveTo(585, divY);
  g.lineTo(770, divY);
  g.stroke();
  g.fillStyle = gold;
  g.font = '28px Georgia, serif';
  g.fillText('✧', 540, divY + 9);

  // Dear <To> + Personal Message + From
  g.fillStyle = gold;
  g.font = '600 26px Arial, sans-serif';
  g.fillText(`DEAR ${card.toName.toUpperCase()},`, 540, divY + 78, 860);

  g.fillStyle = bodyInk;
  g.font = 'italic 44px Georgia, serif';
  const msgLines = wrapText(g, card.message, 810).slice(0, 6);
  const msgCenterY = divY + 235;
  msgLines.forEach((line, i) => {
    g.fillText(line, 540, msgCenterY + (i - (msgLines.length - 1) / 2) * 60, 840);
  });

  g.fillStyle = ink;
  g.font = 'italic 34px Georgia, serif';
  g.fillText(`With warmth, ${card.fromName}`, 540, 965, 860);

  // Bottom Flat Jellycat Character Illustration
  g.drawImage(charImg, 540 - 115, 1008, 230, 230);
  const charMeta = FRIEND_CHARACTERS.find((c) => c.id === card.characterId);
  g.fillStyle = gold;
  g.font = '600 20px Arial, sans-serif';
  g.fillText((charMeta?.caption ?? 'Sent from The Wishing Tree').toUpperCase(), 540, 1272, 860);

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('Failed to encode card PNG'));
    }, 'image/png');
  });
}

export async function saveFriendPostcard(card: FriendCard, verse: BlessingVerse) {
  const blob = await renderFriendPostcardBlob(card, verse);
  triggerBlobDownload(blob, `Christmas-Card-for-${card.toName.replace(/[^\w\u4e00-\u9fff-]+/g, '') || 'Friend'}.png`);
}

export async function shareFriendPostcardImage(
  card: FriendCard,
  verse: BlessingVerse,
  shareUrl: string
): Promise<'shared' | 'downloaded'> {
  const blob = await renderFriendPostcardBlob(card, verse);
  const file = new File([blob], 'Christmas-Card.png', { type: 'image/png' });
  if (
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function' &&
    typeof navigator.canShare === 'function' &&
    navigator.canShare({ files: [file] })
  ) {
    await navigator.share({
      title: `Christmas Card for ${card.toName}`,
      text: `Merry Christmas, ${card.toName}! Open your 3D card: ${shareUrl}`,
      files: [file],
    });
    return 'shared';
  }
  triggerBlobDownload(blob, 'Christmas-Card.png');
  return 'downloaded';
}

// Keep legacy wish blessing export upgraded with snow drape & flat star!
export function saveBlessing(name: string, verse: BlessingVerse) {
  const card = document.createElement('canvas');
  card.width = 1080;
  card.height = 1350;
  const g = card.getContext('2d');
  if (!g) throw Error('Canvas unavailable');
  g.fillStyle = '#72142c';
  g.fillRect(0, 0, 1080, 1350);
  drawSnowDrape(g, 1080);
  g.strokeStyle = '#dfbd76';
  g.lineWidth = 2;
  for (const n of [45, 55]) g.strokeRect(n, n + 10, 1080 - 2 * n, 1350 - 2 * n - 10);
  function text(line: string, y: number, font: string, color = '#fff5dc') {
    g!.fillStyle = color;
    g!.font = font;
    g!.textAlign = 'center';
    g!.fillText(line, 540, y, 875);
  }
  const gold = '#f2ce86';
  text('T H E   W I S H I N G   T R E E', 164, '27px Georgia', gold);
  text('✦', 360, '164px Georgia', gold);
  text('Merry Christmas,', 495, 'italic 88px Georgia');
  text(name + '!', 609, 'italic 90px Georgia', gold);
  text('—   ✧   —', 738, '35px Georgia', gold);
  const lines = wrapText(g, verse.text, 834);
  lines.forEach((line, i) => text(line, 922 + (i - (lines.length - 1) / 2) * 66, '48px Georgia'));
  text(verse.ref, 1090, 'italic 36px Georgia', gold);
  text('S T A R   O F   B E T H L E H E M', 1220, '24px Georgia', gold);
  if (typeof card.toBlob === 'function') {
    card.toBlob((blob) => {
      if (blob) triggerBlobDownload(blob, 'Christmas-Blessing.png');
    }, 'image/png');
  }
}

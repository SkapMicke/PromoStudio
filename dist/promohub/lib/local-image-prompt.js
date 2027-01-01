'use strict';

(function(root,factory){
 const interpret=factory();
 if(typeof module==='object'&&module.exports)module.exports=interpret;
 else root.interpretLocalImagePrompt=interpret;
})(globalThis,function(){
 const titles={christmas:'GOD JUL',newyear:'GOTT NYTT ÅR',country:'COUNTRY NIGHT',dance:'DANSKVÄLL',summer:'SOMMARDANS'};
 const themes=['christmas','newyear','country','dance','summer'];
 const motifRules=[
  ['snowman',/snogubbe|snowman/],
  ['reindeer',/ren(ar|en)?|reindeer/],
  ['gift',/julklapp|present|paket|gift/],
  ['candle',/ljus|candle|lantern|lykta/],
  ['tree',/julgran|gran|tree/],
  ['guitar',/gitarr|guitar|banjo/],
  ['microphone',/mikrofon|microphone|sanger|singer/],
  ['horse',/hast|horse/],
  ['cowboyHat',/cowboy|hatt|hat|saloon/],
  ['palm',/palm|tropisk|tropical/],
  ['flower',/blom(ma|mor)|flower|rose|rosor/],
  ['moon',/mane|moon|manljus/],
  ['heart',/hjarta|heart|romantisk|romantic/],
  ['dog',/hund|dog/],
  ['cat',/katt|cat/],
  ['bird',/fagel|bird|eagle|orn/],
  ['car',/bil|car|lastbil|truck/],
  ['water',/hav|sea|ocean|vatten|lake|sjo|wave/],
  ['mountain',/berg|mountain|fjall/],
  ['forest',/skog|forest|woods/],
  ['castle',/slott|castle/],
  ['city',/stad|city|skyskrapa|skyscraper/],
  ['musicNotes',/musik|dans|band|konsert|music|dance|concert/]
 ];
 const motifTitles={
  snowman:'VINTERKVÄLL',reindeer:'JULNATT',gift:'JULKLAPPAR',candle:'LJUS I MÖRKRET',
  guitar:'COUNTRY LIVE',microphone:'LIVE PÅ SCEN',horse:'COUNTRY NIGHT',cowboyHat:'COUNTRY NIGHT',
  palm:'TROPISK SOMMAR',flower:'BLOMSTRANDE SOMMAR',moon:'MÅNSKEN',heart:'KÄRLEK',
  dog:'MIN BÄSTA VÄN',cat:'KATTENS KVÄLL',bird:'FRI SOM EN FÅGEL',car:'PÅ VÄG',
  tree:'GRÖNA DRÖMMAR',water:'VID VATTNET',mountain:'BERGSKVÄLL',forest:'I SKOGEN',castle:'SAGOKVÄLL',city:'STADSNATT',
  musicNotes:'LIVE MUSIK'
 };
 const motifLabels={
  snowman:'SNÖGUBBE',reindeer:'RENAR',gift:'JULKLAPPAR',candle:'LEVANDE LJUS',
  guitar:'GITARR',microphone:'MIKROFON',horse:'HÄST',cowboyHat:'COWBOYHATT',
  palm:'PALMER',flower:'BLOMMOR',moon:'MÅNSKEN',heart:'HJÄRTAN',
  dog:'HUND',cat:'KATT',bird:'FÅGEL',car:'BIL',water:'VATTEN',
  tree:'GRAN',mountain:'BERG',forest:'SKOG',castle:'SLOTT',city:'STAD',musicNotes:'MUSIK'
 };
 const accents=[
  '#e65443','#67aee2','#65b87a','#e681ae','#f0c767',
  '#b99af4','#f18b46','#71c8bd','#f2d5a0'
 ];
 return function interpretLocalImagePrompt(prompt,selectedTheme='auto',customTitle=''){
  const text=String(prompt||''),normalized=text.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  const detected=normalized.match(/jul|julafton|tomte|christmas|xmas/) ? 'christmas':
   normalized.match(/nyar|new year|fyrverker|firework|midnatt/) ? 'newyear':
   normalized.match(/country|western|cowboy|rodeo|route\s*66|saloon|hast|horse|guitar|gitarr|banjo/) ? 'country':
   normalized.match(/sommar|summer|strand|beach|solnedgang/) ? 'summer':'dance';
  const theme=themes.includes(selectedTheme)?selectedTheme:detected;
  let seed=2166136261;
  for(let i=0;i<normalized.length;i++)seed=Math.imul(seed^normalized.charCodeAt(i),16777619)>>>0;
  const color=normalized.match(/rod|rott|red/) ? '#e65443':
   normalized.match(/bla|blat|blue/) ? '#67aee2':
   normalized.match(/gron|gront|green/) ? '#65b87a':
   normalized.match(/rosa|pink/) ? '#e681ae':
   normalized.match(/guld|gold/) ? '#f0c767':
   normalized.match(/lila|purple|violett/) ? '#b99af4':
   normalized.match(/orange|orangefargad/) ? '#f18b46':
   normalized.match(/turkos|turquoise|teal/) ? '#71c8bd':
   normalized.match(/vit|white|cream/) ? '#fff0d4':null;
  const extracted=text.match(/(?:rubrik|text pa bilden|headline)\s*[:=]\s*["“]?([^"”\n,.!?]{1,42})/i);
  const motifs=motifRules.filter(([,pattern])=>pattern.test(normalized)).map(([name])=>name);
  const hasThemeKeyword=/jul|julafton|tomte|christmas|xmas|nyar|new year|fyrverker|firework|midnatt|country|western|cowboy|rodeo|route\s*66|saloon|hast|horse|guitar|gitarr|banjo|sommar|summer|strand|beach|solnedgang|dansband|danskvall/.test(normalized);
  const caption=text.replace(/^\s*(gör|skapa|make|create)\s+(en|ett|a|an)?\s*(bild|picture|image|affisch|poster)?\s*(av|på|med|of|with)?\s*/i,'').replace(/[.!?].*$/,'').trim().slice(0,44).toUpperCase();
  return {
   theme,
   title:String(customTitle||extracted?.[1]||(!hasThemeKeyword&&motifs.length?motifTitles[motifs[0]]:titles[theme])).trim().slice(0,42).toUpperCase(),
   accent:color||accents[seed%accents.length],
   snow:/sno|snow|vinter|jul|julafton|tomte|christmas|xmas/.test(normalized)||theme==='christmas',
   fireworks:/fyrverker|firework|champagne/.test(normalized)||theme==='newyear',
   stars:/stjarn|star|glitter/.test(normalized),
   vintage:/retro|vintage|gammaldags|antikt/.test(normalized),
   motifs,
   motifLabels,
   caption,
   seed,
   prompt:text
  };
 };
});

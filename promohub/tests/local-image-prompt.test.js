const test=require('node:test');
const assert=require('node:assert/strict');
const interpret=require('../lib/local-image-prompt');

test('Swedish Christmas and New Year prompts select local poster themes',()=>{
 assert.equal(interpret('Gör en julbild').theme,'christmas');
 assert.equal(interpret('Skapa en bild med fyrverkerier på nyår').theme,'newyear');
 assert.equal(interpret('Gammaldags countrykväll med cowboy').theme,'country');
});

test('explicit theme and title override prompt detection while color hints are retained',()=>{
 const result=interpret('Gör en julbild med röd och guld', 'country','Prairie nights');
 assert.equal(result.theme,'country');
 assert.equal(result.title,'PRAIRIE NIGHTS');
 assert.equal(result.accent,'#e65443');
 assert.equal(result.snow,true);
});

test('prompt title directives can set the text placed in the generated image',()=>{
 assert.equal(interpret('countryposter, rubrik: Prairie Stars').title,'PRAIRIE STARS');
});

test('specific objects and color words are preserved as renderable prompt details',()=>{
 const christmas=interpret('Gör en julbild med snögubbe och julklappar i blått');
 assert.equal(christmas.theme,'christmas');
 assert.equal(christmas.accent,'#67aee2');
 assert.deepEqual(christmas.motifs.slice(0,2),['snowman','gift']);
 const country=interpret('Gör en countryaffisch med gitarr och cowboyhatt i rött');
 assert.equal(country.theme,'country');
 assert.equal(country.accent,'#e65443');
 assert.ok(country.motifs.includes('guitar'));
 assert.ok(country.motifs.includes('cowboyHat'));
});

test('unmatched custom descriptions still alter the generated caption and variation',()=>{
 const first=interpret('Gör en bild av en hund i lila neon');
 const second=interpret('Gör en bild av en katt vid havet');
 assert.equal(first.title,'MIN BÄSTA VÄN');
 assert.equal(first.motifs[0],'dog');
 assert.equal(first.accent,'#b99af4');
 assert.notEqual(first.seed,second.seed);
 assert.notEqual(first.caption,second.caption);
});

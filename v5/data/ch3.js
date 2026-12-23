// Chapter 3, ネオンシティ. Only data: the engine in index.html reads it through RYW.registerChapter.
// The city of numbers (SPEC_V5_CH234.md): everyone looks at the numbers on their phones, and big screens show rankings.
// R37: the station square for the chapter 2 card. R23: the town and its places (v5/assets/neon). People and noises come in R38.
(function(){'use strict';
const {object,prop,props,person}=RYW.helpers;
// The neon sheet: 0 ranking tower, 1 chart tower, 2 ranking stadium, 3 net cafe, 4 station, 5 mural wall, 6 capsule hotel, 7 selfie plaza, 8 cloud gate (chapter 4).
const city=(id,frame,x,y,w,h,extra)=>object(id,'neon',frame,x,y,w,h,extra);
const maps={};
maps.neon={name:'ネオンシティ',short:'ネオンシティ',w:30,h:36,outside:true,spawn:[15,13.6],objects:[
 // The train from ミナモちょう stops here (ch2.js trainStop).
 city('neon_station',4,15,12,250,240,{label:'えき',labelAdult:'駅',event:'trainStop'}),
 // R704: after the first step left in 3章 the view starts at x 7.25, and the cafe (5.6) and the selfie plaza (6.4) showed thin cut slivers at its left edge.
 // At 5.1 both stay outside that view (the cafe picture reaches 94px right of its middle, the plaza 99px); the cafe's way back moves with its door.
 city('neon_cafe',3,5.1,12.6,220,220,{label:'ネットカフェ',enter:'neon_cafe',arrival:[5,11]}),
 city('neon_ranking',0,24.6,12.6,190,250,{label:'ランキングタワー',dialogue:'rankingTower'}),
 city('neon_selfie',7,5.1,24.4,220,220,{label:'セルフィーひろば',dialogue:'selfiePlaza'}),
 city('neon_capsule',6,24,24.4,210,220,{label:'カプセルホテル',enter:'neon_capsule',arrival:[5,11]}),
 city('neon_charts',1,5.6,33.6,200,240,{label:'いいねビル',dialogue:'chartTower'}),
 city('neon_stadium',2,15,33.6,260,230,{label:'ランキングスタジアム',enter:'neon_stadium',arrival:[5,11]}),
 // The white mural wall: the painting child and Paint Chimera come in R24.
 city('neon_mural',5,24.4,33.6,220,220,{label:'へきがの かべ',dialogue:'muralWall'}),
 // R24: the painter child (npc2 frame 1: paint-splattered overalls) sits in front of the mural, laughed at for 0 likes.
 object('neon_painter','npc2',1,22.4,31.4,48,65,{label:'えを かく こ',event:'muralPainter'}),
 // R24: the hacker returns here (STORY_V4.md: friend, また会う). Her spirit is now the whale (ch1.js); at bond 3 it joins for real.
 person('hacker',25,18.6,{event:'hackerNeon'}),
 // R25: ミオの雨の日 (STORY_V4.md 恋愛きずな3). She waits under the sidewalk roof near the crossroad; sharing the umbrella raises her heart to 3 and コトバイルカ joins.
 // R294: at y 21.6 her name tag sat level with num1's じゅんい 86 sign (num1 at 11.3,21.6) and the two touched end to end when she was the talk target;
 // at y 20.8 (0.8 tile up) the tag plate ends 8px above the sign plate. num1 stays put: lower, its feet fell off the bottom of the arrival view.
 // R748: num1 went 0.35 tile lower (21.95) for its name tag to clear the lamp foot; its feet still show about 17px above the bottom of the arrival view.
 // R503: at x 13.4 the rank 86 sign's plate ended 7px from her body and read as her sign; at 13.7 she stands 21px clear, still on the sidewalk tile.
 // R536: num1 moved to 11.45 so its sign stays over its head with the wider 28px edge, and she moved to 13.8 to keep the same gap from it.
 // R603: num1's sign went 10px up to show its tail over the head; she stands 12px higher to keep her tag clear of it.
 object('neon_mio','npc2',0,13.8,20.55,48,65,{label:'ミオ',event:'mioRain',bondId:'mio'}),
 // R27: the cloud gate at the edge of town, the way up to 4章 ノイズのとう (light elevator). Locked until ヒカクマオウ is beaten.
 city('neon_cloudgate',8,15,4.6,190,190,{label:'くもの もん',enter:'tower1',arrival:[5,11],lock:'neonCleared',lockedDialogue:'cloudGateLocked'}),
 // R239: the welcome board was the town's wooden park board, out of place on ネオン's purple paving (mobile-23); it is now the glowing city signboard.
 object('neon_sign','station_sign',3,11.4,14.2,82,96,{dialogue:'neonSign'}),
 prop('neon_bench',4,21.8,22.6,90),prop('neon_bench2',4,10.6,31.6,90),
 // R807: the four lamps by the crossing stood at y 18.6/29.6, their stone feet on the purple city tiles under the sidewalk rows (17 and 28), so they read as poles
 // planted off the walk (desktop-32/37/38). At 17.85/28.85 each foot stands on the sidewalk and the head still reaches over the road like the ミナモ bus stop.
 ...props('neon_light',5,120,[[12.4,17.85],[17.6,17.85],[12.4,28.85],[17.6,28.85],[2.4,20.6],[27.6,20.6],[2.4,30.6],[27.6,30.6]]),
 ...props('neon_tree',0,120,[[1.4,13.4,1],[28.6,13.4],[1.4,24.4],[28.6,24.4,1]],{bare:true}),
 // R709: on arrival (view x 9.38 to 20.63) the paving right of the station was bare while the sign stood on its left, so a planted tree fills it.
 // At 19.6 its crown (about 44px each side) ends 5px inside the arrival view and starts 7px right of the view after the first step left (to x 18.5, R704),
 // so no thin cut sliver shows. It stands above the row-13.6 walk east to the ranking tower.
 prop('neon_tree_station',0,19.6,12.2,120,{bare:true}),
 // R724: with the tree right of the station (R709), the paving left of the station above the welcome board was the one bare corner on arrival.
 // A second planted tree mirrors it at 10.4: its crown (about 45px each side) stays inside the arrival view (from x 9.38) and ends left of the
 // view after the first step right (from x 11.5), and its foot stands above the board and the row-13.6 walk west to the cafe.
 prop('neon_tree_station_w',0,10.4,11,120,{bare:true}),
 // R726: the wide plaza between the station (row 12) and the cloud gate (row 4.6) was bare purple paving, seen on the walk up to the net cafe,
 // the ranking tower and the gate. A pair of planted trees fills it at row 8, outside the station's sides (x 12.4..17.6), each clear of the near
 // building (the cafe ends at x 7.4, the ranking tower starts at x 22.6) and off the paths up the two sides, so the walk to the gate stays open.
 // R727: at 8.7/21.3 a 10px slice of each crown (about 45px each side) stuck into the arrival view (x 9.375 to 20.625) at both screen edges.
 // At 8.4/21.6 each crown ends about 2px outside that view and still clears the cafe (ends x 7.39) and the ranking tower (starts x 22.62).
 // R814: the ネオン trees stand on the purple paving, so they are drawn without their grass patch (bare, see bareFrame).
 ...props('neon_tree_plaza',0,120,[[8.4,8],[21.6,8]],{bare:true}),
 // R840: on arrival the paving right of the south road (x 17..20.6, rows 18..20) was bare purple squares, so the lower half of the view
 // read as unfinished (desktop-32, mobile-32). A vending machine stands there: its foot (row 19.5) stays above the 話す button (from about row 20.2),
 // and its sides (about 0.7 tile each way) keep clear of the vacuum's sidewalk (x 16.4) and the lamp at (17.6,17.85).
 prop('neon_vending',3,19.4,19.5,70),
 ...props('neon_edge',2,100,Array.from({length:14},(_,i)=>[1.2+i*2.1,1.9]),{collider:false}),
 // R69: num1/num2 stand 1.8 tiles off the street lights at x 12.4/17.6, so the numbers never sit on a lamp.
 // R84: each number says what it counts (rank, likes, followers; SPEC_V5_CH234.md), so the bare 86い/3204 no longer puzzle.
 // R129: num1/num2 stand 3 tiles (num1 3.35 since R748) below the lamps at y 18.6, so the sign plate starts under the lamp foot even when it slides inward from the screen edge.
 // num3 stands at x 9.4 so its longer フォロワー sign ends clear of the lamp head at x 12.4.
 // R255: num2 stood under the talk button on arrival (mobile-28/29), with no free step up between the lamp and its sign, so it stands on the sidewalk by the south road (19,25.2), out of the arrival view and its sign 10px clear of neon_bench.
 // R284: drawn 100 tall, the body under the cut-off number (62 of 452 rows) stood 86px, a head taller than ミオ (65) and the hero (70);
 // 76 tall keeps the body at about 66px, between the two.
 // R38: people with grey faces and a number floating over their head (art-20261010-1240-numberperson, 4 frames).
 // R293: at x 10.6 num1 stood 59px from the left edge of the arrival view, so its sign slid 26px right and hung beside it, not over it;
 // at x 11.3 the sign keeps 16px from the edge without sliding and sits over the head.
 // R748: when num1 was the one to talk to, its 「かずの ひと」 name tag covered the stone foot of the lamp at (12.4,18.6) on a phone;
 // num1 stands 17px lower (21.6 to 21.95; 12px still left the tag 4px from the foot), so the tag keeps 8px or more clear of every lamp pixel.
 // R651: frame 0 of numberperson is ミオ's own look (dolphin clip, brown ponytail, striped sweater) and frame 1 is the painter boy's (beret, paint overalls),
 // so the ランク 86い person read as a second ミオ standing beside her, and after the boss (no sign) as two identical girls. The request asked for ordinary adults,
 // so the four now use only the two adult frames (2 and 3), alternated so the same look never stands near itself: num1/num4 the woman, num2/num3 the man.
 object('neon_num1','numberperson',3,11.45,21.95,48,76,{label:'かずの ひと',labelCleared:'まちの ひと',dialogue:'numberPerson1',clearedDialogue:'numberCalm1',sign:'ランク 86い'}),
 object('neon_num2','numberperson',2,19,25.2,48,76,{label:'かずの ひと',labelCleared:'まちの ひと',dialogue:'numberPerson2',clearedDialogue:'numberCalm2',sign:'いいね 3204'}),
 object('neon_num3','numberperson',2,9.4,30.4,48,76,{label:'かずの ひと',labelCleared:'まちの ひと',dialogue:'numberPerson3',clearedDialogue:'numberCalm3',sign:'フォロワー 12,840'}),
 object('neon_num4','numberperson',3,20,30.6,48,76,{label:'かずの ひと',labelCleared:'まちの ひと',dialogue:'numberPerson4',clearedDialogue:'numberCalm4',sign:'ランク 99い'})],
 // R193: the vacuum walks the right sidewalk (x 16.4): at x 14.5 it stood on the road, which noises never move on, right beside ミオ (then at x 13.4).
 // R38: three street zako (popup, infinite loading, a rampaging vacuum) plus R46's ハルシネーション, patrolling beside the two cross roads (R195: on the sidewalks, not the road).
 // R195: nz1, nz2 and nz4 stood on the road rows (y 15.5 and 26.5), where noises never step, so they never moved; they now walk the sidewalks beside those roads.
 // R398: at x 9 nz1 swung 1.5 tiles into the left edge of the arrival view, half cut off, and the quest arrow ← pointed at it (mobile-28).
 // At x 7 it walks 5.5 to 8.5, outside the view from the station, so the arrow points ↓ at the vacuum in full view.
 // R425: at y 21 the vacuum swung down to y 22.5, its feet past the bottom of the arrival view right beside the 話す button, and while it was low
 // the quest arrow turned → to nz2 off screen (mobile-38). At y 19.6 it walks 18.1 to 21.1, feet 60px above the view bottom and left of the button (about 11px clear), so the arrow stays ↓.
 // R579: after a step left the camera follows the hero, the vacuum stands right above the 調べる button, and at y 19.6 its feet sank into the button (mobile-38).
 // At y 18.5 it walks 17 to 20 (sidewalk rows only), feet about 8px above the button top. (The R425 note above gives the old y 19.6 range.)
 // R1305: at x 21 nz2 swung 19.5 to 22.5, into the right edge of the arrival view (x 9.4 to 20.6), half cut off (mobile-37), the mirror of R398.
 // At x 23 it walks 21.5 to 24.5, outside the view from the station.
 enemies:[{id:'nz1',type:'popup',x:7,y:17.4,axis:'x'},{id:'nz2',type:'infload',x:23,y:17.4,axis:'x'},{id:'nz3',type:'vacuum',x:16.4,y:18.5,axis:'y'},{id:'nz4',type:'hallucination',x:9,y:25.4,axis:'x'}],portals:[]};
// Terrain: # city tiles, = road, + sidewalk. Two streets cross the town and one road joins the station and the stadium.
maps.neon.tiles=Array.from({length:36},(_,y)=>Array.from({length:30},(_,x)=>{
 if(y<2)return '.';
 if((y>=15&&y<=16)||(y>=26&&y<=27)||(x>=14&&x<=15&&y>=15&&y<=27))return '=';
 if(y===14||y===17||y===25||y===28||((x===13||x===16)&&y>=17&&y<=25))return '+';
 return '#';
}).join(''));
// The net cafe: a night there brings HP and battery back (SPEC_V5_CH234.md).
// R734: the cafe was 13 rows while my room, the store, the library, the friend house, the electric back room and the tower are 14, so its floor ended higher
// and a dark band sat under it. It is 14 rows now; the spawn, the arrival and the そとへ plate moved one row down.
maps.neon_cafe={name:'ネットカフェ ルミナ',short:'カフェ',w:11,h:14,spawn:[5,11],objects:[
 object('nc_rug','interior',11,5,9,160,160,{floor:true,collider:false}),
 object('nc_pc1','interior',1,2.2,4.2,110,110,{label:'パソコン',dialogue:'cafePc'}),object('nc_pc2','interior',1,8.6,4.2,110,110,{label:'パソコン',dialogue:'cafePc'}),
 object('nc_sofa','interior',12,2.2,8,110,110),object('nc_counter','interior',6,5.4,6.6,120,110,{label:'うけつけ',event:'netCafe',collider:{left:.1,right:.9,top:.55,bottom:1}}),object('nc_plant','interior',13,9.4,8.4,75,80),
 object('nc_clerk','npc2',3,5.4,5.2,48,65)],
 enemies:[],portals:[{x:5,y:13.2,to:'neon',at:[5.1,13.8],sign:'そとへ'}]};
// The capsule hotel: everyone is in their capsule, looking at numbers. Beds stand in for capsules until there is a picture.
// R735: the hotel was 13 rows while my room, the store, the net cafe and the tower are 14, so its floor ended higher and a dark band sat under it.
// It is 14 rows now; the spawn, the arrival and the そとへ plate moved one row down.
maps.neon_capsule={name:'カプセルホテル',short:'カプセル',w:11,h:14,spawn:[5,11],objects:[
 object('ncap_bed1','interior',0,2,4.6,110,110,{label:'カプセル',dialogue:'capsuleBed'}),object('ncap_bed2','interior',0,5.4,4.6,110,110,{label:'カプセル',dialogue:'capsuleBed'}),object('ncap_bed3','interior',0,8.8,4.6,110,110,{label:'カプセル',dialogue:'capsuleBed'}),
 object('ncap_plant','interior',13,9.4,8.8,75,80),
 // R730: under the three capsules only the plant stood, so the lower half of the floor was empty (map-neon_capsule).
 // A lounge sofa stands on the left, a drink machine in the lower left corner and a bin in the lower right one, off the door path (x 3.5 to 6.5).
 object('ncap_sofa','interior',12,2.2,8.4,110,110),
 prop('ncap_vending',3,1.8,11.4,96,{label:'じはんき',labelAdult:'自販機',dialogue:'capsuleVending'}),
 object('ncap_bin','props',14,9.9,11.6,48,52)],
 enemies:[],portals:[{x:5,y:13.2,to:'neon',at:[24,25.8],sign:'そとへ'}]};
// FUN6: 3章はキーアイテムや仲間の必須あつめが無いので、key/battery/recruitの手前で
// 「まわろう」のまま止まらず、ノイズを しずめた あとは すぐ スタジアムへ道案内する。
const bossQuest={text:'スタジアムの ヒカクマオウへ',adult:'スタジアムのヒカクマオウへ',dest:{map:'neon_stadium',id:'neon_boss'}};
// R50: a small reception room, using the existing interior and attendant art.
// R26: ヒカクマオウ stands at the back of the stadium floor (art-20261010-hikaku_throne).
// R736: the stadium was 13 rows while my room, the store, the net cafe, the capsule hotel and the tower are 14, so its floor ended higher and a dark band sat under it.
// It is 14 rows now; the spawn, the arrival and the そとへ plate moved one row down.
maps.neon_stadium={name:'ランキングスタジアム',short:'スタジアム',w:11,h:14,spawn:[5,11],objects:[
 object('nst_rug','interior',11,5,9,160,160,{floor:true,collider:false}),
 object('nst_guide','npc2',5,5,6,48,65,{label:'チャレンジ うけつけ',dialogue:'stadiumChallenge',action:'challenge'}),
 // R703: the plant stood tucked under the throne's lower right corner (its picture 13px into the throne's), so it stands in the empty upper left corner.
 object('nst_plant','interior',13,1.6,4.3,75,80),
 object('neon_boss','hikaku_throne',0,8.4,5.6,150,170,{label:'ヒカクマオウ',action:'boss',enemy:'hikaku',dialogue:'hikakuTalk',clearedDialogue:'hikakuGone',goneWhenCleared:true})],
 enemies:[],portals:[{x:5,y:13.2,to:'neon',at:[15,35],sign:'そとへ'}]};
RYW.registerChapter({id:3,title:'ネオンシティ',town:'neon',zakoGoal:3,
 // R26: the boss fight (v5/js/shooter.js hikaku: number blocks weaken the shot, サーチフクロウ doubles the crown, じぶんの ペース backs one step off).
 // R27: after the stadium clear scene, a short ride on the light elevator opens chapter 4 (the cloud gate stays open after, for a later visit).
 boss:'hikaku',clearDialogue:'hikakuClear',clearSpot:['neon',15,35.6],clearEvent:'hikakuTower',clearDone:'neonCleared',next:4,nextTitle:'ノイズのとう',
 // __v5.debugStartChapter(3): chapters 1 and 2 are done and the train runs.
 debugStart:{items:{firstgame:1},flags:{gameMade:true,minamoVisited:true,minamoCleared:true,neonVisited:true}},
 // The quest steps for recruit/key/zako come with the people and noises (R24・R25・R38). Until then the stadium boss is reachable directly (no requires on the object).
// R463: the goal line ended with 「。」 only after the boss, while every other goal has none; the cleared lines dropped it.
 quests:{cleared:{text:'まちが すこし おだやかに なった',adult:'町が少し穏やかになった'},tutorial:{text:'「{yobidasu}」で ナオスライムを よぶ',adult:'「{yobidasu}」でナオスライムを呼ぶ'},
  zako:{text:'ネオンの ノイズを しずめよう {n}/{goal}',adult:'ネオンのノイズを静めよう {n} / {goal}',dest:'enemy'},
  key:bossQuest,battery:bossQuest,recruit:bossQuest,boss:bossQuest},
 // R24: ペイントキメラ (sprite: a mirror image catches the enemy's next hit) and サーバークジラ (backup: saves the current HP, one rescue within 3 turns).
 summons:{paint:{name:'ペイントキメラ',frame:3,cost:20,mirror:true,desc:'えの みがわりを つくる。\nつぎの こうげきを うけとめる。',descAdult:'絵の身代わりを作る。\n次の攻撃を受け止める。'},
  whale:{name:'サーバークジラ',frame:5,cost:30,backup:true,desc:'いまの HPを ほぞん。\n3ターンの うちに たおれたら\n1かい もどれる。',descAdult:'今のHPを保存。\n3ターン以内に倒れたら\n1回戻れる。'},
  // R25: ことばが わかって、てきが 1かい やすむ（SPEC_V7_MANABU.md 3.2 ほんやく）。
  kotoba:{name:'コトバイルカ',frame:4,cost:20,rest:true,desc:'てきの ことばが わかる。\nつぎの てきの ターンを\n1かい やすませる。',descAdult:'敵の言葉が分かる。\n次の敵のターンを\n1回休ませる。'}},
 // R1462: かずの ひと also have guardian spirits (gray: the numbers cut their ties). 3 fox, 9 ghost, 8 sparrow, 5 wisp.
 spirits:{neon_num1:3,neon_num2:9,neon_num3:8,neon_num4:5},
 bonds:{neon_painter:{name:'えを かく こ',adultName:'絵を描く子',kind:'friend',spirit:'paint',likes:['drink'],rewards:{2:{money:90}}}},
 events:{
  netCafe:[{say:'cafeAsk'},{choice:'とまって いく？',options:[{text:'とまる',then:[{say:'cafeSleep'},{flash:'#c9b8ff',ms:500},{wait:500},{inn:true},{say:'cafeMorning'},{save:true}]},{text:'やめておく',then:[{say:'cafeBye'}]}]}],
  // R24: 壁画の前で、いいねが0の絵をかいている子。「いいね」ではなく「いっしょに かく」を選ぶとペイントキメラが仲間になる（SPEC_V5_CH234.md）。
  muralPainter:[{if:{summon:'paint'},then:[{say:'painterIdle'}],
   else:[{say:'painterAsk'},{choice:'どうする？',options:[
    {text:'いいねを おす',then:[{say:'painterLike'}]},
    {text:'いっしょに かく',then:[{say:'painterJoin'},{join:'paint'},{proto:'sprite'},{bond:'neon_painter'},{save:'quiet'}]}]}]}],
  // R24: ハッカーのお姉さんと また会う（STORY_V4.md）。きずなが3に なると サーバークジラが 本当に 仲間になる。
  hackerNeon:[{if:{summon:'whale'},then:[{say:'hackerNeonIdle'}],
   else:[{if:'hackerNeonMet',then:[{say:'hackerNeonAgain'}],else:[{say:'hackerNeonFirst'},{flag:'hackerNeonMet'}]},
    {bond:'hacker'},
    {if:{bond:'hacker',atLeast:3},then:[{say:'hackerNeonJoin'},{join:'whale'},{proto:'deploy'},{save:'quiet'}]}]}],
  // R25: ミオの雨の日（STORY_V4.md 恋愛きずな3）。かさに いれる を えらぶと きずなが あがり、3で コトバイルカが 仲間に なる。
  // R27: after ヒカクマオウ, a short ride on the light elevator opens ノイズのとう (SPEC_V5_CH234.md).
  hikakuTower:[{flag:'neonCleared'},{say:'hikakuTowerGate'},{flash:'#bfe8ff',ms:500},{wait:500},
   {chapterClear:true,copy:'くもの もんから\nひかりの エレベーターが\nのぼっていく。',copyAdult:'雲の門から\n光のエレベーターが\n上っていく。'}],
  mioRain:[{if:{summon:'kotoba'},then:[{say:'mioRainIdle'}],
   else:[{if:{bond:'mio',atLeast:2},then:[{say:'mioRainAsk'},{choice:'どうする？',options:[
     {text:'かさに いれる',then:[{say:'mioRainShare'},{bond:'mio'},{if:{bond:'mio',atLeast:3},then:[{say:'mioRainJoin'},{join:'kotoba'},{proto:'text'},{save:'quiet'}]}]},
     {text:'さきに いく',then:[{say:'mioRainSkip'}]}]}],
    else:[{say:'mioRainEarly'}]}]}]
 },
 dialogue:{
  neonSign:[['かんばん','ようこそ ネオンシティ。\nひかりと かずの まち。'],['ソラ','みんなの あたまに\nかずが うかんでる…？']],
  neonSignAdult:[['看板','ようこそ ネオンシティ。\n光と数の町。'],['ソラ','みんなの あたまに\nかずが うかんでる…？']],
  // R27: the cloud gate, locked until the stadium boss is cleared.
  cloudGateLocked:[['','くもの もんは\nとじている。'],['ソラ','さきに まちを\nなんとか しよう。']],
  hikakuTowerGate:[['','まちの はずれの\nくもの もんが ひかった。'],['ソラ','うえに なにかが\nいる みたいだね。']],
  rankingTower:[['おおきな がめん','きょうの ランキング\n1い 2い 3い…'],['おおきな がめん','あなたは なんい？'],['ソラ','ずっと ながれてる。\nめが まわりそう。']],
  selfiePlaza:[['セルフィーひろば','ここで とると\nいいねが ふえる！'],['ソラ','みんな じぶんの\nかおを みてるね。']],
  chartTower:[['いいねビル','いいねの かずが\nいつも のぼっていく。'],['ソラ','グラフしか\nかいてない ビルだ。']],
  stadiumChallenge:[['うけつけ','リズム チャレンジ！\nビートに のって\nどこまで いけるかな。']],
  muralWall:[['','まっしろな\nおおきな かべ。'],['ソラ','なにも かいてない。\nなにか かけそう。']],
  // R38: the numbered people stand still and talk only about their number.
  numberPerson1:[['かずの ひと','きょうは 86い。\nきのうより 2つ さがった。'],['ソラ','ずっと その かずの\nことばかり いってる。']],
  numberPerson2:[['かずの ひと','3204… 3204…\nふえろ、ふえろ。']],
  numberPerson3:[['かずの ひと','12,840。\nあしたには もっと。'],['ソラ','かおより さきに\nかずが みえる。']],
  // R641: after ヒカクマオウ the numbers are gone (hikakuClear) and each person talks about what they like instead.
  numberCalm1:[['まちの ひと','…あれ、なんいだっけ。\nまあ いいや。\nパンが おいしい。']],
  numberCalm2:[['まちの ひと','いいねを かぞえるより\nねこの しゃしんを\nとりに いこう。']],
  numberCalm3:[['まちの ひと','あしたは つりに いく。\nだれにも\nみせないけどね。'],['ソラ','かおが ちゃんと\nみえる。']],
  numberCalm4:[['まちの ひと','あと ひとつ…\nじゃなくて アイスが\nもう ひとつ たべたい。']],
  numberPerson4:[['かずの ひと','99い。\nあと1い…\nあと1い…']],
  cafeAsk:[['てんいん','いらっしゃいませ。\nネットカフェ ルミナです。'],['てんいん','いすで ねられます。\nじゅうでんも むりょう。']],
  cafeSleep:[['','いすを たおして\nすこし ねむった。']],
  cafeMorning:[['','HPと でんちが\nぜんぶ もどった！'],['てんいん','おはようございます。\nよく ねてましたね。']],
  cafeBye:[['てんいん','また どうぞ。']],
  cafePc:[['パソコン','ランキングの ページが\nひらいた ままだ。'],['ソラ','とじて おこう。']],
  capsuleBed:[['カプセル','（なかで だれかが\nスマホを みている）'],['','ピロン ピロン…']],
  capsuleVending:[['じはんき','のみものにも\nランキングの シールが\nはってある。'],['ソラ','1いは… おみず？']],
  // R26: the stadium boss (rpg.html 3章のせりふを移す). The crown glows for サーチフクロウ in the shooter itself.
  hikakuTalk:[['ヒカクマオウ','おなじ としで\nもう しゃちょう'],['ソラ','すうじに のまれそう…'],['ソラ','かんむりを\nねらって みよう！']],
  hikakuGone:[['','ヒカクマオウは\nおとなしく なった。']],
  // 倒したあと: 頭の上の数字が消え、みんなが自分の好きなものの話を始める（SPEC_V5_CH234.md）。
  hikakuClear:[['','あたまの うえの すうじが\nふっと きえた。'],['まちの ひと','…あれ、なんいだっけ。'],['べつの ひと','わたし ねこが すき。\nそれだけで いいよね。'],['べつの ひと','ひさしぶりに\nそらを みた きがする。']],
  // R24: 壁画の前のペイントキメラ（絵をかく子）。
  painterAsk:[['','へきがの まえで\nおとこのこが えを\nかいている。'],['','いいねは 0。\nまわりの こが\nわらっている。'],['ソラ','いいねを おす？\nそれとも……']],
  painterLike:[['','「いいね」を\nおした。'],['えを かく こ','……ありがとう。'],['ソラ','かずは ふえたけど\nなにか ちがう きがする。']],
  painterJoin:[['','えのぐを もって\nとなりに すわった。'],['えを かく こ','……いっしょに かく？'],['','かべに いろを\nぬりはじめた。'],['','ペイントキメラが\nなかまに なった！']],
  painterIdle:[['えを かく こ','きょうは なにを\nかこうかな。']],
  // R24: ネオンシティで また会う ハッカーのお姉さん。
  hackerNeonFirst:[['ハッカーの おねえさん','あ、RYOSEIくん！\nこんな とこで\nなにしてるの。'],['ハッカーの おねえさん','わたしは この まちの\nサーバーを みてるの。']],
  hackerNeonAgain:[['ハッカーの おねえさん','サーバーの ちょうしは\nまあまあ かな。']],
  hackerNeonJoin:[['ハッカーの おねえさん','ねえ、わたしの\nくじらを かして あげる。'],['','サーバークジラが\nなかまに なった！'],['ハッカーの おねえさん','なにか あったら\nすぐ もどせるよ。']],
  hackerNeonIdle:[['ハッカーの おねえさん','クジラが いれば\nあんしんでしょ。']],
  // R25: ミオの雨の日。
  mioRainEarly:[['ミオ','あめだ。かさ\nもってきてない。']],
  mioRainAsk:[['','いつのまにか\nあめが ふってきた。'],['ミオ','かさ わすれちゃった。\nどうしよう。'],['ソラ','かさに いれて あげる？']],
  mioRainShare:[['','かさを さしだした。'],['ミオ','…いいの？\nありがとう。'],['','ひとつの かさで\nいっしょに あるいた。'],['ミオ','なんか きんちょうする。\nへんな こと いった？']],
  mioRainJoin:[['ミオ','ねえ、わたしの\nイルカ、かして あげる。'],['','コトバイルカが\nなかまに なった！'],['ミオ','ことばが わからない\nときに たすけて くれる。']],
  mioRainSkip:[['','さきに はしって\nいった。'],['ミオ','…またね。']],
  mioRainIdle:[['ミオ','あめの ひ、かさに\nいれて くれたの\nわすれないよ。']]},
 enemies:{
  // The boss is a shooter fight (v5/js/shooter.js hikaku: number blocks that weaken the shot, rings from half HP, じぶんの ペース pickups).
  hikaku:{name:'ヒカクマオウ',boss:true,intro:['ヒカクマオウ','おなじ としで\nもう しゃちょう'],art:'hikaku',animCols:3,specialEvery:3,specialDamage:0,hp:400,attack:15,exp:110,money:260,level:8,color:['#4a3f1a','#ffd94a'],hints:['「フォロワー 10まん」','「おなじ としで もう しゃちょう」','すうじを なげる'],actions:['「フォロワー 10まん」と いった！','「おなじ としで もう しゃちょう」と いった！','すうじを なげて きた！']},
  // R38: the two new street zako (frames 5, 6; popup already comes from ch1.js).
  infload:{name:'むげんローディング',adultName:'無限ローディング',frame:5,hp:62,attack:11,exp:24,money:40,level:6,color:['#2a3a52','#9fc4e0'],hints:["くるくる まわる","おわらない バー"],actions:['ぐるぐる まわった！','バーが すすんで、また もどった！'],adultHints:['くるくる回る','終わらないバー'],adultActions:['ぐるぐる回った！','バーが進んで、また戻った！']},
  vacuum:{name:'ぼうそうそうじき',adultName:'暴走掃除機',frame:6,hp:70,attack:13,exp:26,money:44,level:6,color:['#4a3a2a','#d8a85a'],hints:["とつげき","コードを すう"],actions:['まっすぐ とつげきした！','コードを ズルズル すいこんだ！'],adultHints:['突撃','コードを吸う'],adultActions:['まっすぐ突撃した！','コードをズルズル吸い込んだ！']},
  // R46 (SPEC_V7_MANABU.md 7): じぶんまんまんの一言を言うが、全部まちがい。HPの棒はうそ（いつも まんたん、fakeHp）。
  // じっこう・つくるのダメージは半分。サーチフクロウで「でどころが ない！」→ ほんとうのHPが見え、ダメージ2倍（index.html damageEnemy/cast owl）。
  hallucination:{name:'ハルシネーション',frame:7,fakeHp:true,hp:80,attack:10,exp:30,money:46,level:7,color:['#3a2a52','#d9a6ff'],hints:["じしんまんまん","ぜんぶ まちがい"],actions:['「よわてんは みず だよ」と じしんまんまんに いった！','「かいとうは 42です」と いった！','「でどころは たしかです」と いった！'],adultHints:['自信満々','全部間違い'],adultActions:['「弱点は水だよ」と断言した！','「答えは42です」と言った！','「出どころは確かです」と言った！']}},
 maps
});
})();

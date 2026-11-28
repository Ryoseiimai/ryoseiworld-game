// Chapter 2, ミナモちょう. Only data: the engine in index.html reads it through RYW.registerChapter.
// The riverside town (SPEC_V5_CH234.md): parents watch their phones, children stay in, and worry walls stand on the paths.
// R20: the town, its people and noises. R21: the library quiz, Search Owl and the grandpa's bond. R22: カテイノジジョウ at the park (shooter), then the walls go.
// R37: the park scene ends with the chapter card and the train to ネオンシティ (chapter 3).
(function(){'use strict';
const {object,prop,props}=RYW.helpers;
// Same as ch1.js: after the errand, offer one liked thing once.
const gift=(to,item,label,after)=>({if:after,then:[{if:{item,atLeast:1},then:[{if:{not:'gave_'+to},then:[{choice:label+'を あげる？',adult:label+'をあげる？',options:[{text:'あげる',then:[{gift:item,to},{flag:'gave_'+to}]},{text:'やめておく'}]}]}]}]});
// Train stops (SPEC_V5_CH234.md: ミナモちょう → ネオンシティ by train from the station). The first ride is the end of chapter 2.
const trainStops=[{text:'ミナモちょう',map:'minamo',at:[17.8,13.6]},{text:'ネオンシティ',map:'neon',at:[15,13.6],if:'neonVisited'}];
const maps={};
// Worry walls use the worry_wall art (frame 0: the wall standing); until it loads the engine draws a grey block with eyes and its name.
const wall=(id,x,y)=>object(id,'worry_wall',0,x,y,110,84,{label:'しんぱいの かべ',dialogue:'worryWall',goneWhenCleared:true});
maps.minamo={name:'ミナモちょう',short:'ミナモちょう',w:30,h:36,outside:true,spawn:[10.9,31.4],objects:[
 object('minamo_house1','buildings',0,6,15.4,194,194,{roof:8}),
 object('minamo_house2','buildings',0,22,15.4,194,194,{roof:150,flip:true}),
 object('minamo_library','buildings',5,22,26.2,210,188,{label:'としょかん',enter:'minamo_library',arrival:[5,11]}),
 // R683: at x 6 the friend's house stood half cut by the left edge of the screen when you arrive by bus (mobile-29, mobile-35).
 // It moved west to x 3, out of the arrival view, and the cherry tree that stood there (minamo_tree7) took its old place, fully on screen.
 object('minamo_friend','buildings',0,3,34,194,194,{roof:28,flip:true,label:'ともだちの いえ',enter:'minamo_friend',arrival:[5,11]}),
 object('minamo_apartment','buildings',6,23,34,190,190),
 prop('minamo_bus',13,12.4,30.65,90,{label:'バスてい',labelAdult:'バス停',event:'busStop'}),
 // R253: the station used the bus stop's red and white sign, so the town read as having two bus stops; it now has the train sign.
 object('minamo_station','station_sign',0,17.8,12.4,90,105,{label:'えき',labelAdult:'駅',event:'trainStop'}),
 // R271: at feet y 21.4 the 136px board (R256) hung over the east-west road (rows 18-19); its feet moved south so the sidewalk shows above the board.
 // R505: on a phone the board stood far above the spawn and hid behind the place box and goal line; its feet moved down to 25.9 so the whole board shows when you arrive.
 // R522: at x 12.42 the right post (art x 174-194 of 236) stood about 16px onto the sidewalk (x 13) while the left post was on the grass, so the board straddled the edge;
 // it moved 0.35 tiles west so both posts stand on the grass (only the grass tuft at its foot reaches the curb) and it still keeps R505's 12px from the park board.
 // Its blocking band starts a little further in (left .24, the default is .15), so walking straight north from the spawn (x 10.9) still passes it as before.
 // R524: between its posts the wood is only about 66px, and the 24px 「ミナモ」 (about 67px of ink) ran onto both posts. The board cannot grow here
 // (the spawn column is on its west and the sidewalk on its east), so its words are set 4px closer (signTrack) and centred by their ink.
 prop('minamo_sign',11,12.07,25.9,136,{dialogue:'minamoSign',sign:'ミナモ',signTrack:-4,collider:{left:.24,right:.85,top:.78,bottom:1}}),
 // R289: at 240px the board stood far taller than the houses and trees around it (mobile-20); it keeps its feet and is now 224px like the town's board (below about 217px the 24px words would touch the posts).
 // R506: its whole bottom band blocked x 7.3-10.7, and with the ミナモ board (R505) right beside it only about 18px at x 11 was left for the hero to walk north into the park;
 // like the town's こうえん board only its left post blocks now, so the way in between the posts stays open.
 prop('minamo_parksign',11,9,26.6,224,{sign:'こうえん',wAdult:200,collider:{left:.22,right:.32,top:.85,bottom:1}}),
 prop('minamo_river',11,20,7.4,80,{dialogue:'minamoRiver'}),
 // R686: on arrival the camera shows x 5.27-16.5, and the bench (x 4.5-6.3) stood half cut at the left edge (mobile-29/35). It cannot move east (it keeps 24px off the park board's posts),
 // so it stands 1.15 tiles west, wholly outside the arrival view, still on the grass under the sand, between the flower bed and the bin, with the dog at its feet.
 prop('minamo_bench',4,4.25,25.2,90),prop('minamo_bin',14,6.4,26.7,60)/* R539: at 12.4,22.6 (R505) it stood right after the arrow at the end of the goal line on arrival and read as part of it; it now stands in the park's south-west corner, between the bench and the park board's left post, above the sidewalk */,prop('minamo_post',6,17.2,30.6,70),
 ...props('minamo_flowers',10,100,[[2,24.8],[2,26.4]]),
 // R723: on arrival the grass under the sakura and between the oak and the south lamp was bare down to the map's south edge (mobile-29, mobile-36),
 // so two low flower beds fill that bottom row. They stand on the strip below the lowest walkable row (y 35), so they never block the walk east from the friend's door.
 prop('minamo_flowers_s0',10,6.9,35.6,90,{collider:false}),prop('minamo_flowers_s1',10,12.22,35.6,68,{collider:false}),
 // R806: at 12.45 and 80 wide its stone rim reached past the grass onto the sidewalk (x 13) by about 14px (desktop-29); it is now 68 wide and 0.23 tiles west,
 // so its right end stops 3px before the curb while its left end still stays right of the oak trunk (R723).
 // R540: the park tree at 10,22.6 showed only its foot as a thin strip right under the goal line on arrival; it moved north to 21.3 so the place box hides its foot on a phone.
 // R548: at 130 its crown still peeked out as a dark tuft between the top of the screen and the place box on arrival (mobile-29).
 // It cannot move north (row 20 is sidewalk) or south (the park board), so this one park tree is smaller (104): its crown now starts under the place box, its foot stays behind the goal line.
 ...props('minamo_tree',0,130,[[2.4,9.6],[10.6,9.6,1],[18,9.6],[27.4,9.6,1],[1.4,21.6]]),prop('minamo_tree5',1,10,21.3,104),
 ...[[27.6,20.6],[6.7,33.4,1],[10.6,34.4]].map(([x,y,f],i)=>prop('minamo_tree'+(6+i),f??0,x,y,130)),
 // R254: three lamps by the north-south road stood at x 12.5/17.5, on the grass beside the one-tile sidewalks (x 13 and 16) (mobile-20), so they stand on the sidewalk by the curb.
 // R544: at 16.4,22.6 the east lamp stood at the right edge on arrival, its head squeezed between the menu button and the screen edge (mobile-29, mobile-35).
 // Further south it would show half cut by the screen edge, so it stands north at the corner of the cross street (sidewalk row 17), out of the arrival view.
 ...props('minamo_light',5,120,[[13.6,12.6],[16.4,17.6],[13.6,34.2],[17.5,6.2],[6,6.2],[25,6.2]]),
 ...props('minamo_edge',2,100,Array.from({length:14},(_,i)=>[1.2+i*2.1,1.9]),{collider:false}),
 // Worry walls on the riverside path, at the park and on the east street. They go away after the boss (R22).
 wall('minamo_wall1',14.5,8.2),wall('minamo_wall2',7.4,20.6),wall('minamo_wall3',26,18.8),
 // The biggest wall stands in the park sand. With Search Owl it speaks, and the kickboard lifts into the shooter (SPEC_V6.md 4).
 // R268: the boss uses the kateino art (frame 0: the angry house standing). The art is a little narrower than the 170x128 box, so the collider band is widened to keep the old 119px-wide footprint.
 // R601: at 4.6 its right arm peeked out at the left edge of the arrival view beside the place-name card, so it stands 0.8 tiles further west, still on the sand.
 object('minamo_boss','kateino',0,3.8,22.4,170,128,{label:'カテイノジジョウ',collider:{left:.126,right:.874,top:.78,bottom:1},action:'boss',enemy:'kateino',requires:'owl',dialogue:'kateinoTalk',lockedDialogue:'worryWall',goneWhenCleared:true}),
 // People: a tired father at the park, a mother who keeps her son in, the dog, the grandpa is in the library.
 object('minamo_dad','npc2',6,11,17.6,48,65,{dialogue:'minamoDad',clearedDialogue:'dadAfter'}),
 object('minamo_mom','npc2',8,9.3,34.7,48,65,{dialogue:'minamoMom',clearedDialogue:'momAfter'}),
 object('minamo_dog','npc',7,4.2,26.5,56,60,{dialogue:'minamoDog'})],
 enemies:[{id:'ms1',type:'spam',x:20,y:22.6,axis:'y'},{id:'mc1',type:'cable',x:7,y:12.2,axis:'x'},{id:'mn1',type:'maskcat',x:24.4,y:31.4,axis:'x'},{id:'ms2',type:'spam',x:20.4,y:33.4,axis:'x'}],portals:[]};
// Terrain: . grass, = road, + sidewalk, : sand, ~ water. The river runs across the top with the riverside path under it.
maps.minamo.tiles=Array.from({length:36},(_,y)=>Array.from({length:30},(_,x)=>{
 if(y<2)return '.';
 if(y>=3&&y<=5)return '~';
 if(y===6||y===7)return '+';
 // R693: at x 3-6 the sand reached x 7, so on arrival (view from x 5.27) its east end showed as a brown sliver under the place box at the left edge (mobile-29).
 // It moved two tiles west (x 1-4) so it ends before the arrival view; the boss (x 3.8) still stands on it.
 if(x>=1&&x<=4&&y>=22&&y<=23)return ':';
 if((x>=14&&x<=15&&y>=8)||(y>=18&&y<=19)||(y>=28&&y<=29))return '=';
 if((x===13||x===16)&&y>=8||y===17||y===20||y===27||y===30)return '+';
 return '.';
}).join(''));
// The library: shelves, the search machine where Search Owl sleeps (R21) and the grandpa.
maps.minamo_library={name:'みずべの としょかん',short:'としょかん',shortAdult:'図書館',w:11,h:14,spawn:[5,11],objects:[
 // R667: the own room's blue round rug made the library look like the bedroom, so it has a front desk and a magazine rack instead.
 // R669: the front desk used the convenience store's register counter (interior 6), which made the library look like the store,
 // so it was taken out until the library's own front desk art (v5/assets/library_desk) arrived.
 // R670: the library's own front desk (books, a date stamp, a bell) stands on the lower right, off the door-to-terminal path.
 object('ml_desk','library_desk',0,8.4,8.8,130,100),
 // R671: the colorful magazine rack was the convenience store's own (interior 7), so the library looked like the store there;
 // it is now the picture book shelf from the delivered library_desk sheet (frame 1).
 object('ml_picbooks','library_desk',1,1.7,10.6,90,95),
 object('ml_shelf1','interior',2,1.8,4.2,110,130),object('ml_shelf2','interior',2,3.8,4.2,110,130),object('ml_shelf3','interior',2,7.6,4.2,110,130),object('ml_shelf4','interior',2,9.4,4.2,110,130),
 // R668: the search machine is the library's own terminal on a stand (v5/assets/library_set), not the home computer desk,
 // and a green reading rug with a reading table sit on the right, away from the door path (the return cart moved by the front desk in R696).
 object('ml_search','library_set',0,5.7,4.4,170,120,{label:'けんさくの きかい',event:'owlQuiz'}),
 object('ml_read_rug','library_set',1,7.6,6.5,210,150,{floor:true,collider:false}),object('ml_read_table','library_set',2,7.6,6.4,130,88),
 // R696: the cart stood on the rug's right edge (mobile-30), but the room has no room right of the rug, so it waits by the front desk.
 // R702: the cart's right edge reached 5px into the right wall (mobile-30), so it stands at x 9.45, inside the 20px wall.
 object('ml_cart','library_set',3,9.45,11.2,104,72),
 // R698: the clock hung at the foot of the wall, right on top of the search machine (mobile-30), so it hangs higher on the wall.
 object('ml_plant','interior',13,1.6,8.4,75,80),object('ml_clock','interior',14,5.7,1.6,70,70,{collider:false}),
 object('minamo_grandpa','npc',2,3.4,7.6,56,75,{event:'minamoGrandpa',coat:220,flip:true})],
 enemies:[],portals:[{x:5,y:13.2,to:'minamo',at:[22,27.6],sign:'そとへ'}]};
// The friend's house: the boy who may not go out.
// R729: the room was 13 rows while my room, the library and the electric back room are 14, so its floor ended about 37px higher on screen
// and a dark band sat over the 話す button (mobile-31). It is 14 rows now; the door, the spawn, the shelf and the bin moved one row down.
maps.minamo_friend={name:'ともだちの いえ',shortAdult:'友達の家',w:11,h:14,spawn:[5,11],objects:[
 // R664: the friend's own striped rug, low game table and beanbag (art from v5/assets/friend_rug), so it is not the own room's blue rug.
 object('mf_rug','friend_rug',0,5,9.3,150,166,{floor:true,collider:false}),
 object('mf_table','friend_rug',1,2.3,7.6,100,90),object('mf_beanbag','friend_rug',2,8.2,6.6,80,80),
 object('mf_tv','interior',3,8.5,4.2,115,115,{label:'テレビ',dialogue:'friendTvNoise',clearedDialogue:'friendTv',calmTv:true}/* R642: after the boss it shows a picture, like the own room's TV */),object('mf_sofa','interior',12,2.2,5.2,110,110),object('mf_plant','interior',13,9.4,8.4,75,80),
 // R699: the boy's feet stood on the rug's top fringe (mobile-31), so he stands a little north, on the bare floor.
 object('minamo_boy','npc2',7,4.6,6.4,48,65,{event:'minamoBoy',clearedDialogue:'boyAfter'}),
 // R712: the floor under the rug was empty (mobile-31), so a bookshelf stands in the lower left corner and a bin in the lower right one, off the door path.
 object('mf_shelf','interior',2,1.8,13.4,110,130),object('mf_bin','props',14,10.06,13.6,48,52),
 // R718: the friend's wall was bare paper while the own room and the library each hang a clock, so a clock hangs on the wall above the sofa, as high as the own room's.
 object('mf_clock','interior',14,2.6,1.9,70,70,{collider:false})],
 enemies:[],portals:[{x:5,y:13.2,to:'minamo',at:[3,35.4],sign:'そとへ'}]};
RYW.registerChapter({id:2,title:'ミナモちょう',town:'minamo',boss:'kateino',recruit:'owl',clearDialogue:'kateinoClear',clearSpot:['minamo',8.6,23.8],clearEvent:'minamoPark',clearDone:'neonVisited',next:3,nextTitle:'ネオンシティ',zakoGoal:3,keyFlag:'minamoKey',serverItem:'firstgame',zakoDone:'minamoZakoDone',
 // __v5.debugStartChapter(2): the bus has run once and the first game is in the pocket.
 debugStart:{items:{firstgame:1},flags:{gameMade:true,minamoVisited:true}},
 // People without bonds yet (their stories come with the boss in R22).
 spirits:{minamo_dad:5,minamo_mom:6,minamo_boy:2},
 // Search Owl lives in the library search machine: it shows the weak spot and the next move, then 2 turns do 1.5 times (STORY_V3.md, SPEC_V5_ENGINE.md).
 summons:{owl:{name:'サーチフクロウ',frame:2,cost:10,boost:1.5,turns:2,desc:'よわみを みせる。\n2ターン ダメージ 1.5ばい。',descAdult:'弱みを見せる。\n2ターンの間ダメージ1.5倍。'/* R455: おとなの文に語の間の空白が残っていたので「の間」でつないだ */}},
 // The grandpa is the owl's person (STORY_V4.md, family). Hearts: waking the owl, the returned book, one onigiri.
 bonds:{minamo_grandpa:{name:'おじいちゃん',kind:'family',spirit:'owl',likes:['rice'],rewards:{2:{money:120},3:{weapon:'onigiri',money:150}}}},
// R463: the goal line ended with 「。」 only after the boss, while every other goal has none; the cleared lines dropped it.
 quests:{cleared:{text:'まちに こえが もどった',adult:'町に声が戻った'},tutorial:{text:'「{yobidasu}」で ナオスライムを よぶ',adult:'「{yobidasu}」でナオスライムを呼ぶ'},
  zako:{text:'ミナモの ノイズを しずめよう {n}/{goal}',adult:'ミナモのノイズを静めよう {n} / {goal}',dest:'enemy'},
  key:{text:'としょかんの おじいちゃんへ',adult:'図書館のおじいちゃんへ',dest:{map:'minamo_library',id:'minamo_grandpa'}},
  battery:{text:'としょかんの おじいちゃんへ',adult:'図書館のおじいちゃんへ',dest:{map:'minamo_library',id:'minamo_grandpa'}},
  recruit:{text:'けんさくの きかいを しらべよう',adult:'検索の機械を調べよう',dest:{map:'minamo_library',id:'ml_search'}},
  boss:{text:'こうえんの おおきな かべへ',adult:'公園の大きな壁へ',dest:{map:'minamo',id:'minamo_boss'}}},
 events:{
  // After the boss: the walls are gone and parents and children play in the park (SPEC_V5_CH234.md).
  // Then RYOSEI rides the train from the station, and the chapter card saves at the head of chapter 3.
  // A reload before that plays this scene again (clearDone neonVisited in the engine; it also helps saves from before R37).
  minamoPark:[{say:'minamoPark'},{say:'trainOpen'},{flag:'minamoCleared'},{warp:'minamo',at:[17.8,13.6]},{wait:300},{say:'trainRide'},{flag:'neonVisited'},{chapterClear:true,copy:'こうえんで みんな わらってた。\nでんしゃは ひかる まちへ。',copyAdult:'公園でみんな笑っていた。\n電車は光る町へ。'}],
  // The station: after chapter 2 the train goes back and forth (chapter 3 points its own station here too).
  trainStop:[{if:'neonVisited',then:[{transport:'でんしゃ',transportAdult:'電車',copy:'どこへ いく？',copyAdult:'どこへ行く？',stops:trainStops}],else:[{say:'trainWait'}]}],
  // The grandpa keeps the library open. Once three noises are quiet he lets RYOSEI use the search machine.
  // After the owl wakes he asks for an overdue book; the friend who may not go out still has it.
  minamoGrandpa:[{if:'minamoKey',then:[{if:{summon:'owl'},then:[{if:'minamoBookDone',then:[{say:'grandpaAfter'}],else:[{if:{item:'minamoBook',atLeast:1},then:[{say:'grandpaBook'},{take:'minamoBook'},{flag:'minamoBookDone'},{bond:'minamo_grandpa'},{save:'quiet'}],else:[{say:'grandpaBookAsk'},{flag:'minamoBookAsk'}]}]}],else:[{say:'grandpaAfter'}]}],
   else:[{if:{flag:'zakoWins',atLeast:'zakoGoal'},then:[{say:'grandpaKey'},{flag:'minamoKey'},{save:'quiet'}],else:[{say:'grandpaAsk'}]}]},gift('minamo_grandpa','rice','おにぎり','minamoBookDone')],
  // Search Owl's IT quiz (SPEC_V5_CH234.md): three questions, three choices, a wrong answer asks the same one again. All right: the owl joins.
  // The quiz is a learning part, so adult mode asks q.adult (same answers, kanji and kana as SPEC_V7_MANABU.md 9); the owl's own lines stay the story's.
  owlQuiz:[{if:{summon:'owl'},then:[{say:'owlIdle'}],else:[{if:'minamoKey',then:[{say:'owlWake'},
   {quiz:[{q:'つよい パスワードは？',options:['1234','じぶんの なまえ','ながくて ばらばら'],answer:2,right:'owlRight1',adult:{q:'強いパスワードは？',options:['1234','自分の名前','長くてばらばら']}},
    {q:'しらない 人からの リンクは？',options:['すぐ おす','おさないで おとなに','ともだちに おくる'],answer:1,right:'owlRight2',adult:{q:'知らない人からのリンクは？',options:['すぐ押す','押さずに確かめる','友達に送る']}},
    {q:'AIに ひみつを おしえて いい？',options:['なんでも いい','すんでる ばしょも','ひみつは いわない'],answer:2,right:'owlRight3',adult:{q:'AIに秘密を教えていい？',options:['何でもいい','住んでいる場所も','秘密は言わない']}}],who:'サーチフクロウ',wrong:'owlWrong'},
   {say:'owlJoin'},{join:'owl'},{bond:'minamo_grandpa'},{save:'quiet'}],else:[{say:'searchMachine'}]}]}],
  // The friend kept a library book because he may not go out. He hands it over once the grandpa asks.
  minamoBoy:[{if:'minamoBookAsk',then:[{if:{not:'minamoBoyBook'},then:[{say:'boyBook'},{give:'minamoBook'},{flag:'minamoBoyBook'}],else:[{say:'minamoBoy'}]}],else:[{say:'minamoBoy'}]}]
 },
 // The overdue book: a key item, shown under どうぐ while carried.
 items:{minamoBook:{name:'かえしわすれた ほん',key:true,desc:'「はじめての\nプログラミング」\nへんきゃくびは せんげつ。',descAdult:'「はじめての\nプログラミング」\n返却日は先月。'}},
 dialogue:{
  kateinoTalk:[['カテイノジジョウ','…あぶないから。\n…しょうらい\nどうするの。'],['サーチフクロウ','ほう。この かべ、\nなかに こえが ある。'],['ソラ','とどく ように\nみせに いこう！']],
  kateinoClear:[['','しんぱいの かべが\nすうっと きえた。'],['ソラ','みちが あいた！']],
  minamoPark:[['ともだち','RYOSEIくん！\nそとに でられた！'],['ともだちの ママ','…あの こ、\nなにか つくってるの？'],['ともだち','ママ、みて。\nぼくも つくりたい。'],['ともだちの ママ','…すごいじゃない。'],['つかれた おとうさん','ニュースより\nこっちの ほうが\nたのしいな。']],
  dadAfter:[['つかれた おとうさん','ニュースより\nこっちの ほうが\nたのしいな。']],
  momAfter:[['ともだちの ママ','あの こ、\nこうえんに いったわ。'],['ともだちの ママ','…たまには\nいいわよね。']],
  boyAfter:[['ともだち','あした こうえんで\nゲーム つくろう！']],
  minamoSign:[['かんばん','ようこそ ミナモちょう。\nかわと はしの まち。'],['ソラ','しずかすぎる。\nそとに だれも いない。']],
  minamoSignAdult:[['看板','ようこそ ミナモちょう。\n川と橋の町。'],['ソラ','しずかすぎる。\nそとに だれも いない。']],
  minamoRiver:[['かんばん','かわで あそぶ ときは\nおとなと いっしょに。'],['かんばん','（おとなは\nスマホと いっしょ）']],
  minamoRiverAdult:[['看板','川で遊ぶときは\n大人と一緒に。'],['看板','（大人は\nスマホと一緒）']],
  worryWall:[['しんぱいの かべ','…あぶないから。'],['しんぱいの かべ','…あぶないから。'],['ソラ','とおして くれない。\nいまは むりそう。']],
  minamoDad:[['つかれた おとうさん','こうえんの ニュース、\nぜんぶ よんでる。'],['つかれた おとうさん','よめば よむほど\nこうえんが こわくなる。']],
  minamoMom:[['ともだちの ママ','うちの こ？\nいえで まってるわ。'],['ともだちの ママ','そとは あぶないもの。\nスマホに かいてある。']],
  minamoBoy:[['ともだち','RYOSEIくん？\nそとから きたの？'],['ともだち','ぼくも でたい。\nでも ママが\nしんぱいする。'],['ともだち','かべが あるから\nって いうんだ。']],
  friendTvNoise:[['テレビ','ザーッ。…ときどき\n「あぶない」だけ\nきこえる。']],
  friendTv:[['テレビ','「きょうの のんびり\nランキング」\nを やっている。'],['テレビ','だい1い。ねこの\nひるね。']],
  minamoDog:[['いぬ','ワン。\n（さんぽは まだ？）']],
  searchMachine:[['けんさくの きかい','ほう…ほう…\n（いびきが きこえる）'],['ソラ','なかに だれか いる。\nおじいちゃんに きこう。']],
  grandpaAsk:[['おじいちゃん','よく きたね。\nここは みずべの\nとしょかん。'],['おじいちゃん','けんさくの きかいが\nノイズで ねむっとる。'],['おじいちゃん','まちの ノイズを\n3つ しずめて くれんか。']],
  grandpaKey:[['おじいちゃん','まちが すこし\nしずかに なったな。'],['おじいちゃん','けんさくの きかいを\nつかって ごらん。'],['','けんさくの きかいを\nつかえるように なった！']],
  grandpaAfter:[['おじいちゃん','しらべものは\nあわてず ゆっくり。']],
  grandpaBookAsk:[['おじいちゃん','フクロウが おきたか。\nありがとうな。'],['おじいちゃん','ところで、かしだしの\nほんが 1さつ\nもどって こんのじゃ。'],['おじいちゃん','ともだちの いえの\nこが かりとった\nはずじゃが。']],
  grandpaBook:[['','ほんを かえした。'],['おじいちゃん','おお、これこれ。\nよごれも ない。'],['おじいちゃん','そとに でられんで\nこまっとったんじゃな。'],['おじいちゃん','わしは おにぎりに\nめが なくてな。']],
  boyBook:[['ともだち','としょかんの ほん？\nあ、これだ。'],['ともだち','かえしに いきたかった\nけど、かべが あって。'],['','かえしわすれた ほんを\nあずかった。']],
  owlWake:[['けんさくの きかい','ピッ。ほう…ほう…'],['サーチフクロウ','ほうほう。\nわしを おこしたのは\nきみかね。'],['サーチフクロウ','しらべものの まえに\n3つ きいて よいかな。']],
  owlRight1:[['サーチフクロウ','ほう。ながくて\nばらばらが いちばん。']],
  owlRight2:[['サーチフクロウ','ほう。おさない。\nこまったら おとなに。']],
  owlRight3:[['サーチフクロウ','ほう。ひみつは\nじぶんの もの じゃ。']],
  owlWrong:[['サーチフクロウ','ほう？ もういちど\nよく かんがえて\nごらん。']],
  owlJoin:[['サーチフクロウ','ぜんもん せいかい。\nたのもしい ことじゃ。'],['サーチフクロウ','おじいちゃんの まちを\nいっしょに しらべよう。'],['','サーチフクロウが\nなかまに なった！']],
  owlIdle:[['サーチフクロウ','ほう。しらべものは\nいつでも どうぞ。']],
  trainOpen:[['ともだち','あ、えきの でんしゃ\nうごいてる！'],['ソラ','となりの まちへ\nいって みよう！']],
  trainRide:[['','でんしゃに のった。'],['ソラ','まどの そとが\nどんどん ひかって くる！']],
  trainWait:[['えきの かんばん','でんしゃは\nとまって います。'],['ソラ','せんろの むこうも\nしずかすぎる。']],
  trainWaitAdult:[['駅の看板','電車は\n止まっています。'],['ソラ','せんろの むこうも\nしずかすぎる。']],
  minamoZakoDone:[['ソラ','ノイズが へってきた。\nとしょかんに いこう。']]
 },
 // Street noises of the riverside town (enemies sheet: 2 spam mail, 4 leaking cable, 8 masked cat). A little stronger than chapter 1.
 enemies:{
  // The boss is a shooter fight (v5/js/shooter.js kateino: bubble waves, walls from above and below, みせる with the first game cracks it).
  kateino:{name:'カテイノジジョウ',boss:true,intro:['カテイノジジョウ','しょうらい\nどうするの？'],art:'kateino',animCols:3,specialEvery:3,specialDamage:6,hp:320,attack:13,exp:90,money:240,level:7,color:['#493857','#c49362'],hints:["「あぶないから」","かべを ふやす","ニュースを よむ"],actions:['「あぶないから」と いった！','かべを ふやした！','ニュースを よみあげた！']},
  spam:{name:'スパムメールのむれ',adultName:'スパムメールの群れ',frame:2,hp:58,attack:10,exp:20,money:36,level:5,color:['#4b4d66','#c9b98f'],hints:["あたりの メール","30つうの メール"],actions:['「あたりました！」を おくってきた！','おなじ メールを 30つう おくった！'],adultHints:['当たりのメール','30通のメール'],adultActions:['「当たりました！」を送ってきた！','同じメールを30通送った！']},
  cable:{name:'ろうでんケーブル',adultName:'漏電ケーブル',frame:4,hp:66,attack:12,exp:24,money:42,level:6,color:['#2f4a52','#d9b45a'],hints:["ビリッと はねる","からまる"],actions:['ビリッと はねた！','からまって きた！'],adultHints:['ビリッと跳ねる','絡まる'],adultActions:['ビリッと跳ねた！','絡まってきた！']},
  maskcat:{name:'なりすましネコ',frame:8,hp:52,attack:11,exp:22,money:40,level:5,color:['#5a4a56','#d6a985'],hints:["ともだちの ふり","リンクを ふむ"],actions:['「ともだちだよ」と いった！','しらない リンクを ふんだ！'],adultHints:['友達のふり','リンクを踏む'],adultActions:['「友達だよ」と言った！','知らないリンクを踏んだ！']}},
 maps
});
})();

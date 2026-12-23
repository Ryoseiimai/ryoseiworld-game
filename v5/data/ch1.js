// Chapter 1, ヒダマリちょう. Only data: the engine in index.html reads it through RYW.registerChapter.
(function(){'use strict';
const {object,person,prop,props}=RYW.helpers;
// A liked thing is offered once per person (SPEC_V6.md 2): only after their request is done and while it is in the bag; the flag gave_<id> stops the question.
const gift=(to,item,label,after)=>({if:after,then:[{if:{item,atLeast:1},then:[{if:{not:'gave_'+to},then:[{choice:label+'を あげる？',adult:label+'をあげる？',options:[{text:'あげる',then:[{gift:item,to},{flag:'gave_'+to}]},{text:'やめておく'}]}]}]}]});
// After BUG KING (SPEC_V5_CH234.md): Sora and RYOSEI make a tiny game on the old PC, and the item opens chapter 2.
// The bus runs it too, so a reload between the boss and the scene still gets the game before leaving town.
const makeGame=[{say:'makeGameAsk'},{warp:'room',at:[5,7]},{wait:300},{say:'makeGame'},{proto:'lesson'},{flash:'#fff4c8',ms:400},{wait:400},{give:'firstgame'},{flag:'gameMade'},{say:'makeGameDone'},{save:'quiet'}];
// Bus stops (SPEC_V5_CH234.md): the first ride ends chapter 1; after that the bus goes back and forth between the towns it has been to.
// Chapter 2 points its own bus stop at the same busStop event, so the stops are written once.
const busStops=[{text:'ヒダマリちょう',map:'town',at:[11,17.4]},{text:'ミナモちょう',map:'minamo',at:[10.9,31.4],if:'minamoVisited'}];
const maps={};
// R368: the label at the top left read 「ヒダマリちょう」 while the other towns read 「ミナモ」「ネオン」. R481: the chapter titles and goals call the towns ヒダマリちょう・ミナモちょう・ネオンシティ, so all three labels now use the full name.
maps.town={name:'ヒダマリちょう',short:'ヒダマリちょう',w:30,h:36,outside:true,spawn:[6,25.5],objects:[
 object('home','buildings',0,6,24,194,194,{label:'おうち',enter:'room',arrival:[5,11],firstDialogue:'foldBoard'}),
 object('store','buildings',1,22,24,200,190,{label:'コンビニ',enter:'store',arrival:[5,11]}),
 object('school','buildings',2,7,7,220,192,{label:'がっこう',dialogue:'school'}),
 object('electric','buildings',3,22,8,220,200,{label:'でんきや',enter:'electric',arrival:[5,11],lock:'key',lockedDialogue:'shutter',firstDialogue:'shutterOpen'}),
 object('junkyard','buildings',8,27,7.6,170,150),
 object('koban','buildings',4,7,16,175,162,{label:'こうばん',event:'policeBox'}),
 object('library','buildings',5,23,16,210,188,{label:'としょかん',dialogue:'library'}),
 object('apartment','buildings',6,20.5,33.6,190,190),
 object('shrine','buildings',7,26.5,33.6,150,135,{label:'じんじゃ',dialogue:'shrineSign'}),
 // R216: the vending machine's feet (y 24) sat behind the lamp of the signal just south of it (mobile-16), so it stands 0.7 tile further north and 0.2 tile west (the walk test along the store's west wall starts clear of it).
 // R684: on arrival the camera shows x 0.4-11.6, and the ちず board (x 12) and its pole stood half cut at the right edge (mobile-25/33),
 // so the board stands at x 10.4, the pole east of it at x 11.4 (east of the crow c1's lane at x 10.4) and the postbox moved north-west onto the grass at x 9.3.
 // R725: the crow c1 flew up and down its lane at x 10.4 right over the transformer on the left of the pole at x 11.4 (its post stands about 0.43 tile left of x),
 // so on arrival it read as part of the pole, not a noise (mobile-33/34). The lane moved to x 9.7 (its beak ends about 6px left of the transformer) and the postbox
 // 0.5 tile west to x 8.8 so the crow passes between them. The pole stays: R272 wants a post north of the ちず sign.
 // R272: the pole north of the ちず sign (feet y 23.2) stood right on the board's roof, so the two read as one tall post (mobile-16).
 // The sign stands at the south edge of its sidewalk and the pole 0.1 tile north, so the pole keeps 40px over the board and 40px under the signal above.
 // Only the posts' feet block, so the sidewalk in front of the home (y 25.5, the start row) stays open to walk east past the sign.
 prop('sign',11,10.4,25.9,104,{dialogue:'signs',sign:'ちず',collider:{left:.15,right:.85,top:.9,bottom:1}}),prop('machine',3,18.8,23.3,80,{dialogue:'vending'}),prop('post',6,8.8,22.6,70),prop('bus',13,12,16,90,{label:'バスてい',labelAdult:'バス停',event:'busStop'}),prop('bike',8,1.6,24.7,80),prop('car',9,23.7,35.3,120),
 prop('flowers',10,1.5,21.4,100),prop('bench',4,6.63,34.28,90),prop('neko',15,27.6,34.6,70),prop('parksign',11,6.63,32.78,224,{sign:'こうえん',wAdult:200,collider:{left:.22,right:.32,top:.85,bottom:1}}),
 // R687: grandpa's back was only about 16px from the sign's left post and read as leaning on it (mobile-25), so the sign and its bench stand 0.18 tile (about 9px) east, which leaves about 24px between him and the post. Grandpa cannot step west (at x 4.4 the R263 test found his spirit over the pond) and the sign cannot go further east (its right post would stand on the sandbox's rim).
 // R692: on arrival the view ends at about y 34.2, and the flower bed below the pond (flowers2, feet y 35.3) showed only its tips at the bottom edge (mobile-25/33).
 // It cannot move up (the pond) or sideways out of the view (the road is east), so it is gone, like the cut-off cherry tree in R688.
 // R788: at feet y 34.7 the bench's legs fell under the bottom edge of the arrival view (mobile-25, desktop-25), so the sign and bench stand 0.42 tile higher; the sign's board still keeps 12px over the road.
 // R252: the bench stood over grandpa and the left post stood at the pond's rim (mobile-25), so the pond is three tiles wide, grandpa stands west of the bench on the grass, and the sign stands 0.3 tile lower so its board keeps a gap over the sidewalk.
 // R251: the board still reached about 80px up over the road rows 26-28 (mobile-25), so the sign stands 1.7 tiles deeper in the park, the pond moved one tile west so the left post stands on grass, and the bench sits centred between the posts.
 // R206: the park sign (240px, feet at y 30.4) hung its board over the road rows 26-28 (mobile-25), so it is as small as its 24px words allow and stands a little deeper in the park, east of the pond; only its left post blocks, so the way into the park stays open.
 // R208: grandpa, the kid in the sandbox and the musician stood within three tiles, and their three grey spirits bunched over the sandbox like the town noises (mobile-25),
 // so grandpa stands west of the bench and the musician plays in the corner east of the sandbox.
 // R238: grandpa's spirit floated over the pond (mobile-25); spirits now keep off water and he stands a little east, so it floats over the bench side, clear of the pond's edge.
 // R263: on the bench side his spirit then floated on the sign's left post (mobile-25), so he stands a quarter tile west and it floats over his head, between the pond's rim and the post.
 // R207: after R206 the sign's right post stood right behind the bench (mobile-25), so the bench sits lower, between the pond and the sandbox, next to grandpa.
 // R545: at feet y 34.6 grandpa stood across the bottom edge of the arrival view (about y 34.26), so only his head and chest showed under the park sign.
 // He stands at the pond's east rim (y 32.8, on grass), whole on arrival and right of the phone's ドラッグで あるく box; his spirit floats over his head.
 // Mio (npc2 frame 0) waits by the school; her lost dolphin hairclip is in the park sandbox (STORY_V4.md chapter 1).
 object('mio','npc2',0,10.4,8.2,48,65,{event:'mio'}),object('hairclip','spot',0,8.3,31.4,60,40,{hidden:true,label:'すなば',event:'hairclip',collider:false}),
 // R611: the round tree at (0.9, 35.2) had its leaves over the pond's lower-left rim and the flower pot sat on the rim (mobile-25/33/34),
 // so that tree is gone (the bottom row has no room for a 130px tree clear of the pond) and the pot stands half a tile lower, clear of the rim; its feet still block, so the hero cannot step behind it in the corner.
 object('pond','spot',0,2.5,33.6,60,40,{hidden:true,label:'いけ',dialogue:'pond',collider:false}),
 // R259: at the start of 1しょう (mobile-25) the sandbox kid's grey spirit floated on the hedge behind the sandbox, so the hedge row leaves a gap there (a way into the park) and the spirit floats over the grass.
 ...props('hedge',2,100,[[1.2,30.5],[3.2,30.5],[11,30.5]]),
 ...props('edge',2,100,Array.from({length:14},(_,i)=>[1.2+i*2.1,1.9]),{collider:false}),
 ...props('tree',0,130,[[2.6,5,1],[10.9,5.2],[2.8,7.8],[2,15,1],[27,12.5],[27.3,21,1]]),
 // R225: the cherry tree by the park sandbox (sand x 8-10) stood on the sandbox's right rim, so it read as growing in the sand (mobile-24).
 // R688: it then stood on the one grass column between the sand and the sidewalk (x 11.55), right on the right edge of the town's arrival view (x 0.4-11.6),
 // so only its left half showed beside the 話す button (mobile-25/33/34). That column has no room for a 118px tree wholly in or out of view, so the tree is gone.
 // R213: a signal's pole is at the left of its picture (about 25px left of x), so on the east sidewalk (x 17) the pole base stood on the road (mobile-16); those signals sat 0.6 tile east (R236: now mirrored, see below).
 // R218: on the west sidewalk (x 12) each post stood about half a tile under the one above (a pole on the bus stop sign, a signal on a pole's top), so they read as one tall post.
 // The two signals moved up their sidewalk row and the pole north of the bus stop moved up, so every post on one sidewalk starts at least 40px under the one above.
 // R236: the east-side signals reached their arm and lamps away from the road, over the grass (mobile-16), so they are drawn mirrored like the west ones seen from across the road.
 // Their pole stays where it stood (x 17.57), so x moves 0.53 tile west; the lamps keep green on the left.
 ...props('signal',12,110,[[12.5,8.9],[12.5,19.3],[12.5,29.3]]),
 ...[[17.05,11.9],[17.05,16.9],[17.05,25.9]].map(([x,y],i)=>prop('signal'+(3+i),12,x,y,110,{flip:true})),
 // R203: the delivery man by the electric shop also stood right over light1's top across the road, so he moved two tiles east on his sidewalk (people list below).
 // R203: the pole across the road from the police box stood right under the police officer, who read as standing on its top (mobile-24), so it moved west along that far sidewalk (down-left of the police box).
 // R228: the pole on the sidewalk south of the junkyard stood right behind the tree below it, so its top stuck out of the leaves; it moved three tiles west, clear of the tree.
 ...props('pole',7,130,[[12.5,4],[12.5,13],[11.4,23.1],[17.5,32.4],[4.5,19.6],[24.5,11.6]]),
 // R198: a pole or street light right under a signal on the same sidewalk read as one tall post (mobile-16), so they keep a gap; the short walk between the two signals by the electric shop has no light.
 ...props('light',5,120,[[17.5,4.6],[17.5,22.6],[12.5,33],[4.5,11.6],[24.5,29.6]]),
 // R697: at feet y 31.25 the kid stood on the sandbox's wooden top rim (rows 31-34, rim 8px) and read as standing on the frame (mobile-25), so the kid stands a quarter tile lower, on the sand; still 1.6 tiles from the hairclip and 12px above the talk button.
 // R295: the kid's feet still touched the top edge of the talk button at the town spawn (mobile-09, mobile-25), so the kid stands a third of a tile north, still 1.6 tiles from the hairclip.
 // R258: at the start of 1しょう (mobile-25) the sandbox kid and the musician's spirit stood under the talk button, so the kid plays at the sandbox's north-east corner (1.6 tiles from the hairclip, so checking the clip does not talk to the kid) and the musician on the sidewalk east of the park, south of the street light.
 // R270: at the start of 1しょう (mobile-24) the police officer and his grey spirit stood under the menu button, and the whole sidewalk row by the police box lies under the status panel or that button,
 // so he stands on the sidewalk across the road from the police box, far enough east that his spirit floats right of the quest line.
 // R607: after R577 slid the officer's grey spirit further out, it sat on the shiba dog's head on his right (mobile-33). The dog sits on his left now, still on screen, and the spirit floats over clear sidewalk.
 // R1466: after R1465 the mother's spirit floated over her head, but grandma stood only 1.4 times as far from it as the mother, so it still read as grandma's second spirit (mobile-25).
 // Grandma stands a tile north and a little east (left of the home), and the flower bed sits 0.3 tile west (still whole in the arrival view), so the mother's spirit is clearly hers and grandma's spirit (now on her left) clears the flower bed.
 // R230: mother stood under the home's gate, so Nao (her grey spirit) floated on the gate wall and read as a town noise (mobile-25).
 // She stands a little west, past the gate, and the bike parks further west so Nao has clear air above her head.
 // R231: the student's grey spirit floats on her left, and at x 20 it sat on the lamps of the signal by the store (mobile-16), so she stands half a tile east, still clear of the store's corner.
 ...[['mother',3.7,25.3,{event:'mother'}],['sister',8.5,25.3,{event:'sister'}],['grandpa',4.45,32.8],['worker',19.4,34.6],['student',20.5,25.4],['police',9.5,19.6,{event:'police'}],['dog',8.4,20],['cat',26,25],['grandma',3.6,21.6],['delivery',20,19.3],['kid',9.9,31.5,{event:'kid'}],['hacker',20,11.3,{event:'hacker'}],['shrine',24.4,34.4],['musician',12.5,34.9]].map(([id,x,y,extra])=>person(id,x,y,extra))],
 enemies:[{id:'v1',type:'vending',x:19,y:21.6,axis:'y'},{id:'c1',type:'crow',x:9.7,y:21.4,axis:'y'},{id:'p1',type:'popup',x:19.4,y:13.6,axis:'y'},{id:'c2',type:'crow',x:10.3,y:13.6,axis:'y'},{id:'v2',type:'vending',x:25.5,y:21.6,axis:'y'}],portals:[]};
// Terrain grid: . grass, = road, + sidewalk, : sand, ~ water. Rows 0-1 are the hedge edge; rows 30-35 hold the park and the apartments.
// Later towns can supply their own tile rows without changing movement/rendering.
maps.town.tiles=Array.from({length:36},(_,y)=>Array.from({length:30},(_,x)=>{
 if(y<2)return '.';
 if(x>=1&&x<=3&&y>=31&&y<=33)return '~';
 if(x>=8&&x<=10&&y>=31&&y<=34)return ':';
 if((x>=13&&x<=16)||(y>=26&&y<=28)||(y>=17&&y<=18)||(y>=9&&y<=10))return '=';
 if(x===12||x===17||y===25||y===29||y===16||y===19||y===8||y===11)return '+';
 return '.';
}).join(''));
maps.room={name:'じぶんの へや',shortAdult:'自分の部屋',w:11,h:14,spawn:[5,9],window:[334,16],objects:[
 object('rug','interior',11,5,9.6,160,160,{floor:true,collider:false}),object('stairs','interior',15,5,13.2,110,110,{floor:true,collider:false}),
 object('clock','interior',14,2.6,1.9,70,70,{collider:false}),object('pc','interior',1,5,4.2,130,130,{label:'パソコン',dialogue:'pc',action:'save'}),object('shelf','interior',2,8.5,4.2,110,130),object('plant','interior',13,1.6,4.3,75,80),
 object('bed','interior',0,2.2,7.6,130,130,{label:'ベッド',dialogue:'bed',action:'rest'}),object('roomtv','interior',3,8.5,7.6,115,115,{label:'テレビ',dialogue:'roomTv',clearedDialogue:'roomTvClear',calmTv:true}),
 object('fan','fan',0,9.5,10.4,60,132),
 object('cushion','spot',0,9.3,11.2,60,40,{hidden:true,label:'ざぶとん',event:'cushion',collider:false}),
 // R702: the bin's right edge reached 6px into the right wall (mobile-26), so it stands at x 10.06, inside the 20px wall.
 // R681: the floor under the bed and right of the exit plate was empty (mobile-26), so a second plant stands in the lower left corner and a bin in the lower right one, off the stairs and the cushion (the console shelf, frame 8, stays unused: F03).
 object('plant2','interior',13,1.6,12.7,75,80),object('roombin','props',14,10.06,12.8,48,52)],enemies:[],portals:[{x:5,y:12,to:'town',at:[6,25.5],sign:'そとへ',plate:[7,12.6]}]};
// R634: window is where the prologue's cross window with the moon hangs on the wall (between the desk and the shelf); only this room has one.
// R627: the prologue room has a fan (R625, 「せんぷうきだけが はたらいていた」) but the walkable room had none, so it looked like another room; the same fan now stands below and right of the TV.
// R528: the room's stairs got a 「← そとへ」 plate too, standing right of the stairs picture (plate) and pointing at them, so the stairwell stays in view (R226).
// R296: the exits showed a bare ↓ plate (mobile-18/19/21/22), so each exit without stairs says 「↓ そとへ」 like the tower's.
// R261: the ↓ plate of the indoor exits stood 1.5 to 2 tiles above the front wall, a mat in the middle of the floor (mobile-18/19/21/22), so every exit without stairs or a sign now sits 0.8 tile above the wall, at the bottom of the walkable floor.
// R732: the store was 13 rows while my room, the library, the friend house and the electric back room are 14, so its floor ended about 37px higher
// and a dark band sat under it around the 話す button (mobile-27). It is 14 rows now; the door, the spawn, the bin, the plant and the boxes moved one row down.
maps.store={name:'コンビニ・よるの かわ',short:'コンビニ',w:11,h:14,spawn:[5,11],objects:[
 object('clerk','npc',3,5.7,3.9,56,75,{event:'clerk',raise:26}),object('register','interior',6,5,4.8,150,150,{label:'レジ',dialogue:'clerk',action:'shop'}),
 object('snacks','interior',4,2,6,120,120,{label:'おかしの たな',dialogue:'snacks'}),object('fridge','interior',5,8.6,6,120,130,{label:'れいぞうこ',dialogue:'fridge'}),object('magazine','interior',7,2,9,100,100,{label:'ざっし',dialogue:'magazine'}),
 // R680: the lower right half of the floor was empty (mobile-27), so a second snack shelf stands under the fridge and a bin by the door.
 object('snacks2','interior',4,8.6,9,120,120,{label:'おかしの たな',dialogue:'snacks2'}),object('bin','props',14,7.8,12.4,48,52),
 // R711: the lower left floor under the magazine rack was still empty (mobile-27), so a potted plant stands in that corner, off the door path.
 object('storeplant','interior',13,1.6,12.6,75,80),
 // R719: the store's back wall was bare paper while the own room, the library and the friend house each hang a clock, so a clock hangs high on that wall over the snack shelf, left of the register.
 object('storeclock','interior',14,2,1.9,70,70,{collider:false}),
 // R722: the lower right corner under the second snack shelf was still empty floor while the lower left holds the plant (mobile-27),
 // so a stack of stock boxes (the repair_bench box art, as in the electric shop) stands in that corner, right of the bin. Interior 8 stays unused (F03).
 object('storeboxes','repair_bench',2,9.55,12.6,84,84)],enemies:[],portals:[{x:5,y:13.2,to:'town',at:[22,25.3],sign:'そとへ'}]};
// R543: R538 then covered the strip above the room's top line (hudTop+12, about 196px down) while the room scrolls, so by the exit that cover cut the pile's drawn top flat (mobile-28, desktop-28).
// The pile stands half a tile lower (drawn top about 211px, 15px clear of the cover) and the server half a tile lower with it, keeping the 1.5-tile walk between them.
// R509: once the goal read メニューのチャレンジで遊ぼう, the pile's drawn cable top (about 17px under its box top) sat right on the goal bar's bottom edge (about 173px down the screen by the exit; mobile-28, desktop-28), so it stands 0.3 tile lower, about 14px clear of the bar.
// R288: its cable top still touched the goal bar by 6px (mobile-19), so the pile is 156px instead of 170 with its feet kept.
// R286: by the exit its top still sat 8px under the goal bar below the HUD (mobile-19), so it stands 0.4 tile lower.
// R204: the TV pile (boss) stood with its top 70px up in the plain back wall and hid under the HUD by the exit (mobile-19), so it moved down onto the floor and got a little smaller.
// R466: the label read 電気屋・ジャンク, which looked like two places or a shop called ジャンク; it is the back room of the
// electric shop (STORY_V3: でんきやのジャンク置き場, the town sign says 電気屋), so the label now reads 電気屋の奥 / でんきやの おく.
// R677: the room was 17 rows, the only room taller than the screen band, so by the door the camera sat at its bottom and the back wall
// never showed (the floor looked cut off under the goal strip). It is 14 rows now like my room and the library, so it stays still with its wall in view.
// Everything moved 3 rows up; the TV pile (5.6) and the server (7.1) moved less, so the pile top stays under the wall lip and 1.5 rows stay between them.
// The bench moved 2.5 rows (12.2 to 9.7), so it still stands 2.5 rows or more below the server (R673).
// R689: the server box (x 7, 110 wide) reached 37px into the TV pile box (x 5, 156 wide), so the rack's top-left sat on the pile's
// right screens (mobile-28). It moved one tile east, so the two boxes keep 11px apart side by side; the 1.5 rows to walk between them stay.
maps.electric={name:'でんきや・ジャンクの おく',short:'でんきやの おく',shortAdult:'電気屋の奥',w:11,h:14,spawn:[5,11],objects:[
 object('sofa','interior',12,1.9,9.4,110,110),object('repair','npc',15,3.6,10.1,48,65,{event:'repair'}),
 object('server','interior',10,8,7.1,110,140,{label:'サーバー',action:'recruit',summon:'code',needs:'battery',needsDialogue:'serverLow',dialogue:'server',repeatDialogue:'codeIdle'}),
 object('boss','interior',9,5,5.6,156,156,{label:'テレビの やま',action:'boss',enemy:'bugking',requires:'code',dialogue:'boss',lockedDialogue:'bossLocked',clearedDialogue:'tv'}),
 // R672: junk2 was the boss TV pile (interior 9) drawn smaller, so two of the same pile stood in the room and it was unclear
 // which one to check; it was taken out (the console shelf, interior 8, stays unused: F03), so only the boss is a TV pile.
 // R673: the repair workbench from the art desk (v5/assets/repair_bench frame 0) fills the empty right side, by the old spot.
 object('junk1','props',14,2,6,60,63),object('bench','repair_bench',0,8.9,9.7,110,110),
 // R710: the floor under the bench and the sofa was empty down to the door (mobile-28), so a stack of junk boxes (repair_bench frame 2) waits in the lower right corner.
 object('boxes','repair_bench',2,9.2,11.9,84,84),
 // R714: the lower left under the sofa stayed bare down to the door once the boxes filled the lower right, so the blue tool cart (repair_bench frame 3) waits in that corner, left of the repair man, as far off the left wall as the sofa.
 object('cart','repair_bench',3,1.6,11.9,84,84),
 // R731: right of the TV pile and above the server the floor stayed bare up to the back wall (mobile-28), so a potted plant (the same art and size as the other rooms' plants) stands in that corner, 1.6 off the right wall like the friend house plant.
 // Its box sits 9px above the server box top; the drawn leaves and the rack top stay about 30px apart on screen.
 object('elplant','interior',13,9.4,4,75,80)],enemies:[],portals:[{x:5,y:13.2,to:'town',at:[22,9.3],sign:'そとへ'}]};
RYW.registerChapter({id:1,
// The key item from the closing scene: shown under どうぐ, not sold, not used in battle. Chapter 2 asks to show it (SPEC_V6.md 4).
items:{firstgame:{name:'はじめて つくった ゲーム',key:true,desc:'しかくが ジャンプすると\nピコッと なる。\nふたりの さくひん。',descAdult:'四角がジャンプすると\nピコッと鳴る。\n二人の作品。'}},
// Bonds (SPEC_V6.md 2, STORY_V4.md): hearts 0-5 per person, raised by requests (events below), one liked thing, and story moments. rewards are given per heart count.
// Before BUG KING: mother 2, sister 2, repair 3 (rapid), kid 3 (twin), hacker 2, clerk 2. Mother reaches 3 (barrier) after the town is quiet.
// The hacker stops at 2 here: her rainbow and the whale come at heart 3 in chapter 3 (STORY_V4.md).
// Guardian spirits of people without bonds (SPEC_V6.md 1): a spirits frame (0-15) or a summon. R24: the hacker's spirit is now her サーバークジラ (recruited in chapter 3 at bond 3).
spirits:{grandpa:7,worker:1,student:2,police:4,grandma:14,delivery:8,shrine:10,musician:11},
bonds:{mother:{name:'おかあさん',adultName:'お母さん',kind:'family',spirit:'nao',likes:['rice'],rewards:{2:{money:100},3:{weapon:'barrier'},5:{weapon:'onigiri',money:200}}},
 sister:{name:'いもうと',adultName:'妹',kind:'family',moneyWord:['へそくり','へそくり'],spirit:0,likes:['drink'],rewards:{2:{money:50},4:{money:100}}},
 repair:{name:'しゅうりやさん',adultName:'修理屋さん',kind:'friend',spirit:'code',likes:['drink'],rewards:{2:{money:100},3:{weapon:'rapid'}}},
 kid:{name:'ゲームの こ',adultName:'ゲームの子',kind:'friend',spirit:15,likes:['rice'],rewards:{2:{money:60},3:{weapon:'twin'}}},
 hacker:{name:'ハッカーさん',kind:'friend',spirit:'whale',likes:['drink'],rewards:{2:{money:120},3:{weapon:'rainbow'}}},
 clerk:{name:'てんいんさん',adultName:'店員さん',kind:'friend',spirit:13,likes:['rice'],rewards:{2:{money:80}}},
 // R372: adultName is the kanji form shown in adult mode (menu and bond messages), like enemies' adultName (R348). Names without kana-to-kanji stay as they are.
 // Love (12-year-old style): returning the hairclip, then a paper letter after the town is quiet. Heart 3 and the dolphin wait for the rainy day in chapter 3, so her spirit shows the koi until then (like the hacker's fox).
 mio:{name:'ミオ',kind:'love',spirit:12,rewards:{2:{weapon:'letter'},5:{weapon:'charge'}}}},
// The police officer keeps the electric shop key until three noises are quiet (SPEC_V5.md). Written as event steps.
events:{
 // おつかい: mother asks for milk, the store clerk hands over the reserved bottle. After the town is quiet she says welcome home once.
 mother:[{if:'milkDone',then:[{if:'cleared',then:[{if:'momHome',then:[{say:'motherAfter'}],else:[{say:'motherHome'},{flag:'momHome'},{bond:'mother'}]}],else:[{say:'motherAfter'}]}],
  else:[{if:'milk',then:[{say:'motherMilk'},{flag:'milkDone'},{bond:'mother'}],else:[{say:'mother'},{flag:'milkAsk'}]}]},gift('mother','rice','おにぎり','milkDone')],
 // The lost remote is under the cushion in RYOSEI's room.
 sister:[{if:'remoteDone',then:[{say:'sisterAfter'}],else:[{if:'remote',then:[{say:'sisterRemote'},{flag:'remoteDone'},{bond:'sister'}],else:[{say:'sister'},{flag:'remoteAsk'}]}]},gift('sister','drink','エナジードリンク','remoteDone')],
 cushion:[{if:'remoteAsk',then:[{if:'remote',then:[{say:'cushion'}],else:[{say:'remoteFound'},{flag:'remote'}]}],else:[{say:'cushion'}]}],
 // The repair man lost a thin cable; the police box keeps it. Waking the server with him is a story moment.
 repair:[{if:{summon:'code'},then:[{if:{not:'repairServer'},then:[{say:'repairServer'},{flag:'repairServer'},{bond:'repair'}]}]},
  {if:'cableDone',then:[{say:'repairAfter'}],else:[{if:'cable',then:[{say:'repairCable'},{flag:'cableDone'},{bond:'repair'}],else:[{say:'repairAsk'},{flag:'cableAsk'}]}]},gift('repair','drink','エナジードリンク','cableDone')],
 policeBox:[{if:'cableAsk',then:[{if:'cable',then:[{say:'policeBoxEmpty'}],else:[{say:'policeBoxCable'},{flag:'cable'}]}],else:[{say:'policeBox'}]}],
 // Wi-Fi first (the password is on the store receipt), then a word about saving often.
 kid:[{if:'kidWifi',then:[{if:'kidSave',then:[{say:'kidAfter'}],else:[{say:'kidSaveAsk'},{choice:'セーブは いつ する？',adult:'セーブはいつする？',options:[{text:'こまめに する',adult:'こまめにする',then:[{say:'kidSaveOk'},{flag:'kidSave'},{bond:'kid'}]},{text:'ぜんぶ おわってから',adult:'全部終わってから',then:[{say:'kidSaveNo'}]}]}]}],
  else:[{say:'kid'},{choice:'パスワードは どこ？',adult:'パスワードはどこ？',options:[{text:'コンビニの レシート',adult:'コンビニのレシート',then:[{say:'kidWifiOk'},{flag:'kidWifi'},{bond:'kid'}]},{text:'1234 で ためす',adult:'1234で試す',then:[{say:'kidWifi1234'}]},{text:'ゲームきを ふる',adult:'ゲーム機を振る',then:[{say:'kidWifiShake'}]}]}]},gift('kid','rice','おにぎり','kidWifi')],
 // The hacker asks RYOSEI to look at the snoring server; she thanks him once it is awake. The town coming back is only a line here.
 hacker:[{if:'hackerServer',then:[{if:'cleared',then:[{if:'hackerClear',then:[{say:'hackerAfter'}],else:[{say:'hackerClear'},{flag:'hackerClear'}]}],else:[{say:'hackerAfter'}]}],
  else:[{if:{summon:'code'},then:[{say:'hackerServer'},{flag:'hackerServer'},{bond:'hacker'}],else:[{say:'hacker'}]}]},gift('hacker','drink','エナジードリンク','hackerServer')],
 // The clerk keeps mother's milk and has a jammed receipt printer.
 clerk:[{if:'milkAsk',then:[{if:{not:'milk'},then:[{say:'clerkMilk'},{flag:'milk'}]}]},
  {if:'printerDone',then:[{say:'clerkAfter'}],else:[{say:'clerkPrinter'},{choice:'どう なおす？',adult:'どう直す？',options:[{text:'かみを いれなおす',adult:'紙を入れ直す',then:[{say:'clerkPrinterOk'},{flag:'printerDone'},{bond:'clerk'}]},{text:'つよく たたく',adult:'強くたたく',then:[{say:'clerkPrinterHit'}]},{text:'あやまる',adult:'謝る',then:[{say:'clerkPrinterSorry'}]}]}]},gift('clerk','rice','おにぎり','printerDone')],
 mio:[{if:'clipDone',then:[{if:'cleared',then:[{if:'mioLetter',then:[{say:'mioAfter'}],else:[{say:'mioLetter'},{flag:'mioLetter'},{bond:'mio'}]}],else:[{say:'mioWait'}]}],
  else:[{if:'clip',then:[{say:'mioClip'},{flag:'clipDone'},{bond:'mio'}],else:[{say:'mio'},{flag:'clipAsk'}]}]}],
 hairclip:[{if:'clip',then:[{say:'sandbox'}],else:[{if:'clipAsk',then:[{say:'clipFound'},{flag:'clip'}],else:[{say:'sandboxShine'}]}]}],
 busStop:[{if:'minamoVisited',then:[{transport:'バス',copy:'どこへ いく？',copyAdult:'どこへ行く？',stops:busStops}],else:[{if:'cleared',then:[{if:{not:'gameMade'},then:[...makeGame,{warp:'town',at:[11,17.4]}]},{say:'busRide'},{flag:'minamoVisited'},{chapterClear:true,copy:'バスは かわぞいの まちへ。\nポケットに はじめての ゲーム。',copyAdult:'バスは川沿いの町へ。\nポケットに初めてのゲーム。'}],else:[{say:'busWait'}]}]}],
 police:[{if:'key',then:[{say:'police'}],else:[{if:{flag:'zakoWins',atLeast:'zakoGoal'},then:[{say:'policeGive'},{flag:'key'},{save:'quiet'}],else:[{say:'policeAsk'}]}]}]},
// R384: after the boss the goal 「バス停からミナモちょうへ行こう」 showed no arrow, so the way to the bus stop was a guess; the cleared line now points at the stop.
clearEvent:makeGame,town:'town',boss:'bugking',next:2,nextTitle:'ミナモちょう',title:'ヒダマリちょう',recruit:'code',clearDialogue:'clear',clearSpot:['town',22,9.3],zakoGoal:3,keyFlag:'key',serverItem:'battery',
// R444: the adult zako goal said 「町のノイズを静めよう」 under the label ヒダマリ, while chapters 2-4 name their place; it now reads 「ヒダマリのノイズを静めよう」. Kids keep 「まちの …」 (19 letters at most, R117).
  quests:{cleared:{text:'バスていから ミナモちょうへ いこう',adult:'バス停からミナモちょうへ行こう',dest:{map:'town',id:'bus'}},tutorial:{text:'「{yobidasu}」で ナオスライムを よぶ',adult:'「{yobidasu}」でナオスライムを呼ぶ'},zako:{text:'まちの ノイズを しずめよう {n}/{goal}',adult:'ヒダマリのノイズを静めよう {n} / {goal}',dest:'enemy'},key:{text:'こうばんで カギを もらおう',adult:'交番でカギをもらおう',dest:{map:'town',id:'police'}},battery:{text:'コンビニで バッテリーを かおう',adult:'コンビニでバッテリーを買おう',dest:{map:'store',id:'register'}},recruit:{text:'でんきやの おくを しらべよう',adult:'電気屋の奥を調べよう',dest:{map:'electric',id:'server'}},boss:{text:'テレビの おうさまに あいに いこう',adult:'テレビの王様に会いに行こう',dest:{map:'electric',id:'boss'}}},
 dialogue:{
 prologue:[['','なつやすみの よる。\nせんぷうきだけが\nはたらいていた。'],['RYOSEI','プリンターの しゅうり、おわり。\nおれの しゅくだいは\nおわらない。'],['','テレビも スマホも ザーッ。\nふるい パソコンだけが\nひかっている。'],['ソラ','なにを つくる?'],['RYOSEI','…せかいを なおす もの。']],
 welcome:[['ナオスライム','その ポケット、すんでいい？\nやちんは でんちで。'],['','ナオスライムが\nなかまに なった！'],['ソラ','きみの うしろにも いるよ。\nとらの しゅごれい、フク。'],['フク','ぼうしの「福」で フク。\nボスの まえでは\nちからを かすよ。'],['ソラ','まずは「{yobidasu}」で\nよんでみて。でんち15％で\nHPを なおせるよ。']],
 tutorialEnd:[['ソラ','HPが ころがる あいだは\nまだ まにあう。おぼえておこう。'],['','おもちゃの キーボードを\nもった。'],['ソラ','まちの ノイズを しずめながら\nでんきやへ いってみよう。']],
 mother:[['おかあさん','よるの おつかい？\nせかいも いいけど、\nぎゅうにゅうもね。'],['おかあさん','コンビニに とっておいて\nもらってるの。\nうけとってきて。']],
 motherMilk:[['','ぎゅうにゅうを わたした。'],['おかあさん','ありがとう。\nあしたの あさごはん、\nこれで かんせい。']],
 motherAfter:[['おかあさん','はやく ねなさいよ。\n…せかいが なおったら。']],
 motherHome:[['おかあさん','おかえり。\nテレビ、なおったね。'],['おかあさん','なにか したんでしょ。\nかおに かいてある。']],
 sister:[['いもうと','テレビの おうさま、えらそう。\nリモコン どこか\nしらないくせに。'],['いもうと','おにいちゃん、リモコン\nさがして。へやの\nすわる ところ かも。']],
 sisterRemote:[['','リモコンを わたした。'],['いもうと','あった！ …ざぶとんの した？\nだれが すわったの。'],['いもうと','…ありがと。']],
 sisterAfter:[['いもうと','リモコン、もう\nなくさない。たぶん。']],
 cushion:[['ざぶとん','ふかふか。\nすわると ねむくなる。']],
 remoteFound:[['','ざぶとんの したから\nリモコンが でてきた！']],
 repairAsk:[['しゅうりの おじさん','ほそい ケーブルを\nどこかで おとした。'],['しゅうりの おじさん','こうばんに とどいて\nないかなあ。']],
 repairServer:[['しゅうりの おじさん','サーバー、おきたか！\nいっしょに なおした\nなかだな。']],
 repairCable:[['','ケーブルを わたした。'],['しゅうりの おじさん','これこれ。\nこうばんに あったか。'],['しゅうりの おじさん','たすかった。\nおれいを しないとな。']],
 repairAfter:[['しゅうりの おじさん','ケーブルは ほそくても\nだいじな みちだ。']],
 policeBoxCable:[['こうばん','けいじばん：おとしもの\n「ほそい ケーブル 1ぽん」'],['おまわりさん','しゅうりやさんの？\nどうぞ。もっていって。'],['','ケーブルを うけとった。']],
 policeBoxEmpty:[['こうばん','けいじばん：おとしもの\n「いまは なし」']],
 kidWifiOk:[['','レシートの パスワードを\nいっしょに いれた。'],['ゲームの こ','つながった！\nきみ、てんさい？']],
 kidWifi1234:[['ゲームの こ','それ、みんなが\nさいしょに ためすやつ。'],['ゲームの こ','だから だめなんだって。']],
 kidWifiShake:[['ゲームの こ','ふっても でない。\nジュースじゃ ないから。']],
 kidSaveAsk:[['ゲームの こ','ねえ、セーブって\nいつ すれば いいの？']],
 kidSaveOk:[['ゲームの こ','こまめに か。\nげんじつにも セーブ\nあれば いいのに。']],
 kidSaveNo:[['ゲームの こ','それで きのう\nよるに なったんだ。']],
 kidAfter:[['ゲームの こ','いま セーブした。\nいまも セーブした。']],
 hackerServer:[['ハッカーの おねえさん','いびきが とまった。\nきみが おこしたの？'],['ハッカーの おねえさん','やるじゃん。\nこんど いっしょに なにか\nつくろうか。']],
 hackerClear:[['ハッカーの おねえさん','まちの ノイズ、はれたね。'],['ハッカーの おねえさん','ログに のこってた。\nきみの なまえも。']],
 hackerAfter:[['ハッカーの おねえさん','ねむい サーバーは\nやさしく おこすのが\nこつ。']],
 mio:[['ミオ','あ、おなじ クラスの\nRYOSEIくん。'],['ミオ','イルカの かみどめ、\nかたほう おとしちゃった。'],['ミオ','こうえんで あそんでた\nとき かも。']],
 mioClip:[['','イルカの かみどめを\nわたした。'],['ミオ','あった！ これ、\nふたつで ひとつなの。'],['ミオ','…ありがと。\nおれいに てがみ かくね。'],['ミオ','メールじゃ ないよ。\nかみの やつ。']],
 mioWait:[['ミオ','てがみ、かいたけど\nまだ わたせない。'],['ミオ','まちの ノイズが\nはれたら わたすね。']],
 mioLetter:[['ミオ','はい、これ。\nいま よまないでね。'],['','ミオから てがみを\nもらった。'],['RYOSEI','よまないで って いわれると\nよみたく なる。'],['ミオ','いえで よんで！']],
 mioAfter:[['ミオ','イルカ、ふたつ そろうと\nなかよしに みえるでしょ。']],
 clipFound:[['','すなの なかで\nなにか ひかった。'],['','イルカの かみどめを\nひろった！']],
 sandboxShine:[['すなば','すなの なかで\nなにか ひかった。'],['すなば','…だれかの おとしもの\nかも。']],
 sandbox:[['すなば','よるの すなばは\nしずか。']],
 clerkMilk:[['コンビニの ひと','おかあさんの\nぎゅうにゅう？\nとっておいたよ。'],['','ぎゅうにゅうを うけとった。']],
 clerkPrinter:[['コンビニの ひと','レシートの プリンターが\nとまっちゃった。'],['コンビニの ひと','かみが ななめに\nなってる みたい。']],
 clerkPrinterOk:[['','かみを まっすぐ\nいれなおした。'],['コンビニの ひと','うごいた！\nきみ、ここで はたらく？']],
 clerkPrinterHit:[['コンビニの ひと','たたくと おこるよ。\nプリンターも わたしも。']],
 clerkPrinterSorry:[['コンビニの ひと','きみの せいじゃ ないよ。\nかみの せい。']],
 clerkAfter:[['コンビニの ひと','レシート、ちゃんと でる。\nパスワードも でる。']],
 grandpa:[['おじいさん','じはんきに あたりが でた。\nじはんきの ほうが\nあたってきた。']],
 clerk:[['コンビニの ひと','Wi-Fiの パスワード？\n「よるの かわ　ほしを ひとつ\nおにぎり」'],['コンビニの ひと','ぜんぶ ローマじ。\nくうはく なし。\n…レシートにも かいてあるよ。']],
 worker:[['かいしゃいん','かえります、と メールした。\nいすから へんじが きた。\n「だめ」']],
 student:[['スマホの おねえさん','じどりが ぜんぶ おにぎり。\nこの かど、ちょっと\nわたしに にてる。']],
 police:[['おまわりさん','まいごの ノイズを\nあずかってます。'],['おまわりさん','なまえを きくと\nザーッて いう。']],
 policeAsk:[['おまわりさん','でんきやの カギ？\nええ、あずかってます。'],['おまわりさん','でも まちの ノイズが\nうるさくて さがせない。'],['おまわりさん','ノイズを 3つ しずめたら\nわたします。']],
 policeGive:[['おまわりさん','…あれ、まちが しずかに。\nきみの しわざですね。'],['おまわりさん','でんきやの カギ、\nあずかってました。'],['','でんきやの カギを もらった！'],['おまわりさん','しゅうりの おじさんに\nよろしく。']],
 policeBox:[['こうばん','けいじばん：おとしもの\n「ほそい ケーブル 1ぽん」']],
 dog:[['しばいぬ','ワン。\n（つうしん りょうきんは\nかからない）']],
 cat:[['くろねこ','……。\n（さいきどうは\nしない ほうしん）']],
 grandma:[['となりの おばあさん','プリンター、なおったよ。\nねこまで コピー\nしなくて よかった。']],
 delivery:[['はいたつの おにいさん','おとどけものです。\n「みらい」さま。\nじゅうしょが ざつ。']],
 kid:[['ゲームの こ','セーブしてないのに\nよるに なった。\nげんじつ、ふべん。'],['ゲームの こ','ゲームきの Wi-Fiも\nつながらない。']],
 hacker:[['ハッカーの おねえさん','でんきやの おくの\nサーバーが いびき かいてる。'],['ハッカーの おねえさん','コードラゴンって\nねごとで いってた。'],['ハッカーの おねえさん','ようすを みてきて\nくれない？']],
 shrine:[['じんじゃの ひと','おさいせんばこは\nオフラインです。\nきょうも つよい。']],
 musician:[['うたう ひと','ラララ。ラララ。\nここだけ まだ\nダウンロードちゅう。']],
 repair:[['しゅうりの おじさん','おくの サーバー、\nたたくと おこるぞ。'],['しゅうりの おじさん','はなしかけると もっと おこる。\nねおきだ。']],
 shutter:[['','シャッターが しまっている。'],['はりがみ','ジャンクの カギは\nこうばんに あずけた。しゅうりや']],
 shutterAdult:[['','シャッターが しまっている。'],['貼り紙','ジャンクのカギは\n交番に預けた。修理屋']],
 shutterOpen:[['','カギで シャッターを あけた。'],['しゅうりの おじさん','おっ、カギ。おまわりさんから？\nおくの サーバー、ねぼすけでね。']],
 serverLow:[['ふるい サーバー','ぐう。…でんきが たりない。'],['ソラ','モバイルバッテリーが あれば\nおきるかも。']],
 server:[['','モバイルバッテリーを つないだ。'],['ふるい サーバー','ぐう。…コンパイル おわった？'],['ソラ','コードラゴンだ。\nせなかに ねぐせの\nカッコが ある。'],['','コードラゴンが\nなかまに なった！',{show:'code'}],['','でんち25％で\nコードせいせい。'],['コードラゴン','テレビの おうさまに\nあいさつしよう。\nちょっと あつい あいさつ。']],
 boss:[['','テレビの やまが\nザーッと ひかった。'],['BUG KING','どうせ お前には むりだ'],['RYOSEI','…テレビで いうと ちょっと\nせっとくりょく あるな。']],
 clear:[['','テレビの ゆきが やんだ。\nてんきよほうは、あしたも はれ。'],['しゅうりの おじさん','なおったか。\nリモコンの フタも\nついでに たのむ。'],['ソラ','つぎの まちも\nノイズに のまれてる。'],['RYOSEI','じゃあ、じゅうでん してから。']],
 signs:[['かんばん','← おうち　　コンビニ →\n↑ でんきや　↓ こうえん']],
 signsAdult:[['看板','← 家　　コンビニ →\n↑ 電気屋　↓ 公園']],
 library:[['としょかん','ほんじつ きゅうかん。\nみずべの ぶんかんで\nおまちしてます。']],
 school:[['がっこう','なつやすみです。\nしゅくだいは\nなつやすみでは ありません。']],
 vending:[['じはんき','つめた〜い　あたたか〜い\nよく わからな〜い（うりきれ）']],
 bed:[['','ひとねむりした。\nHPと でんちが もどった。']],
 pc:[['ソラ','ここから\nつづけられるように しよう。']],
 pond:[['いけ','さかなは オフラインで\nおよいでいる。']],
 shrineSign:[['おみくじ','きょうの うんせい：ちゅうきち。\nラッキーアイテム：ほぞん。']],
 codeIdle:[['コードラゴン','ねぐせも コードの うち。']],
 // R186: the shooter opens with 「フクの ちからで／キックボードが うかんだ！」, so the field only shows the wheels starting to glow.
 lift:[['','フクが キックボードに\nとびこんだ。\nしゃりんが ひかった。'],['ソラ','つかまって！\nいくよ！']],
 bossRetreat:[['ソラ','まちに もどったよ。\nじゅんびして また こよう。']],
 bossLocked:[['ソラ','さきに サーバーに\nはなしかけよう。'],['ソラ','ひとりで ねむってる\nこが いる。']],
 defeated:[['ソラ','さいごに ほぞんした ところから\nやりなおそう。']],
 // R682: the pile keeps its cracked screens after the boss, so its line no longer says a programme is on.
 tv:[['テレビの やま','がめんは われた まま。\nもう ザーッと いわない。\nしずかな テレビの やま。']],
 foldBoard:[['おかあさん','いえの なかでは\nキックボード たたみなさい'],['','キックボードを たたんで\nわきに かかえた。']],
 roomTv:[['テレビ','ザーッ。…ときどき\nおうかんの かげが うつる。']],
 roomTvClear:[['テレビ','ねこの とくしゅう。\nノイズは もう ない。']],
 fridge:[['れいぞうこ','ツナマヨが ノイズで\nツナマヨマヨに なってる。']],
 snacks:[['おかしの たな','ポテチの ふくろが\nぜんぶ「よみこみちゅう」。']],
 snacks2:[['おかしの たな','カップめんの ふたに\n「あと 3ぷん」と かいてある。']],
 magazine:[['ざっし','ひょうしの ひとが\nまばたき している。']],
 zakoWin:[['','{name}は\nしゅうりされた。'],['','けいけんち {exp}と\n{money}えんを もらった。']],
 zakoWinAdult:[['','{name}は\n修理された。'],['','経験値 {exp}と\n{money}円をもらった。']],
 zakoLeft:[['ソラ','ノイズが ひとつ しずまった。\nあと {n}つ。']],
 zakoDone:[['ソラ','まちが しずかに なってきた。\nこうばんに いこう。']],
 makeGameAsk:[['ソラ','でかける まえに\nひとつ つくって みない？'],['RYOSEI','なにを？'],['ソラ','ちいさな ゲーム。\nいえの パソコンで。']],
 makeGame:[['ソラ','しかくを ジャンプさせる\nゲームを つくろう。'],['ソラ','かずを かえると\nとびかたが かわるよ。']],
 makeGameDone:[['','はじめて つくった\nゲームが できた！'],['ソラ','だれかに みせたく\nなったら みせよう。'],['ソラ','バスで となりの\nミナモちょうへ いこう。'],['ソラ','バスていは\nこうばんの よこだよ。']],
 busWait:[['バスてい','つぎの バスは\nノイズが はれてから。'],['ソラ','いまは まちを\nなおすのが さき。']],
 busWaitAdult:[['バス停','次のバスは\nノイズが晴れてから。'],['ソラ','いまは まちを\nなおすのが さき。']],
 busRide:[['','バスに のった。'],['ソラ','つぎは ミナモちょう。\nかわぞいの まちだって。'],['RYOSEI','まどの そと、\nだれも あるいてない。']],
 levelUp:[['','レベル {lv} に なった！\nHP+{hp} こうげき+{atk}']],
 levelUpAdult:[['','レベル {lv} になった！\nHP+{hp} 攻撃力+{atk}']]
 },
 enemies:{vending:{name:'バグったじはんき',adultName:'バグった自販機',frame:0,hp:38,attack:7,exp:12,money:30,level:1,color:['#334d66','#b99879'],hints:["おつりを とばす","おちゃを こぼす"],actions:['おつりを とばした！','ぬるい おちゃを こぼした！'],adultHints:['おつりを飛ばす','お茶をこぼす'],adultActions:['おつりを飛ばした！','ぬるいお茶をこぼした！']},crow:{name:'グリッチカラス',frame:1,flip:true/* R1148: 絵は右（ソラと窓の側）を向いていて、左の RYOSEI に背を向けて見えたので、戦いでは左右を返して描く */,hp:30,attack:6,exp:10,money:24,level:1,color:['#384b63','#839885'],hints:["いちコマ とぶ","つつく"],actions:['いちコマ とんだ！','つつく ばしょを まちがえた！'],adultHints:['1コマ飛ぶ','つつく'],adultActions:['1コマ飛んだ！','つつく場所を間違えた！']},popup:{name:'ポップアップおばけ',adultName:'ポップアップお化け',status:'ひょうじバグ',frame:3,hp:45,attack:9,exp:16,money:38,level:2,color:['#594065','#bd867a'],hints:["「はい」の まど","まどを ふやす"],actions:['「はい」を おすすめした！','まどを ひとつ ふやした！'],adultHints:['「はい」の窓','窓を増やす'],adultActions:['「はい」をおすすめした！','窓を1つ増やした！']},bugking:{name:'BUG KING',boss:true,art:'bugking',animCols:3,floor:[12,130,32],specialEvery:3,specialDamage:5,hp:280,attack:12,exp:60,money:200,level:4,color:['#493857','#c49362'],hints:["エラーを はく","チャンネルを かえる","おうかんが ひかる"],actions:['エラーを はきだした！','チャンネルを まわした！','ノイズの おうかんが ひかった！'],bursts:[[.75,'// あとで直す'],[.5,'TODO: エラー処理'],[.25,'とりあえず動いた'],[0,'いつか だれかの\nやくに たつはず']]}},
 maps
});
})();

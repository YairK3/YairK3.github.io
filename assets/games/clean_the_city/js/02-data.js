/* ===================== data ===================== */
const MW=140,MD=140,CS=.5,GW=MW/CS,GH=MD/CS,CURB=.15;
const RX=[40,100],RZ=[40,100],RHW=4.5;
const BLK=[[0,35.5],[44.5,95.5],[104.5,140]];
const BT=[['old','shops','park'],['parking','plaza','office'],['court','market','old2']];
const SU={road:0,side:1,plaza:2,grass:3,parking:4,market:5,court:6,path:7};
const ST={x:70,z:69};
const TOOLS=[
 {id:'hands',name:'Bare Hands',cost:0,r:.4,grab:3,cd:.65,reach:1.7,desc:'Bend down and pick it up.'},
 {id:'grabber',name:'Litter Picker',cost:50,r:.5,grab:5,cd:.6,reach:2.8,desc:'A grabber on a stick. No more bending.'},
 {id:'broom',name:'Broom',cost:450,r:.8,grab:9,cd:.7,reach:2.6,desc:'Sweeps a whole pile into your bag.'},
 {id:'rake',name:'Rake',cost:3000,r:1.1,grab:14,cd:.75,reach:2.8,desc:'A wider pull.'},
 {id:'blower',name:'Leaf Blower',cost:15000,r:1.45,grab:20,cd:.8,reach:3.4,desc:'Blasts trash straight into your bag.'},
 {id:'backvac',name:'Backpack Vacuum',cost:60000,r:1.8,grab:30,cd:.8,reach:3.6,desc:'Sucks up everything in a circle.'},
 {id:'megavac',name:'Mega Vacuum',cost:180000,r:2.3,grab:42,cd:.85,reach:3.6,desc:'Industrial suction cart.'},
 {id:'sweeper',name:'Street Sweeper',cost:400000,r:3,grab:70,cd:.9,reach:4.6,spd:1.4,desc:'Drive it! 40% faster.'}];
const TB={};TOOLS.forEach(t=>TB[t.id]=t);
const pctS=v=>Math.round(v*100)+'%';
const UPG=[
 {id:'value',name:'Trash Value',base:80,gr:2.05,max:40,ic:'value',eff:l=>`Worth ×${fmtX(1.19**l)} → ×${fmtX(1.19**(l+1))}`},
 {id:'bag',name:'Bigger Bag',base:30,gr:1.85,max:40,ic:'bag',eff:l=>`Holds ${fmt(capAt(l))} → ${fmt(capAt(l+1))}`},
 {id:'quick',name:'Quick Hands',base:90,gr:2.15,max:8,ic:'quick',eff:l=>`Cooldown ${pctS(1-.94**l)} shorter → ${pctS(1-.94**(l+1))}`},
 {id:'steady',name:'Steady Hands',base:400,gr:1,max:1,ic:'steady',eff:()=>`Hold the left mouse button to keep cleaning`},
 {id:'arms',name:'Long Arms',base:150,gr:2.1,max:8,ic:'arms',eff:l=>`Reach +${l*15}% → +${(l+1)*15}%`},
 {id:'speed',name:'Running Shoes',base:80,gr:2.05,max:12,ic:'shoe',eff:l=>`Speed +${l*7}% → +${(l+1)*7}%`},
 {id:'combo',name:'Combo Master',base:300,gr:2.1,max:16,ic:'combo',eff:l=>`Max combo bonus +${30+8*l}% → +${38+8*l}%`},
 {id:'full',name:'Full Load Bonus',base:500,gr:2.15,max:10,ic:'full',eff:l=>`Dumping a full bag pays +${8*l}% → +${8*(l+1)}%`},
 {id:'sorter',name:'Sorting Machine',base:1200,gr:2.3,max:15,ic:'sorter',eff:l=>`Every sale pays +${12*l}% → +${12*(l+1)}%`},
 {id:'luck',name:'Golden Eye',base:800,gr:2.1,max:15,ic:'gold',eff:l=>`Golden trash (×25) ${(1+.5*l).toFixed(1)}% → ${(1.5+.5*l).toFixed(1)}%`},
 {id:'detector',name:'Metal Detector',base:3000,gr:1,max:1,ic:'detector',eff:()=>`Golden trash shows on your minimap`},
 {id:'magnet',name:'Drop-off Range',base:200,gr:1.95,max:10,ic:'magnet',eff:()=>`Bigger drop-off zone, faster dumping`},
 {id:'frenzy',name:'Frenzy Time',base:2000,gr:2.1,max:10,ic:'frenzy',eff:l=>`Frenzy lasts ${8+2*l}s → ${10+2*l}s`},
 {id:'fcharge',name:'Frenzy Charger',base:1500,gr:2.1,max:8,ic:'fcharge',eff:l=>`Frenzy charges after ${fnAt(l)} pieces → ${fnAt(l+1)}`},
 {id:'pass',name:'Bus Pass',base:8000,gr:1,max:1,ic:'pass',eff:()=>`Press R to ride back to the Recycling Center (20s cooldown)`}];
const robotNeed=()=>lv('robots')+lv('drones')>0?null:'Needs a robot';
const AUTO=[
 {id:'robots',name:'Cleaning Robot',base:3000,gr:2.3,max:12,ic:'robot',eff:l=>`Roams, picks up and sells for you (${l} → ${l+1})`},
 {id:'rspd',name:'Robot Motors',base:4000,gr:2.1,max:15,ic:'gear',need:robotNeed,eff:l=>`Robot speed +${l*15}% → +${(l+1)*15}%`},
 {id:'rarm',name:'Robot Arms',base:5000,gr:2.15,max:15,ic:'rarm',need:robotNeed,eff:l=>`Robot pickup speed +${l*20}% → +${(l+1)*20}%`},
 {id:'rcap',name:'Robot Storage',base:4500,gr:2.1,max:15,ic:'box',need:robotNeed,eff:l=>`Robot bag ${rcapAt(l)} → ${rcapAt(l+1)}`},
 {id:'autosell',name:'Auto-Ship',base:12000,gr:1.9,max:10,ic:'ship',eff:l=>l?`A full bag ships at ${pctS(shipVal(l))} value every ${shipCd(l)}s → ${pctS(shipVal(l+1))}, every ${shipCd(l+1)}s`:`A full bag ships itself at ${pctS(shipVal(1))} value, once every ${shipCd(1)}s`},
 {id:'drones',name:'Sweeper Drone',base:80000,gr:2.6,max:8,ic:'drone',eff:l=>`Flies over everything, huge bag (${l} → ${l+1})`},
 {id:'trucks',name:'Garbage Truck',base:300000,gr:3.5,max:3,ic:'truck',eff:l=>`Patrols the streets, sells instantly (${l} → ${l+1})`}];

import { useState, useRef } from "react";

const C = {
  bg:"#0D1117", surface:"#161B22", card:"#1C2333", border:"#30363D",
  orange:"#F97316", orangeD:"#C2410C", green:"#22C55E", gold:"#FBBF24",
  red:"#F87171", purple:"#A78BFA", sky:"#38BDF8", pink:"#F472B6",
  text:"#F0F6FC", muted:"#8B949E",
};

const SEED = [
  { id:1, title:"Chicken Adobo", category:"special", emoji:"🍗", source:"Family Recipe",
    url:"", serves:"4-6", time:"45 mins", fave:true, date:"2026-05-01",
    notes:"A beloved Filipino classic loved worldwide — soy sauce, vinegar & garlic make it irresistible. Great for meal prep!",
    ingredients:["Chicken pieces – 1 kg","Soy sauce – ½ cup","Vinegar – ¼ cup","Garlic – 6 cloves, crushed","Bay leaves – 3","Black peppercorns – 1 tsp","Cooking oil – 2 tbsp"],
    steps:["Heat oil in a pan over medium heat.","Brown chicken pieces on all sides, about 5 mins.","Add crushed garlic and sauté until fragrant.","Pour in soy sauce, vinegar, bay leaves and peppercorns.","Bring to a boil — do NOT stir once vinegar is added.","Lower heat and simmer uncovered for 30 minutes.","Serve hot over steamed rice."] },
  { id:2, title:"Classic Spaghetti Bolognese", category:"dinner", emoji:"🍝", source:"Website",
    url:"", serves:"4-6", time:"50 mins", fave:true, date:"2026-05-10",
    notes:"A crowd-pleasing family classic. Make a double batch and freeze half for busy nights!",
    ingredients:["Ground beef – 500g","Onion – 1 large, diced","Garlic – 4 cloves, minced","Crushed tomatoes – 400g can","Tomato paste – 2 tbsp","Spaghetti – 400g","Olive oil – 2 tbsp","Salt, pepper, Italian herbs"],
    steps:["Cook spaghetti per package directions. Drain and set aside.","Heat olive oil in a large pan over medium-high heat.","Sauté onion and garlic until soft, about 3 minutes.","Add ground beef, cook until browned, breaking it up.","Stir in tomato paste, crushed tomatoes and herbs.","Season with salt and pepper. Simmer 20 minutes.","Toss with spaghetti and serve with parmesan."] },
  { id:3, title:"Banana Oat Pancakes", category:"breakfast", emoji:"🥞", source:"TikTok",
    url:"", serves:"3-4", time:"20 mins", fave:false, date:"2026-05-15",
    notes:"Naturally sweet from ripe bananas — no added sugar needed! Kids love these everywhere in the world.",
    ingredients:["Ripe bananas – 2, mashed","Rolled oats – 1 cup","Eggs – 2","Milk – ½ cup","Baking powder – 1 tsp","Pinch of salt","Butter for pan"],
    steps:["Mash bananas well in a mixing bowl.","Add oats, eggs, milk, baking powder and salt.","Mix until combined. Rest batter 5 minutes.","Heat butter in non-stick pan over medium heat.","Pour ¼ cup batter per pancake.","Cook until bubbles form on surface, then flip.","Cook 1 minute more. Serve with honey or maple syrup."] },
];

const CATS = [
  {id:"all",      label:"All Recipes",     emoji:"🍽️", color:C.orange},
  {id:"breakfast",label:"Breakfast",       emoji:"🌅", color:C.gold},
  {id:"lunch",    label:"Lunch",           emoji:"☀️", color:C.green},
  {id:"dinner",   label:"Dinner",          emoji:"🌙", color:C.sky},
  {id:"snacks",   label:"Snacks",          emoji:"🍿", color:C.purple},
  {id:"dessert",  label:"Dessert",         emoji:"🍰", color:C.pink},
  {id:"healthy",  label:"Healthy",         emoji:"🥗", color:"#34D399"},
  {id:"kids",     label:"Kids Fave",       emoji:"⭐", color:C.gold},
  {id:"quick",    label:"Under 30 min",    emoji:"⚡", color:C.red},
  {id:"special",  label:"Family Heritage", emoji:"🏡", color:"#FB923C"},
];

const DAYS=["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"];
const SLOTS=["Breakfast","Lunch","Snack","Dinner"];
const catOf=id=>CATS.find(c=>c.id===id)||CATS[0];
const emptyPlan=()=>Object.fromEntries(DAYS.map(d=>[d,Object.fromEntries(SLOTS.map(s=>[s,null]))]));

/* ── MAIN ── */
export default function App() {
  const [recipes,setRecipes]=useState(SEED);
  const [tab,setTab]=useState("home");
  const [cat,setCat]=useState("all");
  const [search,setSearch]=useState("");
  const [selected,setSelected]=useState(null);
  const [form,setForm]=useState(null);
  const [plan,setPlan]=useState(emptyPlan());
  const [planDay,setPlanDay]=useState("Monday");
  const [pickingSlot,setPickingSlot]=useState(null);
  const [toast,setToast]=useState("");
  const [aiLoading,setAiLoading]=useState(false);
  // capture state
  const [captureMode,setCaptureMode]=useState(null); // null=picker, "voice","photo","quick"
  const [captureInput,setCaptureInput]=useState("");
  const [isListening,setIsListening]=useState(false);
  const [voiceTranscript,setVoiceTranscript]=useState("");
  const [photoPreview,setPhotoPreview]=useState(null);
  const [photoB64,setPhotoB64]=useState(null);
  const fileRef=useRef();
  const recogRef=useRef(null);

  const toast_=m=>{setToast(m);setTimeout(()=>setToast(""),3200);};
  const filtered=recipes.filter(r=>{
    const inCat=cat==="all"||r.category===cat;
    const q=search.toLowerCase();
    return inCat&&(!q||r.title.toLowerCase().includes(q)||(r.ingredients||[]).join(" ").toLowerCase().includes(q));
  });

  /* ── VOICE ── */
  const startVoice=()=>{
    const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
    if(!SR){toast_("Voice not supported on this browser — try Chrome 😊");return;}
    const r=new SR();
    r.lang=navigator.language||"en-US"; r.continuous=false; r.interimResults=true;
    r.onstart=()=>setIsListening(true);
    r.onresult=e=>{
      const t=Array.from(e.results).map(r=>r[0].transcript).join("");
      setVoiceTranscript(t); setCaptureInput(t);
    };
    r.onend=()=>setIsListening(false);
    r.onerror=()=>{setIsListening(false);toast_("Couldn't hear you — try again 😊");};
    recogRef.current=r; r.start();
  };
  const stopVoice=()=>{recogRef.current?.stop();setIsListening(false);};

  /* ── PHOTO ── */
  const handlePhoto=e=>{
    const file=e.target.files[0]; if(!file)return;
    const reader=new FileReader();
    reader.onload=ev=>{
      setPhotoPreview(ev.target.result);
      setPhotoB64(ev.target.result.split(",")[1]);
    };
    reader.readAsDataURL(file);
  };

  /* ── AI EXTRACT ── */
  const runAI=async()=>{
    if(captureMode==="quick"&&!captureInput.trim()){toast_("Type a dish name first 😊");return;}
    if(captureMode==="voice"&&!captureInput.trim()){toast_("Record something first 😊");return;}
    if(captureMode==="photo"&&!photoB64){toast_("Upload a photo first 😊");return;}
    setAiLoading(true);
    try{
      let messages;
      if(captureMode==="photo"){
        messages=[{role:"user",content:[
          {type:"image",source:{type:"base64",media_type:"image/jpeg",data:photoB64}},
          {type:"text",text:`You are a global recipe assistant. Look at this image — it may be a screenshot of a recipe video, a photo of handwritten recipe notes, or an ingredient list shown on screen.

Extract all recipe information visible and return ONLY valid JSON (no markdown, no explanation):
{"title":"Recipe name","emoji":"food emoji","category":"breakfast|lunch|dinner|snacks|dessert|healthy|kids|quick|special","source":"Photo/Screenshot","serves":"estimated servings","time":"estimated cook time","ingredients":["ingredient with amount"],"steps":["clear step"],"notes":"helpful cooking tip","fave":false}

If it is a cooking video screenshot showing only partial info, use your knowledge of world cuisines to complete the recipe. Keep it practical for a home cook.`}
        ]}];
      } else {
        const isQuick=captureMode==="quick";
        const prompt=isQuick
          ?`You are a global recipe assistant. A home cook just typed this dish name quickly while watching a video: "${captureInput}"

Generate a complete, authentic Filipino family recipe for this dish. Return ONLY valid JSON (no markdown):
{"title":"Exact dish name","emoji":"food emoji","category":"breakfast|lunch|dinner|snacks|dessert|healthy|kids|quick|special","source":"Quick Save","serves":"6-8","time":"cook time","ingredients":["ingredient – amount"],"steps":["Step instruction"],"notes":"Helpful tip for home cooks","fave":false}

Make it practical and clear for a home cook. Use commonly available ingredients.`
          :`You are a global recipe assistant. A home cook described a recipe she watched on video. She said: "${captureInput}"

Extract or reconstruct the complete recipe from her description. Return ONLY valid JSON (no markdown):
{"title":"Recipe name","emoji":"food emoji","category":"breakfast|lunch|dinner|snacks|dessert|healthy|kids|quick|special","source":"Voice/Description","serves":"6-8","time":"cook time","ingredients":["ingredient – amount"],"steps":["Clear step"],"notes":"Helpful cooking tip","fave":false}

Use your knowledge of world cuisines to fill in any missing details. Make it practical for a home cook.`;
        messages=[{role:"user",content:prompt}];
      }

      const res=await fetch("https://api.anthropic.com/v1/messages",{
        method:"POST",
        headers:{"Content-Type":"application/json"},
        body:JSON.stringify({model:"claude-sonnet-4-20250514",max_tokens:1000,messages}),
      });
      const data=await res.json();
      const raw=data.content?.map(b=>b.text||"").join("")||"";
      const clean=raw.replace(/```json|```/g,"").trim();
      const parsed=JSON.parse(clean);
      setRecipes(prev=>[{...parsed,id:Date.now(),date:new Date().toISOString().slice(0,10),url:""},...prev]);
      setCaptureInput(""); setVoiceTranscript(""); setPhotoPreview(null); setPhotoB64(null);
      setCaptureMode(null); setTab("home");
      toast_(`"${parsed.title}" saved! 🎉`);
    }catch(e){toast_("Something went wrong — try again 😊");}
    setAiLoading(false);
  };

  const saveManual=()=>{
    if(!form?.title?.trim()){toast_("Please enter a recipe name 😊");return;}
    if(form.id&&recipes.find(r=>r.id===form.id)){
      setRecipes(recipes.map(r=>r.id===form.id?form:r));toast_("Updated ✅");
    }else{
      setRecipes([{...form,id:Date.now(),date:new Date().toISOString().slice(0,10)},...recipes]);
      toast_("Saved! 🎉");
    }
    setTab("home");setForm(null);
  };

  const del=id=>{setRecipes(recipes.filter(r=>r.id!==id));setTab("home");toast_("Removed 🗑️");};
  const fave=id=>setRecipes(recipes.map(r=>r.id===id?{...r,fave:!r.fave}:r));
  const ff=(k,v)=>setForm(p=>({...p,[k]:v}));
  const blankForm=()=>({title:"",emoji:"🍽️",category:"dinner",source:"Family Recipe",url:"",serves:"4-6",time:"",ingredients:[""],steps:[""],notes:"",fave:false});
  const planCount=DAYS.reduce((a,d)=>a+SLOTS.filter(s=>plan[d][s]).length,0);

  /* ════════════════════ RENDER ════════════════════ */
  return (
    <div style={{background:C.bg,minHeight:"100vh",fontFamily:"'DM Sans',sans-serif",color:C.text,maxWidth:480,margin:"0 auto",position:"relative",paddingBottom:80,overflowX:"hidden"}}>
      <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Playfair+Display:ital,wght@1,600;1,700&display=swap" rel="stylesheet"/>
      <style>{`@keyframes spin{to{transform:rotate(360deg)}} @keyframes pulse{0%,100%{transform:scale(1)}50%{transform:scale(1.08)}} @keyframes fadeIn{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}} * {box-sizing:border-box;}`}</style>

      {toast&&<div style={{position:"fixed",top:16,left:"50%",transform:"translateX(-50%)",background:"#166534",color:"#fff",borderRadius:30,padding:"10px 22px",fontSize:13,fontWeight:600,zIndex:9999,boxShadow:"0 4px 20px #0006",whiteSpace:"nowrap",animation:"fadeIn .3s"}}>{toast}</div>}

      {/* ══ HOME ══ */}
      {tab==="home"&&<>
        <div style={{background:`linear-gradient(180deg,${C.surface} 0%,${C.bg} 100%)`,padding:"28px 20px 0"}}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:16}}>
            <div>
              <div style={{fontSize:11,color:C.orange,fontWeight:700,letterSpacing:3,textTransform:"uppercase",marginBottom:4}}>My Kitchen</div>
              <div style={{fontFamily:"'Playfair Display',serif",fontSize:26,fontStyle:"italic",lineHeight:1.2}}>Recipe Keeper ✨</div>
              <div style={{fontSize:12,color:C.muted,marginTop:4}}>{recipes.length} recipes saved · {recipes.filter(r=>r.fave).length} favorites ❤️</div>
            </div>
            <button onClick={()=>{setCaptureMode(null);setCaptureInput("");setVoiceTranscript("");setPhotoPreview(null);setPhotoB64(null);setTab("capture");}} style={{background:`linear-gradient(135deg,${C.orange},${C.orangeD})`,border:"none",borderRadius:14,padding:"10px 16px",color:"#fff",fontWeight:700,fontSize:13,cursor:"pointer",display:"flex",alignItems:"center",gap:6,boxShadow:`0 4px 14px ${C.orange}40`}}>
              ✨ Save Recipe
            </button>
          </div>
          <div style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:14,padding:"10px 14px",display:"flex",gap:8,alignItems:"center",marginBottom:16}}>
            <span style={{fontSize:16,opacity:.5}}>🔍</span>
            <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search recipes or ingredients..." style={{background:"transparent",border:"none",outline:"none",flex:1,fontSize:13.5,color:C.text,fontFamily:"'DM Sans',sans-serif"}}/>
            {search&&<button onClick={()=>setSearch("")} style={{background:"none",border:"none",color:C.muted,cursor:"pointer",fontSize:15}}>✕</button>}
          </div>
          <div style={{display:"flex",gap:8,overflowX:"auto",scrollbarWidth:"none",paddingBottom:12}}>
            {CATS.map(c=>(
              <button key={c.id} onClick={()=>setCat(c.id)} style={{flexShrink:0,border:`1.5px solid ${cat===c.id?c.color:C.border}`,background:cat===c.id?c.color+"22":"transparent",borderRadius:20,padding:"6px 13px",cursor:"pointer",fontWeight:600,fontSize:12,color:cat===c.id?c.color:C.muted,fontFamily:"'DM Sans',sans-serif",display:"flex",alignItems:"center",gap:5,transition:"all .15s"}}>
                {c.emoji}{c.label}
                {c.id!=="all"&&<span style={{background:cat===c.id?c.color+"40":C.surface,borderRadius:10,fontSize:10,padding:"0 5px",color:cat===c.id?c.color:C.muted}}>{recipes.filter(r=>r.category===c.id).length}</span>}
              </button>
            ))}
          </div>
        </div>

        {cat==="all"&&recipes.filter(r=>r.fave).length>0&&<div style={{padding:"0 20px 4px"}}>
          <div style={{fontSize:11,fontWeight:700,color:C.orange,letterSpacing:2,textTransform:"uppercase",marginBottom:8}}>❤️ Favorites</div>
          <div style={{display:"flex",gap:10,overflowX:"auto",scrollbarWidth:"none",paddingBottom:4}}>
            {recipes.filter(r=>r.fave).map(r=>(
              <button key={r.id} onClick={()=>{setSelected(r);setTab("detail");}} style={{flexShrink:0,background:C.card,border:`1px solid ${catOf(r.category).color}30`,borderRadius:14,padding:"10px 14px",cursor:"pointer",textAlign:"center",minWidth:80}}>
                <div style={{fontSize:26}}>{r.emoji}</div>
                <div style={{fontSize:11,fontWeight:600,color:C.text,marginTop:4,maxWidth:78,lineHeight:1.3}}>{r.title}</div>
              </button>
            ))}
          </div>
        </div>}

        <div style={{padding:"8px 20px 0"}}>
          {filtered.length===0?<div style={{textAlign:"center",padding:"60px 20px",color:C.muted}}>
            <div style={{fontSize:48,marginBottom:10}}>🍽️</div>
            <div style={{fontWeight:600,fontSize:15}}>No recipes yet!</div>
            <div style={{fontSize:13,marginTop:4}}>Tap ✨ Save Recipe to get started</div>
          </div>:
          <div style={{display:"flex",flexDirection:"column",gap:10}}>
            {filtered.map(r=>{const c=catOf(r.category);return(
              <button key={r.id} onClick={()=>{setSelected(r);setTab("detail");}} style={{background:C.card,border:`1px solid ${C.border}`,borderLeft:`3px solid ${c.color}`,borderRadius:14,padding:"14px 16px",cursor:"pointer",textAlign:"left",display:"flex",gap:12,alignItems:"center"}}>
                <div style={{fontSize:34,flexShrink:0,background:c.color+"18",borderRadius:12,width:52,height:52,display:"flex",alignItems:"center",justifyContent:"center"}}>{r.emoji}</div>
                <div style={{flex:1,minWidth:0}}>
                  <div style={{display:"flex",justifyContent:"space-between"}}>
                    <span style={{fontWeight:700,fontSize:14.5,color:C.text}}>{r.title}</span>
                    {r.fave&&<span style={{fontSize:14}}>❤️</span>}
                  </div>
                  <div style={{display:"flex",gap:6,marginTop:5,flexWrap:"wrap"}}>
                    <span style={{background:c.color+"20",color:c.color,borderRadius:8,fontSize:11,padding:"2px 8px",fontWeight:600}}>{c.emoji} {c.label}</span>
                    {r.time&&<span style={{background:C.surface,color:C.muted,borderRadius:8,fontSize:11,padding:"2px 8px"}}>⏱ {r.time}</span>}
                    {r.serves&&<span style={{background:C.surface,color:C.muted,borderRadius:8,fontSize:11,padding:"2px 8px"}}>👨‍👩‍👧‍👦 {r.serves}</span>}
                  </div>
                  {r.source&&<div style={{fontSize:11,color:C.muted,marginTop:4}}>📌 {r.source}</div>}
                </div>
              </button>
            );})}
          </div>}
        </div>
      </>}

      {/* ══ CAPTURE — PICKER ══ */}
      {tab==="capture"&&captureMode===null&&<>
        <div style={{background:`linear-gradient(135deg,#1a0a00,${C.orangeD})`,padding:"28px 20px 30px",textAlign:"center"}}>
          <button onClick={()=>setTab("home")} style={{position:"absolute",top:20,left:20,background:"#ffffff18",border:"none",borderRadius:10,padding:"7px 13px",color:"#fff",fontWeight:600,cursor:"pointer",fontSize:12}}>← Back</button>
          <div style={{fontSize:40,marginBottom:8}}>✨</div>
          <div style={{fontFamily:"'Playfair Display',serif",fontSize:24,fontStyle:"italic",color:"#fff",marginBottom:6}}>Save a Recipe</div>
          <div style={{fontSize:13,color:"#FFD4A8",lineHeight:1.6,maxWidth:320,margin:"0 auto"}}>Choose how you want to save — pick the easiest one for you right now 😊</div>
        </div>

        <div style={{padding:16,display:"flex",flexDirection:"column",gap:12}}>
          {/* VOICE */}
          <button onClick={()=>{setCaptureMode("voice");setCaptureInput("");setVoiceTranscript("");}} style={{background:`linear-gradient(135deg,${C.purple}22,${C.purple}11)`,border:`2px solid ${C.purple}`,borderRadius:18,padding:"20px 18px",cursor:"pointer",textAlign:"left",display:"flex",gap:14,alignItems:"center",animation:"fadeIn .3s"}}>
            <div style={{fontSize:44,flexShrink:0}}>🎤</div>
            <div>
              <div style={{fontWeight:800,fontSize:16,color:C.purple,marginBottom:4}}>Talk to the App</div>
              <div style={{fontSize:13,color:C.muted,lineHeight:1.6,marginBottom:6}}>Just say the dish name and ingredients out loud while watching the video. The laziest option! 😴</div>
              <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
                <Chip color={C.purple}>No typing needed</Chip>
                <Chip color={C.purple}>Works in Filipino</Chip>
                <Chip color={C.purple}>10 seconds only</Chip>
              </div>
            </div>
          </button>

          {/* PHOTO */}
          <button onClick={()=>{setCaptureMode("photo");setPhotoPreview(null);setPhotoB64(null);}} style={{background:`linear-gradient(135deg,${C.sky}22,${C.sky}11)`,border:`2px solid ${C.sky}`,borderRadius:18,padding:"20px 18px",cursor:"pointer",textAlign:"left",display:"flex",gap:14,alignItems:"center",animation:"fadeIn .4s"}}>
            <div style={{fontSize:44,flexShrink:0}}>📸</div>
            <div>
              <div style={{fontWeight:800,fontSize:16,color:C.sky,marginBottom:4}}>Screenshot the Video</div>
              <div style={{fontSize:13,color:C.muted,lineHeight:1.6,marginBottom:6}}>Take a screenshot while the ingredients are on screen, then upload here. AI reads it for you!</div>
              <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
                <Chip color={C.sky}>1 screenshot = full recipe</Chip>
                <Chip color={C.sky}>Works on any video</Chip>
              </div>
            </div>
          </button>

          {/* QUICK SAVE */}
          <button onClick={()=>{setCaptureMode("quick");setCaptureInput("");}} style={{background:`linear-gradient(135deg,${C.green}22,${C.green}11)`,border:`2px solid ${C.green}`,borderRadius:18,padding:"20px 18px",cursor:"pointer",textAlign:"left",display:"flex",gap:14,alignItems:"center",animation:"fadeIn .5s"}}>
            <div style={{fontSize:44,flexShrink:0}}>⚡</div>
            <div>
              <div style={{fontWeight:800,fontSize:16,color:C.green,marginBottom:4}}>Quick Name Save</div>
              <div style={{fontSize:13,color:C.muted,lineHeight:1.6,marginBottom:6}}>Just type the dish name — nothing else! AI already knows Filipino recipes and fills everything in. 🪄</div>
              <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
                <Chip color={C.green}>Type only 2-3 words</Chip>
                <Chip color={C.green}>AI fills the rest</Chip>
              </div>
            </div>
          </button>

          {/* MANUAL */}
          <button onClick={()=>{setForm(blankForm());setTab("add");}} style={{background:"transparent",border:`1.5px solid ${C.border}`,borderRadius:16,padding:"14px 18px",cursor:"pointer",textAlign:"left",display:"flex",gap:12,alignItems:"center"}}>
            <div style={{fontSize:36,flexShrink:0}}>✏️</div>
            <div>
              <div style={{fontWeight:700,fontSize:15,color:C.text,marginBottom:3}}>Type It Manually</div>
              <div style={{fontSize:12.5,color:C.muted}}>Fill in everything yourself — good for family recipes or when you know all the details.</div>
            </div>
          </button>
        </div>
      </>}

      {/* ══ CAPTURE — VOICE ══ */}
      {tab==="capture"&&captureMode==="voice"&&<>
        <div style={{background:`linear-gradient(135deg,#1a0030,${C.purple}99)`,padding:"24px 20px 28px",textAlign:"center"}}>
          <button onClick={()=>setCaptureMode(null)} style={{position:"absolute",top:20,left:20,background:"#ffffff18",border:"none",borderRadius:10,padding:"7px 13px",color:"#fff",fontWeight:600,cursor:"pointer",fontSize:12}}>← Back</button>
          <div style={{fontSize:11,color:"#DDD6FE",fontWeight:700,letterSpacing:3,textTransform:"uppercase",marginBottom:8}}>🎤 Voice Capture</div>
          <div style={{fontFamily:"'Playfair Display',serif",fontSize:22,fontStyle:"italic",color:"#fff",marginBottom:4}}>Just Talk!</div>
          <div style={{fontSize:13,color:"#DDD6FE",lineHeight:1.6}}>Say the dish name and any ingredients you remember. That's it! 😊</div>
        </div>

        <div style={{padding:16}}>
          {/* Example prompts */}
          <div style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:14,padding:"12px 14px",marginBottom:14}}>
            <div style={{fontSize:11,fontWeight:700,color:C.purple,marginBottom:8,letterSpacing:1,textTransform:"uppercase"}}>💡 What to say — examples:</div>
            {[
              '"Chicken Adobo — soy sauce, vinegar, garlic, bay leaves"',
              '"Butter chicken, just saw it on TikTok"',
              '"Pasta with ground beef, tomatoes, basil"',
              '"Beef stew, the one my family loves"',
            ].map((ex,i)=>(
              <div key={i} onClick={()=>{setCaptureInput(ex.replace(/"/g,""));setVoiceTranscript(ex.replace(/"/g,""));}} style={{fontSize:12.5,color:C.muted,marginBottom:6,padding:"6px 10px",background:C.surface,borderRadius:8,cursor:"pointer",lineHeight:1.5,fontStyle:"italic"}}>{ex} <span style={{color:C.purple,fontSize:11}}>← tap to use</span></div>
            ))}
          </div>

          {/* Mic button */}
          <div style={{textAlign:"center",marginBottom:16}}>
            <button onClick={isListening?stopVoice:startVoice} style={{width:90,height:90,borderRadius:"50%",border:"none",background:isListening?`radial-gradient(circle,#dc2626,#991b1b)`:`radial-gradient(circle,${C.purple},#6D28D9)`,cursor:"pointer",fontSize:36,boxShadow:isListening?`0 0 0 12px ${C.red}30,0 0 0 24px ${C.red}15`:`0 0 0 8px ${C.purple}25`,animation:isListening?"pulse 1s infinite":"none",transition:"all .3s"}}>
              {isListening?"⏹️":"🎤"}
            </button>
            <div style={{marginTop:12,fontSize:13,fontWeight:600,color:isListening?C.red:C.muted}}>
              {isListening?"🔴 Listening... tap to stop":"Tap to start recording"}
            </div>
          </div>

          {/* Transcript */}
          <div style={{background:C.card,border:`1.5px solid ${captureInput?C.purple:C.border}`,borderRadius:14,padding:14,marginBottom:14}}>
            <div style={{fontSize:11,fontWeight:700,color:C.purple,marginBottom:6}}>📝 What I heard (tap to edit):</div>
            <textarea value={captureInput} onChange={e=>setCaptureInput(e.target.value)} placeholder="Your voice will appear here... or type directly 👆" rows={3} style={{width:"100%",background:"transparent",border:"none",outline:"none",fontSize:13.5,color:C.text,fontFamily:"'DM Sans',sans-serif",resize:"none",lineHeight:1.6}}/>
          </div>

          <button onClick={runAI} disabled={aiLoading||!captureInput.trim()} style={{width:"100%",background:(!captureInput.trim()||aiLoading)?C.muted:`linear-gradient(135deg,${C.purple},#7C3AED)`,border:"none",borderRadius:14,padding:16,color:"#fff",fontWeight:700,fontSize:15,cursor:(!captureInput.trim()||aiLoading)?"not-allowed":"pointer",fontFamily:"'DM Sans',sans-serif",display:"flex",alignItems:"center",justifyContent:"center",gap:8}}>
            {aiLoading?<><Spinner/> Saving recipe...</>:"✨ Save This Recipe"}
          </button>
        </div>
      </>}

      {/* ══ CAPTURE — PHOTO ══ */}
      {tab==="capture"&&captureMode==="photo"&&<>
        <div style={{background:`linear-gradient(135deg,#001a2a,${C.sky}99)`,padding:"24px 20px 28px",textAlign:"center"}}>
          <button onClick={()=>setCaptureMode(null)} style={{position:"absolute",top:20,left:20,background:"#ffffff18",border:"none",borderRadius:10,padding:"7px 13px",color:"#fff",fontWeight:600,cursor:"pointer",fontSize:12}}>← Back</button>
          <div style={{fontSize:11,color:"#BAE6FD",fontWeight:700,letterSpacing:3,textTransform:"uppercase",marginBottom:8}}>📸 Screenshot Capture</div>
          <div style={{fontFamily:"'Playfair Display',serif",fontSize:22,fontStyle:"italic",color:"#fff",marginBottom:4}}>Screenshot → Upload → Done!</div>
          <div style={{fontSize:13,color:"#BAE6FD",lineHeight:1.6}}>Take a screenshot of the video when ingredients show on screen, then upload it here.</div>
        </div>

        <div style={{padding:16}}>
          <div style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:14,padding:"12px 14px",marginBottom:14}}>
            <div style={{fontSize:11,fontWeight:700,color:C.sky,marginBottom:8,letterSpacing:1,textTransform:"uppercase"}}>📱 How to screenshot on your phone:</div>
            {[
              ["Samsung/Android","Volume Down + Power button at same time"],
              ["iPhone","Side button + Volume Up at same time"],
              ["Then come back here","Tap the upload area below 👇"],
            ].map(([d,t],i)=>(
              <div key={i} style={{display:"flex",gap:8,marginBottom:6,alignItems:"flex-start"}}>
                <span style={{color:C.sky,fontWeight:700,fontSize:12,flexShrink:0}}>{d}:</span>
                <span style={{fontSize:12,color:C.muted,lineHeight:1.5}}>{t}</span>
              </div>
            ))}
          </div>

          {/* Upload area */}
          <div onClick={()=>fileRef.current?.click()} style={{background:photoPreview?"transparent":C.card,border:`2px dashed ${photoPreview?C.sky:C.border}`,borderRadius:16,padding:photoPreview?0:"32px 16px",cursor:"pointer",textAlign:"center",marginBottom:14,overflow:"hidden",position:"relative"}}>
            {photoPreview?(
              <div style={{position:"relative"}}>
                <img src={photoPreview} alt="upload" style={{width:"100%",borderRadius:14,display:"block"}}/>
                <div style={{position:"absolute",bottom:8,right:8,background:"#000A",borderRadius:10,padding:"4px 10px",fontSize:12,color:"#fff",fontWeight:600}}>Tap to change</div>
              </div>
            ):(
              <>
                <div style={{fontSize:48,marginBottom:8}}>📸</div>
                <div style={{fontWeight:700,fontSize:15,color:C.sky,marginBottom:4}}>Tap to upload screenshot</div>
                <div style={{fontSize:12.5,color:C.muted}}>Works with: video screenshots, handwritten recipe cards, recipe photos, ingredient lists</div>
              </>
            )}
          </div>
          <input ref={fileRef} type="file" accept="image/*" onChange={handlePhoto} style={{display:"none"}}/>

          <button onClick={runAI} disabled={aiLoading||!photoB64} style={{width:"100%",background:(!photoB64||aiLoading)?C.muted:`linear-gradient(135deg,${C.sky},#0284C7)`,border:"none",borderRadius:14,padding:16,color:"#fff",fontWeight:700,fontSize:15,cursor:(!photoB64||aiLoading)?"not-allowed":"pointer",fontFamily:"'DM Sans',sans-serif",display:"flex",alignItems:"center",justifyContent:"center",gap:8}}>
            {aiLoading?<><Spinner/> Reading image & saving...</>:"📸 Read Image & Save Recipe"}
          </button>
        </div>
      </>}

      {/* ══ CAPTURE — QUICK ══ */}
      {tab==="capture"&&captureMode==="quick"&&<>
        <div style={{background:`linear-gradient(135deg,#001a00,${C.green}99)`,padding:"24px 20px 28px",textAlign:"center"}}>
          <button onClick={()=>setCaptureMode(null)} style={{position:"absolute",top:20,left:20,background:"#ffffff18",border:"none",borderRadius:10,padding:"7px 13px",color:"#fff",fontWeight:600,cursor:"pointer",fontSize:12}}>← Back</button>
          <div style={{fontSize:11,color:"#BBF7D0",fontWeight:700,letterSpacing:3,textTransform:"uppercase",marginBottom:8}}>⚡ Quick Name Save</div>
          <div style={{fontFamily:"'Playfair Display',serif",fontSize:22,fontStyle:"italic",color:"#fff",marginBottom:4}}>2 words. That's it.</div>
          <div style={{fontSize:13,color:"#BBF7D0",lineHeight:1.6}}>Type the dish name. AI knows Filipino recipes and fills in everything else. 🪄</div>
        </div>

        <div style={{padding:16}}>
          {/* Big input */}
          <div style={{background:C.card,border:`2px solid ${captureInput?C.green:C.border}`,borderRadius:16,padding:"16px 18px",marginBottom:14,transition:"border-color .2s"}}>
            <div style={{fontSize:11,fontWeight:700,color:C.green,marginBottom:8,letterSpacing:1,textTransform:"uppercase"}}>🍽️ What dish did you see?</div>
            <input value={captureInput} onChange={e=>setCaptureInput(e.target.value)} placeholder="e.g. Pork Igado" autoFocus style={{width:"100%",background:"transparent",border:"none",outline:"none",fontSize:24,fontWeight:700,color:C.text,fontFamily:"'Playfair Display',serif",fontStyle:"italic"}}/>
          </div>

          {/* Quick suggestions */}
          <div style={{marginBottom:14}}>
            <div style={{fontSize:11,fontWeight:700,color:C.muted,marginBottom:8,letterSpacing:1,textTransform:"uppercase"}}>Popular Filipino dishes — tap to auto-fill:</div>
            <div style={{display:"flex",flexWrap:"wrap",gap:6}}>
              {["Chicken Adobo","Butter Chicken","Pasta Bolognese","Beef Stew","Fish Tacos","Veggie Stir Fry","Chicken Curry","Beef Chili","Shakshuka","Pad Thai","Chicken Soup","Beef Tacos","French Omelette","Avocado Toast","Pancakes"].map(d=>(
                <button key={d} onClick={()=>setCaptureInput(d)} style={{background:captureInput===d?C.green+"30":C.surface,border:`1px solid ${captureInput===d?C.green:C.border}`,borderRadius:20,padding:"6px 12px",cursor:"pointer",fontSize:12.5,color:captureInput===d?C.green:C.muted,fontFamily:"'DM Sans',sans-serif",fontWeight:600,transition:"all .15s"}}>{d}</button>
              ))}
            </div>
          </div>

          <div style={{background:"#0D2010",border:`1px solid ${C.green}30`,borderRadius:12,padding:"10px 14px",marginBottom:14,fontSize:12.5,color:"#86EFAC",lineHeight:1.6}}>
            🪄 AI will automatically fill in: ingredients, step-by-step instructions, cook time, serving size, and helpful cooking tips!
          </div>

          <button onClick={runAI} disabled={aiLoading||!captureInput.trim()} style={{width:"100%",background:(!captureInput.trim()||aiLoading)?C.muted:`linear-gradient(135deg,${C.green},#15803D)`,border:"none",borderRadius:14,padding:16,color:"#fff",fontWeight:700,fontSize:15,cursor:(!captureInput.trim()||aiLoading)?"not-allowed":"pointer",fontFamily:"'DM Sans',sans-serif",display:"flex",alignItems:"center",justifyContent:"center",gap:8}}>
            {aiLoading?<><Spinner/> AI is building your recipe...</>:"⚡ Save Recipe Instantly"}
          </button>
        </div>
      </>}

      {/* ══ DETAIL ══ */}
      {tab==="detail"&&selected&&(()=>{
        const r=recipes.find(x=>x.id===selected.id)||selected;
        const c=catOf(r.category);
        return <div>
          <div style={{background:`linear-gradient(135deg,${c.color}33,${C.surface})`,padding:"20px 20px 24px",borderBottom:`1px solid ${C.border}`}}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:14}}>
              <button onClick={()=>setTab("home")} style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:10,padding:"7px 13px",color:C.text,fontWeight:600,cursor:"pointer",fontSize:12}}>← Back</button>
              <div style={{display:"flex",gap:8}}>
                <button onClick={()=>fave(r.id)} style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:10,padding:"7px 11px",cursor:"pointer",fontSize:16}}>{r.fave?"❤️":"🤍"}</button>
                <button onClick={()=>{setForm({...r});setTab("add");}} style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:10,padding:"7px 12px",color:C.text,fontWeight:600,cursor:"pointer",fontSize:12}}>Edit</button>
                <button onClick={()=>del(r.id)} style={{background:"#7f1d1d30",border:`1px solid ${C.red}40`,borderRadius:10,padding:"7px 11px",color:C.red,cursor:"pointer",fontSize:13}}>🗑️</button>
              </div>
            </div>
            <div style={{textAlign:"center"}}>
              <div style={{fontSize:54,marginBottom:8}}>{r.emoji}</div>
              <div style={{fontFamily:"'Playfair Display',serif",fontSize:24,fontStyle:"italic",lineHeight:1.3,marginBottom:10}}>{r.title}</div>
              <div style={{display:"flex",gap:8,justifyContent:"center",flexWrap:"wrap"}}>
                <span style={{background:c.color+"25",color:c.color,borderRadius:20,fontSize:12,padding:"4px 12px",fontWeight:600}}>{c.emoji} {c.label}</span>
                {r.time&&<span style={{background:C.card,color:C.muted,borderRadius:20,fontSize:12,padding:"4px 12px"}}>⏱ {r.time}</span>}
                {r.serves&&<span style={{background:C.card,color:C.muted,borderRadius:20,fontSize:12,padding:"4px 12px"}}>👨‍👩‍👧‍👦 Serves {r.serves}</span>}
                {r.source&&<span style={{background:C.card,color:C.muted,borderRadius:20,fontSize:12,padding:"4px 12px"}}>📌 {r.source}</span>}
              </div>
            </div>
          </div>
          <div style={{padding:"14px 16px"}}>
            <DCard title="🧺 Ingredients" color={C.green}>
              {(r.ingredients||[]).map((ing,i)=><div key={i} style={{display:"flex",gap:8,marginBottom:7,alignItems:"flex-start"}}><span style={{color:C.green,fontSize:10,marginTop:5,flexShrink:0}}>●</span><span style={{fontSize:13.5,color:C.text,lineHeight:1.5}}>{ing}</span></div>)}
            </DCard>
            <DCard title="👩‍🍳 Steps" color={C.orange}>
              {(r.steps||[]).map((s,i)=><div key={i} style={{display:"flex",gap:10,marginBottom:10,alignItems:"flex-start"}}><span style={{background:C.orange,color:"#fff",borderRadius:"50%",width:22,height:22,display:"flex",alignItems:"center",justifyContent:"center",fontSize:11,fontWeight:700,flexShrink:0,marginTop:1}}>{i+1}</span><span style={{fontSize:13.5,color:C.text,lineHeight:1.6}}>{s}</span></div>)}
            </DCard>
            {r.notes&&<DCard title="💛 Mom's Notes" color={C.gold}><p style={{fontSize:13.5,color:C.text,lineHeight:1.6,margin:0}}>{r.notes}</p></DCard>}
          </div>
        </div>;
      })()}

      {/* ══ ADD/EDIT ══ */}
      {tab==="add"&&form&&<div>
        <div style={{background:`linear-gradient(135deg,#0a1f0a,${C.green}99)`,padding:"20px 20px 22px"}}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:10}}>
            <button onClick={()=>{setTab("home");setForm(null);}} style={{background:"#ffffff20",border:"none",borderRadius:10,padding:"7px 13px",color:"#fff",fontWeight:600,cursor:"pointer",fontSize:12}}>← Cancel</button>
            <button onClick={saveManual} style={{background:"#fff",border:"none",borderRadius:10,padding:"7px 18px",color:C.green,fontWeight:700,cursor:"pointer",fontSize:13}}>💾 Save</button>
          </div>
          <div style={{fontFamily:"'Playfair Display',serif",fontSize:22,fontStyle:"italic",color:"#fff"}}>{form.id&&recipes.find(r=>r.id===form.id)?"Edit Recipe ✏️":"Add Recipe ✏️"}</div>
        </div>
        <div style={{padding:16,display:"flex",flexDirection:"column",gap:10}}>
          <AField label="Recipe Name *"><input value={form.title} onChange={e=>ff("title",e.target.value)} placeholder="e.g. Pork Igado" style={DI}/></AField>
          <AField label="Category">
            <div style={{display:"flex",flexWrap:"wrap",gap:6}}>{CATS.filter(c=>c.id!=="all").map(c=><button key={c.id} onClick={()=>ff("category",c.id)} style={{border:"none",borderRadius:20,padding:"5px 12px",cursor:"pointer",fontWeight:600,fontSize:12,fontFamily:"'DM Sans',sans-serif",background:form.category===c.id?c.color:C.surface,color:form.category===c.id?"#fff":C.muted}}>{c.emoji} {c.label}</button>)}</div>
          </AField>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
            <AField label="Cook Time"><input value={form.time||""} onChange={e=>ff("time",e.target.value)} placeholder="45 mins" style={DI}/></AField>
            <AField label="Serves"><input value={form.serves||""} onChange={e=>ff("serves",e.target.value)} placeholder="6-8" style={DI}/></AField>
          </div>
          <AField label="Ingredients (one per line)"><textarea value={(form.ingredients||[""]).join("\n")} onChange={e=>ff("ingredients",e.target.value.split("\n"))} placeholder={"Chicken – 1 kg\nSoy sauce – ½ cup"} rows={5} style={{...DI,resize:"vertical",lineHeight:1.7}}/></AField>
          <AField label="Steps (one per line)"><textarea value={(form.steps||[""]).join("\n")} onChange={e=>ff("steps",e.target.value.split("\n"))} placeholder={"Brown the chicken\nAdd sauce ingredients"} rows={6} style={{...DI,resize:"vertical",lineHeight:1.7}}/></AField>
          <AField label="Mom's Notes 💛"><textarea value={form.notes||""} onChange={e=>ff("notes",e.target.value)} placeholder="Tips, memories, tweaks..." rows={3} style={{...DI,resize:"vertical",background:"#1a1500"}}/></AField>
          <button onClick={()=>ff("fave",!form.fave)} style={{background:form.fave?"#7f1d4430":C.card,border:`1.5px solid ${form.fave?C.red:C.border}`,borderRadius:12,padding:12,cursor:"pointer",display:"flex",alignItems:"center",gap:10,fontFamily:"'DM Sans',sans-serif"}}>
            <span style={{fontSize:22}}>{form.fave?"❤️":"🤍"}</span>
            <div style={{textAlign:"left"}}><div style={{fontWeight:700,fontSize:13,color:form.fave?C.red:C.text}}>{form.fave?"Added to Favorites!":"Add to Favorites"}</div><div style={{fontSize:11,color:C.muted}}>Mark if the family loves this</div></div>
          </button>
          <button onClick={saveManual} style={{width:"100%",background:`linear-gradient(135deg,${C.green},#15803D)`,border:"none",borderRadius:14,padding:15,color:"#fff",fontWeight:700,fontSize:15,cursor:"pointer",fontFamily:"'DM Sans',sans-serif"}}>💾 Save Recipe</button>
        </div>
      </div>}

      {/* ══ PLANNER ══ */}
      {tab==="planner"&&<div>
        <div style={{background:`linear-gradient(135deg,#1E1B4B,${C.purple}AA)`,padding:"22px 20px 24px"}}>
          <div style={{fontFamily:"'Playfair Display',serif",fontSize:24,fontStyle:"italic",color:"#fff",marginBottom:4}}>Weekly Meal Planner 📅</div>
          <div style={{fontSize:12.5,color:"#DDD6FE"}}>{planCount} meals planned · this week</div>
        </div>
        <div style={{display:"flex",overflowX:"auto",scrollbarWidth:"none",background:C.surface,borderBottom:`1px solid ${C.border}`}}>
          {DAYS.map(d=>{const f=SLOTS.filter(s=>plan[d][s]).length;return(
            <button key={d} onClick={()=>setPlanDay(d)} style={{flexShrink:0,border:"none",background:"transparent",borderBottom:`2px solid ${planDay===d?C.purple:"transparent"}`,padding:"10px 14px",cursor:"pointer",fontWeight:planDay===d?700:500,fontSize:12.5,color:planDay===d?C.purple:C.muted,fontFamily:"'DM Sans',sans-serif",display:"flex",flexDirection:"column",alignItems:"center",gap:2}}>
              {d.slice(0,3)}{f>0&&<span style={{background:C.purple,color:"#fff",borderRadius:10,fontSize:10,padding:"0 5px",fontWeight:700}}>{f}</span>}
            </button>
          );})}
        </div>
        <div style={{padding:"14px 16px"}}>
          <div style={{fontWeight:700,fontSize:15,color:C.text,marginBottom:12}}>{planDay}'s Meals</div>
          {SLOTS.map(slot=>{
            const recId=plan[planDay][slot];
            const rec=recId?recipes.find(r=>r.id===recId):null;
            return <div key={slot} style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:14,padding:"12px 14px",marginBottom:10}}>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:rec?8:0}}>
                <span style={{fontWeight:700,fontSize:13,color:C.text}}>{slot}</span>
                <div style={{display:"flex",gap:6}}>
                  {rec&&<button onClick={()=>{setPlan(p=>({...p,[planDay]:{...p[planDay],[slot]:null}}));toast_("Removed");}} style={{background:"#7f1d1d20",border:`1px solid ${C.red}30`,borderRadius:8,padding:"4px 9px",color:C.red,fontSize:11,cursor:"pointer",fontWeight:600}}>Remove</button>}
                  <button onClick={()=>setPickingSlot({day:planDay,slot})} style={{background:C.purple+"20",border:`1px solid ${C.purple}40`,borderRadius:8,padding:"4px 9px",color:C.purple,fontSize:11,cursor:"pointer",fontWeight:600}}>{rec?"Change":"+ Add"}</button>
                </div>
              </div>
              {rec?<div style={{display:"flex",gap:10,alignItems:"center",cursor:"pointer"}} onClick={()=>{setSelected(rec);setTab("detail");}}>
                <span style={{fontSize:26}}>{rec.emoji}</span>
                <div><div style={{fontWeight:600,fontSize:13.5,color:C.text}}>{rec.title}</div><div style={{fontSize:11,color:C.muted}}>⏱ {rec.time||"—"} · 👨‍👩‍👧‍👦 {rec.serves||"—"}</div></div>
              </div>:<div style={{fontSize:12.5,color:C.muted,fontStyle:"italic"}}>No meal planned yet</div>}
            </div>;
          })}
          {planCount>0&&<div style={{background:C.surface,border:`1px solid ${C.border}`,borderRadius:14,padding:"12px 14px",marginTop:4}}>
            <div style={{fontWeight:700,fontSize:13,color:C.gold,marginBottom:8}}>🛒 Ingredients Needed This Week</div>
            {Array.from(new Set(DAYS.flatMap(d=>SLOTS.flatMap(s=>{const r=recipes.find(x=>x.id===plan[d][s]);return r?(r.ingredients||[]):[];})))).slice(0,15).map((ing,i)=><div key={i} style={{fontSize:12.5,color:C.muted,marginBottom:4,display:"flex",gap:6}}><span style={{color:C.gold}}>●</span>{ing}</div>)}
          </div>}
        </div>
      </div>}

      {/* ══ RECIPE PICKER ══ */}
      {pickingSlot&&<div style={{position:"fixed",inset:0,background:"#000B",zIndex:200,display:"flex",alignItems:"flex-end"}}>
        <div style={{background:C.surface,borderRadius:"20px 20px 0 0",width:"100%",maxHeight:"70vh",overflow:"auto",padding:16}}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:12}}>
            <div style={{fontWeight:700,fontSize:15}}>Pick for {pickingSlot.day} {pickingSlot.slot}</div>
            <button onClick={()=>setPickingSlot(null)} style={{background:C.card,border:"none",borderRadius:10,padding:"6px 12px",color:C.text,cursor:"pointer"}}>✕</button>
          </div>
          {recipes.map(r=><button key={r.id} onClick={()=>{setPlan(p=>({...p,[pickingSlot.day]:{...p[pickingSlot.day],[pickingSlot.slot]:r.id}}));setPickingSlot(null);toast_(`${r.title} added! ✅`);}} style={{width:"100%",background:C.card,border:`1px solid ${C.border}`,borderRadius:12,padding:"11px 14px",cursor:"pointer",textAlign:"left",display:"flex",gap:10,alignItems:"center",marginBottom:8}}>
            <span style={{fontSize:26}}>{r.emoji}</span>
            <div><div style={{fontWeight:600,fontSize:13.5,color:C.text}}>{r.title}</div><div style={{fontSize:11,color:C.muted}}>{catOf(r.category).emoji} {catOf(r.category).label} · ⏱ {r.time||"—"}</div></div>
          </button>)}
        </div>
      </div>}

      {/* ══ BOTTOM NAV ══ */}
      {!pickingSlot&&(tab==="home"||tab==="planner")&&<div style={{position:"fixed",bottom:0,left:"50%",transform:"translateX(-50%)",width:"100%",maxWidth:480,background:C.surface,borderTop:`1px solid ${C.border}`,padding:"8px 20px 14px",display:"flex",justifyContent:"space-around",alignItems:"center",zIndex:100}}>
        <NBtn emoji="🏠" label="Recipes" active={tab==="home"} color={C.orange} onClick={()=>setTab("home")}/>
        <NBtn emoji="📅" label={`Plan${planCount>0?` (${planCount})`:""}`} active={tab==="planner"} color={C.purple} onClick={()=>setTab("planner")}/>
        <button onClick={()=>{setCaptureMode(null);setCaptureInput("");setVoiceTranscript("");setPhotoPreview(null);setPhotoB64(null);setTab("capture");}} style={{background:`linear-gradient(135deg,${C.orange},${C.orangeD})`,border:"none",borderRadius:"50%",width:54,height:54,display:"flex",alignItems:"center",justifyContent:"center",cursor:"pointer",boxShadow:`0 4px 16px ${C.orange}50`,marginTop:-18,fontSize:24}}>✨</button>
        <NBtn emoji="❤️" label={`Faves (${recipes.filter(r=>r.fave).length})`} active={false} color={C.red} onClick={()=>{setCat("all");setTab("home");}}/>
        <NBtn emoji="🔍" label="Search" active={false} color={C.sky} onClick={()=>{setSearch("");setTab("home");}}/>
      </div>}
    </div>
  );
}

/* ── HELPERS ── */
const DI={width:"100%",background:"#0D1117",border:"1.5px solid #30363D",borderRadius:10,padding:"10px 12px",fontSize:13,color:"#F0F6FC",fontFamily:"'DM Sans',sans-serif",outline:"none",boxSizing:"border-box"};
function DCard({title,color,children}){return <div style={{background:"#161B22",border:"1px solid #30363D",borderLeft:`3px solid ${color}`,borderRadius:14,padding:"14px 16px",marginBottom:12}}><div style={{fontWeight:700,fontSize:13,color,marginBottom:10}}>{title}</div>{children}</div>;}
function AField({label,children}){return <div style={{background:"#161B22",border:"1px solid #30363D",borderRadius:14,padding:"12px 14px"}}><div style={{fontWeight:700,fontSize:12,color:"#8B949E",marginBottom:7}}>{label}</div>{children}</div>;}
function NBtn({emoji,label,active,color,onClick}){return <button onClick={onClick} style={{background:"none",border:"none",cursor:"pointer",display:"flex",flexDirection:"column",alignItems:"center",gap:2}}><span style={{fontSize:20}}>{emoji}</span><span style={{fontSize:10,fontWeight:600,color:active?color:"#8B949E",fontFamily:"'DM Sans',sans-serif"}}>{label}</span></button>;}
function Chip({color,children}){return <span style={{background:color+"20",color,border:`1px solid ${color}40`,borderRadius:20,fontSize:11,padding:"2px 9px",fontWeight:600}}>{children}</span>;}
function Spinner(){return <span style={{display:"inline-block",width:14,height:14,border:"2px solid #ffffff50",borderTopColor:"#fff",borderRadius:"50%",animation:"spin .7s linear infinite"}}/>;}

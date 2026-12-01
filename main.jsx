import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { RecaptchaVerifier, signInWithPhoneNumber, signOut, onAuthStateChanged } from "firebase/auth";
import { httpsCallable } from "firebase/functions";
import { collection, getDocs, query, orderBy, limit, doc, getDoc } from "firebase/firestore";
import { auth, db, functions } from "./firebase";
import "./style.css";

const translations = {
 fa: {brand:"وام‌یار",sub:"سامانه مدیریت",login:"ورود مدیران",phone:"شماره موبایل با کد کشور",send:"ارسال رمز یک‌بارمصرف",code:"کد پیامک‌شده",verify:"تأیید و ورود",dashboard:"داشبورد",requests:"درخواست‌ها",admins:"مدیران زیرمجموعه",content:"مدیریت محتوا",reports:"گزارش‌ها",settings:"تنظیمات",logout:"خروج",welcome:"خوش آمدید",overview:"نمای کلی سامانه",users:"مدیران فعال",pending:"درخواست‌های اخیر",role:"سطح دسترسی",name:"نام مدیر",phone2:"موبایل",status:"وضعیت",actions:"عملیات",empty:"هنوز داده‌ای ثبت نشده است.",only:"این بخش برای مدیر اصلی یا مدیر دارای دسترسی مربوطه فعال است.",language:"English",super:"مدیر اصلی",admin:"مدیر",loading:"در حال بارگذاری…",error:"خطا",needConfig:"ابتدا تنظیمات Firebase را در src/firebase.js وارد کنید.",notAdmin:"این شماره در سامانه به‌عنوان مدیر ثبت نشده است."},
 en: {brand:"VAMYAR",sub:"Administration",login:"Admin sign in",phone:"Mobile number with country code",send:"Send one-time code",code:"SMS verification code",verify:"Verify and sign in",dashboard:"Dashboard",requests:"Requests",admins:"Sub-admins",content:"Content",reports:"Reports",settings:"Settings",logout:"Sign out",welcome:"Welcome",overview:"System overview",users:"Active admins",pending:"Recent requests",role:"Role",name:"Admin name",phone2:"Mobile",status:"Status",actions:"Actions",empty:"No records yet.",only:"This section requires the relevant permission.",language:"فارسی",super:"Super admin",admin:"Admin",loading:"Loading…",error:"Error",needConfig:"Configure Firebase in src/firebase.js first.",notAdmin:"This phone number is not registered as an administrator."}
};

function App(){
 const [lang,setLang]=useState("fa"), [user,setUser]=useState(null), [profile,setProfile]=useState(null);
 const [phone,setPhone]=useState("+98"), [otp,setOtp]=useState(""), [confirmation,setConfirmation]=useState(null);
 const [captcha,setCaptcha]=useState(null), [busy,setBusy]=useState(false), [err,setErr]=useState("");
 const [bootstrapSecret,setBootstrapSecret]=useState(""), [unregistered,setUnregistered]=useState(false);
 const [newAdmin,setNewAdmin]=useState({uid:"",phoneNumber:"",displayName:"",permissions:["requests.read"]});
 const [page,setPage]=useState("dashboard"), [admins,setAdmins]=useState([]), [requests,setRequests]=useState([]);
 const t=translations[lang], rtl=lang==="fa";
 useEffect(()=>onAuthStateChanged(auth, async u=>{setUser(u); if(u){try{const s=await getDoc(doc(db,"admins",u.uid)); if(s.exists() && s.data().active){setProfile(s.data());setUnregistered(false);}else{setProfile(null);setUnregistered(true);setErr("");}}catch(e){setErr(e.message);}}else setProfile(null);}),[]);
 useEffect(()=>{if(!user||!profile)return; loadData();},[user,profile]);
 async function loadData(){
  try{
   if(profile.role==="superadmin" || profile.permissions?.includes("admins.read")){
    const a=await getDocs(query(collection(db,"admins"),orderBy("createdAt","desc"),limit(100))); setAdmins(a.docs.map(x=>({id:x.id,...x.data()})));
   }
   if(profile.role==="superadmin" || profile.permissions?.includes("requests.read")){
    const r=await getDocs(query(collection(db,"requests"),orderBy("createdAt","desc"),limit(20))); setRequests(r.docs.map(x=>({id:x.id,...x.data()})));
   }
  }catch(e){setErr(e.message);}
 }
 async function sendCode(){
  setErr("");setBusy(true);
  try{
   if(!auth.app.options.apiKey || auth.app.options.apiKey==="YOUR_API_KEY") throw new Error(t.needConfig);
   const verifier=new RecaptchaVerifier(auth,"recaptcha-container",{size:"invisible",callback:()=>{}});
   setCaptcha(verifier);
   const c=await signInWithPhoneNumber(auth,phone,verifier);setConfirmation(c);
  }catch(e){setErr(e.message); if(captcha)captcha.clear();}
  finally{setBusy(false);}
 }
 async function verify(){
  setErr("");setBusy(true);
  try{await confirmation.confirm(otp);}catch(e){setErr(e.message);}finally{setBusy(false);}
 }
 async function logout(){await signOut(auth);setProfile(null);setUnregistered(false);setPage("dashboard");}
 async function bootstrap(){setBusy(true);setErr("");try{const fn=httpsCallable(functions,"bootstrapSuperAdmin");await fn({secret:bootstrapSecret,displayName:"مدیر اصلی"});const s=await getDoc(doc(db,"admins",auth.currentUser.uid));setProfile(s.data());setUnregistered(false);setBootstrapSecret("");}catch(e){setErr(e.message);}finally{setBusy(false);}}
 async function addAdmin(){setBusy(true);setErr("");try{const fn=httpsCallable(functions,"createSubAdmin");await fn(newAdmin);setNewAdmin({uid:"",phoneNumber:"",displayName:"",permissions:["requests.read"]});await loadData();}catch(e){setErr(e.message);}finally{setBusy(false);}}
 const allowed=(p)=>profile?.role==="superadmin"||profile?.permissions?.includes(p);
 const nav=[["dashboard",t.dashboard],["requests",t.requests],["admins",t.admins],["content",t.content],["reports",t.reports],["settings",t.settings]];
 if(!user || !profile) return <main className="login" dir={rtl?"rtl":"ltr"}><div className="login-card"><div className="brandmark">V</div><h1>{t.brand}</h1><p>{t.login}</p>{!confirmation?<><label>{t.phone}</label><input value={phone} onChange={e=>setPhone(e.target.value)} placeholder="+98912xxxxxxx" dir="ltr"/><div id="recaptcha-container"></div><button disabled={busy||phone.length<8} onClick={sendCode}>{busy?t.loading:t.send}</button></>:<><label>{t.code}</label><input value={otp} onChange={e=>setOtp(e.target.value)} placeholder="123456" dir="ltr" maxLength="6"/><button disabled={busy||otp.length<4} onClick={verify}>{busy?t.loading:t.verify}</button></>}{unregistered&&user&&<div className="setup"><b>راه‌اندازی اولیه مدیر اصلی</b><p>این بخش را فقط در اولین راه‌اندازی و با کلید محرمانه‌ای که در Firebase Functions ثبت کرده‌اید اجرا کنید.</p><input type="password" value={bootstrapSecret} onChange={e=>setBootstrapSecret(e.target.value)} placeholder="کلید راه‌اندازی محرمانه"/><button onClick={bootstrap} disabled={busy||!bootstrapSecret}>{busy?t.loading:"تعیین من به‌عنوان مدیر اصلی"}</button></div>}<small>ورود فقط برای شماره‌هایی مجاز است که مدیر اصلی از قبل ثبت کرده باشد.</small><button className="lang" onClick={()=>setLang(rtl?"en":"fa")}>{t.language}</button>{err&&<div className="error">{err}</div>}</div></main>;
 return <div className="app" dir={rtl?"rtl":"ltr"}>
  <aside className="sidebar"><div className="logo"><b>V</b><span>{t.brand}<small>{t.sub}</small></span></div><div className="nav">{nav.map(([id,label])=><button key={id} className={page===id?"active":""} onClick={()=>setPage(id)}>{label}</button>)}</div><div className="side-bottom"><button onClick={()=>setLang(rtl?"en":"fa")}>{t.language}</button><button onClick={logout}>{t.logout}</button></div></aside>
  <section className="main"><header><div><h2>{t[page]}</h2><p>{t.welcome}، {profile.displayName||user.phoneNumber}</p></div><span className="role">{profile.role==="superadmin"?t.super:t.admin}</span></header>
   {page==="dashboard"&&<><h3>{t.overview}</h3><div className="stats"><article><small>{t.users}</small><strong>{admins.length}</strong></article><article><small>{t.pending}</small><strong>{requests.length}</strong></article><article><small>{t.role}</small><strong>{profile.role==="superadmin"?t.super:t.admin}</strong></article></div><section className="panel"><h3>{t.pending}</h3>{requests.length?requests.slice(0,8).map(r=><div className="item" key={r.id}>{r.title||r.name||r.id}<span>{r.status||"—"}</span></div>):<p className="muted">{t.empty}</p>}</section></>}
   {page==="admins"&&(allowed("admins.read")?<section className="panel"><div className="panel-head"><h3>{t.admins}</h3>{profile.role==="superadmin"&&<button onClick={()=>alert("ایجاد مدیر از طریق تابع امن سرور انجام می‌شود. مستندات README را ببینید.")}>+ افزودن مدیر</button>}</div>{profile.role==="superadmin"&&<div className="add-admin"><h4>افزودن مدیر زیرمجموعه</h4><p className="muted">مدیر جدید باید حداقل یک‌بار با شماره خود وارد سامانه شده باشد تا UID او در Firebase Authentication ساخته شود.</p><input placeholder="UID کاربر از Firebase Authentication" value={newAdmin.uid} onChange={e=>setNewAdmin({...newAdmin,uid:e.target.value})}/><input placeholder="شماره موبایل با کد کشور" dir="ltr" value={newAdmin.phoneNumber} onChange={e=>setNewAdmin({...newAdmin,phoneNumber:e.target.value})}/><input placeholder="نام مدیر" value={newAdmin.displayName} onChange={e=>setNewAdmin({...newAdmin,displayName:e.target.value})}/><div className="checks">{[["requests.read","مشاهده درخواست‌ها"],["requests.update","ویرایش درخواست‌ها"],["admins.read","مشاهده مدیران"],["content.write","مدیریت محتوا"],["reports.read","مشاهده گزارش‌ها"]].map(([v,l])=><label key={v}><input type="checkbox" checked={newAdmin.permissions.includes(v)} onChange={e=>setNewAdmin({...newAdmin,permissions:e.target.checked?[...newAdmin.permissions,v]:newAdmin.permissions.filter(x=>x!==v)})}/>{l}</label>)}</div><button onClick={addAdmin} disabled={busy||!newAdmin.uid||!newAdmin.phoneNumber||!newAdmin.displayName}>ثبت مدیر</button></div>}{admins.length?admins.map(a=><div className="item" key={a.id}><span>{a.displayName||"—"} · {a.phoneNumber||"—"}</span><span>{a.role} · {a.active?"فعال":"غیرفعال"}</span></div>):<p className="muted">{t.empty}</p>}</section>:<p>{t.only}</p>)}
   {page==="requests"&&(allowed("requests.read")?<section className="panel">{requests.length?requests.map(r=><div className="item" key={r.id}>{r.title||r.name||r.id}<span>{r.status||"—"}</span></div>):<p className="muted">{t.empty}</p>}</section>:<p>{t.only}</p>)}
   {["content","reports","settings"].includes(page)&&<section className="panel"><h3>{t[page]}</h3><p className="muted">این ماژول در نسخه پایه آماده اتصال است. برای جلوگیری از نمایش داده ساختگی، تا زمان تعریف ساختار و دسترسی‌ها خالی نگه داشته شده است.</p></section>}
   <footer>وام‌یار · نسخه پایه پنل مدیریت · {new Date().getFullYear()}</footer>
  </section>
 </div>
}
createRoot(document.getElementById("root")).render(<App/>);
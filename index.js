const {onCall, HttpsError} = require("firebase-functions/v2/https");
const {defineSecret} = require("firebase-functions/params");
const admin = require("firebase-admin");
admin.initializeApp();
const BOOTSTRAP_SECRET = defineSecret("BOOTSTRAP_SECRET");
const db = admin.firestore();

exports.bootstrapSuperAdmin = onCall({secrets:[BOOTSTRAP_SECRET]}, async (req) => {
  if (!req.auth) throw new HttpsError("unauthenticated","ابتدا با شماره موبایل وارد شوید.");
  const secret = req.data?.secret;
  if (!secret || secret !== BOOTSTRAP_SECRET.value()) throw new HttpsError("permission-denied","کلید راه‌اندازی معتبر نیست.");
  const admins = await db.collection("admins").where("role","==","superadmin").limit(1).get();
  if (!admins.empty && admins.docs[0].id !== req.auth.uid) throw new HttpsError("already-exists","مدیر اصلی قبلاً تعیین شده است.");
  await db.collection("admins").doc(req.auth.uid).set({
    uid:req.auth.uid, phoneNumber:req.auth.token.phone_number || "",
    displayName:req.data?.displayName || "مدیر اصلی", role:"superadmin",
    permissions:["admins.read","requests.read","requests.update","content.write","reports.read"],
    active:true, createdAt:admin.firestore.FieldValue.serverTimestamp()
  },{merge:true});
  return {ok:true};
});

exports.createSubAdmin = onCall(async (req) => {
  if (!req.auth) throw new HttpsError("unauthenticated","ورود لازم است.");
  const caller = await db.collection("admins").doc(req.auth.uid).get();
  if (!caller.exists || caller.data().role !== "superadmin" || !caller.data().active)
    throw new HttpsError("permission-denied","فقط مدیر اصلی مجاز است.");
  const uid = String(req.data?.uid || "");
  const phoneNumber = String(req.data?.phoneNumber || "");
  const displayName = String(req.data?.displayName || "");
  const permissions = Array.isArray(req.data?.permissions) ? req.data.permissions.filter(p=>["admins.read","requests.read","requests.update","content.write","reports.read"].includes(p)) : [];
  if (!uid || !phoneNumber || !displayName) throw new HttpsError("invalid-argument","uid، شماره موبایل و نام الزامی است.");
  await db.collection("admins").doc(uid).set({uid,phoneNumber,displayName,role:"admin",permissions,active:true,createdAt:admin.firestore.FieldValue.serverTimestamp()});
  return {ok:true};
});

exports.setAdminStatus = onCall(async (req) => {
  if (!req.auth) throw new HttpsError("unauthenticated","ورود لازم است.");
  const caller = await db.collection("admins").doc(req.auth.uid).get();
  if (!caller.exists || caller.data().role !== "superadmin" || !caller.data().active)
    throw new HttpsError("permission-denied","فقط مدیر اصلی مجاز است.");
  const uid=String(req.data?.uid||"");
  if (!uid || uid===req.auth.uid) throw new HttpsError("invalid-argument","شناسه مدیر نامعتبر است.");
  const target=await db.collection("admins").doc(uid).get();
  if(!target.exists || target.data().role==="superadmin") throw new HttpsError("not-found","مدیر موردنظر پیدا نشد.");
  await target.ref.update({active:!!req.data.active});
  return {ok:true};
});
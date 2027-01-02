import { useEffect, useMemo, useState, type FormEvent } from "react";
import { ArrowLeft, BookHeart, Check, Copy, ExternalLink, Gift, GraduationCap, ImagePlus, LogIn, LogOut, Plus, QrCode, Share2, Trash2 } from "lucide-react";
import { isSupabaseConfigured, supabase, uploadPublicFile } from "./lib/supabase";
import type { Card, Theme, Wish } from "./types";

const themes: { id: Theme; name: string; sample: string }[] = [
  { id: "black-gold", name: "ดำทองหรูหรา", sample: "Black Gold" },
  { id: "white-gold", name: "ขาวทองเรียบหรู", sample: "White Gold" },
  { id: "pastel", name: "พาสเทลสดใส", sample: "Pastel" },
  { id: "modern-blue", name: "น้ำเงินโมเดิร์น", sample: "Modern Blue" },
  { id: "floral", name: "ดอกไม้ละมุน", sample: "Floral" },
  { id: "classic", name: "คลาสสิกบัณฑิต", sample: "Classic" }
];

function slugify() { return `${Math.random().toString(36).slice(2, 7)}${Date.now().toString(36).slice(-4)}`; }
function formatDate(value: string) { return new Date(value).toLocaleDateString("th-TH", { dateStyle: "long" }); }
const giftOptions = [
  { id: "bouquet", name: "ช่อดอกไม้", emoji: "💐", detail: "ส่งดอกไม้แทนคำยินดี" },
  { id: "garland", name: "พวงมาลัย", emoji: "🌼", detail: "มอบความรักและความเคารพ" },
  { id: "teddy", name: "ตุ๊กตา", emoji: "🧸", detail: "ของขวัญน่ารักแทนใจ" },
  { id: "gift-box", name: "กล่องของขวัญ", emoji: "🎁", detail: "เซอร์ไพรส์ชิ้นพิเศษ" },
  { id: "other", name: "ของขวัญอื่น ๆ", emoji: "✨", detail: "ส่งความยินดีในแบบของคุณ" }
];
function giftName(value: string | null | undefined) {
  return giftOptions.find(item => item.id === value)?.name || "ของขวัญและคำอวยพร";
}

export default function App() {
  const [session, setSession] = useState<any>(null);
  const [cards, setCards] = useState<Card[]>([]);
  const [active, setActive] = useState<Card | null>(null);
  const [showEditor, setShowEditor] = useState(false);
  const [wishes, setWishes] = useState<Wish[]>([]);
  const [publicCard, setPublicCard] = useState<Card | null>(null);
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState("");
  const [authMode, setAuthMode] = useState<"login" | "signup">("signup");

  const slug = useMemo(() => new URLSearchParams(window.location.search).get("card"), []);
  const configured = isSupabaseConfigured && !!supabase;

  useEffect(() => {
    if (!configured || !supabase) return;
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_event, next) => setSession(next));
    return () => data.subscription.unsubscribe();
  }, [configured]);

  useEffect(() => {
    if (!configured || !supabase || !slug) return;
    supabase.from("cards").select("*").eq("slug", slug).eq("is_published", true).maybeSingle()
      .then(({ data, error }) => {
        if (error) setNotice(error.message);
        setPublicCard(data as Card | null);
        if (data) loadWishes(data.id, true);
      });
  }, [configured, slug]);

  useEffect(() => {
    if (configured && session?.user && !slug) loadCards();
  }, [configured, session, slug]);

  async function loadCards() {
    if (!supabase) return;
    setLoading(true);
    const { data, error } = await supabase.from("cards").select("*").order("created_at", { ascending: false });
    if (error) setNotice(error.message); else setCards((data || []) as Card[]);
    setLoading(false);
  }
  async function loadWishes(cardId: string, isPublic = false) {
    if (!supabase) return;
    let query = supabase.from("wishes").select("*").eq("card_id", cardId).order("created_at", { ascending: false });
    const { data, error } = await query;
    if (error && !isPublic) setNotice(error.message);
    setWishes((data || []) as Wish[]);
  }

  async function authenticate(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); if (!supabase) return;
    const form = new FormData(e.currentTarget);
    const email = String(form.get("email")); const password = String(form.get("password"));
    setLoading(true);
    const result = authMode === "signup"
      ? await supabase.auth.signUp({ email, password })
      : await supabase.auth.signInWithPassword({ email, password });
    setNotice(result.error?.message || (authMode === "signup" ? "สมัครสมาชิกแล้ว หากระบบขอให้ยืนยันอีเมล กรุณาตรวจกล่องจดหมาย" : "เข้าสู่ระบบสำเร็จ"));
    setLoading(false);
  }

 async function loginWithLine() {
    if (!supabase) return;
    setLoading(true);
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "custom:line",
      options: { redirectTo: window.location.origin }
    });
    
async function loginWithLine() {
  if (!supabase) return;

  setLoading(true);
  setNotice("");

  try {
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: "custom:line",
      options: {
        redirectTo: window.location.origin,
        skipBrowserRedirect: true
      }
    });

    if (error) throw error;

    if (data?.url) {
      window.location.assign(data.url);
    } else {
      throw new Error("Supabase ไม่ได้ส่ง URL สำหรับเข้าสู่ระบบ LINE กลับมา");
    }
  } catch (err: any) {
    setNotice(`เข้าสู่ระบบด้วย LINE ไม่สำเร็จ: ${err.message}`);
    setLoading(false);
  }
}


  async function saveCard(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); if (!supabase || !session?.user) return;
    const form = new FormData(e.currentTarget);
    setLoading(true); setNotice("");
    try {
      const photo = form.get("photo") as File;
      const qr = form.get("qr") as File;
      const photo_url = photo?.size ? await uploadPublicFile(photo, session.user.id) : active?.photo_url || null;
      const qr_url = qr?.size ? await uploadPublicFile(qr, session.user.id) : active?.qr_url || null;
      const payload = {
        owner_id: session.user.id, graduate_name: String(form.get("graduate_name")).trim(),
        university: String(form.get("university") || "").trim() || null,
        faculty: String(form.get("faculty") || "").trim() || null,
        ceremony_date: String(form.get("ceremony_date") || "") || null,
        message: String(form.get("message") || "").trim() || null,
        theme: String(form.get("theme")) as Theme, photo_url, qr_url,
        slug: active?.slug || slugify(), is_published: form.get("is_published") === "on"
      };
      const result = active
        ? await supabase.from("cards").update(payload).eq("id", active.id).select().single()
        : await supabase.from("cards").insert(payload).select().single();
      if (result.error) throw result.error;
      setActive(null); setShowEditor(false); await loadCards(); setNotice("บันทึกการ์ดเรียบร้อยแล้ว");
    } catch (err: any) { setNotice(err.message || "บันทึกไม่สำเร็จ"); }
    setLoading(false);
  }

  async function deleteCard(card: Card) {
    if (!supabase || !confirm(`ลบการ์ดของ ${card.graduate_name} ใช่หรือไม่?`)) return;
    const { error } = await supabase.from("cards").delete().eq("id", card.id);
    setNotice(error?.message || "ลบการ์ดแล้ว"); loadCards();
  }

  async function submitWish(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); if (!supabase || !publicCard) return;
    const form = new FormData(e.currentTarget);
    const name = String(form.get("sender_name")).trim();
    const message = String(form.get("message")).trim();
    if (!name || !message) return;
    const amountText = String(form.get("intended_amount") || "").trim();
    const amount = amountText ? Number(amountText) : null;
    if (amount !== null && (!Number.isFinite(amount) || amount < 0)) { setNotice("กรุณาระบุจำนวนเงินให้ถูกต้อง"); return; }
    setLoading(true);
    const { error } = await supabase.from("wishes").insert({
      card_id: publicCard.id, sender_name: name, message, intended_amount: amount, gift_type: String(form.get("gift_type") || "bouquet")
    });
    setNotice(error ? error.message : "ส่งของขวัญและคำอวยพรเรียบร้อยแล้ว ขอบคุณครับ");
    if (!error) { (e.target as HTMLFormElement).reset(); loadWishes(publicCard.id, true); }
    setLoading(false);
  }

  async function deleteWish(wish: Wish) {
    if (!supabase || !confirm("ลบคำอวยพรนี้หรือไม่?")) return;
    const { error } = await supabase.from("wishes").delete().eq("id", wish.id);
    setNotice(error?.message || "ลบคำอวยพรแล้ว");
    if (active) loadWishes(active.id);
  }

  async function publish(card: Card) {
    if (!supabase) return;
    const { error } = await supabase.from("cards").update({ is_published: !card.is_published }).eq("id", card.id);
    setNotice(error?.message || "อัปเดตสถานะแล้ว"); loadCards();
  }

  async function copyLink(card: Card) {
    const url = `${window.location.origin}${window.location.pathname}?card=${card.slug}`;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
      } else {
        const field = document.createElement("textarea");
        field.value = url;
        field.style.position = "fixed";
        field.style.opacity = "0";
        document.body.appendChild(field);
        field.select();
        const copied = document.execCommand("copy");
        document.body.removeChild(field);
        if (!copied) throw new Error("ไม่สามารถคัดลอกลิงก์ได้");
      }
      setNotice("คัดลอกลิงก์การ์ดแล้ว");
    } catch {
      setNotice("คัดลอกไม่ได้ กรุณาเปิดการ์ดแล้วคัดลอก URL จากแถบที่อยู่");
    }
  }

  if (slug) return <PublicPage card={publicCard} wishes={wishes} loading={!publicCard && !notice} notice={notice} onWish={submitWish} busy={loading} />;

  return <main className="app-shell">
    <header className="topbar">
      <a className="brand" href="#"><span className="brand-icon"><GraduationCap /></span><span>MyGraduation <b>Card</b></span></a>
      {session && <div className="topbar-actions"><button className="ghost small" onClick={() => { setShowEditor(false); setActive(null); document.getElementById("dashboard-list")?.scrollIntoView({ behavior: "smooth" }); }}><GraduationCap size={16}/> การ์ดของฉัน</button><button className="ghost small" onClick={() => supabase?.auth.signOut()}><LogOut size={16}/> ออกจากระบบ</button></div>}
    </header>
    <section className="hero">
      <div className="hero-copy">
        <span className="eyebrow">CELEBRATE EVERY ACHIEVEMENT</span>
        <h1>ส่งต่อความยินดี<br/><em>ในวันที่แสนพิเศษ</em></h1>
        <p>สร้างการ์ดรับปริญญาออนไลน์ พร้อม QR Code รับของขวัญ และสมุดอวยพรที่เก็บทุกความทรงจำ</p>
      </div>
      <div className="hero-art"><div className="art-ring"/><div className="cap">🎓</div><div className="art-caption">A NEW CHAPTER BEGINS</div></div>
    </section>

    {!configured ? <section className="setup-panel">
      <div className="setup-icon"><QrCode/></div><h2>เตรียมเชื่อมต่อ Supabase</h2>
      <p>โปรเจกต์พร้อมสำหรับตั้งค่าแล้ว แต่ยังไม่ได้ใส่ URL และ Anon/Publishable Key ของ Supabase</p>
      <ol><li>สร้างโปรเจกต์ Supabase</li><li>รันไฟล์ <code>supabase/schema.sql</code> ใน SQL Editor</li><li>คัดลอก <code>.env.example</code> เป็น <code>.env</code> แล้วใส่ค่าของโปรเจกต์</li></ol>
      <p className="muted">อย่าใส่ Service Role Key ในเว็บหรือส่งให้ผู้อื่น</p>
    </section> : !session ? <section className="auth-card">
      <div className="section-kicker">MEMBER AREA</div><h2>{authMode === "signup" ? "สร้างบัญชีของคุณ" : "ยินดีต้อนรับกลับ"}</h2>
      <p>เข้าสู่ระบบเพื่อจัดการการ์ดและสมุดอวยพรของคุณ</p>
      <form onSubmit={authenticate} className="form-stack">
        <label>อีเมล<input type="email" name="email" placeholder="you@example.com" required/></label>
        <label>รหัสผ่าน<input type="password" name="password" placeholder="อย่างน้อย 6 ตัวอักษร" minLength={6} required/></label>
        <button className="primary" disabled={loading}>{loading ? "กำลังดำเนินการ..." : authMode === "signup" ? "สมัครสมาชิก" : "เข้าสู่ระบบ"} <LogIn size={17}/></button>
      </form>
      <div className="auth-divider"><span>หรือ</span></div>
      <button type="button" className="line-login-button" onClick={loginWithLine} disabled={loading}>
        <span className="line-login-mark">LINE</span>
        {loading ? "กำลังเชื่อมต่อ..." : "เข้าสู่ระบบด้วย LINE"}
      </button>
      <button className="text-button" onClick={() => setAuthMode(authMode === "signup" ? "login" : "signup")}>{authMode === "signup" ? "มีบัญชีแล้ว? เข้าสู่ระบบ" : "ยังไม่มีบัญชี? สมัครสมาชิก"}</button>
    </section> : <section className="dashboard">
      <div id="dashboard-list" className="section-heading"><div><div className="section-kicker">YOUR COLLECTION</div><h2>การ์ดของฉัน</h2><p>สร้างการ์ดได้หลายใบ และจัดการแต่ละงานได้ในที่เดียว</p></div>
        <button className="primary" onClick={() => { setActive(null); setShowEditor(true); setNotice(""); setTimeout(() => document.getElementById("editor")?.scrollIntoView({ behavior: "smooth" }), 0); }}><Plus size={18}/> สร้างการ์ดใหม่</button>
      </div>
      {notice && <div className="notice">{notice}<button onClick={() => setNotice("")}>×</button></div>}
      {loading && <p>กำลังโหลด...</p>}
      <div className="card-grid">{cards.map(card => <article className={`mini-card theme-${card.theme}`} key={card.id}>
        <div className="mini-card-cover">{card.photo_url ? <img src={card.photo_url} alt=""/> : <span>🎓</span>}<span className="status">{card.is_published ? "เผยแพร่แล้ว" : "ฉบับร่าง"}</span></div>
        <div className="mini-card-body"><h3>{card.graduate_name}</h3><p>{card.university || "ยังไม่ได้ระบุมหาวิทยาลัย"}</p>
          <div className="mini-actions"><button className="ghost" onClick={() => { setActive(card); setShowEditor(true); loadWishes(card.id); setTimeout(() => document.getElementById("editor")?.scrollIntoView({ behavior: "smooth" }), 0); }}>แก้ไข</button>
          <button className="ghost" onClick={() => publish(card)}>{card.is_published ? "ซ่อน" : "เผยแพร่"}</button>
          
          <button className="icon-button danger" title="ลบ" onClick={() => deleteCard(card)}><Trash2 size={16}/></button></div>
          {card.is_published && <a className="public-link" href={`?card=${card.slug}`}>เปิดการ์ด <ExternalLink size={14}/></a>}
          <button type="button" className="copy-link-button" onClick={() => copyLink(card)}><Copy size={18}/> คัดลอกลิงก์การ์ดนี้</button>
        </div>
      </article>)}</div>
      {cards.length === 0 && !loading && <div className="empty-state"><Gift size={32}/><h3>ยังไม่มีการ์ด</h3><p>เริ่มสร้างการ์ดใบแรกของคุณได้เลย</p></div>}
      {showEditor && <div id="editor" className="editor-panel">
        <div className="section-kicker">{active ? "EDIT CARD" : "CREATE NEW CARD"}</div><h2>{active ? "แก้ไขการ์ด" : "สร้างการ์ดใหม่"}</h2>
        <form onSubmit={saveCard} className="editor-grid">
          <label>ชื่อบัณฑิต *<input name="graduate_name" defaultValue={active?.graduate_name || ""} placeholder="ชื่อ-นามสกุล" required/></label>
          <label>มหาวิทยาลัย<input name="university" defaultValue={active?.university || ""} placeholder="ชื่อมหาวิทยาลัย"/></label>
          <label>คณะ / สาขา<input name="faculty" defaultValue={active?.faculty || ""} placeholder="คณะหรือสาขาวิชา"/></label>
          <label>วันที่รับปริญญา<input type="date" name="ceremony_date" defaultValue={active?.ceremony_date || ""}/></label>
          <label className="full">ข้อความแสดงความยินดี<textarea name="message" defaultValue={active?.message || "ขอแสดงความยินดีกับความสำเร็จอีกก้าวหนึ่ง ขอให้อนาคตเต็มไปด้วยโอกาสและความสุข"} rows={3}/></label>
          <label className="full">เลือกธีมการ์ด<select name="theme" defaultValue={active?.theme || "black-gold"}>{themes.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}</select></label>
          <label>รูปบัณฑิต (JPG/PNG/WEBP)<input type="file" name="photo" accept="image/png,image/jpeg,image/webp"/>{active?.photo_url && <small>มีรูปเดิมอยู่แล้ว หากไม่เลือกไฟล์ใหม่จะใช้รูปเดิม</small>}</label>
          <label>QR Code รับเงิน<input type="file" name="qr" accept="image/png,image/jpeg,image/webp"/>{active?.qr_url && <small>มี QR เดิมอยู่แล้ว หากไม่เลือกไฟล์ใหม่จะใช้ QR เดิม</small>}</label>
          <label className="publish-check"><input type="checkbox" name="is_published" defaultChecked={active?.is_published || false}/> เผยแพร่การ์ดให้คนทั่วไปเข้าชมได้</label>
          <div className="full form-actions"><button className="primary" disabled={loading}>{loading ? "กำลังบันทึก..." : "บันทึกการ์ด"} <Check size={17}/></button>{active && <button type="button" className="ghost" onClick={() => setActive(null)}>ยกเลิกแก้ไข</button>}</div>
        </form>
      </div>}
      {active && <div className="editor-panel">
        <div className="section-heading"><div><div className="section-kicker">GUESTBOOK</div><h2>สมุดอวยพรของ {active.graduate_name}</h2></div><span className="count-pill">{wishes.length} ข้อความ</span></div>
        {wishes.length ? wishes.map(w => <div className="wish-row" key={w.id}><div className="owner-gift-content"><span className="owner-gift-art">{giftOptions.find(g => g.id === w.gift_type)?.emoji || "🎁"}</span><div><b>{w.sender_name}</b><p>{w.message}</p><small>{giftName(w.gift_type)} · {new Date(w.created_at).toLocaleString("th-TH")}{w.intended_amount !== null ? ` · ระบุเงินที่ตั้งใจมอบ ${w.intended_amount.toLocaleString("th-TH")} บาท` : ""}</small></div></div><button className="icon-button danger" onClick={() => deleteWish(w)}><Trash2 size={16}/></button></div>) : <p className="muted">ยังไม่มีคำอวยพร</p>}
      </div>}
    </section>}
    {notice && !session && <div className="notice global-notice">{notice}</div>}
    <footer>MyGraduation Card · เก็บทุกคำยินดีไว้ในความทรงจำ</footer>
  </main>;
}

function PublicPage({ card, wishes, loading, notice, onWish, busy }: {
  card: Card | null; wishes: Wish[]; loading: boolean; notice: string;
  onWish: (e: FormEvent<HTMLFormElement>) => void; busy: boolean;
}) {
  if (loading) return <main className="public-loading">กำลังเปิดการ์ด...</main>;
  if (!card) return <main className="public-loading"><h2>ไม่พบการ์ดนี้</h2><p>ลิงก์อาจไม่ถูกต้อง หรือเจ้าของการ์ดยังไม่ได้เผยแพร่</p><a href="/">กลับหน้าแรก</a></main>;
  return <main className={`public-page theme-${card.theme}`}>
    <nav className="public-nav"><a className="brand" href="/"><span className="brand-icon"><GraduationCap/></span>MyGraduation <b>Card</b></a><button className="ghost small" onClick={() => navigator.clipboard.writeText(window.location.href)}><Share2 size={16}/> แชร์การ์ด</button></nav>
    <section className="graduation-card">
      <div className="graduate-photo">{card.photo_url ? <img src={card.photo_url} alt="ภาพบัณฑิต"/> : <span>🎓</span>}</div>
      {card.qr_url && <div className="qr-panel"><h3><Gift size={17}/> ร่วมมอบของขวัญแสดงความยินดี</h3><img src={card.qr_url} alt="QR Code สำหรับรับเงิน"/><p>สแกน QR Code เพื่อโอนของขวัญ</p><small>กรุณาตรวจสอบชื่อบัญชีก่อนยืนยันการโอน</small></div>}
    </section>
    <section className="guestbook-section">
      <div className="section-kicker">SEND A GIFT & YOUR WISH</div><h2><Gift/> เลือกของขวัญและเขียนคำอวยพร</h2>
      <p className="gift-intro">เลือกของขวัญที่อยากมอบให้ {card.graduate_name} ทุกชิ้นสามารถแนบคำอวยพร และเลือกสแกน QR เพื่อมอบเงินได้ตามสะดวก</p>
      <form className="wish-form" onSubmit={onWish}>
        <fieldset className="gift-picker"><legend>เลือกของขวัญ</legend><div className="gift-options">{giftOptions.map((gift, index) => <label className="gift-option" key={gift.id}><input type="radio" name="gift_type" value={gift.id} defaultChecked={index === 0}/><span className="gift-emoji">{gift.emoji}</span><b>{gift.name}</b><small>{gift.detail}</small></label>)}</div></fieldset>
        <label>ชื่อผู้ส่ง<input name="sender_name" placeholder="ชื่อของคุณ" maxLength={80} required/></label>
        <label>ข้อความอวยพร<textarea name="message" rows={4} placeholder="เขียนคำอวยพรดี ๆ ที่อยากส่งให้บัณฑิต..." maxLength={1000} required/></label>
        <label>จำนวนเงินที่ต้องการมอบ (บาท) · ไม่บังคับ<input name="intended_amount" type="number" min="0" step="1" placeholder="เช่น 500"/></label>
        {card.qr_url ? <div className="gift-payment-note"><b>💝 ต้องการมอบเงินด้วยไหม?</b><p>สแกน QR รับเงินของบัณฑิตด้านบนได้เลย จากนั้นกลับมากดส่งของขวัญและคำอวยพร</p><small>ระบบบันทึกของขวัญและคำอวยพรเท่านั้น ไม่ได้ตรวจสอบการโอนเงินจริง</small></div> : <div className="gift-payment-note"><b>💝 การมอบเงิน</b><p>เจ้าของการ์ดยังไม่ได้เพิ่ม QR รับเงิน สามารถส่งของขวัญพร้อมคำอวยพรได้ตามปกติ</p></div>}
        <button className="primary" disabled={busy}>{busy ? "กำลังส่ง..." : "ส่งของขวัญและคำอวยพร"} <Gift size={17}/></button>
      </form>
      {notice && <div className="notice">{notice}</div>}
      <div className="wishes-list"><h3>โต๊ะของขวัญและคำอวยพร <span>{wishes.length}</span></h3>
        {wishes.length ? wishes.map(w => <article className="wish-card" key={w.id}><div className="wish-gift-visual"><span>{giftOptions.find(g => g.id === w.gift_type)?.emoji || "🎁"}</span><small>{giftName(w.gift_type)}</small></div><div className="wish-card-message"><b>{w.sender_name}</b><p>{w.message}</p><small>{new Date(w.created_at).toLocaleDateString("th-TH")}</small></div></article>) : <p className="muted">ยังไม่มีของขวัญ มาเป็นคนแรกกันนะ</p>}
      </div>
    </section>
    <footer>Made with ♥ · MyGraduation Card</footer>
  </main>;
}

import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, Navigate, Route, Routes, useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowUpRight,
  Check,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  Package,
  Plus,
  Search,
  ShieldCheck,
  ShoppingBag,
  Store,
  UserRound,
  X,
} from 'lucide-react';
import { supabase, isSupabaseConfigured } from './lib/supabase';
import type {
  CartItem,
  CategoryRow,
  DealerApplicationRow,
  DealerRow,
  OrderRow,
  OrderStatus,
  Product,
  Profile,
} from './types';

const money = (n: number) => `KES ${Number(n || 0).toLocaleString('en-KE')}`;

const SAMPLE_PRODUCTS: Product[] = [
  {
    id: 'sample-1',
    name: 'Toyota Prado 150 Front Brake Pads',
    part_number: '04465-60310',
    condition: 'New OEM',
    quality: 'Genuine Toyota',
    price: 9800,
    fits: 'Land Cruiser Prado 150 (2009–2023)',
    dealer_id: 'sample-dealer-1',
    dealer_name: 'Riftline Auto Spares',
    town: 'Nairobi',
    payment_instructions: 'Pay dealer directly via M-Pesa Buy Goods (confirm with shop before dispatch).',
    category_name: 'Braking',
    quantity_available: 12,
    is_active: true,
  },
  {
    id: 'sample-2',
    name: '12V 140A Alternator Assembly',
    part_number: '27060-28300',
    condition: 'Foreign Used',
    quality: 'Ex-Japan Tested',
    price: 14500,
    fits: 'Harrier / RAV4 / Vanguard',
    dealer_id: 'sample-dealer-1',
    dealer_name: 'Riftline Auto Spares',
    town: 'Nairobi',
    payment_instructions: 'Direct seller settlement on collection or verified M-Pesa.',
    category_name: 'Electrical',
    quantity_available: 6,
    is_active: true,
  },
  {
    id: 'sample-3',
    name: 'In-Tank Electric Fuel Pump Kit',
    part_number: '23221-21140',
    condition: 'New',
    quality: 'Aftermarket OEM-spec',
    price: 6200,
    fits: 'Fielder / Axio / Premio',
    dealer_id: 'sample-dealer-2',
    dealer_name: 'Coastline Motors',
    town: 'Mombasa',
    payment_instructions: 'Direct seller settlement; AUTO;KENYA does not hold product funds.',
    category_name: 'Fuel system',
    quantity_available: 18,
    is_active: true,
  },
];

function useSession() {
  const [user, setUser] = useState<any>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [dealer, setDealer] = useState<DealerRow | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const client = supabase;
    if (!client) {
      setLoading(false);
      return;
    }
    let alive = true;

    const loadAccount = async (uid: string | null) => {
      if (!uid) {
        if (alive) {
          setProfile(null);
          setDealer(null);
        }
        return;
      }
      const { data: p } = await client
        .from('profiles')
        .select('id,full_name,phone,role')
        .eq('id', uid)
        .maybeSingle();
      if (!alive) return;
      const prof = (p as Profile | null) ?? null;
      setProfile(prof);

      if (prof?.role === 'dealer') {
        const { data: d } = await client
          .from('dealers')
          .select('*')
          .eq('user_id', uid)
          .maybeSingle();
        if (alive) setDealer((d as DealerRow | null) ?? null);
      } else if (alive) {
        setDealer(null);
      }
    };

    client.auth.getSession().then(async ({ data }) => {
      if (!alive) return;
      const u = data.session?.user ?? null;
      setUser(u);
      await loadAccount(u?.id ?? null);
      if (alive) setLoading(false);
    });

    const {
      data: { subscription },
    } = client.auth.onAuthStateChange(async (_e, session) => {
      const u = session?.user ?? null;
      setUser(u);
      await loadAccount(u?.id ?? null);
      setLoading(false);
    });

    return () => {
      alive = false;
      subscription.unsubscribe();
    };
  }, []);

  return { user, profile, dealer, loading };
}

function Header({ profile }: { profile: Profile | null }) {
  const [open, setOpen] = useState(false);
  const dest =
    profile?.role === 'operator' ? '/operator' : profile?.role === 'dealer' ? '/dealer' : '/account';

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <>
      <header className="header wrap">
        <Link className="logo" to="/">AUTO;KENYA</Link>
        <div className="head-actions">
          <Link className="head-account" to={profile ? dest : '/login'}>
            {profile ? <><UserRound size={16} />{profile.full_name || 'My account'}</> : 'Sign in'}
          </Link>
          <button className="menubtn" onClick={() => setOpen(true)} aria-label="Open menu">
            <Menu size={18} /> MENU
          </button>
        </div>
      </header>
      {open && (
        <div className="backdrop" onClick={() => setOpen(false)}>
          <nav className="overlay" onClick={(e) => e.stopPropagation()}>
            <button className="close" onClick={() => setOpen(false)} aria-label="Close menu">
              <X size={18} />
            </button>
            <Link onClick={() => setOpen(false)} to="/">Marketplace</Link>
            <Link onClick={() => setOpen(false)} to="/cart">Shopping cart & checkout</Link>
            {profile ? (
              <Link onClick={() => setOpen(false)} to={dest}>
                {profile.role === 'operator'
                  ? 'Operator portal'
                  : profile.role === 'dealer'
                  ? 'Dealer portal'
                  : 'Buyer account'}
              </Link>
            ) : (
              <Link onClick={() => setOpen(false)} to="/login">Sign in / Create account</Link>
            )}
            <Link onClick={() => setOpen(false)} to="/dealer-application">Become an approved dealer</Link>
          </nav>
        </div>
      )}
    </>
  );
}

function Footer() {
  return (
    <footer className="footer wrap">
      <Link className="logo" to="/">AUTO;KENYA</Link>
      <span>Direct buyer-to-dealer settlement · Curated Kenyan spares.</span>
      <small>© 2026 AUTO;KENYA</small>
    </footer>
  );
}

function ProductCard({ p, add }: { p: Product; add: (p: Product) => void }) {
  return (
    <article className="product">
      <Link to={`/product/${p.id}`} className="photo">
        {p.image_url ? (
          <img src={p.image_url} alt={p.name} />
        ) : (
          <div className="image-placeholder"><Package size={24} /><span>PART IMAGE</span></div>
        )}
      </Link>
      <div>
        <Link className="pname" to={`/product/${p.id}`}>{p.name}</Link>
        <p className="ref">REF: {p.part_number || '—'}</p>
        <p className="muted">{p.condition} · {p.quality || 'Unspecified'}</p>
        <p className="location"><MapPin size={13} />{p.town || 'Kenya'}</p>
        <div className="buy">
          <b>{money(p.price)}</b>
          <button className="blue" onClick={() => add(p)}>Add</button>
        </div>
        <small className="muted">Listed by {p.dealer_name || 'Approved dealer'}</small>
      </div>
    </article>
  );
}
function Home({ add, profile }: { add: (p: Product) => void; profile: Profile | null }) {
  const [q, setQ] = useState('');
  const [category, setCategory] = useState('All');
  const [products, setProducts] = useState<Product[]>(SAMPLE_PRODUCTS);
  const [busy, setBusy] = useState(Boolean(supabase));
  const [categories, setCategories] = useState<string[]>([
    'Electrical', 'Engine parts', 'Suspension', 'Braking', 'Fuel system', 'Cooling',
  ]);

  useEffect(() => {
    if (!supabase) return;
    let active = true;
    (async () => {
      const { data } = await supabase
        .from('products')
        .select('id,name,part_number,condition,quality,price,fits,image_url,dealer_id,categories(name),dealers(shop_name,town,payment_instructions)')
        .eq('is_active', true)
        .order('created_at', { ascending: false })
        .limit(80);
      if (active && data?.length) {
        setProducts(
          data.map((x: any) => ({
            ...x,
            category_name: x.categories?.name,
            dealer_name: x.dealers?.shop_name,
            town: x.dealers?.town,
            payment_instructions: x.dealers?.payment_instructions,
          }))
        );
      }
      if (active) setBusy(false);

      const { data: c } = await supabase
        .from('categories')
        .select('name')
        .eq('is_active', true)
        .order('sort_order');
      if (active && c?.length) setCategories(c.map((x: any) => x.name));
    })();
    return () => { active = false; };
  }, []);

  const list = useMemo(
    () =>
      products.filter(
        (p) =>
          `${p.name} ${p.part_number || ''} ${p.fits || ''} ${p.dealer_name || ''}`
            .toLowerCase()
            .includes(q.toLowerCase()) &&
          (category === 'All' || p.category_name === category)
      ),
    [products, q, category]
  );

  return (
    <>
      <Header profile={profile} />
      <main className="wrap">
        <section className="hero">
          <span className="eyebrow">KENYA&apos;S AUTOMOTIVE PARTS MARKETPLACE</span>
          <h1>EVERY PART. EVERY VEHICLE. <em>ONE MARKETPLACE.</em></h1>
          <p>Search verified spares by part name, fitment, or reference number.</p>
          <form
            className="search"
            onSubmit={(e) => {
              e.preventDefault();
              document.getElementById('parts')?.scrollIntoView({ behavior: 'smooth' });
            }}
          >
            <Search size={17} />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search a part, vehicle or reference number"
            />
            {q && <button type="button" className="menubtn" onClick={() => setQ('')}>Clear</button>}
            <button className="black">Search</button>
          </form>
          <div className="popular">
            <small className="muted">POPULAR:</small>
            {['Brake pads', 'Alternator', 'Fuel pump', 'Prado'].map((x) => (
              <button
                key={x}
                type="button"
                onClick={() => { setQ(x); document.getElementById('parts')?.scrollIntoView({ behavior: 'smooth' }); }}
              >
                {x}
              </button>
            ))}
          </div>
        </section>

        <section className="section">
          <div className="sectionhead">
            <h2>Shop by category.</h2>
            <span className="muted">Direct dealer stock</span>
          </div>
          <div className="categories">
            {categories.map((x, i) => (
              <button
                key={x}
                onClick={() => { setCategory(x); document.getElementById('parts')?.scrollIntoView({ behavior: 'smooth' }); }}
              >
                <small className="muted">{String(i + 1).padStart(2, '0')}</small>
                <b>{x}</b>
                <ArrowUpRight size={16} />
              </button>
            ))}
          </div>
        </section>

        <section className="section" id="parts">
          <div className="sectionhead">
            <div>
              <h2>Parts worth finding.</h2>
              <small className="muted">{busy ? 'Loading live listings…' : `${list.length} listings`}</small>
            </div>
            <select value={category} onChange={(e) => setCategory(e.target.value)}>
              <option>All</option>
              {categories.map((x) => <option key={x}>{x}</option>)}
            </select>
          </div>
          <div className="products">
            {list.map((p) => <ProductCard key={p.id} p={p} add={add} />)}
          </div>
        </section>

        <section className="dealer-cta">
          <div>
            <span className="eyebrow">FOR AUTOMOTIVE BUSINESSES</span>
            <h2>SELL YOUR PARTS HERE.</h2>
            <p className="muted">Apply for operator approval and manage your storefront, inventory, and orders.</p>
          </div>
          <Link className="black" to="/dealer-application">Apply to become a dealer <ArrowUpRight size={16} /></Link>
        </section>
      </main>
      <Footer />
    </>
  );
}

function ProductPage({ add, profile }: { add: (p: Product) => void; profile: Profile | null }) {
  const { id } = useParams();
  const [p, setP] = useState<Product | null>(SAMPLE_PRODUCTS.find((x) => x.id === id) ?? null);

  useEffect(() => {
    if (!supabase || !id || id.startsWith('sample-')) return;
    supabase
      .from('products')
      .select('id,name,part_number,condition,quality,price,fits,image_url,dealer_id,categories(name),dealers(shop_name,town,payment_instructions)')
      .eq('id', id)
      .eq('is_active', true)
      .maybeSingle()
      .then(({ data }: any) => {
        if (data) {
          setP({
            ...data,
            category_name: data.categories?.name,
            dealer_name: data.dealers?.shop_name,
            town: data.dealers?.town,
            payment_instructions: data.dealers?.payment_instructions,
          });
        }
      });
  }, [id]);

  return (
    <>
      <Header profile={profile} />
      <main className="wrap detail">
        <Link to="/" className="back"><ArrowLeft size={16} /> Back to marketplace</Link>
        {!p ? (
          <div className="empty">Product not found or no longer available.</div>
        ) : (
          <div className="detailgrid">
            <div className="detail-photo">
              {p.image_url ? <img src={p.image_url} alt={p.name} /> : <Package size={44} />}
            </div>
            <div>
              <span className="eyebrow">LISTED BY: {(p.dealer_name || 'APPROVED DEALER').toUpperCase()}</span>
              <h1>{p.name}</h1>
              <p className="ref">PART REF: {p.part_number || '—'}</p>
              <div className="pills"><span>{p.condition}</span><span>{p.quality || 'Unspecified'}</span></div>
              <h2>{money(p.price)}</h2>
              <p className="muted">Fitment: {p.fits || 'Confirm compatibility with the dealer.'}</p>
              <p className="location"><MapPin size={15} />{p.town || 'Kenya'}</p>
              <button className="blue" onClick={() => add(p)}>Add to cart <ShoppingBag size={16} /></button>
              <div className="seller">
                <b>{p.dealer_name || 'Approved marketplace dealer'}</b>
                <span className="muted">{p.town || 'Kenya'}</span>
                <small className="muted">
                  {p.payment_instructions || 'Direct customer-to-dealer payment. AUTO;KENYA does not hold product funds.'}
                </small>
              </div>
            </div>
          </div>
        )}
      </main>
      <Footer />
    </>
  );
}

function Cart({ cart, setCart, profile, user }: { cart: CartItem[]; setCart: (v: CartItem[]) => void; profile: Profile | null; user: any }) {
  const [buyerName, setBuyerName] = useState(profile?.full_name || '');
  const [buyerPhone, setBuyerPhone] = useState(profile?.phone || '');
  const [note, setNote] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const total = cart.reduce((s, p) => s + p.price * p.quantity, 0);

  async function placeOrders(e: FormEvent) {
    e.preventDefault();
    if (!cart.length) return;
    if (!supabase || !user) {
      setStatusMsg('Sign in first to record orders.');
      return;
    }
    setSubmitting(true);
    setStatusMsg('');

    const byDealer = new Map<string, CartItem[]>();
    for (const item of cart) {
      byDealer.set(item.dealer_id, [...(byDealer.get(item.dealer_id) || []), item]);
    }

    for (const [dealerId, items] of byDealer.entries()) {
      if (dealerId.startsWith('sample-')) {
        setStatusMsg('Sample items cannot be submitted to live dealers. Use live listings from approved dealers.');
        setSubmitting(false);
        return;
      }
      const subtotal = items.reduce((s, x) => s + x.price * x.quantity, 0);
      const orderNumber = `AK-${Date.now().toString().slice(-6)}-${Math.floor(Math.random() * 90 + 10)}`;
      const { data: order, error } = await supabase
        .from('orders')
        .insert({
          buyer_id: user.id,
          dealer_id: dealerId,
          order_number: orderNumber,
          subtotal,
          currency: 'KES',
          status: 'pending',
          buyer_name: buyerName.trim(),
          buyer_phone: buyerPhone.trim(),
          delivery_note: note.trim() || null,
        })
        .select('id')
        .single();

      if (error || !order) {
        setStatusMsg(error?.message || 'Could not create order.');
        setSubmitting(false);
        return;
      }

      const { error: itemsErr } = await supabase.from('order_items').insert(
        items.map((x) => ({
          order_id: order.id,
          product_id: x.id,
          product_name: x.name,
          quantity: x.quantity,
          unit_price: x.price,
        }))
      );
      if (itemsErr) {
        setStatusMsg(itemsErr.message);
        setSubmitting(false);
        return;
      }
    }

    setCart([]);
    setSubmitting(false);
    setStatusMsg('Orders split by dealer and submitted. Pay each dealer directly using their instructions in My Account.');
  }

  return (
    <>
      <Header profile={profile} />
      <main className="wrap portal">
        <Link to="/" className="back"><ArrowLeft size={16} /> Continue shopping</Link>
        <span className="eyebrow">YOUR SELECTION</span>
        <h1>Shopping cart & checkout.</h1>
        <p className="warn">
          Direct payment model: orders are split per dealer. AUTO;KENYA does not collect or hold product payments.
        </p>
        {statusMsg && <p className="notice"><Check size={16} />{statusMsg}</p>}
        {!cart.length ? (
          <div className="empty">Your cart is empty. <Link to="/">Explore parts</Link></div>
        ) : (
          <>
            <div className="cartlist">
              {cart.map((p) => (
                <div className="cartrow" key={p.id}>
                  <div className="cart-thumb">
                    {p.image_url ? <img src={p.image_url} alt="" /> : <Package size={20} />}
                  </div>
                  <div style={{ flex: 1 }}>
                    <b>{p.name}</b>
                    <div className="muted">{p.dealer_name || 'Dealer'} · {money(p.price)} each</div>
                  </div>
                  <div className="qty">
                    <button onClick={() => setCart(cart.map((x) => x.id === p.id ? { ...x, quantity: Math.max(1, x.quantity - 1) } : x))}>−</button>
                    <b>{p.quantity}</b>
                    <button onClick={() => setCart(cart.map((x) => x.id === p.id ? { ...x, quantity: x.quantity + 1 } : x))}>+</button>
                    <button onClick={() => setCart(cart.filter((x) => x.id !== p.id))}><X size={15} /></button>
                  </div>
                </div>
              ))}
            </div>
            <h2>Estimated total: {money(total)}</h2>
            {!user ? (
              <Link className="black" to="/login">Sign in to complete checkout <ArrowUpRight size={16} /></Link>
            ) : (
              <form className="authform" onSubmit={placeOrders}>
                <label>Buyer full name<input required value={buyerName} onChange={(e) => setBuyerName(e.target.value)} /></label>
                <label>Phone (M-Pesa / callback)<input required value={buyerPhone} onChange={(e) => setBuyerPhone(e.target.value)} placeholder="+254 7..." /></label>
                <label>Delivery note<input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Town, pickup point, vehicle reg" /></label>
                <button className="black" disabled={submitting}>
                  {submitting ? 'Submitting orders…' : `Submit dealer orders (${money(total)})`}
                </button>
              </form>
            )}
          </>
        )}
      </main>
      <Footer />
    </>
  );
}

function Auth({ mode, profile }: { mode: 'login' | 'signup'; profile: Profile | null }) {
  const nav = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [message, setMessage] = useState('');
  const [working, setWorking] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!supabase) {
      setMessage('Connect Supabase first using VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.');
      return;
    }
    setWorking(true);
    setMessage('');
    const result =
      mode === 'login'
        ? await supabase.auth.signInWithPassword({ email, password })
        : await supabase.auth.signUp({
            email,
            password,
            options: { data: { full_name: name, requested_role: 'buyer' } },
          });
    setWorking(false);
    if (result.error) setMessage(result.error.message);
    else if (mode === 'signup' && !result.data.session)
      setMessage('Account created. Check your email to confirm, then sign in.');
    else nav('/account');
  }

  return (
    <>
      <Header profile={profile} />
      <main className="wrap authpage">
        <span className="eyebrow">YOUR AUTO;KENYA ACCOUNT</span>
        <h1>{mode === 'login' ? 'Welcome back.' : 'Create your account.'}</h1>
        <form className="authform" onSubmit={submit}>
          {mode === 'signup' && (
            <label>Full name<input required value={name} onChange={(e) => setName(e.target.value)} /></label>
          )}
          <label>Email address<input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></label>
          <label>Password<input type="password" minLength={8} required value={password} onChange={(e) => setPassword(e.target.value)} /></label>
          <button className="black" disabled={working}>
            {working ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create account'}
          </button>
          {message && <p className="notice">{message}</p>}
        </form>
        <p className="muted">
          {mode === 'login' ? <>New here? <Link to="/signup">Create an account</Link></> : <>Already registered? <Link to="/login">Sign in</Link></>}
        </p>
      </main>
      <Footer />
    </>
  );
}

function Account({ user, profile, dealer }: { user: any; profile: Profile | null; dealer: DealerRow | null }) {
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [apps, setApps] = useState<DealerApplicationRow[]>([]);

  useEffect(() => {
    if (!supabase || !user) return;
    supabase
      .from('orders')
      .select('*,dealers(shop_name,payment_instructions)')
      .eq('buyer_id', user.id)
      .order('created_at', { ascending: false })
      .then(({ data }) => {
        setOrders(
          ((data as any[]) || []).map((o) => ({
            ...o,
            dealer_name: o.dealers?.shop_name,
            dealer_payment_instructions: o.dealers?.payment_instructions,
          }))
        );
      });

    supabase
      .from('dealer_applications')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .then(({ data }) => setApps((data as DealerApplicationRow[]) || []));
  }, [user]);

  if (!profile) return <Navigate to="/login" replace />;
  const dest = profile.role === 'operator' ? '/operator' : '/dealer';

  return (
    <>
      <Header profile={profile} />
      <main className="wrap portal">
        <div className="portalhead">
          <div>
            <span className="eyebrow">ACCOUNT</span>
            <h1>Hello, {profile.full_name || 'there'}.</h1>
            <p className="muted">Role: <b>{profile.role}</b> · {user?.email}</p>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            {profile.role !== 'buyer' && (
              <Link className="black" to={dest}>Open {profile.role} portal <ArrowUpRight size={16} /></Link>
            )}
            <button className="outline" onClick={() => supabase?.auth.signOut()}>
              <LogOut size={15} /> Sign out
            </button>
          </div>
        </div>

        {dealer && (
          <div className="workspace-panel" style={{ marginBottom: 14 }}>
            <b>Storefront: {dealer.shop_name}</b>
            <div className="muted">{dealer.town} · Membership: {dealer.membership_status || 'active'}</div>
          </div>
        )}

        <div className="workspace-panel" style={{ marginBottom: 14 }}>
          <h3>My orders</h3>
          {!orders.length ? (
            <p className="muted">No orders yet. <Link to="/">Browse parts</Link></p>
          ) : (
            orders.map((o) => (
              <div className="row-card" key={o.id}>
                <div>
                  <b>{o.order_number}</b> · <span className="muted">{o.dealer_name || 'Dealer'}</span>
                  <div className="muted">Status: {o.status} · Payment: {o.payment_status || 'unpaid'}</div>
                  {o.dealer_payment_instructions && (
                    <div className="muted">Pay dealer: {o.dealer_payment_instructions}</div>
                  )}
                </div>
                <b>{money(o.subtotal)}</b>
              </div>
            ))
          )}
        </div>

        <div className="workspace-panel">
          <div className="sectionhead">
            <h3>Dealer applications</h3>
            <Link className="outline" to="/dealer-application">New application</Link>
          </div>
          {!apps.length ? (
            <p className="muted">No dealer applications submitted yet.</p>
          ) : (
            apps.map((a) => (
              <div className="row-card" key={a.id}>
                <div>
                  <b>{a.shop_name}</b>
                  <div className="muted">{a.town} · {a.phone}</div>
                  {a.reviewer_note && <div className="muted">Note: {a.reviewer_note}</div>}
                </div>
                <span className="live-tag">{a.status.toUpperCase()}</span>
              </div>
            ))
          )}
        </div>
      </main>
      <Footer />
    </>
  );
}

function DealerApplication({ user, profile }: { user: any; profile: Profile | null }) {
  const [shop, setShop] = useState('');
  const [town, setTown] = useState('');
  const [phone, setPhone] = useState('');
  const [err, setErr] = useState('');
  const [submittedApp, setSubmittedApp] = useState<DealerApplicationRow | null>(null);

  async function send(e: FormEvent) {
    e.preventDefault();
    setErr('');
    if (!supabase || !user) {
      setErr('Please sign in first so your application links to your profile.');
      return;
    }
    const { data, error } = await supabase
      .from('dealer_applications')
      .insert({ user_id: user.id, shop_name: shop.trim(), town: town.trim(), phone: phone.trim(), status: 'pending' })
      .select()
      .single();
    if (error) setErr(error.message);
    else setSubmittedApp(data as DealerApplicationRow);
  }

  return (
    <>
      <Header profile={profile} />
      <main className="wrap authpage">
        <span className="eyebrow">DEALER ONBOARDING</span>
        <h1>Apply to join.</h1>
        {submittedApp ? (
          <div className="workspace-panel">
            <span className="live-tag">STATUS: {submittedApp.status.toUpperCase()}</span>
            <h2 style={{ margin: '10px 0 6px' }}>{submittedApp.shop_name}</h2>
            <p className="muted">{submittedApp.town} · {submittedApp.phone}</p>
            <p className="muted">Pending operator review. You will gain dealer portal access once approved.</p>
            <div style={{ display: 'flex', gap: 10, marginTop: 14 }}>
              <Link className="black" to="/account">View status in account</Link>
              <button className="outline" onClick={() => setSubmittedApp(null)}>Submit another</button>
            </div>
          </div>
        ) : (
          <form className="authform" onSubmit={send}>
            <label>Shop name<input required value={shop} onChange={(e) => setShop(e.target.value)} /></label>
            <label>Town / location<input required value={town} onChange={(e) => setTown(e.target.value)} /></label>
            <label>Business phone<input required value={phone} onChange={(e) => setPhone(e.target.value)} /></label>
            <button className="black">Submit dealer application</button>
            {err && <p className="notice">{err}</p>}
          </form>
        )}
      </main>
      <Footer />
    </>
  );
  const dealerLinks = [
  ['Overview', '/dealer', LayoutDashboard],
  ['Products', '/dealer/products', Package],
  ['Orders', '/dealer/orders', ShoppingBag],
  ['Shop profile', '/dealer/profile', Store],
] as const;

const operatorLinks = [
  ['Overview', '/operator', LayoutDashboard],
  ['Applications', '/operator/applications', Store],
  ['Categories', '/operator/categories', Package],
  ['Orders', '/operator/orders', ShoppingBag],
  ['Settings', '/operator/settings', ShieldCheck],
] as const;

function Workspace({ role, profile, dealer }: { role: 'dealer' | 'operator'; profile: Profile; dealer: DealerRow | null }) {
  const { pathname } = useLocation();
  const links = role === 'operator' ? operatorLinks : dealerLinks;
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<CategoryRow[]>([]);
  const [applications, setApplications] = useState<DealerApplicationRow[]>([]);
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [feedback, setFeedback] = useState('');

  const [pName, setPName] = useState('');
  const [pRef, setPRef] = useState('');
  const [pCond, setPCond] = useState('New OEM');
  const [pPrice, setPPrice] = useState('');
  const [pCatId, setPCatId] = useState('');

  const [shopName, setShopName] = useState(dealer?.shop_name || '');
  const [shopTown, setShopTown] = useState(dealer?.town || '');
  const [payInstr, setPayInstr] = useState(dealer?.payment_instructions || '');

  const [newCat, setNewCat] = useState('');

  const dealerKey = dealer?.id || profile.id;

  async function refreshData() {
    if (!supabase) return;
    const { data: cats } = await supabase.from('categories').select('*').order('sort_order');
    setCategories((cats as CategoryRow[]) || []);
    if (!pCatId && cats?.length) setPCatId(cats[0].id);

    let pQuery = supabase.from('products').select('*').order('created_at', { ascending: false }).limit(50);
    if (role === 'dealer' && dealer?.id) pQuery = pQuery.eq('dealer_id', dealer.id);
    const { data: prods } = await pQuery;
    setProducts((prods as Product[]) || []);

    let oQuery = supabase.from('orders').select('*').order('created_at', { ascending: false }).limit(40);
    if (role === 'dealer' && dealer?.id) oQuery = oQuery.eq('dealer_id', dealer.id);
    const { data: ords } = await oQuery;
    setOrders((ords as OrderRow[]) || []);

    if (role === 'operator') {
      const { data: apps } = await supabase
        .from('dealer_applications')
        .select('*')
        .order('created_at', { ascending: false });
      setApplications((apps as DealerApplicationRow[]) || []);
    }
  }

  useEffect(() => {
    refreshData();
  }, [role, dealerKey]);

  async function createProduct(e: FormEvent) {
    e.preventDefault();
    if (!supabase || !dealer?.id) return setFeedback('Approved dealer profile required to publish.');
    const { error } = await supabase.from('products').insert({
      dealer_id: dealer.id,
      category_id: pCatId || null,
      name: pName.trim(),
      part_number: pRef.trim() || null,
      condition: pCond,
      price: Number(pPrice),
      is_active: true,
    });
    if (error) return setFeedback(error.message);
    setPName(''); setPRef(''); setPPrice('');
    setFeedback('Listing published.');
    refreshData();
  }

  async function toggleProduct(p: Product) {
    if (!supabase) return;
    await supabase.from('products').update({ is_active: !p.is_active }).eq('id', p.id);
    refreshData();
  }

  async function updateOrderStatus(orderId: string, status: OrderStatus) {
    if (!supabase) return;
    const { error } = await supabase.from('orders').update({ status }).eq('id', orderId);
    setFeedback(error ? error.message : `Order marked ${status}.`);
    refreshData();
  }

  async function saveShopProfile(e: FormEvent) {
    e.preventDefault();
    if (!supabase || !dealer?.id) return;
    const { error } = await supabase
      .from('dealers')
      .update({ shop_name: shopName.trim(), town: shopTown.trim(), payment_instructions: payInstr.trim() || null })
      .eq('id', dealer.id);
    setFeedback(error ? error.message : 'Shop profile updated.');
  }

  async function decideApplication(app: DealerApplicationRow, decision: 'approved' | 'rejected') {
    if (!supabase) return;
    setFeedback('');
    const rpc = await supabase.rpc('approve_dealer_application', {
      p_app_id: app.id,
      p_decision: decision,
    });
    if (rpc.error) {
      await supabase
        .from('dealer_applications')
        .update({ status: decision, reviewed_by: profile.id, reviewed_at: new Date().toISOString() })
        .eq('id', app.id);
      setFeedback(
        decision === 'approved'
          ? 'Application marked approved. Apply the RPC migration (or promote profiles.role + dealers row in SQL) to grant dealer portal access.'
          : 'Application rejected.'
      );
    } else {
      setFeedback(`Application ${decision} atomically.`);
    }
    refreshData();
  }

  async function addCategory(e: FormEvent) {
    e.preventDefault();
    if (!supabase || !newCat.trim()) return;
    const { error } = await supabase.from('categories').insert({
      name: newCat.trim(),
      sort_order: categories.length + 1,
      is_active: true,
    });
    if (error) return setFeedback(error.message);
    setNewCat('');
    setFeedback('Category added.');
    refreshData();
  }

  return (
    <>
      <Header profile={profile} />
      <main className="wrap portal">
        <div className="portalhead">
          <div>
            <span className="eyebrow">{role === 'operator' ? 'PLATFORM CONTROL' : 'DEALER WORKSPACE'}</span>
            <h1>{role === 'operator' ? 'Marketplace control.' : dealer?.shop_name || 'Your shop, online.'}</h1>
          </div>
          <span className="live-tag">{role.toUpperCase()}</span>
        </div>

        {feedback && <p className="notice"><Check size={16} />{feedback}</p>}

        <div className="dashboard">
          <aside>
            {links.map(([label, url, Icon]) => (
              <Link className={pathname === url ? 'active' : ''} to={url} key={url}>
                <Icon size={16} />{label}
              </Link>
            ))}
          </aside>

          <div className="dashmain">
            <div className="stats">
              <div className="stat"><small className="muted">Listings</small><div><b>{products.length}</b></div></div>
              <div className="stat"><small className="muted">Orders</small><div><b>{orders.length}</b></div></div>
              <div className="stat">
                <small className="muted">{role === 'operator' ? 'Pending apps' : 'Active stock'}</small>
                <div><b>{role === 'operator' ? applications.filter((a) => a.status === 'pending').length : products.filter((p) => p.is_active).length}</b></div>
              </div>
            </div>

            {role === 'dealer' && pathname.endsWith('/products') && (
              <div className="workspace-panel">
                <h3>Publish part</h3>
                <form className="authform" onSubmit={createProduct}>
                  <div className="grid-2">
                    <label>Part name<input required value={pName} onChange={(e) => setPName(e.target.value)} /></label>
                    <label>Reference / OEM<input value={pRef} onChange={(e) => setPRef(e.target.value)} /></label>
                    <label>Condition<input value={pCond} onChange={(e) => setPCond(e.target.value)} /></label>
                    <label>Price (KES)<input type="number" min={1} required value={pPrice} onChange={(e) => setPPrice(e.target.value)} /></label>
                  </div>
                  <label>
                    Category
                    <select value={pCatId} onChange={(e) => setPCatId(e.target.value)}>
                      {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                  </label>
                  <button className="black"><Plus size={15} /> Publish listing</button>
                </form>
                {products.map((p) => (
                  <div className="row-card" key={p.id}>
                    <div><b>{p.name}</b><div className="muted">{money(p.price)} · {p.is_active ? 'Active' : 'Archived'}</div></div>
                    <button className="outline" onClick={() => toggleProduct(p)}>{p.is_active ? 'Archive' : 'Activate'}</button>
                  </div>
                ))}
              </div>
            )}

            {role === 'dealer' && pathname.endsWith('/profile') && (
              <div className="workspace-panel">
                <h3>Shop profile & direct payment instructions</h3>
                <form className="authform" onSubmit={saveShopProfile}>
                  <label>Shop name<input required value={shopName} onChange={(e) => setShopName(e.target.value)} /></label>
                  <label>Town<input required value={shopTown} onChange={(e) => setShopTown(e.target.value)} /></label>
                  <label>Payment instructions<textarea rows={3} value={payInstr} onChange={(e) => setPayInstr(e.target.value)} placeholder="M-Pesa Till/Paybill or collection details" /></label>
                  <button className="black">Save storefront</button>
                </form>
              </div>
            )}

            {role === 'operator' && pathname.endsWith('/applications') && (
              <div className="workspace-panel">
                <h3>Dealer applications</h3>
                {applications.map((app) => (
                  <div className="row-card" key={app.id}>
                    <div>
                      <b>{app.shop_name}</b>
                      <div className="muted">{app.town} · {app.phone} · {app.status}</div>
                    </div>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button className="black" onClick={() => decideApplication(app, 'approved')}>Approve</button>
                      <button className="outline" onClick={() => decideApplication(app, 'rejected')}>Reject</button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {role === 'operator' && pathname.endsWith('/categories') && (
              <div className="workspace-panel">
                <h3>Category governance</h3>
                <form className="authform" onSubmit={addCategory}>
                  <label>New category<input required value={newCat} onChange={(e) => setNewCat(e.target.value)} placeholder="e.g. Transmission" /></label>
                  <button className="black"><Plus size={15} /> Add category</button>
                </form>
                {categories.map((c) => (
                  <div className="row-card" key={c.id}><b>{c.name}</b><span className="muted">{c.is_active ? 'Active' : 'Inactive'}</span></div>
                ))}
              </div>
            )}

            {pathname.endsWith('/orders') && (
              <div className="workspace-panel">
                <h3>Orders</h3>
                {orders.map((o) => (
                  <div className="row-card" key={o.id}>
                    <div>
                      <b>{o.order_number}</b> · <span className="muted">{o.buyer_name} ({o.buyer_phone})</span>
                      <div className="muted">Status: {o.status}</div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <b>{money(o.subtotal)}</b>
                      {role === 'dealer' && (
                        <select value={o.status} onChange={(e) => updateOrderStatus(o.id, e.target.value as OrderStatus)}>
                          {['pending', 'accepted', 'processing', 'ready', 'completed', 'cancelled'].map((s) => (
                            <option key={s} value={s}>{s}</option>
                          ))}
                        </select>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {!pathname.endsWith('/products') &&
              !pathname.endsWith('/profile') &&
              !pathname.endsWith('/applications') &&
              !pathname.endsWith('/categories') &&
              !pathname.endsWith('/orders') && (
                <div className="workspace-panel">
                  <h3>Workspace overview</h3>
                  <p className="muted">Signed in as {profile.full_name || profile.role}.</p>
                  {role === 'dealer' && !dealer && (
                    <p className="warn">No approved dealer row found yet. Ensure your application is approved and linked in `dealers`.</p>
                  )}
                </div>
              )}
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}

function GuardedWorkspace({
  role,
  user,
  profile,
  dealer,
  loading,
}: {
  role: 'dealer' | 'operator';
  user: any;
  profile: Profile | null;
  dealer: DealerRow | null;
  loading: boolean;
}) {
  if (loading) return <main className="wrap portal">Loading account…</main>;
  if (!user) return <Navigate to="/login" replace />;
  if (!profile) return <main className="wrap portal">Profile is initializing. Sign out and back in if needed.</main>;
  if (profile.role !== role) {
    return <Navigate to={profile.role === 'operator' ? '/operator' : profile.role === 'dealer' ? '/dealer' : '/account'} replace />;
  }
  return <Workspace role={role} profile={profile} dealer={dealer} />;
}

export default function App() {
  const { user, profile, dealer, loading } = useSession();
  const [cart, setCart] = useState<CartItem[]>([]);

  const add = (p: Product) =>
    setCart((c) => {
      const old = c.find((x) => x.id === p.id);
      return old ? c.map((x) => (x.id === p.id ? { ...x, quantity: x.quantity + 1 } : x)) : [...c, { ...p, quantity: 1 }];
    });

  return (
    <>
      <Routes>
        <Route path="/" element={<Home add={add} profile={profile} />} />
        <Route path="/product/:id" element={<ProductPage add={add} profile={profile} />} />
        <Route path="/cart" element={<Cart cart={cart} setCart={setCart} profile={profile} user={user} />} />
        <Route path="/login" element={<Auth mode="login" profile={profile} />} />
        <Route path="/signup" element={<Auth mode="signup" profile={profile} />} />
        <Route path="/account" element={<Account user={user} profile={profile} dealer={dealer} />} />
        <Route path="/dealer-application" element={<DealerApplication user={user} profile={profile} />} />
        <Route path="/dealer/*" element={<GuardedWorkspace role="dealer" user={user} profile={profile} dealer={dealer} loading={loading} />} />
        <Route path="/operator/*" element={<GuardedWorkspace role="operator" user={user} profile={profile} dealer={dealer} loading={loading} />} />
      </Routes>
      <Link className="floating-cart" to="/cart">
        <ShoppingBag size={16} /> Cart {cart.length > 0 && <b>{cart.reduce((s, p) => s + p.quantity, 0)}</b>}
      </Link>
            {!isSupabaseConfigured && (
        <div className="setup-banner">Supabase not connected — showing sample catalog until environment variables are configured.</div>
      )}
    </>
  );
}

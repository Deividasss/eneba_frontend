import { createContext, useContext, useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import { Link, NavLink, Route, Routes, useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import {
  ArrowDownUp, ArrowLeft, ArrowRight, Check, ChevronDown, ChevronRight, CircleHelp, CreditCard,
  Gamepad2, LockKeyhole, Menu, Minus, Plus, Search, ShieldCheck, ShoppingBag, ShoppingCart,
  SlidersHorizontal, Sparkles, Star, Tag, Trash2, Truck, UserRound, X,
} from "lucide-react";
import { checkout, getHomepage, getOrders, getProduct, getProducts, signIn, signUp } from "./api";
import type { CartItem, HomePage, Order, Product, User } from "./types";

interface AppContextValue {
  cart: CartItem[];
  user: User | null;
  orders: Order[];
  addToCart: (product: Product) => void;
  updateQuantity: (productId: string, change: number) => void;
  removeFromCart: (productId: string) => void;
  authenticate: (user: User) => void;
  placeOrder: () => Promise<Order>;
}

const AppContext = createContext<AppContextValue | null>(null);
function useApp() {
  const context = useContext(AppContext);
  if (!context) throw new Error("App context is not available.");
  return context;
}

function money(value: number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "EUR" }).format(value);
}

export default function App() {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [user, setUser] = useState<User | null>(() => {
    const saved = localStorage.getItem("pixel-market-user");
    return saved ? JSON.parse(saved) as User : null;
  });
  const [orders, setOrders] = useState<Order[]>([]);
  const addToCart = (product: Product) => setCart((current) => {
    const existing = current.find((item) => item.product.id === product.id);
    return existing
      ? current.map((item) => item.product.id === product.id ? { ...item, quantity: item.quantity + 1 } : item)
      : [...current, { product, quantity: 1 }];
  });
  const updateQuantity = (productId: string, change: number) => setCart((current) => current
    .map((item) => item.product.id === productId ? { ...item, quantity: item.quantity + change } : item)
    .filter((item) => item.quantity > 0));
  const removeFromCart = (productId: string) => setCart((current) => current.filter((item) => item.product.id !== productId));
  const authenticate = (nextUser: User) => {
    localStorage.setItem("pixel-market-user", JSON.stringify(nextUser));
    setUser(nextUser);
  };
  const placeOrder = async () => {
    const order = await checkout(cart.map((item) => ({ productId: item.product.id, quantity: item.quantity })));
    setOrders((current) => [order, ...current]);
    setCart([]);
    return order;
  };
  const contextValue = useMemo(() => ({ cart, user, orders, addToCart, updateQuantity, removeFromCart, authenticate, placeOrder }), [cart, user, orders]);

  return (
    <AppContext.Provider value={contextValue}>
      <div className="app-shell">
        <Announcement />
        <Header />
        <main className="page-main">
          <Routes>
            <Route path="/" element={<HomePageView />} />
            <Route path="/store" element={<StorePage />} />
            <Route path="/search" element={<StorePage searchMode />} />
            <Route path="/product/:slug" element={<ProductPage />} />
            <Route path="/cart" element={<CartPage />} />
            <Route path="/checkout" element={<CheckoutPage />} />
            <Route path="/signin" element={<AuthPage />} />
            <Route path="/orders" element={<OrdersPage />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </main>
        <Footer />
      </div>
    </AppContext.Provider>
  );
}

function Announcement() {
  return <div className="announcement"><Sparkles size={14} /> Your next adventure is closer than you think <span>— deals updated daily</span></div>;
}

function Header() {
  const { cart, user } = useApp();
  const [query, setQuery] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => setMenuOpen(false), [location.pathname]);

  function submitSearch(event: FormEvent) {
    event.preventDefault();
    const value = query.trim();
    if (value) navigate(`/search?q=${encodeURIComponent(value)}`);
  }

  return (
    <header className="site-header">
      <div className="header-inner">
        <button className="mobile-menu icon-button" aria-label="Toggle navigation" onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? <X /> : <Menu />}</button>
        <Link className="brand" to="/" aria-label="Pixel Market home"><span className="brand-mark"><Gamepad2 size={22} strokeWidth={2.6} /></span><span>pixel<span className="brand-light">market</span></span></Link>
        <form className="search-bar" onSubmit={submitSearch}>
          <Search size={19} />
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search games, gift cards and more..." aria-label="Search games" />
          <button type="submit" className="search-submit">Search</button>
        </form>
        <nav className={`main-nav ${menuOpen ? "is-open" : ""}`}>
          <NavLink to="/store">Discover</NavLink>
          <NavLink to="/store?sort=discount">Deals</NavLink>
        </nav>
        <div className="header-actions">
          <Link className="header-action account-action" to={user ? "/orders" : "/signin"}><UserRound size={20} /><span>{user ? user.name.split(" ")[0] : "Sign in"}</span></Link>
          <Link className="header-action cart-action" to="/cart" aria-label={`Cart, ${cart.length} items`}><ShoppingCart size={21} /><span className="cart-label">Cart</span>{cart.length > 0 && <span className="cart-count">{cart.reduce((sum, item) => sum + item.quantity, 0)}</span>}</Link>
        </div>
      </div>
    </header>
  );
}

function HomePageView() {
  const [content, setContent] = useState<HomePage | null>(null);
  const [error, setError] = useState("");
  useEffect(() => { getHomepage().then(setContent).catch((reason: Error) => setError(reason.message)); }, []);
  if (error) return <ErrorState message={error} />;
  if (!content) return <LoadingState />;
  const { hero, categories, bestSellers, deals } = content;
  return (
    <div className="home-page">
      <section className={`hero ${hero.image}`}>
        <div className="hero-glow" />
        <div className="hero-content">
          <div className="eyebrow"><span className="eyebrow-dot" />{hero.eyebrow}</div>
          <h1>{hero.title}<br /><span>{hero.accent}</span></h1>
          <p>{hero.description}</p>
          <Link className="button button-lime" to={hero.actionHref}>{hero.actionLabel}<ArrowRight size={17} /></Link>
          <div className="hero-footnote"><ShieldCheck size={15} /> Safe purchases <span /> Instant digital delivery</div>
        </div>
        <div className="hero-art" aria-hidden="true">
          <div className="hero-orbit orbit-one" /><div className="hero-orbit orbit-two" />
          <div className="hero-console"><div className="console-screen"><span>LEVEL UP</span><strong>PLAY<br />YOUR<br />WAY</strong><i>▶</i></div><div className="console-base" /></div>
          <div className="floating-chip chip-one"><span>−55%</span><small>on top games</small></div>
          <div className="floating-chip chip-two"><Sparkles size={15} /> New worlds await</div>
          <div className="hero-spark spark-one">✦</div><div className="hero-spark spark-two">✧</div>
        </div>
        <div className="hero-pagination"><span className="active" /><span /><span /></div>
      </section>

      <section className="trust-row">
        <div><ShieldCheck /><span><b>Shop with confidence</b><small>Secure checkout, every time</small></span></div>
        <div><Truck /><span><b>Instant delivery</b><small>Your keys, in seconds</small></span></div>
        <div><Tag /><span><b>Deals worth playing</b><small>Great games, better prices</small></span></div>
        <div><CircleHelp /><span><b>Here to help</b><small>Support when you need it</small></span></div>
      </section>

      <section className="section category-section">
        <div className="section-heading"><div><span className="section-kicker">FIND YOUR NEXT FAVORITE</span><h2>Browse categories</h2></div><Link className="text-link" to="/store">View all <ArrowRight size={16} /></Link></div>
        <div className="category-grid">{categories.map((category) => {
          const target = category.name === "Gift cards"
            ? "/store?category=Gift+cards"
            : `/store?platform=${encodeURIComponent(category.name === "PC games" ? "PC" : category.name)}`;
          return <Link className="category-tile" key={category.name} to={target}><span className="category-icon">{category.icon}</span><span className="category-info"><b>{category.name}</b><small>{category.count} products</small></span><ChevronRight className="category-arrow" size={18} /></Link>;
        })}</div>
      </section>

      <ProductSection title="Players are loving these" kicker="COMMUNITY FAVORITES" products={bestSellers} icon={<Sparkles size={18} />} />
      <section className="promo-strip"><div className="promo-icon"><Tag size={25} /></div><div><span className="section-kicker">GOOD GAMES. EVEN BETTER PRICES.</span><h2>Deals that hit different.</h2><p>Find your next obsession without breaking the bank.</p></div><Link className="button button-dark" to="/store?sort=discount">Shop all deals <ArrowRight size={17} /></Link><div className="promo-deco">%</div></section>
      <ProductSection title="A little something for less" kicker="DEALS YOU DON'T WANT TO MISS" products={deals} icon={<Tag size={18} />} />
      <section className="newsletter"><div><span className="section-kicker">THE GOOD STUFF, OCCASIONALLY</span><h2>Deals in your inbox.</h2><p>Sign up for game drops, exclusive offers and zero spam.</p></div><NewsletterForm /></section>
    </div>
  );
}

function ProductSection({ title, kicker, products: items, icon }: { title: string; kicker: string; products: Product[]; icon: ReactNode }) {
  return <section className="section product-section"><div className="section-heading"><div><span className="section-kicker">{kicker}</span><h2>{icon}{title}</h2></div><Link className="text-link" to="/store">See all <ArrowRight size={16} /></Link></div><div className="product-grid">{items.map((product) => <ProductCard key={product.id} product={product} />)}</div></section>;
}

function ProductCard({ product }: { product: Product }) {
  const { addToCart } = useApp();
  const navigate = useNavigate();
  return (
    <article className="product-card">
      <Link to={`/product/${product.slug}`} className={`product-art ${product.artwork}`} aria-label={`View ${product.name}`}>
        {product.badge && <span className="product-badge">{product.badge}</span>}
        <span className="art-platform">{product.platform}</span>
        <span className="art-title">{product.name}</span>
        <span className="art-edition">{product.edition}</span>
        <span className="art-mark">{product.name.slice(0, 1)}</span>
      </Link>
      <div className="product-card-body">
        <Link to={`/product/${product.slug}`} className="product-title">{product.name}</Link>
        <div className="product-rating"><Star size={13} fill="currentColor" />{product.rating.toFixed(1)} <span>({product.reviews.toLocaleString()})</span></div>
        <div className="product-buy-row"><div><strong>{money(product.price)}</strong>{product.oldPrice !== null && <del>{money(product.oldPrice)}</del>}</div><button className="add-cart-button" aria-label={`Add ${product.name} to cart`} onClick={() => { addToCart(product); navigate("/cart"); }}><ShoppingBag size={16} /></button></div>
      </div>
    </article>
  );
}

function StorePage({ searchMode = false }: { searchMode?: boolean }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const query = searchParams.get("q") ?? "";
  const [result, setResult] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [mobileFilters, setMobileFilters] = useState(false);
  const platform = searchParams.get("platform") ?? "";
  const region = searchParams.get("region") ?? "";
  const category = searchParams.get("category") ?? "";
  const sort = searchParams.get("sort") ?? "";
  const minPrice = searchParams.get("minPrice") ?? "";
  const maxPrice = searchParams.get("maxPrice") ?? "";

  useEffect(() => {
    setLoading(true);
    setError("");
    getProducts({
      q: query || undefined,
      platform: platform || undefined,
      region: region || undefined,
      category: category || undefined,
      minPrice: minPrice ? Number(minPrice) : undefined,
      maxPrice: maxPrice ? Number(maxPrice) : undefined,
      sort: sort || undefined,
    })
      .then((response) => setResult(response.data))
      .catch((reason: Error) => setError(reason.message))
      .finally(() => setLoading(false));
  }, [query, platform, region, category, sort, minPrice, maxPrice]);

  function setFilter(key: string, value: string) {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    setSearchParams(next);
  }

  return (
    <div className="store-page">
      <div className="breadcrumb"><Link to="/">Home</Link><ChevronRight size={14} /><span>{searchMode ? "Search" : "Store"}</span></div>
      <div className="store-heading"><div><span className="section-kicker">{searchMode ? "FIND YOUR NEXT FAVORITE" : "THE WHOLE PLAYGROUND"}</span><h1>{query ? <>Results for <span className="query-highlight">“{query}”</span></> : searchMode ? "Search games" : "Explore games"}</h1><p>{loading ? "Finding the good stuff…" : `${result.length} games and digital goodies to discover`}</p></div><label className="sort-select"><ArrowDownUp size={16} /><span>Sort by</span><select value={sort} onChange={(event) => setFilter("sort", event.target.value)} aria-label="Sort products"><option value="">Recommended</option><option value="discount">Best deals</option><option value="price_asc">Price: low to high</option><option value="price_desc">Price: high to low</option><option value="rating">Top rated</option></select><ChevronDown size={15} /></label></div>
      <div className="store-layout">
        <aside className={`filters-panel ${mobileFilters ? "filters-open" : ""}`}><div className="filters-title"><SlidersHorizontal size={17} /><b>Filters</b><button onClick={() => { setSearchParams(query ? { q: query } : {}); }} className="reset-filters">Reset</button><button className="close-filters" aria-label="Close filters" onClick={() => setMobileFilters(false)}><X size={18} /></button></div>
          <FilterGroup title="Platform" options={["PC", "PlayStation", "Xbox", "Nintendo"]} selected={platform} onSelect={(value) => setFilter("platform", value)} />
          <FilterGroup title="Region" options={["Global", "Europe"]} selected={region} onSelect={(value) => setFilter("region", value)} />
          <FilterGroup title="Category" options={["Action", "RPG", "Adventure", "Simulation", "Sports"]} selected={category} onSelect={(value) => setFilter("category", value)} />
          <div className="filter-group"><h3>Price range</h3><div className="price-inputs"><label>€<input type="number" min="0" placeholder="0" value={minPrice} onChange={(event) => setFilter("minPrice", event.target.value)} /></label><span>to</span><label>€<input type="number" min="0" placeholder="100" value={maxPrice} onChange={(event) => setFilter("maxPrice", event.target.value)} /></label></div></div>
          <div className="filter-note"><ShieldCheck size={16} /><span>All keys are verified and ready to redeem.</span></div>
        </aside>
        {mobileFilters && <button className="filter-backdrop" aria-label="Close filters" onClick={() => setMobileFilters(false)} />}
        <div className="results-column"><button className="mobile-filter-trigger" onClick={() => setMobileFilters(true)}><SlidersHorizontal size={16} />Filters & sort</button>
          {error ? <ErrorState message={error} /> : loading ? <LoadingState /> : result.length ? <div className="product-grid store-product-grid">{result.map((product) => <ProductCard key={product.id} product={product} />)}</div> : <EmptyState title="No games found" detail="Try changing your search or clearing a filter." action={<button className="button button-lime" onClick={() => setSearchParams(query ? { q: query } : {})}>Clear filters</button>} />}
        </div>
      </div>
    </div>
  );
}

function FilterGroup({ title, options, selected, onSelect }: { title: string; options: string[]; selected: string; onSelect: (value: string) => void }) {
  return <div className="filter-group"><h3>{title}</h3>{options.map((option) => <label className="filter-option" key={option}><input type="radio" name={title} checked={selected === option} onChange={() => onSelect(selected === option ? "" : option)} /><span className="custom-radio" />{option}<span className="filter-check">{selected === option && <Check size={12} />}</span></label>)}</div>;
}

function ProductPage() {
  const { slug = "" } = useParams();
  const { addToCart } = useApp();
  const navigate = useNavigate();
  const [product, setProduct] = useState<Product | null>(null);
  const [error, setError] = useState("");
  useEffect(() => { setProduct(null); getProduct(slug).then(setProduct).catch((reason: Error) => setError(reason.message)); }, [slug]);
  if (error) return <ErrorState message={error} />;
  if (!product) return <LoadingState />;
  const discount = product.oldPrice ? Math.round((1 - product.price / product.oldPrice) * 100) : null;
  return (
    <div className="product-page">
      <div className="breadcrumb"><Link to="/">Home</Link><ChevronRight size={14} /><Link to="/store">Games</Link><ChevronRight size={14} /><span>{product.name}</span></div>
      <div className="product-detail-layout">
        <div className={`detail-art product-art ${product.artwork}`}><span className="art-platform">{product.platform}</span><span className="art-title">{product.name}</span><span className="art-edition">{product.edition}</span><span className="art-mark">{product.name.slice(0, 1)}</span><div className="art-quality"><ShieldCheck size={15} /> Digital key · Instant delivery</div></div>
        <div className="product-detail-copy"><span className="section-kicker">{product.category} · {product.platform}</span><h1>{product.name}</h1><p className="detail-edition">{product.edition} <span>·</span> {product.region}</p><div className="product-rating detail-rating"><Star size={15} fill="currentColor" />{product.rating.toFixed(1)} <span>({product.reviews.toLocaleString()} reviews)</span></div><p className="product-description">{product.description}</p><div className="detail-perks"><span><Check size={15} />Instant delivery</span><span><Check size={15} />Secure checkout</span><span><Check size={15} />Verified sellers</span></div><div className="best-offer"><div className="best-offer-label"><span>BEST PRICE</span>{discount !== null && <span className="discount-label">−{discount}%</span>}</div><div className="best-offer-price"><strong>{money(product.price)}</strong>{product.oldPrice !== null && <del>{money(product.oldPrice)}</del>}</div><button className="button button-lime full-button" onClick={() => { addToCart(product); navigate("/cart"); }}>Add to cart <ShoppingBag size={17} /></button><small><LockKeyhole size={13} /> Secure checkout · No hidden fees</small></div></div>
      </div>
      <section className="offer-section"><div className="section-heading"><div><span className="section-kicker">COMPARE BEFORE YOU BUY</span><h2>Offers from sellers</h2></div><span className="offer-count">{product.offers.length} offers available</span></div><div className="offers-table"><div className="offer-table-head"><span>Seller</span><span>Delivery</span><span>Seller rating</span><span>Price</span><span /></div>{product.offers.map((offer, index) => <div className="offer-row" key={offer.id}><div className="seller-name"><span className={`seller-avatar seller-${index % 3}`}>{offer.seller.slice(0, 1)}</span><b>{offer.seller}</b>{index === 0 && <span className="trusted-tag">Top offer</span>}</div><span className="offer-delivery"><ZapIcon />{offer.delivery}</span><span className="seller-rating"><Star size={13} fill="currentColor" />{offer.rating.toFixed(1)}</span><strong className="offer-price">{money(offer.price)}</strong><button className="button button-small button-lime" onClick={() => { addToCart(product); navigate("/cart"); }}>Buy</button></div>)}</div><div className="secure-note"><ShieldCheck size={16} />Every seller is checked. Your purchase is protected.</div></section>
    </div>
  );
}

function ZapIcon() { return <Sparkles size={14} />; }

function CartPage() {
  const { cart, updateQuantity, removeFromCart } = useApp();
  const subtotal = cart.reduce((total, item) => total + item.product.price * item.quantity, 0);
  return <div className="cart-page"><div className="breadcrumb"><Link to="/">Home</Link><ChevronRight size={14} /><span>Your cart</span></div><h1>Your cart <span className="muted-count">({cart.reduce((sum, item) => sum + item.quantity, 0)} items)</span></h1>{cart.length === 0 ? <EmptyState title="Your cart is waiting for a good game" detail="Browse the store and find something you’ll love." action={<Link className="button button-lime" to="/store">Explore games <ArrowRight size={16} /></Link>} /> : <div className="cart-layout"><div className="cart-items">{cart.map(({ product, quantity }) => <article className="cart-item" key={product.id}><Link to={`/product/${product.slug}`} className={`cart-thumb product-art ${product.artwork}`}><span className="art-mark">{product.name.slice(0, 1)}</span></Link><div className="cart-item-info"><Link to={`/product/${product.slug}`}><b>{product.name}</b></Link><span>{product.edition} · {product.platform}</span><small><ShieldCheck size={13} />Digital key · Instant delivery</small></div><div className="quantity-control"><button aria-label="Decrease quantity" onClick={() => updateQuantity(product.id, -1)}><Minus size={13} /></button><span>{quantity}</span><button aria-label="Increase quantity" onClick={() => updateQuantity(product.id, 1)}><Plus size={13} /></button></div><strong className="cart-item-price">{money(product.price * quantity)}</strong><button className="remove-item" aria-label={`Remove ${product.name}`} onClick={() => removeFromCart(product.id)}><Trash2 size={17} /></button></article>)}</div><aside className="order-summary"><h2>Order summary</h2><div className="summary-line"><span>Subtotal</span><span>{money(subtotal)}</span></div><div className="summary-line"><span>Delivery</span><span className="free-label">Free</span></div><div className="summary-total"><b>Total</b><strong>{money(subtotal)}</strong></div><p className="tax-note">Prices include applicable taxes.</p><Link className="button button-lime full-button" to="/checkout">Continue to checkout <ArrowRight size={17} /></Link><div className="summary-safe"><LockKeyhole size={14} />Safe & secure checkout</div><Link to="/store" className="continue-shopping"><ArrowLeft size={15} />Continue shopping</Link></aside></div>}</div>;
}

function CheckoutPage() {
  const { cart, user, placeOrder } = useApp();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [completedOrder, setCompletedOrder] = useState<Order | null>(null);
  const subtotal = cart.reduce((total, item) => total + item.product.price * item.quantity, 0);
  useEffect(() => {
    if (!user) navigate("/signin?next=/checkout", { replace: true });
    else if (!cart.length && !completedOrder) navigate("/cart", { replace: true });
  }, [user, cart.length, completedOrder, navigate]);

  async function submitPayment(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try { setCompletedOrder(await placeOrder()); }
    catch (reason) { setError(reason instanceof Error ? reason.message : "Payment could not be completed."); }
    finally { setBusy(false); }
  }

  if (completedOrder) return <div className="checkout-success"><div className="success-icon"><Check size={32} /></div><span className="section-kicker">THAT'S A WRAP</span><h1>Game on. It's yours.</h1><p>Your order <b>{completedOrder.id}</b> is confirmed. Your digital key is ready below.</p><div className="key-list">{completedOrder.items.map((item) => <div key={item.product.id}><span>{item.product.name}</span><code>{item.key}</code></div>)}</div><div className="key-warning"><ShieldCheck size={16} />Keep your keys safe. They can only be redeemed once.</div><Link className="button button-lime" to="/orders">View order history <ArrowRight size={17} /></Link></div>;

  return <div className="checkout-page"><div className="breadcrumb"><Link to="/cart">Cart</Link><ChevronRight size={14} /><span>Checkout</span></div><h1>One last step.</h1><p className="checkout-subtitle">A few clicks between you and game time.</p><div className="checkout-layout"><form className="payment-panel" onSubmit={submitPayment}><div className="checkout-step"><span>1</span><div><b>Account</b><small>{user?.email}</small></div><Link to="/orders">Order history</Link></div><div className="checkout-step"><span>2</span><div><b>Payment method</b><small>Safe, secure and simulated for this demo</small></div></div><div className="payment-method"><span className="radio-active" /><CreditCard size={19} /><b>Test payment</b><span className="test-pill">NO CHARGE</span><small>Demo checkout — no real payment is taken.</small></div><div className="payment-fields"><label>Name on card<input required placeholder="Alex Morgan" /></label><label>Card number<div className="input-with-icon"><input required inputMode="numeric" minLength={12} placeholder="4242 4242 4242 4242" /><CreditCard size={17} /></div></label><div className="payment-field-pair"><label>Expiry date<input required placeholder="MM / YY" /></label><label>Security code<input required minLength={3} placeholder="CVC" /></label></div></div>{error && <div className="form-error">{error}</div>}<button type="submit" className="button button-lime full-button" disabled={busy}>{busy ? "Confirming your order…" : <>Pay {money(subtotal)} <LockKeyhole size={16} /></>}</button><p className="payment-disclaimer"><LockKeyhole size={13} />This is a test checkout. No real money is charged.</p></form><aside className="order-summary checkout-summary"><h2>Your order</h2>{cart.map((item) => <div className="checkout-item" key={item.product.id}><div className={`checkout-thumb product-art ${item.product.artwork}`}><span className="art-mark">{item.product.name.slice(0, 1)}</span></div><div><b>{item.product.name}</b><small>{item.product.edition} × {item.quantity}</small></div><strong>{money(item.product.price * item.quantity)}</strong></div>)}<div className="summary-line"><span>Subtotal</span><span>{money(subtotal)}</span></div><div className="summary-line"><span>Delivery</span><span className="free-label">Free</span></div><div className="summary-total"><b>Total</b><strong>{money(subtotal)}</strong></div></aside></div></div>;
}

function AuthPage() {
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const { authenticate } = useApp();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      const user = mode === "signin" ? await signIn(email, password) : await signUp(name, email, password);
      authenticate(user);
      navigate(searchParams.get("next") || "/orders", { replace: true });
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Unable to sign in."); }
    finally { setBusy(false); }
  }
  return <div className="auth-page"><div className="auth-promo"><div className="auth-promo-pattern">✦<span>✧</span>✦<b>✧</b></div><span className="section-kicker">GOOD TO HAVE YOU HERE</span><h2>Your next great game is just around the corner.</h2><p>Thousands of games. Thousands of sellers. One place to find your next favorite.</p><div className="auth-trust"><ShieldCheck size={17} />Safe, secure, and ready when you are.</div></div><form className="auth-form" onSubmit={submit}><span className="section-kicker">{mode === "signin" ? "WELCOME BACK" : "JOIN THE PARTY"}</span><h1>{mode === "signin" ? "Sign in" : "Create account"}</h1><p>{mode === "signin" ? "Pick up where your next adventure begins." : "Create an account to checkout and keep track of your games."}</p>{mode === "signup" && <label>Your name<input value={name} onChange={(event) => setName(event.target.value)} placeholder="Alex Morgan" autoComplete="name" required /></label>}<label>Email address<input value={email} onChange={(event) => setEmail(event.target.value)} type="email" placeholder="you@example.com" autoComplete="email" required /></label><label>Password<input value={password} onChange={(event) => setPassword(event.target.value)} type="password" placeholder="At least 12 characters" minLength={12} autoComplete={mode === "signin" ? "current-password" : "new-password"} required /></label>{error && <div className="form-error">{error}</div>}<button className="button button-lime full-button" disabled={busy}>{busy ? "Just a moment…" : mode === "signin" ? "Sign in" : "Create account"}<ArrowRight size={17} /></button><div className="auth-switch">{mode === "signin" ? "New around here?" : "Already have an account?"}<button type="button" onClick={() => { setMode(mode === "signin" ? "signup" : "signin"); setError(""); }}>{mode === "signin" ? "Create an account" : "Sign in"}</button></div><div className="auth-api-note">Connected to the secure marketplace account service.</div></form></div>;
}

function OrdersPage() {
  const { user, orders: localOrders } = useApp();
  const [remoteOrders, setRemoteOrders] = useState<Order[]>([]);
  const [error, setError] = useState("");
  const navigate = useNavigate();
  useEffect(() => {
    if (!user) navigate("/signin?next=/orders", { replace: true });
    else getOrders().then(setRemoteOrders).catch((reason: Error) => setError(reason.message));
  }, [user, navigate]);
  const allOrders = [...localOrders, ...remoteOrders].filter((order, index, list) => list.findIndex((entry) => entry.id === order.id) === index);
  if (!user) return <LoadingState />;
  return <div className="orders-page"><div className="breadcrumb"><Link to="/">Home</Link><ChevronRight size={14} /><span>Order history</span></div><span className="section-kicker">YOUR GAME LIBRARY</span><h1>Order history</h1><p className="orders-intro">Welcome back, {user.name}. All your digital purchases, in one place.</p>{error && <ErrorState message={error} />}{allOrders.length === 0 ? <EmptyState title="No orders yet" detail="Your next great game is waiting to be discovered." action={<Link className="button button-lime" to="/store">Find a game <ArrowRight size={16} /></Link>} /> : <div className="orders-list">{allOrders.map((order) => <article className="order-card" key={order.id}><div className="order-card-head"><div><span>Order number</span><b>{order.id}</b></div><div><span>Placed on</span><b>{new Date(order.createdAt).toLocaleDateString()}</b></div><div><span>Total</span><b>{money(order.total)}</b></div><span className="order-status"><Check size={13} />Complete</span></div>{order.items.map((item) => <div className="order-game" key={item.product.id}><div className={`checkout-thumb product-art ${item.product.artwork}`}><span className="art-mark">{item.product.name.slice(0, 1)}</span></div><div className="order-game-name"><b>{item.product.name}</b><small>{item.product.edition}</small></div><code>{item.key}</code></div>)}</article>)}</div>}</div>;
}

function NewsletterForm() {
  const [email, setEmail] = useState("");
  const [subscribed, setSubscribed] = useState(false);
  return <form className="newsletter-form" onSubmit={(event) => { event.preventDefault(); if (email.includes("@")) setSubscribed(true); }}><div><input type="email" required placeholder="Your email address" value={email} onChange={(event) => setEmail(event.target.value)} aria-label="Your email address" /><button className="button button-lime">{subscribed ? <><Check size={17} /> You're in</> : <>Count me in <ArrowRight size={17} /></>}</button></div><small>No spam, just the good stuff. Unsubscribe anytime.</small></form>;
}

function Footer() {
  return <footer className="site-footer"><div className="footer-main"><div className="footer-brand"><Link className="brand" to="/"><span className="brand-mark"><Gamepad2 size={22} strokeWidth={2.6} /></span><span>pixel<span className="brand-light">market</span></span></Link><p>Good games. Great prices.<br />Your next adventure starts here.</p></div><div className="footer-links"><div><b>Explore</b><Link to="/store">All games</Link><Link to="/store?sort=discount">Deals</Link><Link to="/store?category=Gift+cards">Gift cards</Link></div><div><b>Your account</b><Link to="/signin">Sign in</Link><Link to="/orders">Order history</Link><Link to="/cart">Your cart</Link></div><div><b>Need a hand?</b><a href="mailto:help@pixelmarket.example">Contact support</a><a href="mailto:help@pixelmarket.example">Help center</a><span>We’re here to help.</span></div></div></div><div className="footer-bottom"><span>© 2025 Pixel Market. Made for players.</span><span><ShieldCheck size={14} /> Secure shopping · Digital delivery</span></div></footer>;
}

function LoadingState() { return <div className="loading-state"><span className="spinner" /><p>Finding the good stuff…</p></div>; }
function ErrorState({ message }: { message: string }) { return <div className="state-box"><CircleHelp size={25} /><h2>We hit a small snag.</h2><p>{message}</p><button className="button button-outline" onClick={() => window.location.reload()}>Try again</button></div>; }
function EmptyState({ title, detail, action }: { title: string; detail: string; action: ReactNode }) { return <div className="state-box empty-state"><div className="empty-icon"><Gamepad2 size={27} /></div><h2>{title}</h2><p>{detail}</p>{action}</div>; }
function NotFound() { return <EmptyState title="This level doesn't exist" detail="The page you're looking for has wandered off." action={<Link className="button button-lime" to="/">Back to home <ArrowRight size={16} /></Link>} />; }

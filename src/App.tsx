import { useEffect, useRef, useState } from 'react'
import './App.css'

const signatureMenu = [
  {
    number: '01',
    name: '25:00 Latte',
    koreanName: '흑임자 크림 라떼',
    price: '6,500원',
    image:
      'https://images.unsplash.com/photo-1534778101976-62847782c213?auto=format&fit=crop&w=1000&q=85',
    imageAlt: '크리미한 라떼 아트가 담긴 커피',
    className: 'latte',
  },
  {
    number: '02',
    name: 'Blue Hour',
    koreanName: '블루 레몬 에이드',
    price: '6,800원',
    image: '',
    imageAlt: '블루 레몬 에이드 일러스트',
    className: 'blue-hour',
  },
  {
    number: '03',
    name: 'Midnight Mocha',
    koreanName: '다크 초콜릿 모카',
    price: '6,300원',
    image:
      'https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=1000&q=85',
    imageAlt: '깊은 색감의 커피 한 잔',
    className: 'mocha',
  },
  {
    number: '04',
    name: 'Moonlight Cake',
    koreanName: '바닐라 치즈케이크',
    price: '7,500원',
    image:
      'https://images.unsplash.com/photo-1488477181946-6428a0291777?auto=format&fit=crop&w=1000&q=85',
    imageAlt: '부드러운 크림을 곁들인 디저트',
    className: 'cake',
  },
  {
    number: '05',
    name: 'After Midnight',
    koreanName: '얼그레이 바닐라 크림 라떼',
    price: '7,000원',
    image:
      'https://images.unsplash.com/photo-1570968915860-54d5c301fa9f?auto=format&fit=crop&w=1000&q=85',
    imageAlt: '부드러운 크림을 올린 라떼',
    className: 'after-midnight',
  },
]

type FinnhubQuote = {
  c: number
  d: number
  dp: number
  pc: number
}

type QuoteState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; quote: FinnhubQuote }

const marketStocks = [
  { symbol: 'AAPL', name: 'Apple Inc.' },
  { symbol: 'MSFT', name: 'Microsoft Corporation' },
]

function isFinnhubQuote(value: unknown): value is FinnhubQuote {
  if (typeof value !== 'object' || value === null) return false

  const quote = value as Record<string, unknown>
  return (
    typeof quote.c === 'number' &&
    Number.isFinite(quote.c) &&
    typeof quote.d === 'number' &&
    Number.isFinite(quote.d) &&
    typeof quote.dp === 'number' &&
    Number.isFinite(quote.dp) &&
    typeof quote.pc === 'number' &&
    Number.isFinite(quote.pc) &&
    quote.c > 0 &&
    quote.pc > 0
  )
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(value)
}

function StockQuoteCard({ symbol, name }: { symbol: string; name: string }) {
  const apiKey = import.meta.env.VITE_FINNHUB_API_KEY?.trim()
  const [retryCount, setRetryCount] = useState(0)
  const [state, setState] = useState<QuoteState>(() =>
    apiKey
      ? { status: 'loading' }
      : {
          status: 'error',
          message: '시세 API 키가 설정되지 않았습니다. .env.local 설정을 확인해 주세요.',
        },
  )

  useEffect(() => {
    if (!apiKey) return

    const controller = new AbortController()

    async function loadQuote() {
      try {
        const response = await fetch(
          `https://finnhub.io/api/v1/quote?symbol=${symbol}&token=${encodeURIComponent(apiKey)}`,
          { signal: controller.signal },
        )

        if (!response.ok) {
          const message =
            response.status === 401 || response.status === 403
              ? 'API 인증에 실패했습니다. 키와 권한을 확인해 주세요.'
              : response.status === 429
                ? '요청이 잠시 제한되었습니다. 잠시 후 다시 시도해 주세요.'
                : `시세 요청에 실패했습니다. (HTTP ${response.status})`
          setState({ status: 'error', message })
          return
        }

        const payload: unknown = await response.json()
        if (!isFinnhubQuote(payload)) {
          setState({
            status: 'error',
            message: '유효한 시세 정보를 받지 못했습니다. 잠시 후 다시 시도해 주세요.',
          })
          return
        }

        setState({ status: 'ready', quote: payload })
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') return

        setState({
          status: 'error',
          message: '네트워크 오류로 시세를 불러오지 못했습니다.',
        })
      }
    }

    void loadQuote()
    return () => controller.abort()
  }, [apiKey, retryCount, symbol])

  const changeClass =
    state.status === 'ready'
      ? state.quote.d > 0
        ? 'is-up'
        : state.quote.d < 0
          ? 'is-down'
          : 'is-flat'
      : ''

  return (
    <article className={`stock-card ${state.status}`} data-reveal>
      <div className="stock-card-heading">
        <div>
          <p className="stock-symbol">{symbol}</p>
          <h3>{name}</h3>
        </div>
        <span className="stock-market-label">NASDAQ</span>
      </div>

      {state.status === 'loading' && (
        <div className="stock-status" role="status" aria-live="polite">
          <span className="market-spinner" aria-hidden="true" />
          <span>시세 불러오는 중</span>
        </div>
      )}

      {state.status === 'error' && (
        <div className="stock-error" role="alert">
          <p>{state.message}</p>
          {apiKey && (
            <button
              type="button"
              onClick={() => {
                setState({ status: 'loading' })
                setRetryCount((count) => count + 1)
              }}
            >
              다시 시도 <span aria-hidden="true">↗</span>
            </button>
          )}
        </div>
      )}

      {state.status === 'ready' && (
        <div className="stock-quote">
          <p className="quote-label">CURRENT PRICE <span>USD</span></p>
          <p className="quote-price">{formatCurrency(state.quote.c)}</p>
          <div className={`quote-change ${changeClass}`}>
            <span>
              {state.quote.d > 0 ? '+' : state.quote.d < 0 ? '−' : ''}
              {formatCurrency(Math.abs(state.quote.d))}
              <span className="change-percentage">
                ({state.quote.dp > 0 ? '+' : state.quote.dp < 0 ? '−' : ''}
                {Math.abs(state.quote.dp).toFixed(2)}%)
              </span>
            </span>
            <span className="change-caption">전일 대비</span>
          </div>
          <p className="previous-close">전일 종가&nbsp; {formatCurrency(state.quote.pc)}</p>
        </div>
      )}
      <span className="stock-card-glow" aria-hidden="true" />
    </article>
  )
}

function App() {
  const pageRef = useRef<HTMLElement>(null)

  useEffect(() => {
    const page = pageRef.current
    if (!page) return

    const revealItems = page.querySelectorAll<HTMLElement>('[data-reveal]')
    if (!('IntersectionObserver' in window)) {
      revealItems.forEach((item) => item.classList.add('is-visible'))
      return
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible')
            observer.unobserve(entry.target)
          }
        })
      },
      { threshold: 0.16, rootMargin: '0px 0px -24px 0px' },
    )

    revealItems.forEach((item) => observer.observe(item))
    return () => observer.disconnect()
  }, [])

  return (
    <main className="page-shell" ref={pageRef}>
      <header className="site-header" id="home">
        <a className="header-brand" href="#home" aria-label="25:00 홈">
          25:00<span className="brand-period">.</span>
        </a>
        <nav className="main-nav" aria-label="Main navigation">
          <a href="#home">HOME</a>
          <a href="#about">ABOUT</a>
          <a href="#menu">MENU</a>
          <a href="#contact">CONTACT</a>
        </nav>
      </header>

      <section className="hero-section" aria-labelledby="hero-title">
        <div className="night-sky" aria-hidden="true">
          <span className="sky-star star-a" />
          <span className="sky-star star-b" />
          <span className="sky-star star-c" />
          <span className="sky-star star-d" />
          <span className="sky-star star-e" />
          <span className="moon-halo" />
          <span className="moon" />
        </div>
        <div className="hero-content" data-reveal>
          <p className="hero-kicker">A CAFÉ OUTSIDE OF TIME <span>SEOUL · 2025</span></p>
          <h1 id="hero-title">25:00</h1>
          <p className="hero-tagline">The hour that doesn&apos;t exist.</p>
          <p className="hero-korean">
            모든 하루가 끝난 뒤,<br className="mobile-break" /> 비로소 시작되는 나만의 시간.
          </p>
          <a className="discover-link" href="#menu">
            DISCOVER THE MENU <span aria-hidden="true">↓</span>
          </a>
        </div>
        <div className="hero-side-note" aria-hidden="true">AFTER HOURS / ALWAYS YOURS</div>
        <div className="hero-bottom">
          <span>OPEN DAILY</span>
          <span>18:00 — 01:00</span>
          <a href="#menu" aria-label="메뉴로 스크롤">SCROLL TO EXPLORE <span>↓</span></a>
        </div>
      </section>

      <section className="menu-section" id="menu">
        <div className="section-intro" data-reveal>
          <div>
            <p className="section-label"><span>01</span> THE NIGHT MENU</p>
            <h2>Made for<br /><em>your after hours.</em></h2>
          </div>
          <p className="section-aside">
            늦은 밤의 감각을 담은 다섯 가지 시그니처.<br />
            오늘의 마지막 순간을 천천히 음미해 보세요.
          </p>
        </div>

        <div className="menu-grid">
          {signatureMenu.map((item) => (
            <article
              className={`menu-card ${item.className}`}
              data-reveal
              key={item.number}
            >
              <div className="menu-image">
                {item.className === 'blue-hour' ? (
                  <div className="blue-drink-art" role="img" aria-label={item.imageAlt}>
                    <span className="lemon-wheel" />
                    <span className="drink-glint" />
                  </div>
                ) : (
                  <img src={item.image} alt={item.imageAlt} loading="lazy" />
                )}
                <span className="menu-index">{item.number}</span>
                <span className="image-wash" aria-hidden="true" />
              </div>
              <div className="menu-card-info">
                <div className="menu-card-title">
                  <span>{item.name}</span>
                  <span className="menu-price">{item.price}</span>
                </div>
                <p>{item.koreanName}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="market-section" id="market">
        <div className="market-intro" data-reveal>
          <div>
            <p className="section-label"><span>02</span> MIDNIGHT MARKET</p>
            <h2>Another kind<br /><em>of after hours.</em></h2>
          </div>
          <p className="market-tagline">
            당신의 하루가 끝날 때,<br />
            또 다른 시장의 하루가 시작됩니다.
          </p>
        </div>
        <div className="stock-grid">
          {marketStocks.map((stock) => (
            <StockQuoteCard key={stock.symbol} {...stock} />
          ))}
        </div>
        <p className="market-disclaimer" data-reveal>
          <span /> US MARKET DATA <span className="disclaimer-divider">/</span> QUOTES IN USD
        </p>
      </section>

      <section className="about-section" id="about">
        <div className="about-index" data-reveal>03 <span>OUR PHILOSOPHY</span></div>
        <div className="about-copy" data-reveal>
          <p className="section-label">A MOMENT, JUST FOR YOU</p>
          <h2>하루가 끝나도<br />당신의 밤은<br /><em>아직 끝나지 않았으니까.</em></h2>
          <p className="about-description">
            25:00은 하루의 끝과 새로운 시작 사이,<br />
            달력에는 없는 한 시간을 위한 작은 공간입니다.<br />
            서두르지 않아도 괜찮은 밤을 여기서 보내세요.
          </p>
        </div>
        <div className="about-signature" data-reveal>
          <span className="signature-rule" />
          <p>Take your time.<br /><em>The night is yours.</em></p>
          <span className="signature-coordinates">37°33&apos; N&nbsp; 126°58&apos; E</span>
        </div>
      </section>

      <footer className="site-footer" id="contact">
        <div className="footer-main" data-reveal>
          <div className="footer-branding">
            <span className="footer-logo">25:00</span>
            <p>The hour that doesn&apos;t exist.</p>
          </div>
          <div className="footer-details">
            <div>
              <span className="footer-label">VISIT US</span>
              <p>서울, 당신의 밤이 머무는 곳</p>
            </div>
            <div>
              <span className="footer-label">OPENING HOURS</span>
              <p>EVERY DAY&nbsp; 18:00 — 01:00</p>
            </div>
            <a className="back-to-top" href="#home">BACK TO TOP ↑</a>
          </div>
        </div>
        <div className="footer-bottom">
          <span>© 2025 25:00. ALL RIGHTS RESERVED.</span>
          <span>FOR THE HOURS THAT ARE ONLY YOURS.</span>
        </div>
      </footer>
    </main>
  )
}

export default App

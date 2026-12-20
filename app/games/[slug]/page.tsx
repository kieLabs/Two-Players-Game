import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import GameLauncher from '@/components/GameLauncher';
import AdSlot from '@/components/AdSlot';
import { descriptionForSEO, gameBySlug, games, relatedGames } from '@/lib/games';
import { withBasePath } from '@/lib/site-path';

export const dynamicParams = false;
export function generateStaticParams() { return games.map((game) => ({ slug: game.slug })); }

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const game = gameBySlug(slug);
  if (!game) return {};
  const description = descriptionForSEO(game);
  return {
    title: `${game.title} — Play Free Online Two Player Game`,
    description,
    keywords: [game.title, `${game.category} games`, 'two player browser game', 'play free online'],
    publisher: 'Gamerkie Present',
    alternates: { canonical: `https://play.gamerkie.com/games/${game.slug}/` },
    openGraph: { title: `${game.title} | Gamerkie Present`, description, url: `https://play.gamerkie.com/games/${game.slug}/`, type: 'article', siteName: 'Gamerkie Present' },
    twitter: { card: 'summary', title: `${game.title} | Gamerkie Present`, description },
  };
}

function safeJson(value: unknown) { return JSON.stringify(value).replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026'); }

export default async function GamePost({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const game = gameBySlug(slug);
  if (!game) notFound();
  const related = relatedGames(game);
  const description = descriptionForSEO(game);
  const videoGameSchema = {
    '@context': 'https://schema.org', '@type': 'VideoGame', name: game.title,
    description: game.description.join(' '), url: `https://play.gamerkie.com/games/${game.slug}/`,
    publisher: { '@type': 'Organization', name: 'Gamerkie Present', url: 'https://gamerkie.com/' },
    gamePlatform: ['Web Browser', 'Desktop', 'Mobile'], applicationCategory: 'GameApplication',
    playMode: ['MultiPlayer', 'SinglePlayer'], offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    inLanguage: 'en', genre: game.category,
  };
  const faqSchema = { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: game.faq.map((item) => ({ '@type': 'Question', name: item.q, acceptedAnswer: { '@type': 'Answer', text: item.a } })) };
  return <><div className="site-shell">
    <header className="topbar"><div className="container topbar-inner"><a className="brand" href={withBasePath('/')}><span className="brand-mark">G</span><span><span className="brand-name">Gamerkie Present</span><span className="brand-sub">Two Players Game · Volume 2</span></span></a><nav className="nav-links"><Link href="/">All Games</Link><Link href="/about/">About</Link><Link href="/contact/">Contact</Link><a className="button small" href="https://gamerkie.com/" target="_blank" rel="noreferrer">Main Portal ↗</a></nav></div></header>
    <main>
      <section className="container post-hero"><div className="breadcrumbs"><Link href="/">Home</Link> / <span>{game.category}</span> / {game.title}</div><div className="eyebrow">{game.category} · Game {String(game.id).padStart(2,'0')} of 50</div><h1>{game.title} — Play Free Online</h1><p>{description} Explore the rules, controls and practical tips below before starting a quick local match.</p></section>
      <section className="container post-layout">
        <article className="post-main">
          <section className="post-section" id="play"><GameLauncher game={game} /></section>
          <section className="post-section"><h2>Quick Game Information</h2><table className="info-table"><tbody>
            <tr><th>Game Name</th><td>{game.title}</td></tr><tr><th>Publisher</th><td>Gamerkie Present</td></tr><tr><th>Category / Genre</th><td>{game.category}</td></tr><tr><th>Game Format</th><td>{game.engine==='three'?'Procedural 3D WebGL arena':'High-DPI 2D Canvas arena'}</td></tr><tr><th>Play Modes</th><td>Same Device 2 Players and Smart AI</td></tr><tr><th>AI Difficulty</th><td>Easy, Medium and Hard</td></tr><tr><th>Platform</th><td>Modern web browser on desktop, tablet and mobile</td></tr><tr><th>Controls</th><td>Keyboard, pointer and split touch pads</td></tr><tr><th>Price</th><td>Free to play</td></tr>
          </tbody></table></section>
          <section className="post-section"><h2>About {game.title}</h2>{game.description.map((paragraph,index)=><p key={index}>{paragraph}</p>)}<p>{game.title} is part of the Volume 2 collection by Gamerkie Present. The game is designed around a clear objective, readable feedback and short competitive rounds. A player can practise the main mechanic alone against Smart AI or invite another person to share the same device.</p></section>
          <AdSlot placement={`game-article-${game.slug}`} />
          <section className="post-section"><h2>Key Features</h2><ul><li><strong>Two ways to play:</strong> choose a local two-player contest or a Smart AI opponent.</li><li><strong>Adjustable challenge:</strong> select Easy, Medium or Hard when playing against AI.</li><li><strong>Instant browser launch:</strong> start directly from this page without installing an app.</li><li><strong>Responsive controls:</strong> keyboard, pointer and split touch pads are available.</li><li><strong>Local sound controls:</strong> enable or mute lightweight synthesised effects from the arena HUD.</li><li><strong>Quick restart:</strong> reset the current match from the top control bar.</li></ul></section>
          <section className="post-section"><h2>How to Play {game.title}</h2><ol>{game.steps.map((step,index)=><li key={index}>{step}</li>)}</ol><p>The top arena controls let you switch between local multiplayer and Smart AI without returning to the game article. Use Restart to begin a new round.</p></section>
          <section className="post-section"><h2>Game Controls</h2><h3>Desktop / Laptop</h3><p><strong>Player 1:</strong> WASD to move and Space to perform the main action. <strong>Player 2:</strong> Arrow keys to move and Enter to perform the main action. Pointer controls can also be used where available.</p><p><strong>Game-specific guidance:</strong> {game.desktop}</p><h3>Mobile / Tablet</h3><p>Use the separate left and right control pads at the bottom of the arena. Each side has directional controls and a large action button. For board and puzzle games, tap a cell or tile to select it. {game.mobile}</p></section>
          <section className="post-section"><h2>Pro Winning Tips & AI Strategy</h2><ul>{game.tips.map((tip,index)=><li key={index}>{tip}</li>)}<li>Against Hard AI, observe the opponent’s timing before committing to a high-risk move.</li></ul></section>
          <section className="post-section"><h2>Modes, Difficulty & Arena Options</h2><p><strong>Same Device · 2 Players:</strong> both players control their own side using keyboard or split touch pads. <strong>Smart AI:</strong> play a solo match against a computer-controlled opponent. Easy is suitable for learning the controls, Medium offers a balanced contest, and Hard reacts more quickly.</p><p>The arena includes a score display, sound toggle, restart control and fullscreen option. Match preferences are stored locally where browser storage is available. Clearing site data may remove saved preferences and match statistics.</p></section>
          <section className="post-section"><h2>Frequently Asked Questions</h2>{game.faq.map((item,index)=><div className="faq-item" key={item.q} style={{marginBottom:10}}><strong>{index+1}. {item.q}</strong><p>{item.a}</p></div>)}</section>
          <section className="post-section"><h2>Support, Credits & Feedback</h2><p><strong>Publisher:</strong> Gamerkie Present. This page and its procedural arena implementation are published for the Gamerkie browser game collection. No external game artwork, model files or music tracks are required by the arena.</p><p>For a loading problem, control issue or gameplay suggestion, email <a href={`mailto:support@gamerkie.com?subject=Game%20feedback%20-%20${encodeURIComponent(game.title)}`} style={{color:'var(--mint2)'}}>support@gamerkie.com</a>. Include the game title, browser and a short description of the issue. Do not include passwords or private account information.</p></section>
        </article>
        <aside className="post-side"><section className="post-section"><div className="eyebrow">Game summary</div><h2 style={{fontSize:18}}>{game.title}</h2><p>{game.objective}</p><p><strong style={{color:'var(--gold)'}}>Match style</strong><br/>2 Players / Smart AI</p><p><strong style={{color:'var(--gold)'}}>Publisher</strong><br/>Gamerkie Present</p><a className="button primary" style={{display:'block',textAlign:'center'}} href="#play">Play Now</a></section>
          <section className="post-section"><div className="eyebrow">Explore more</div><h2 style={{fontSize:18}}>Related Games</h2>{related.map((item)=><Link className="related-link" key={item.slug} href={`/games/${item.slug}/`}>{item.title} ↗</Link>)}<Link className="related-link" href="/">Browse all 50 games ↗</Link></section>
          <section className="post-section"><div className="eyebrow">Need help?</div><p>Contact the publisher for technical feedback or suggestions.</p><a href="mailto:support@gamerkie.com" style={{color:'var(--mint2)',fontSize:12}}>support@gamerkie.com</a></section>
        </aside>
      </section>
    </main>
    <footer className="footer"><div className="container footer-inner"><div><div className="brand"><span className="brand-mark">G</span><span><span className="brand-name">Gamerkie Present</span><span className="brand-sub">Two Players Game · Volume 2</span></span></div><p>Original browser games · Free to play</p></div><div className="footer-links"><Link href="/">Home</Link><Link href="/about/">About</Link><Link href="/contact/">Contact</Link><Link href="/privacy-policy/">Privacy</Link><Link href="/terms/">Terms</Link></div></div></footer>
    </div>
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html:safeJson(videoGameSchema)}} />
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html:safeJson(faqSchema)}} />
  </>;
}

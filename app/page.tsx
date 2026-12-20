import HomeHub from '@/components/HomeHub';
import AdSlot from '@/components/AdSlot';
import { withBasePath } from '@/lib/site-path';

export default function HomePage() {
  return <div className="site-shell">
    <header className="topbar"><div className="container topbar-inner"><a className="brand" href={withBasePath('/')}><span className="brand-mark">G</span><span><span className="brand-name">Gamerkie Present</span><span className="brand-sub">Play More · Explore More</span></span></a><nav className="nav-links"><a href="#all-games">All Games</a><a href="#hub-guide">Strategy Guide</a><a href={withBasePath('/about/')}>About</a><a href={withBasePath('/contact/')}>Contact</a><a className="button small" href="https://gamerkie.com/" target="_blank" rel="noreferrer">Gamerkie.com ↗</a></nav></div></header>
    <main><HomeHub /></main>
    <footer className="footer"><div className="container footer-inner"><div><div className="brand"><span className="brand-mark">G</span><span><span className="brand-name">Gamerkie Present</span><span className="brand-sub">Two Players Game · Volume 2</span></span></div><p>Original browser games published by Gamerkie Present.</p><p>Contact: <a href="mailto:support@gamerkie.com">support@gamerkie.com</a></p></div><div className="footer-links"><a href={withBasePath('/about/')}>About</a><a href={withBasePath('/contact/')}>Contact</a><a href={withBasePath('/privacy-policy/')}>Privacy Policy</a><a href={withBasePath('/terms/')}>Terms</a><a href="https://gamerkie.com/">Main Portal</a></div></div></footer>
  </div>;
}

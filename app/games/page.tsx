import Link from 'next/link';
import { UIIcon } from '@/components/UIIcon';
import { SiteShell } from '@/components/SiteShell';
import { TetrisGame } from '@/components/TetrisGame';

export default function GamesPage() {
  return <SiteShell><div className="container community-page"><div className="community-heading"><p className="eyebrow">PRESS PLAY · BANTAN TV</p><h1>Завсарлагаар <span>тоглоё.</span></h1><p>Блокоо хадгалж сольно. Combo, T-spin хийж оноогоо нэм. 10 мөр тутам түвшин ахиж, тоглоом хурдсана.</p></div><Link href="/quiz" className="quiz-banner community-panel"><span className="quiz-banner__icon" aria-hidden="true"><UIIcon name="clapper" size={28}/></span><span><strong>Өдрийн кино сорил</strong><span>Өдөр бүр шинэ 10 асуулт · өдрийн шилдэгүүдийн самбар</span></span><span className="quiz-banner__go">Тоглох →</span></Link><TetrisGame /></div></SiteShell>;
}

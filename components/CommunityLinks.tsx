import Link from 'next/link';
import { BlocksArtwork, TreeArtwork } from '@/components/CommunityArtwork';

const features = [
  {
    href: '/games', className: 'blocks-feature', category: 'Тоглоом',
    title: <>Нэг мөр.<br/>Шинэ рекорд.</>,
    description: 'Тетрис тоглоод оноогоороо өрсөлдөөрэй.',
    action: 'Тоглож эхлэх', Artwork: BlocksArtwork
  },
  {
    href: '/trees', className: 'tree-feature', category: 'Шинэ жил',
    title: <>Сайхан хүслээр<br/>чимэглэе.</>,
    description: 'Гацуураа бүтээгээд найздаа мэндчилгээ үлдээгээрэй.',
    action: 'Гацуурын төгөл', Artwork: TreeArtwork
  }
];

export function CommunityLinks() {
  return <section className="section community-discover">
    <div className="container">
      <div className="section-header">
        <div><p className="eyebrow">MORE THAN MOVIES</p><h2 className="section-title">Bantan-тай хамт</h2></div>
      </div>
      <div className="community-links">
        {features.map(({href,className,category,title,description,action,Artwork})=>
          <Link key={href} href={href} className={`community-feature ${className}`}>
            <div className="community-feature-copy">
              <span className="community-feature-category"><i aria-hidden="true"/>{category}</span>
              <h3>{title}</h3>
              <p>{description}</p>
              <span className="feature-cta">{action}<span aria-hidden="true">↗</span></span>
            </div>
            <div className="community-feature-illustration"><Artwork/></div>
          </Link>
        )}
      </div>
    </div>
  </section>;
}

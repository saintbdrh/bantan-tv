import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getAdmin } from '@/lib/admin';
import { getSession } from '@/lib/auth';
import { getAdminStats, getHeroSetting, listBookings, listUsers } from '@/lib/admin-data';
import { autoHeroMovies, getMovies, withPosters } from '@/lib/movies';
import { AdminPanel, type AdminMovie } from '@/components/admin/AdminPanel';

export const metadata: Metadata = {
  title: 'Админ · Bantan TV',
  robots: { index: false, follow: false },
};

function trailerSource(m: { trailerVideoUrl?: string; trailerUrl?: string; youtubeId?: string }): AdminMovie['trailer'] {
  if (m.trailerVideoUrl) return 'r2';
  if (m.trailerUrl) return 'drive';
  if (m.youtubeId) return 'youtube';
  return null;
}

export default async function AdminPage() {
  const admin = await getAdmin();
  if (!admin) {
    const user = await getSession();
    if (!user) redirect('/login?next=/admin');
    return (
      <main className="admin-denied">
        <p className="eyebrow">BANTAN ADMIN</p>
        <h1>Эрх хүрэхгүй байна</h1>
        <p>
          {user.email} хаягаар нэвтэрсэн байна. Админ хуудсыг зөвхөн <code>ADMIN_EMAILS</code> жагсаалтад
          байгаа хаягууд нээнэ.
        </p>
        <Link href="/" className="ghost-button">Нүүр хуудас руу</Link>
      </main>
    );
  }

  const [stats, users, bookings, hero, allMovies] = await Promise.all([
    getAdminStats(),
    listUsers(),
    listBookings(),
    getHeroSetting(),
    getMovies(),
  ]);
  const movies = withPosters(allMovies);
  const lite: AdminMovie[] = movies.map((m) => ({
    id: m.id,
    title: m.title,
    localTitle: m.localTitle ?? null,
    year: m.year ?? null,
    image: m.backdrop || m.poster,
    poster: m.poster,
    trailer: trailerSource(m),
  }));

  return (
    <AdminPanel
      admin={admin}
      stats={stats}
      users={users}
      bookings={bookings}
      movies={lite}
      hero={hero}
      autoHeroIds={autoHeroMovies(movies).map((m) => m.id)}
    />
  );
}

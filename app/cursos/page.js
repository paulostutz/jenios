import Link from 'next/link';
import styles from '../universidade/university.module.css';

export const metadata = {
  title: 'Cursos | Jenios',
  description: 'Conheça o curso oficial de Trading e Gestão de Risco da Jenios.',
};

export default function CursosPage() {
  return (
    <main className={styles.page}>
      <div className={styles.wrap}>
        <nav className={styles.top} aria-label="Navegação de Cursos">
          <Link href="/lp">← Site Jenios</Link>
          <Link href="/platform/aprender">Minha sala de estudos →</Link>
        </nav>
        <header>
          <h1>Cursos</h1>
          <p>Explore os cursos disponíveis no Jenios.</p>
        </header>
        <article className={styles.panel} aria-labelledby="curso-jenios">
          <span className={styles.tag}>CURSO OFICIAL DA JENIOS</span>
          <h2 id="curso-jenios">Trading e Gestão de Risco</h2>
          <p>Aprenda os fundamentos do mercado, leitura de gráficos, execução de ordens, gestão de risco e avaliação de estratégias.</p>
          <p className={styles.small}>15 aulas em cinco trilhas, com exercícios, avaliações e revisão.</p>
          <Link className={styles.primary} href="/universidade">Conhecer o curso</Link>
        </article>
        <section className={styles.panel} aria-labelledby="cursos-criadores">
          <h2 id="cursos-criadores">Cursos de outros criadores</h2>
          <p>O cadastro e a venda de cursos de outros criadores ainda não estão disponíveis.</p>
        </section>
      </div>
    </main>
  );
}
